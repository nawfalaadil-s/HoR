# Developer: Nawfal Aadil S (Co-Founder)
"""FastAPI application entry point for House of Ravana backend."""

from __future__ import annotations

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api.v1.endpoints import health as health_endpoints
from app.api.v1.router import api_v1_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.db.session import SessionLocal
from app.middleware.security import SecurityPipelineMiddleware
from app.repositories.seed_catalog import ensure_default_catalog

configure_logging()
logger = logging.getLogger("cassie")


@asynccontextmanager
async def _lifespan(_app: FastAPI):
    if not settings.TESTING:
        try:
            with SessionLocal() as db:
                ensure_default_catalog(db)
        except Exception as exc:  # pragma: no cover
            logger.warning("Starter catalog check skipped during startup: %s", exc)
    yield


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "House of Ravana & Cassie Living World REST API "
            "(PostgreSQL + SQLAlchemy + Alembic + Supabase Hybrid Auth)"
        ),
        lifespan=_lifespan,
        docs_url="/docs" if settings.ENABLE_PUBLIC_DOCS else None,
        redoc_url="/redoc" if settings.ENABLE_PUBLIC_DOCS else None,
        openapi_url="/openapi.json" if settings.ENABLE_PUBLIC_DOCS else None,
    )

    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(SecurityPipelineMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ALLOWED_ORIGINS,
        allow_origin_regex=settings.CORS_ALLOW_ORIGIN_REGEX or None,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=[
            "accept",
            "accept-encoding",
            "authorization",
            "content-type",
            "dnt",
            "origin",
            "user-agent",
            "x-csrftoken",
            "x-requested-with",
        ],
    )

    register_exception_handlers(app)

    # Root health probes + versioned API (/api/v1) + backward-compatible (/api/cassie)
    app.include_router(health_endpoints.router)
    app.include_router(api_v1_router, prefix="/api/v1")
    app.include_router(api_v1_router, prefix="/api/cassie")

    logger.info("%s v%s initialized", settings.APP_NAME, settings.APP_VERSION)
    return app


app = create_app()
