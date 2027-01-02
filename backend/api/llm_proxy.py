"""Publisher-funded LLM proxy: the site pays for model calls with a
server-side Otari key so keyless visitors get real answers.

The browser runtime (spec section 4, ``llm_router.publisher_funded``)
POSTs OpenAI-compatible chat-completion requests here with NO visitor key.
This view validates and caps the request, injects the site's
``OTARI_API_KEY``, forces a cheap model + token ceiling, streams the
upstream SSE response back, and never forwards any visitor-supplied
``Authorization`` header.

Abuse controls (defence in depth — the hard cap is the spending limit set
on the Otari key itself in the Otari dashboard):

- fixed upstream URL from settings (no open relay / SSRF surface)
- per-IP rate limit (cache counter, env-tunable)
- request-body and message-count caps; model and max_tokens forced

Failures are plain text: the runtime displays publisher-funded plain-text
refusals to the visitor verbatim, so they read as honest explanations
rather than provider errors. Provider internals are logged, never relayed.
"""
import json
import logging
import time
import urllib.error
import urllib.request

from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse, StreamingHttpResponse
from django.views.decorators.csrf import csrf_exempt

logger = logging.getLogger(__name__)

MAX_BODY_BYTES = 512 * 1024
MAX_MESSAGES = 200
MAX_TOOLS = 32
UPSTREAM_TIMEOUT_SECONDS = 120

NOT_CONFIGURED = (
    "This site's AI allowance is not switched on yet. "
    "Please try again later, or add your own API key in the "
    "assistant's AI model settings (gear icon)."
)
BUSY = "The AI assistant is busy right now. Please wait a moment and try again."
UNAVAILABLE = "The AI service is unavailable right now. Please try again later."
RATE_LIMITED = (
    "The AI assistant is receiving too many requests right now. "
    "Please wait a moment and try again."
)


def _cors_headers():
    return {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
    }


def _apply_cors(response):
    for key, value in _cors_headers().items():
        response[key] = value
    return response


def _text_response(message, status):
    return _apply_cors(
        HttpResponse(message, status=status, content_type="text/plain; charset=utf-8")
    )


def _client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "unknown")


def _rate_limited(request):
    try:
        limit = int(getattr(settings, "OTARI_PROXY_RATE_PER_MIN", 60))
    except (TypeError, ValueError):
        limit = 60
    if limit <= 0:
        return False
    window = int(time.time() // 60)
    key = f"llm-proxy:{_client_ip(request)}:{window}"
    try:
        if cache.add(key, 1, timeout=70):
            count = 1
        else:
            count = cache.incr(key)
    except Exception:  # noqa: BLE001 - a cache hiccup must not break chat
        logger.warning("llm proxy rate-limit cache unavailable", exc_info=True)
        return False
    return count > limit


def _build_payload(raw_body):
    """Return (payload, None) on success or (None, error_response)."""
    try:
        data = json.loads(raw_body)
    except (ValueError, UnicodeDecodeError):
        return None, _text_response("Invalid request.", 400)
    if not isinstance(data, dict):
        return None, _text_response("Invalid request.", 400)

    messages = data.get("messages")
    if (
        not isinstance(messages, list)
        or not messages
        or len(messages) > MAX_MESSAGES
    ):
        return None, _text_response("Invalid request.", 400)
    for message in messages:
        if not isinstance(message, dict) or not isinstance(message.get("role"), str):
            return None, _text_response("Invalid request.", 400)

    tools = data.get("tools")
    if tools is not None and (not isinstance(tools, list) or len(tools) > MAX_TOOLS):
        return None, _text_response("Invalid request.", 400)

    payload = {
        # Forced server-side: the runtime may send a placeholder model in
        # keyless publisher mode, and the site only funds the cheap model.
        "model": settings.OTARI_MODEL,
        "messages": messages,
        "stream": True,
        "max_tokens": int(settings.OTARI_PROXY_MAX_TOKENS),
    }
    if tools:
        payload["tools"] = tools
        payload["tool_choice"] = "auto"
    return payload, None


@csrf_exempt
def llm_proxy(request):
    if request.method == "OPTIONS":
        return _apply_cors(HttpResponse(status=204))
    if request.method != "POST":
        return _text_response("Method not allowed.", 405)

    if _rate_limited(request):
        return _text_response(RATE_LIMITED, 429)

    api_key = (getattr(settings, "OTARI_API_KEY", "") or "").strip()
    if not api_key:
        logger.warning("llm proxy called but OTARI_API_KEY is not configured")
        return _text_response(NOT_CONFIGURED, 503)

    body = request.body or b""
    if len(body) > MAX_BODY_BYTES:
        return _text_response("Invalid request.", 413)

    payload, error = _build_payload(body)
    if error is not None:
        return error

    upstream_url = f"{settings.OTARI_BASE_URL}/chat/completions"
    upstream_request = urllib.request.Request(
        upstream_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
            # Only the site's own key goes upstream — never a visitor's.
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    try:
        upstream = urllib.request.urlopen(
            upstream_request, timeout=UPSTREAM_TIMEOUT_SECONDS
        )
    except urllib.error.HTTPError as exc:
        logger.warning("llm proxy upstream HTTP %s", exc.code)
        try:
            exc.close()
        except Exception:  # noqa: BLE001
            pass
        if exc.code == 429:
            return _text_response(BUSY, 429)
        if exc.code in (401, 403):
            # Our key was refused: a deployment misconfiguration. Show the
            # visitor a generic message, never provider detail.
            return _text_response(UNAVAILABLE, 503)
        return _text_response(UNAVAILABLE, 502)
    except (urllib.error.URLError, TimeoutError, OSError):
        logger.warning("llm proxy upstream unreachable", exc_info=True)
        return _text_response(UNAVAILABLE, 502)

    def chunks():
        try:
            while True:
                chunk = upstream.read(4096)
                if not chunk:
                    break
                yield chunk
        except (OSError, urllib.error.URLError):
            logger.warning("llm proxy stream interrupted", exc_info=True)
        finally:
            try:
                upstream.close()
            except Exception:  # noqa: BLE001
                pass

    response = StreamingHttpResponse(
        chunks(), status=200, content_type="text/event-stream"
    )
    response["Cache-Control"] = "no-cache"
    response["X-Accel-Buffering"] = "no"
    return _apply_cors(response)
