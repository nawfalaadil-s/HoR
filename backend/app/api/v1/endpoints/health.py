# Developer: Nawfal Aadil S (Co-Founder)
"""Health, readiness, and liveness probe endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.services.supabase_service import is_real_config_value, is_supabase_admin_configured

try:
    import redis as _redis_pkg
except ImportError:  # pragma: no cover
    _redis_pkg = None

router = APIRouter(tags=["Health"])
logger = logging.getLogger("cassie.health")


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    health_status = {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "components": {},
    }

    try:
        db.execute(text("SELECT 1"))
        health_status["components"]["database"] = {
            "status": "healthy",
            "message": "Database connection successful",
        }
    except Exception as exc:
        logger.error("Database health check failed: %s", exc)
        health_status["components"]["database"] = {
            "status": "unhealthy",
            "message": "Database connection failed",
        }
        health_status["status"] = "degraded"

    if _redis_pkg is not None:
        try:
            if settings.REDIS_URL:
                client = _redis_pkg.from_url(settings.REDIS_URL)
                client.ping()
                health_status["components"]["redis"] = {
                    "status": "healthy",
                    "message": "Redis connection successful",
                }
            else:
                health_status["components"]["redis"] = {
                    "status": "not_configured",
                    "message": "Redis URL not configured",
                }
        except Exception as exc:
            logger.error("Redis health check failed: %s", exc)
            health_status["components"]["redis"] = {
                "status": "unhealthy",
                "message": "Redis connection failed",
            }
            health_status["status"] = "degraded"
    else:
        health_status["components"]["redis"] = {
            "status": "not_installed",
            "message": "Redis package not installed",
        }

    health_status["components"]["openai"] = (
        {"status": "configured", "message": "OpenAI API key configured"}
        if is_real_config_value(settings.OPENAI_API_KEY)
        else {"status": "not_configured", "message": "OpenAI API key not configured (optional)"}
    )
    health_status["components"]["supabase"] = (
        {"status": "configured", "message": "Supabase URL and service_role key configured"}
        if is_supabase_admin_configured()
        else (
            {
                "status": "partial",
                "message": "Supabase URL configured; service_role admin key missing or placeholder (optional)",
            }
            if is_real_config_value(settings.SUPABASE_URL)
            else {"status": "not_configured", "message": "Supabase not configured (optional)"}
        )
    )

    status_code = 503 if health_status["status"] == "degraded" else 200
    return JSONResponse(content=health_status, status_code=status_code)


@router.get("/health/ready")
def readiness_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return JSONResponse(content={"status": "ready"}, status_code=200)
    except Exception as exc:
        logger.error("Readiness check failed: %s", exc)
        return JSONResponse(content={"status": "not_ready", "error": "Database unavailable"}, status_code=503)


@router.get("/health/alive")
def liveness_check():
    return JSONResponse(content={"status": "alive"}, status_code=200)
