import os, sys, secrets
from pathlib import Path
import django
from django.conf import settings

settings.configure(
    SECRET_KEY=os.environ.get("DJANGO_SECRET_KEY") or secrets.token_hex(32),
    ROOT_URLCONF=__name__, ALLOWED_HOSTS=["localhost", "127.0.0.1"],
    INSTALLED_APPS=["django.contrib.auth", "django.contrib.contenttypes", "rest_framework", "rest_framework.authtoken"],
    MIDDLEWARE=["django.middleware.common.CommonMiddleware"],
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": Path(__file__).parent / "db.sqlite3"}},
    AUTH_PASSWORD_VALIDATORS=[{"NAME": "django.contrib.auth.password_validation." + n} for n in ("MinimumLengthValidator", "CommonPasswordValidator")],
    REST_FRAMEWORK={"DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.TokenAuthentication"],
                    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle"],
                    "DEFAULT_THROTTLE_RATES": {"anon": "20/min"}},
)
django.setup()

from django.urls import path
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

def fields(request):
    return str(request.data.get("email", "")).strip().lower(), str(request.data.get("password", ""))

@api_view(["POST"])
def signup(request):
    email, password = fields(request)
    try:
        validate_email(email)
        validate_password(password)
    except ValidationError as e:
        return Response({"error": " ".join(e.messages)}, status=400)
    if len(email) > 150 or User.objects.filter(username=email).exists():
        return Response({"error": "That email can't be used."}, status=400)
    user = User.objects.create_user(username=email, email=email, password=password)
    return Response({"token": Token.objects.create(user=user).key}, status=201)

@api_view(["POST"])
def login(request):
    email, password = fields(request)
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

urlpatterns = [path("api/signup", signup), path("api/login", login), path("api/me", me)]

if __name__ == "__main__":
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)
