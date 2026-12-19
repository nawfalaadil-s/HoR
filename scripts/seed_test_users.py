# Developer: Nawfal Aadil S (Co-Founder)
"""Seed or update a testing member user and a testing admin/moderator user.

Creates accounts in:
  1. Supabase Auth Admin API (email_confirm=True)
  2. Supabase public.profiles (username, is_admin, is_moderator)
  3. PostgreSQL hor_backend schema (users, groups, supabase_identities)

Usage:
  python scripts/seed_test_users.py \\
    --user-email testuser@example.com --user-password "<STRONG_USER_PASS>" \\
    --admin-email testadmin@example.com --admin-password "<STRONG_ADMIN_PASS>"

If passwords are omitted, cryptographically random passwords are generated and
printed once to stdout. Never commit credentials into source or .env.example.
"""

from __future__ import annotations

import argparse
import os
import secrets
import sys
import urllib.parse
import uuid
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

load_dotenv(BACKEND_DIR / ".env")

from sqlalchemy import select  # noqa: E402
from app.core.security import hash_password, validate_password_strength  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.user import Group, SupabaseIdentity, User  # noqa: E402
from app.services.supabase_service import (  # noqa: E402
    is_supabase_admin_configured,
    supabase_auth_admin,
    supabase_rest,
)


def _generate_strong_password() -> str:
    return f"HoR!{secrets.token_urlsafe(12)}9a"


def _find_supabase_user_by_email(email: str) -> str | None:
    page = 1
    while page <= 10:
        status, data = supabase_auth_admin("GET", f"users?page={page}&per_page=100")
        if status != 200 or not isinstance(data, dict):
            return None
        users = data.get("users") or []
        for item in users:
            if isinstance(item, dict) and str(item.get("email") or "").strip().lower() == email:
                return str(item.get("id"))
        if len(users) < 100:
            break
        page += 1
    return None


def _upsert_supabase_auth_user(email: str, password: str, username: str) -> str:
    payload = {
        "email": email,
        "password": password,
        "email_confirm": True,
        "user_metadata": {"username": username, "display_name": username},
    }
    status, data = supabase_auth_admin("POST", "users", body=payload)
    if status in (200, 201) and isinstance(data, dict) and data.get("id"):
        return str(data["id"])

    existing_id = _find_supabase_user_by_email(email)
    if not existing_id:
        raise RuntimeError(f"Failed to create or locate Supabase Auth user for {email}: status={status} {data}")

    upd_status, upd_data = supabase_auth_admin("PUT", f"users/{existing_id}", body=payload)
    if upd_status not in (200, 201):
        raise RuntimeError(f"Failed to update Supabase Auth user {email}: status={upd_status} {upd_data}")
    return existing_id


def _upsert_supabase_profile(
    sb_uid: str,
    username: str,
    *,
    is_admin: bool,
    is_moderator: bool,
) -> None:
    encoded = urllib.parse.quote(sb_uid, safe="")
    get_status, rows = supabase_rest("GET", f"profiles?user_id=eq.{encoded}&select=user_id")
    profile_patch = {
        "user_id": sb_uid,
        "username": username,
        "display_name": username,
        "is_admin": is_admin,
        "is_moderator": is_moderator,
        "is_banned": False,
    }
    if get_status == 200 and isinstance(rows, list) and rows:
        status, data = supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", body=profile_patch)
    else:
        status, data = supabase_rest("POST", "profiles", body=profile_patch)
    if status is None or status >= 400:
        raise RuntimeError(f"Failed to upsert public.profiles for {username}: status={status} {data}")


