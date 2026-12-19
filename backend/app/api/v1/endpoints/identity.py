# Developer: Nawfal Aadil S (Co-Founder)
"""Anonymous identity, username availability/generation, and procedural avatar endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.cache import cache_rate_limit
from app.core.config import settings
from app.core.security import get_client_ip, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.identity_service import (
    check_username_availability,
    generate_unique_usernames,
    get_or_create_anonymous_identity,
    get_public_identity_by_public_id,
    serialize_identity,
    update_anonymous_identity,
)
from app.utils.helpers import parse_json_body

router = APIRouter(prefix="/identity", tags=["Anonymous Identity"])


@router.get("/generate-username")
def generate_usernames_endpoint(request: Request, count: int = 5, db: Session = Depends(get_db)):
    """Generate unique dynamic anonymous usernames."""
    if not settings.TESTING:
        client_ip = get_client_ip(request)
        if cache_rate_limit(f"rl:gen_uname:{client_ip}", 30, 60):
            return JSONResponse({"error": "Rate limit exceeded"}, status_code=429)
    suggestions = generate_unique_usernames(db, count=count)
    return {"suggestions": suggestions}


@router.get("/check-username")
def check_username_endpoint(request: Request, username: str = "", db: Session = Depends(get_db)):
    """Validate username format and check uniqueness without exposing account PII."""
    if not settings.TESTING:
        client_ip = get_client_ip(request)
        if cache_rate_limit(f"rl:chk_uname:{client_ip}", 60, 60):
            return JSONResponse({"error": "Rate limit exceeded"}, status_code=429)
    return check_username_availability(db, username)


@router.get("/me")
def get_my_identity(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return current user's isolated public anonymous identity."""
    identity = get_or_create_anonymous_identity(db, user)
    return {"identity": serialize_identity(identity, user)}


@router.patch("/me")
async def patch_my_identity(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update anonymous username, procedural avatar style/seed/config, legacy title, or bio."""
    body = await parse_json_body(request)
    updated = update_anonymous_identity(db, user, body)
    return {"identity": updated}


@router.get("/public/{public_id}")
def get_public_identity(public_id: str, db: Session = Depends(get_db)):
    """Fetch public anonymous identity by public_id (never exposes email or internal user ID)."""
    return {"identity": get_public_identity_by_public_id(db, public_id)}
