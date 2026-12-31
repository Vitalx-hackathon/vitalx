from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

STRONG = "Str0ng-Passphrase-42"


class AuthFlowTests(APITestCase):
    def signup(self, email="ada@example.com", password=STRONG):
        return self.client.post("/api/signup", {"email": email, "password": password}, format="json")

    def test_health(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

    def test_signup_login_me_logout(self):
        res = self.signup()
        self.assertEqual(res.status_code, 201)
        token = res.json()["token"]

        me = self.client.get("/api/me", HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["email"], "ada@example.com")

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        out = self.client.delete("/api/me")
        self.assertEqual(out.status_code, 204)
        self.assertFalse(Token.objects.filter(key=token).exists())

    def test_duplicate_signup_rejected(self):
        self.assertEqual(self.signup().status_code, 201)
        res = self.signup()
        self.assertEqual(res.status_code, 400)

    def test_weak_password_and_bad_email_rejected(self):
        self.assertEqual(self.signup(password="12345678").status_code, 400)
        self.assertEqual(self.signup(email="not-an-email").status_code, 400)

    def test_wrong_login_rejected(self):
        self.signup()
        res = self.client.post(
            "/api/login", {"email": "ada@example.com", "password": "WrongPass-99"}, format="json"
        )
        self.assertEqual(res.status_code, 400)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get("/api/me").status_code, 401)


@override_settings(PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE=True)
class PasswordResetTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="ada@example.com", email="ada@example.com", password=STRONG
        )

    def request_reset(self, email):
        return self.client.post("/api/password-reset", {"email": email}, format="json")

    def test_request_is_generic_for_unknown_email(self):
        known = self.request_reset("ada@example.com")
        unknown = self.request_reset("nobody@example.com")
        self.assertEqual(known.status_code, 200)
        self.assertEqual(unknown.status_code, 200)
        # Same public message either way (no account enumeration)...
        self.assertEqual(known.json()["message"], unknown.json()["message"])
        # ...but only the real account gets a usable token back in dev mode.
        self.assertIn("reset_token", known.json())
        self.assertNotIn("reset_token", unknown.json())

    def test_confirm_resets_password_and_kills_old_token(self):
        old_token = Token.objects.create(user=self.user)
        token = default_token_generator.make_token(self.user)
        res = self.client.post(
            "/api/password-reset/confirm",
            {"email": "ada@example.com", "token": token, "password": "New-Passphrase-7"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(Token.objects.filter(key=old_token.key).exists())
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("New-Passphrase-7"))
        # Token is single-use: replaying it now fails.
        replay = self.client.post(
            "/api/password-reset/confirm",
            {"email": "ada@example.com", "token": token, "password": "Another-Pass-9"},
            format="json",
        )
        self.assertEqual(replay.status_code, 400)

    def test_confirm_rejects_bad_token_and_weak_password(self):
        bad = self.client.post(
            "/api/password-reset/confirm",
            {"email": "ada@example.com", "token": "bogus", "password": "New-Passphrase-7"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        good_token = default_token_generator.make_token(self.user)
        weak = self.client.post(
            "/api/password-reset/confirm",
            {"email": "ada@example.com", "token": good_token, "password": "12345678"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)


class ChangePasswordTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="ada@example.com", email="ada@example.com", password=STRONG
        )
        self.token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

    def test_change_password_happy_path_keeps_current_token(self):
        res = self.client.post(
            "/api/change-password",
            {"current_password": STRONG, "new_password": "Even-Stronger-11"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("Even-Stronger-11"))
        self.assertTrue(Token.objects.filter(key=self.token.key).exists())

    def test_change_password_wrong_current_rejected(self):
        res = self.client.post(
            "/api/change-password",
            {"current_password": "nope-nope-nope", "new_password": "Even-Stronger-11"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
