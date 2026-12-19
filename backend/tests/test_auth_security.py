# Developer: Nawfal Aadil S (Co-Founder)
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


def test_local_admin_login_cannot_bypass_mfa_and_csp_no_unsafe_inline(client, make_user):
    admin = make_user("sec_admin", "secadmin@example.com", password="AdminStrongPass!2026", roles=["admin"], is_superuser=True)
    login = client.post(
        "/api/cassie/auth/login",
        json={"username": admin.username, "password": "AdminStrongPass!2026"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    # Local login lacks AAL2 claim, so admin endpoint must fail closed with 403
    r_bypass = client.get("/api/cassie/admin/users", headers={"Authorization": f"Bearer {token}"})
    assert r_bypass.status_code == 403

    health = client.get("/health")
    csp = health.headers.get("Content-Security-Policy", "")
    script_directive = [part.strip() for part in csp.split(";") if part.strip().startswith("script-src")][0]
    assert "'unsafe-inline'" not in script_directive


def test_username_integrity_and_supabase_claim_checks(client, db_session):
    import uuid
    from app.services.supabase_service import user_for_supabase_claims

    for bad_name in ("support", "ADMIN", "ａｄｍｉｎ", "a" * 35, "1abc", "abc_"):
        resp = client.post(
            "/api/v1/auth/register",
            json={"username": bad_name, "email": f"{uuid.uuid4().hex[:6]}@example.com", "password": "CosmicPassword!2026"},
        )
        assert resp.status_code == 400, f"Expected 400 for username={bad_name!r}, got {resp.status_code}"

    ok = client.post(
        "/api/v1/auth/register",
        json={"username": "SolarKnight", "email": "solar@example.com", "password": "CosmicPassword!2026"},
    )
    assert ok.status_code == 201
    dup_case = client.post(
        "/api/v1/auth/register",
        json={"username": "solarknight", "email": "solar2@example.com", "password": "CosmicPassword!2026"},
    )
    assert dup_case.status_code == 409

    with pytest.raises(ValueError):
        user_for_supabase_claims(db_session, {"sub": str(uuid.uuid4()), "role": "anon", "email": "a@b.com"})
    with pytest.raises(ValueError):
        user_for_supabase_claims(
            db_session,
            {"sub": str(uuid.uuid4()), "role": "authenticated", "email": "u@b.com", "email_verified": False},
        )


def test_production_config_fails_closed_without_unsafe_defaults(monkeypatch):
    from app.core.config import Settings

    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("TESTING", "false")
    monkeypatch.setenv("DEBUG", "false")
    monkeypatch.setenv("SECRET_KEY", "x" * 40)
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db")
    monkeypatch.setenv("REDIS_URL", "")
    with pytest.raises(ValueError, match="REDIS_URL"):
        Settings()

    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    monkeypatch.setenv("REQUIRE_ADMIN_MFA", "false")
    with pytest.raises(ValueError, match="REQUIRE_ADMIN_MFA"):
        Settings()


def test_cors_preflight_allows_vercel_origin(client):
    for origin in ("https://ho-r-kohl.vercel.app", "https://ho-r-git-main-nawfal.vercel.app"):
        preflight = client.options(
            "/api/cassie/personalization/me",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == origin
        assert preflight.headers.get("access-control-allow-credentials") == "true"
