from django.urls import path

from . import views

# Both bare ("login") and slashed ("login/") spellings are registered: the
# frontend posts to /api/login, proxies/clients sometimes add the slash, and
# a POST redirect would drop the body.
urlpatterns = [
    path("", views.health),
    path("health", views.health),
    path("health/", views.health),
    path("signup", views.signup),
    path("signup/", views.signup),
    path("login", views.login),
    path("login/", views.login),
    path("me", views.me),
    path("me/", views.me),
    path("password-reset", views.password_reset_request),
    path("password-reset/", views.password_reset_request),
    path("password-reset/confirm", views.password_reset_confirm),
    path("password-reset/confirm/", views.password_reset_confirm),
    path("change-password", views.change_password),
    path("change-password/", views.change_password),
]
