import time

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase

from .auth import JWTManager


class SecurityAuthTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="security-user",
            password="StrongPass123!",
        )

    def test_login_returns_access_and_refresh_tokens(self):
        response = self.client.post(
            "/api/cassie/auth/login",
            {"username": "security-user", "password": "StrongPass123!"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertIn("access_token", body)
        self.assertIn("refresh_token", body)
        self.assertIn("user", body)

    def test_protected_endpoint_requires_authentication(self):
        response = self.client.get("/api/cassie/health")
        self.assertEqual(response.status_code, 200)

        protected = self.client.get("/api/cassie/chat")
        self.assertEqual(protected.status_code, 401)

    def test_refresh_token_returns_new_tokens(self):
        login_response = self.client.post(
            "/api/cassie/auth/login",
            {"username": "security-user", "password": "StrongPass123!"},
            content_type="application/json",
        )
        refresh_token = login_response.json()["refresh_token"]

        response = self.client.post(
            "/api/cassie/auth/refresh",
            {"refresh_token": refresh_token},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertIn("access_token", body)
        self.assertIn("refresh_token", body)

    def test_logout_and_invalid_tokens_are_rejected(self):
        logout_response = self.client.post("/api/cassie/auth/logout")
        self.assertEqual(logout_response.status_code, 200)

        invalid_response = self.client.get(
            "/api/cassie/auth/me",
            HTTP_AUTHORIZATION="Bearer invalid-token",
        )
        self.assertEqual(invalid_response.status_code, 401)

    def test_refresh_token_rotation_revokes_previous_token(self):
        login_response = self.client.post(
            "/api/cassie/auth/login",
            {"username": "security-user", "password": "StrongPass123!"},
            content_type="application/json",
        )
        refresh_token = login_response.json()["refresh_token"]

        first_refresh = self.client.post(
            "/api/cassie/auth/refresh",
            {"refresh_token": refresh_token},
            content_type="application/json",
        )
        self.assertEqual(first_refresh.status_code, 200)

        reused_refresh = self.client.post(
            "/api/cassie/auth/refresh",
            {"refresh_token": refresh_token},
            content_type="application/json",
        )
        self.assertEqual(reused_refresh.status_code, 401)

    def test_expired_tokens_are_rejected(self):
        expired_token = jwt.encode(
            {
                "user_id": self.user.id,
                "username": self.user.username,
                "roles": ["user"],
                "type": "access",
                "exp": int(time.time()) - 60,
                "iat": int(time.time()) - 120,
            },
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )
        self.assertIsNone(JWTManager.validate_token(expired_token))
