"""VitalX backend settings.

Configuration is environment-driven so the same code runs locally
(SQLite by default, debug off unless DJANGO_DEBUG=true) and in
production on Vercel / any Django host (Postgres via DATABASE_URL —
e.g. a Supabase project).
See backend/.env.example and the repo README.
"""
import logging
import os
import secrets
import urllib.parse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _env_bool(name, default=False):
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name, default):
    try:
        return int(os.environ.get(name, "") or default)
    except (TypeError, ValueError):
        return default


def _env_list(name, default=""):
    raw = os.environ.get(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


# --- Core -------------------------------------------------------------------
# Secure by default: DEBUG is OFF everywhere (local, Vercel, any host)
# unless DJANGO_DEBUG=true is set explicitly. Only ever enable it for
# local debugging — never in production.
DEBUG = _env_bool("DJANGO_DEBUG", default=False)

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    # Ephemeral fallback so local dev / build-time detection never crashes.
    # Tokens issued under it won't survive a restart — set DJANGO_SECRET_KEY
    # anywhere you care about that (i.e. everywhere beyond a laptop).
    SECRET_KEY = secrets.token_hex(32)
    if not DEBUG:
        # Log to stderr via logging — never print() from settings: Vercel's
        # Django build reads settings by executing manage.py and parsing
        # its stdout as JSON, so any stdout output here breaks the build
        # ([DJANGO_SETTINGS_FAILED] Unexpected token 'W', "WARNING: D"...).
        logging.getLogger(__name__).warning(
            "DJANGO_SECRET_KEY is not set; using an ephemeral key."
        )

ALLOWED_HOSTS = _env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")
for _var in ("VERCEL_URL", "VERCEL_BRANCH_URL"):
    if os.environ.get(_var):
        ALLOWED_HOSTS.append(os.environ[_var])

CSRF_TRUSTED_ORIGINS = _env_list("DJANGO_CSRF_TRUSTED_ORIGINS")
for _var in ("VERCEL_URL", "VERCEL_BRANCH_URL"):
    if os.environ.get(_var):
        CSRF_TRUSTED_ORIGINS.append(f"https://{os.environ[_var]}")

# Public URL of the frontend, used to build password-reset links.
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173").rstrip("/")

# Dev-only affordance: when True, the password-reset endpoint also returns the
# token in its JSON response (so local testing without an SMTP server works).
# Never enable this in production. Wired to an env var, default off.
PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE = _env_bool(
    "PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE", default=False
)

# --- Applications / middleware ----------------------------------------------
INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "rest_framework.authtoken",
    "api",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

X_FRAME_OPTIONS = "DENY"

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": []},
    }
]

# --- Database ---------------------------------------------------------------
# DATABASE_URL (postgres://user:pass@host:port/dbname) wins — point it at a
# Supabase Postgres connection string in production. Without it, local
# development falls back to SQLite next to manage.py.
_database_url = os.environ.get("DATABASE_URL", "")
if _database_url:
    _parsed = urllib.parse.urlparse(_database_url)
    _query = urllib.parse.parse_qs(_parsed.query)
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": urllib.parse.unquote(_parsed.path.lstrip("/")),
            "USER": urllib.parse.unquote(_parsed.username or ""),
            "PASSWORD": urllib.parse.unquote(_parsed.password or ""),
            "HOST": _parsed.hostname or "",
            "PORT": str(_parsed.port or 5432),
            "OPTIONS": {
                # Supabase (and most hosted Postgres) requires TLS.
                "sslmode": _query.get("sslmode", ["require"])[0],
            },
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# --- Auth / DRF ---------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.TokenAuthentication"
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle"
    ],
    "DEFAULT_THROTTLE_RATES": {"anon": "20/min"},
}

# --- CORS ---------------------------------------------------------------------
CORS_ALLOWED_ORIGINS = _env_list("CORS_ALLOWED_ORIGINS")
CORS_ALLOW_ALL_ORIGINS = _env_bool("CORS_ALLOW_ALL_ORIGINS", default=DEBUG)
CORS_ALLOW_HEADERS = ["authorization", "content-type"]

# --- Publisher-funded LLM proxy ----------------------------------------------
# The frontend's manifest declares llm_router.publisher_funded, so the
# browser runtime calls /api/llm/chat/completions with NO visitor key and
# this backend pays, using whatever OpenAI-compatible upstream is
# configured below (Groq by default). LLM_PROXY_API_KEY is server-side
# ONLY: set it in the hosting dashboard's environment variables (Vercel
# per project), never in git or the frontend bundle. Also set a quota /
# spending limit on the key at the provider — that is the hard cap on
# what the site can spend.
LLM_PROXY_API_KEY = os.environ.get("LLM_PROXY_API_KEY", "")
LLM_PROXY_BASE_URL = os.environ.get(
    "LLM_PROXY_BASE_URL", "https://api.groq.com/openai/v1"
).rstrip("/")
LLM_PROXY_MODEL = os.environ.get("LLM_PROXY_MODEL", "openai/gpt-oss-120b")
# Reasoning-capable models spend completion tokens on thinking before
# answering, so the default ceiling is generous; providers bill per token.
LLM_PROXY_MAX_TOKENS = _env_int("LLM_PROXY_MAX_TOKENS", 4096)
LLM_PROXY_RATE_PER_MIN = _env_int("LLM_PROXY_RATE_PER_MIN", 60)

# --- Static files -------------------------------------------------------------
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"
    },
}

# --- Email (password reset) ---------------------------------------------------
# Defaults to the console backend (reset links print to the server log).
# Set EMAIL_HOST etc. for real SMTP delivery.
if os.environ.get("EMAIL_HOST"):
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = os.environ["EMAIL_HOST"]
    EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
    EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
    EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
    EMAIL_USE_TLS = _env_bool("EMAIL_USE_TLS", default=True)
elif _env_bool("EMAIL_USE_CONSOLE", default=DEBUG):
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
else:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = os.environ.get("EMAIL_HOST", "localhost")
    EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "25"))

DEFAULT_FROM_EMAIL = os.environ.get(
    "DEFAULT_FROM_EMAIL", "VitalX <no-reply@localhost>"
)

# --- Security (production headers; harmless locally) --------------------------
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = _env_bool("SECURE_SSL_REDIRECT", default=False)

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {
        "console": {"class": "logging.StreamHandler"},
    },
    "root": {"handlers": ["console"], "level": os.environ.get("LOG_LEVEL", "INFO")},
}
