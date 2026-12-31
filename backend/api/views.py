"""VitalX API views: health, token auth, and password reset/change."""
import logging
import urllib.parse

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

logger = logging.getLogger(__name__)

RESET_GENERIC_MESSAGE = (
    "If an account exists for that email, a password-reset link is on its way."
)


def _email_and_password(request):
    email = str(request.data.get("email", "")).strip().lower()
    password = str(request.data.get("password", ""))
    return email, password


def _validate_password_or_response(password, user=None):
    try:
        validate_password(password, user=user)
    except ValidationError as exc:
        return Response({"error": " ".join(exc.messages)}, status=400)
    return None


@api_view(["GET"])
def health(request):
    return Response({"status": "ok", "service": "vitalx-backend"})


@api_view(["POST"])
def signup(request):
    email, password = _email_and_password(request)
    try:
        validate_email(email)
    except ValidationError:
        return Response({"error": "Enter a valid email address."}, status=400)
    invalid = _validate_password_or_response(password)
    if invalid:
        return invalid
    if len(email) > 150 or User.objects.filter(username=email).exists():
        return Response({"error": "That email can't be used."}, status=400)
    user = User.objects.create_user(username=email, email=email, password=password)
    return Response({"token": Token.objects.create(user=user).key}, status=201)


@api_view(["POST"])
def login(request):
    email, password = _email_and_password(request)
    user = authenticate(username=email, password=password)
    if not user:
        return Response({"error": "Wrong email or password."}, status=400)
    return Response({"token": Token.objects.get_or_create(user=user)[0].key})


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def me(request):
    if request.method == "DELETE":
        request.auth.delete()
        return Response(status=204)
    return Response({"email": request.user.email})


@api_view(["POST"])
def password_reset_request(request):
    """Start a password reset.

    Always returns the same generic message whether or not the account
    exists, so the endpoint can't be used to probe for registered emails.
    When the account exists a signed, expiring token (Django's
    PasswordResetTokenGenerator) is emailed as a link to the frontend's
    /#/reset page. Tokens stop working once used or once the password
    changes, because the generator mixes in the password hash.
    """
    email = str(request.data.get("email", "")).strip().lower()
    try:
        validate_email(email)
    except ValidationError:
        # Still generic — don't reveal which part failed.
        return Response({"message": RESET_GENERIC_MESSAGE})

    user = User.objects.filter(email__iexact=email).first()
    if user:
        token = default_token_generator.make_token(user)
        query = urllib.parse.urlencode({"email": email, "token": token})
        link = f"{settings.FRONTEND_URL}/#/reset?{query}"
        try:
            send_mail(
                subject="Reset your VitalX password",
                message=(
                    "We received a request to reset the password for your "
                    "VitalX account.\n\n"
                    f"Choose a new password here:\n{link}\n\n"
                    "If you didn't ask for this, you can ignore this email — "
                    "your password has not changed."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception:  # noqa: BLE001 - never leak mail failures to the client
            logger.exception("Failed to send password-reset email to %s", email)

        if settings.PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE:
            # Local development only (see settings): skip the inbox entirely.
            return Response({"message": RESET_GENERIC_MESSAGE, "reset_token": token, "email": email})
    return Response({"message": RESET_GENERIC_MESSAGE})


@api_view(["POST"])
def password_reset_confirm(request):
    """Complete a password reset with the emailed token."""
    email = str(request.data.get("email", "")).strip().lower()
    token = str(request.data.get("token", "")).strip()
    password = str(
        request.data.get("password") or request.data.get("new_password") or ""
    )
    user = User.objects.filter(email__iexact=email).first()
    if not user or not token or not default_token_generator.check_token(user, token):
        return Response({"error": "That reset link is invalid or has expired."}, status=400)
    invalid = _validate_password_or_response(password, user=user)
    if invalid:
        return invalid
    user.set_password(password)
    user.save(update_fields=["password"])
    # Force re-login everywhere with the old password's token.
    Token.objects.filter(user=user).delete()
    return Response({"message": "Your password has been reset. Sign in with the new one."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    """Change password for the signed-in user (current password required)."""
    current = str(request.data.get("current_password", ""))
    new_password = str(
        request.data.get("new_password") or request.data.get("password") or ""
    )
    if not request.user.check_password(current):
        return Response({"error": "Your current password is incorrect."}, status=400)
    invalid = _validate_password_or_response(new_password, user=request.user)
    if invalid:
        return invalid
    request.user.set_password(new_password)
    request.user.save(update_fields=["password"])
    # Keep this session's token valid; drop any others.
    Token.objects.filter(user=request.user).exclude(key=request.auth.key).delete()
    return Response({"message": "Password changed."})
