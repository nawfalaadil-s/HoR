# Developer: Nawfal Aadil S (Co-Founder)
"""Pytest fixtures for FastAPI + SQLAlchemy offline test suite."""

from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["TESTING"] = "true"
os.environ["DEBUG"] = "false"
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-chars-long-12345"
os.environ["DATABASE_URL"] = "sqlite+pysqlite:///:memory:"
os.environ["ALLOW_LOCAL_AUTH"] = "true"
os.environ["REQUIRE_ADMIN_MFA"] = "true"
os.environ["SUPABASE_URL"] = ""
os.environ["SUPABASE_ANON_KEY"] = ""
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = ""
os.environ["SUPABASE_JWT_SECRET"] = ""
os.environ["SUPABASE_JWKS_URL"] = ""
os.environ["OPENAI_API_KEY"] = ""

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import pytest
from fastapi.testclient import TestClient

from app.core.cache import cache
from app.core.security import JWTManager, hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.user import Group, User


@pytest.fixture(autouse=True)
def reset_db_and_cache():
    cache.clear()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    cache.clear()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def make_user(db_session):
    def _create(
        username: str = "alice",
        email: str = "alice@example.com",
        password: str = "StrongPass!2026",
        roles: list[str] | None = None,
        is_superuser: bool = False,
        is_staff: bool = False,
    ) -> User:
        user = User(
            username=username,
            email=email,
            password_hash=hash_password(password),
            is_active=True,
            is_superuser=is_superuser,
            is_staff=is_staff,
        )
        db_session.add(user)
        db_session.flush()
        for role_name in roles or []:
            grp = db_session.query(Group).filter(Group.name == role_name).first()
            if not grp:
                grp = Group(name=role_name)
                db_session.add(grp)
                db_session.flush()
            user.groups.append(grp)
        db_session.commit()
        db_session.refresh(user)
        return user

    return _create


@pytest.fixture
def auth_headers():
    def _headers(user: User, roles: list[str] | None = None, mfa: bool = False) -> dict[str, str]:
        role_list = roles or [g.name for g in user.groups] or ["user"]
        extra = {"amr": ["pwd", "totp"], "aal": "aal2"} if mfa else {"amr": ["pwd"], "aal": "aal1"}
        token = JWTManager.create_access_token(
            user_id=user.id,
            username=user.username,
            roles=role_list,
            extra_claims=extra,
        )
        return {"Authorization": f"Bearer {token}"}

    return _headers
