# Developer: Nawfal Aadil S (Co-Founder)
"""Centralized configuration for the House of Ravana FastAPI backend."""

from __future__ import annotations

import os
import re
import urllib.parse
from dataclasses import dataclass, field
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env", encoding="utf-8-sig")


def _get_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _get_csv(name: str, default: str) -> List[str]:
    raw = os.environ.get(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


def _get_origins_csv(name: str, default: str) -> List[str]:
    return [item.rstrip("/") for item in _get_csv(name, default)]


def _normalize_database_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme in {"postgres", "postgresql"}:
        # Use psycopg (v3) driver with SQLAlchemy
        return url.replace(f"{parsed.scheme}://", "postgresql+psycopg://", 1)
    if parsed.scheme.startswith("postgresql+"):
        return url
    if parsed.scheme.startswith("sqlite") and _get_bool("TESTING", False):
        return url
    raise ValueError(
        f"Unsupported DATABASE_URL scheme {parsed.scheme!r}. "
        "PostgreSQL is required (postgresql:// or postgresql+psycopg://)."
    )


def _resolve_database_url() -> str:
    direct = os.environ.get("DATABASE_URL", "").strip()
    if direct:
        return _normalize_database_url(direct)

    password = os.environ.get("POSTGRES_PASSWORD", "").strip()
    if not password:
        if _get_bool("TESTING", False):
            return "sqlite+pysqlite:///:memory:"
        raise RuntimeError(
            "DATABASE_URL or POSTGRES_PASSWORD is required in backend/.env to connect to PostgreSQL."
        )

    user = urllib.parse.quote_plus(os.environ.get("POSTGRES_USER", "ravana").strip())
    pwd = urllib.parse.quote_plus(password)
    host = os.environ.get("POSTGRES_HOST", "127.0.0.1").strip()
    port = os.environ.get("POSTGRES_PORT", "5432").strip()
    db = os.environ.get("POSTGRES_DB", "houseofravana").strip()
    return f"postgresql+psycopg://{user}:{pwd}@{host}:{port}/{db}"


def _resolve_secret_key(debug: bool, testing: bool = False) -> str:
    raw = (os.environ.get("SECRET_KEY") or os.environ.get("DJANGO_SECRET_KEY") or "").strip()
    if not debug and not testing and (not raw or raw == "dev-secret-key-change-me" or raw.startswith("replace-with-")):
        raise ValueError("SECRET_KEY environment variable is required when DEBUG=False")
    return raw or "dev-secret-key-change-me"


def _resolve_db_schema() -> str:
    schema = os.environ.get("DB_SCHEMA", "hor_backend").strip()
    if not schema:
        return ""
    if not re.fullmatch(r"[a-zA-Z_][a-zA-Z0-9_]*", schema):
        raise ValueError("DB_SCHEMA must be a valid PostgreSQL identifier")
    return schema


@dataclass
class Settings:
    APP_NAME: str = os.environ.get("APP_NAME", "House of Ravana API")
    APP_VERSION: str = os.environ.get("APP_VERSION", "2.0.0")
    ENVIRONMENT: str = field(default_factory=lambda: os.environ.get("ENVIRONMENT", "development"))
    TESTING: bool = field(default_factory=lambda: _get_bool("TESTING", False))
    DEBUG: bool = field(default_factory=lambda: _get_bool("DEBUG", _get_bool("DJANGO_DEBUG", False)))
    USE_HTTPS: bool = field(default_factory=lambda: _get_bool("USE_HTTPS", _get_bool("DJANGO_USE_HTTPS", False)))

    ENABLE_PUBLIC_DOCS: bool = field(init=False)
    SECRET_KEY: str = field(init=False)
    DATABASE_URL: str = field(init=False)
    DB_SCHEMA: str = field(init=False)

    ALLOWED_HOSTS: List[str] = field(
        default_factory=lambda: _get_csv(
            "ALLOWED_HOSTS",
            os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,.houseofravana.app,.houseofravana.com"),
        )
    )
    CSRF_TRUSTED_ORIGINS: List[str] = field(
        default_factory=lambda: _get_origins_csv(
            "CSRF_TRUSTED_ORIGINS",
            "https://*.houseofravana.app,https://*.houseofravana.com,https://ho-r-kohl.vercel.app,http://localhost:8080,http://localhost:5173",
        )
    )
    CORS_ALLOWED_ORIGINS: List[str] = field(
        default_factory=lambda: _get_origins_csv(
            "CORS_ALLOWED_ORIGINS",
            "http://localhost:3000,http://localhost:4173,http://localhost:5173,http://localhost:8080,"
            "https://ho-r-kohl.vercel.app,"
            "https://houseofravana.app,https://www.houseofravana.app,https://houseofravana.com,https://www.houseofravana.com",
        )
    )
    CORS_ALLOW_ORIGIN_REGEX: str = field(
        default_factory=lambda: os.environ.get(
            "CORS_ALLOW_ORIGIN_REGEX",
            r"^https://ho-r(?:-[a-z0-9-]+)?\.vercel\.app$",
        ).strip()
    )

    RATE_LIMIT_REQUESTS: int = int(os.environ.get("RATE_LIMIT_REQUESTS", "600"))
    RATE_LIMIT_WINDOW: int = int(os.environ.get("RATE_LIMIT_WINDOW", "60"))
    TRUSTED_PROXY_COUNT: int = int(os.environ.get("TRUSTED_PROXY_COUNT", "0"))
    MAX_REQUEST_SIZE: int = int(os.environ.get("MAX_REQUEST_SIZE", str(10 * 1024 * 1024)))

    ALLOW_LOCAL_AUTH: bool = _get_bool(
        "ALLOW_LOCAL_AUTH",
        _get_bool("ALLOW_LOCAL_DJANGO_AUTH", True),
    )
    REQUIRE_ADMIN_MFA: bool = field(init=False)

    JWT_SECRET_KEY: str = field(init=False)
    JWT_ALGORITHM: str = os.environ.get("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRY: int = int(os.environ.get("JWT_ACCESS_TOKEN_EXPIRY", "3600"))
    JWT_REFRESH_TOKEN_EXPIRY: int = int(os.environ.get("JWT_REFRESH_TOKEN_EXPIRY", "86400"))

    SUPABASE_URL: str = os.environ.get("SUPABASE_URL", "")
    SUPABASE_ANON_KEY: str = os.environ.get("SUPABASE_ANON_KEY", "")
    SUPABASE_SERVICE_ROLE_KEY: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    SUPABASE_JWKS_URL: str = field(init=False)
    SUPABASE_JWT_SECRET: str = os.environ.get("SUPABASE_JWT_SECRET", "")
    SUPABASE_JWT_ALGORITHM: str = os.environ.get("SUPABASE_JWT_ALGORITHM", "HS256")
    SUPABASE_JWT_AUDIENCE: str = os.environ.get("SUPABASE_JWT_AUDIENCE", "authenticated")
    SUPABASE_JWT_LEEWAY: int = int(os.environ.get("SUPABASE_JWT_LEEWAY", "30"))
    SUPABASE_CHAT_MEDIA_BUCKET: str = os.environ.get("SUPABASE_CHAT_MEDIA_BUCKET", "chat-media").strip() or "chat-media"
    SUPABASE_SOCIAL_MEDIA_BUCKET: str = os.environ.get("SUPABASE_SOCIAL_MEDIA_BUCKET", "social-media").strip() or "social-media"
    MEDIA_MAX_UPLOAD_BYTES: int = int(os.environ.get("MEDIA_MAX_UPLOAD_BYTES", str(8 * 1024 * 1024)))
    GAME_SESSION_TTL_SECONDS: int = int(os.environ.get("GAME_SESSION_TTL_SECONDS", "3600"))

    OPENAI_API_KEY: str = os.environ.get("OPENAI_API_KEY", "")
    CASSIE_RATE_LIMIT: int = int(os.environ.get("CASSIE_RATE_LIMIT", "10"))
    CASSIE_DAILY_LIMIT: int = int(os.environ.get("CASSIE_DAILY_LIMIT", "100"))

    REDIS_URL: str = field(default_factory=lambda: os.environ.get("REDIS_URL", "").strip())
    LOG_LEVEL: str = os.environ.get("LOG_LEVEL", os.environ.get("DJANGO_LOG_LEVEL", "INFO"))

    SECURITY_HEADERS: dict[str, str] = field(
        default_factory=lambda: {
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "X-XSS-Protection": "1; mode=block",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
            "Content-Security-Policy": (
                "default-src 'self'; "
                "script-src 'self'; "
                "style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data: blob: https:; "
                "connect-src 'self' https://*.supabase.co wss://*.supabase.co; "
                "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
            ),
        }
    )

    def __post_init__(self) -> None:
        self.SECRET_KEY = _resolve_secret_key(self.DEBUG, self.TESTING)
        self.DATABASE_URL = _resolve_database_url()
        self.DB_SCHEMA = _resolve_db_schema()
        self.REQUIRE_ADMIN_MFA = _get_bool("REQUIRE_ADMIN_MFA", not self.DEBUG)
        self.ENABLE_PUBLIC_DOCS = _get_bool("ENABLE_PUBLIC_DOCS", self.DEBUG or self.TESTING)
        self.JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "").strip() or self.SECRET_KEY
        if self.ENVIRONMENT.strip().lower() == "production" and not self.TESTING:
            if self.DEBUG:
                raise ValueError("DEBUG must be False when ENVIRONMENT=production")
            if not self.REQUIRE_ADMIN_MFA:
                raise ValueError("REQUIRE_ADMIN_MFA must be True when ENVIRONMENT=production")
            if not self.REDIS_URL:
                raise ValueError("REDIS_URL must be configured when ENVIRONMENT=production")
            if len(self.JWT_SECRET_KEY) < 32 or self.JWT_SECRET_KEY == "dev-secret-key-change-me":
                raise ValueError("JWT_SECRET_KEY must be at least 32 characters in production")
        jwks = os.environ.get("SUPABASE_JWKS_URL", "").strip()
        if jwks:
            self.SUPABASE_JWKS_URL = jwks
        elif self.SUPABASE_URL:
            self.SUPABASE_JWKS_URL = self.SUPABASE_URL.rstrip("/") + "/auth/v1/.well-known/jwks.json"
        else:
            self.SUPABASE_JWKS_URL = ""


settings = Settings()
