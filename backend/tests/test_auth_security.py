"""Authentication, JWT rotation, RBAC/MFA, security headers, CSRF, and IDOR tests."""

from __future__ import annotations

import pytest

from app.core.security import JWTManager, hash_password, validate_password_strength, verify_password


def test_password_hashing_and_strength():
    hashed = hash_password("CosmicGuardian!99")
    assert verify_password("CosmicGuardian!99", hashed) is True
    assert verify_password("WrongPassword!99", hashed) is False

    with pytest.raises(ValueError):
        validate_password_strength("short", username="alice", email="alice@example.com")
    with pytest.raises(ValueError):
        validate_password_strength("alice1234567!", username="alice", email="alice@example.com")


def test_register_login_refresh_rotation_and_logout(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "username": "nova_traveler",
            "email": "nova@example.com",
            "password": "CosmicPassword!2026",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.json()
    assert reg_data["access_token"]
    assert reg_data["refresh_token"]
    assert reg_data["user"]["username"] == "nova_traveler"

    # Access protected /me
    me = client.get(
        "/api/cassie/auth/me",
        headers={"Authorization": f"Bearer {reg_data['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["user"]["username"] == "nova_traveler"

    # Refresh rotation invalidates old refresh token
    ref = client.post(
        "/api/cassie/auth/refresh",
        json={"refresh_token": reg_data["refresh_token"]},
    )
    assert ref.status_code == 200
    new_refresh = ref.json()["refresh_token"]
    assert new_refresh != reg_data["refresh_token"]

    reuse = client.post(
        "/api/cassie/auth/refresh",
        json={"refresh_token": reg_data["refresh_token"]},
    )
    assert reuse.status_code == 401

    # Logout revokes tokens
    logout = client.post(
        "/api/cassie/auth/logout",
        headers={"Authorization": f"Bearer {ref.json()['access_token']}"},
        json={"refresh_token": new_refresh},
    )
    assert logout.status_code == 200

    after_logout = client.get(
        "/api/cassie/auth/me",
        headers={"Authorization": f"Bearer {ref.json()['access_token']}"},
    )
    assert after_logout.status_code == 401


def test_jwt_tampering_rejected(client, make_user):
    user = make_user(username="tamper_user", email="tamper@example.com")
    token = JWTManager.create_access_token(user.id, user.username, ["user"])
    tampered = token[:-4] + "XXXX"
    resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tampered}"})
    assert resp.status_code == 401


def test_security_middleware_xss_csrf_and_headers(client, make_user, auth_headers):
    user = make_user()
    headers = auth_headers(user)

    # Suspicious script payload blocked
    xss = client.post(
        "/api/cassie/chat",
        headers=headers,
        json={"message": "<script>alert(1)</script>", "session_id": "s1"},
    )
    assert xss.status_code == 400

    # Cookie-backed POST without CSRF token rejected
    client.cookies.set("refresh_token", "cookie-session")
    csrf_fail = client.post("/api/cassie/memories", json={"title": "Hello"})
    client.cookies.clear()
    assert csrf_fail.status_code == 403

    # Security headers applied
    health = client.get("/health")
    assert health.status_code == 200
    assert health.headers.get("X-Content-Type-Options") == "nosniff"
    assert health.headers.get("X-Frame-Options") == "DENY"


def test_admin_rbac_and_mfa_enforcement(client, make_user, auth_headers):
    member = make_user("member1", "m1@example.com")
    admin = make_user("admin1", "a1@example.com", roles=["admin"], is_superuser=True)

    # Regular member gets 403
    r_member = client.get("/api/cassie/admin/users", headers=auth_headers(member))
    assert r_member.status_code == 403

    # Admin without MFA (aal1) gets 403
    r_no_mfa = client.get("/api/cassie/admin/users", headers=auth_headers(admin, roles=["admin"], mfa=False))
    assert r_no_mfa.status_code == 403

    # Admin with MFA (aal2) succeeds
    r_mfa = client.get("/api/cassie/admin/users", headers=auth_headers(admin, roles=["admin"], mfa=True))
    assert r_mfa.status_code == 200
    assert r_mfa.json()["total"] == 2


def test_idor_isolation_between_users(client, make_user, auth_headers):
    alice = make_user("alice", "alice@example.com")
    bob = make_user("bob", "bob@example.com")

    resp = client.get(f"/api/cassie/memories?user_id={bob.id}", headers=auth_headers(alice))
    assert resp.status_code == 403

    resp_home = client.get(f"/api/cassie/home/{bob.id}", headers=auth_headers(alice))
    assert resp_home.status_code == 403