def _upsert_backend_user(
    *,
    username: str,
    email: str,
    password: str,
    sb_uid: str | None,
    roles: list[str],
    is_staff: bool,
    is_superuser: bool,
) -> None:
    db = SessionLocal()
    try:
        user = db.scalar(select(User).where((User.email == email) | (User.username == username)))
        if user is None:
            user = User(
                username=username,
                email=email,
                password_hash=hash_password(password),
                is_active=True,
                is_staff=is_staff,
                is_superuser=is_superuser,
            )
            db.add(user)
            db.flush()
        else:
            user.username = username
            user.email = email
            user.password_hash = hash_password(password)
            user.is_active = True
            user.is_staff = is_staff
            user.is_superuser = is_superuser

        user.groups.clear()
        for role_name in roles:
            grp = db.scalar(select(Group).where(Group.name == role_name))
            if grp is None:
                grp = Group(name=role_name)
                db.add(grp)
                db.flush()
            user.groups.append(grp)

        if sb_uid:
            sb_uuid = uuid.UUID(sb_uid)
            ident = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == user.id))
            if ident is None:
                ident = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.supabase_user_id == sb_uuid))
            if ident is None:
                db.add(SupabaseIdentity(user_id=user.id, supabase_user_id=sb_uuid))
            else:
                ident.user_id = user.id
                ident.supabase_user_id = sb_uuid

        db.commit()
    finally:
        db.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed testing member & admin accounts for House of Ravana")
    parser.add_argument("--user-email", default=os.environ.get("TEST_USER_EMAIL", "testuser@houseofravana.test"))
    parser.add_argument("--user-username", default=os.environ.get("TEST_USER_USERNAME", "test_traveler"))
    parser.add_argument("--user-password", default=os.environ.get("TEST_USER_PASSWORD", ""))
    parser.add_argument("--admin-email", default=os.environ.get("TEST_ADMIN_EMAIL", "testadmin@houseofravana.test"))
    parser.add_argument("--admin-username", default=os.environ.get("TEST_ADMIN_USERNAME", "test_guardian"))
    parser.add_argument("--admin-password", default=os.environ.get("TEST_ADMIN_PASSWORD", ""))
    parser.add_argument(
        "--admin-role",
        choices=("admin", "moderator"),
        default="admin",
        help="admin requires TOTP MFA on /admin/login; moderator skips TOTP enrollment.",
    )
    args = parser.parse_args()

    user_email = args.user_email.strip().lower()
    admin_email = args.admin_email.strip().lower()
    user_pw = args.user_password.strip() or _generate_strong_password()
    admin_pw = args.admin_password.strip() or _generate_strong_password()

    validate_password_strength(user_pw, username=args.user_username, email=user_email)
    validate_password_strength(admin_pw, username=args.admin_username, email=admin_email)

    use_supabase = is_supabase_admin_configured()
    user_sb_uid = None
    admin_sb_uid = None

    if use_supabase:
        user_sb_uid = _upsert_supabase_auth_user(user_email, user_pw, args.user_username)
        _upsert_supabase_profile(user_sb_uid, args.user_username, is_admin=False, is_moderator=False)

        admin_sb_uid = _upsert_supabase_auth_user(admin_email, admin_pw, args.admin_username)
        _upsert_supabase_profile(
            admin_sb_uid,
            args.admin_username,
            is_admin=(args.admin_role == "admin"),
            is_moderator=True,
        )
    else:
        print("NOTE: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured; seeding backend PostgreSQL only.")

    _upsert_backend_user(
        username=args.user_username,
        email=user_email,
        password=user_pw,
        sb_uid=user_sb_uid,
        roles=["user"],
        is_staff=False,
        is_superuser=False,
    )
    _upsert_backend_user(
        username=args.admin_username,
        email=admin_email,
        password=admin_pw,
        sb_uid=admin_sb_uid,
        roles=["admin", "moderator"] if args.admin_role == "admin" else ["moderator"],
        is_staff=True,
        is_superuser=(args.admin_role == "admin"),
    )

    print("\nSeeded test accounts successfully:")
    print(f"  User  (/login)       -> email={user_email}  username={args.user_username}  password={user_pw}")
    print(
        f"  Admin (/admin/login) -> email={admin_email}  username={args.admin_username}  "
        f"password={admin_pw}  role={args.admin_role}"
    )
    if args.admin_role == "admin":
        print("  Note: Admin accounts prompt for TOTP MFA QR setup on first login at /admin/login.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
