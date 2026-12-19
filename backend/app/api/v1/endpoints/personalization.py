# Developer: Nawfal Aadil S (Co-Founder)
"""Theme, color token, saved theme, and dashboard widget layout personalization endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.personalization_service import (
    get_or_create_personalization,
    reset_personalization,
    serialize_personalization,
    update_personalization,
)
from app.utils.helpers import parse_json_body

router = APIRouter(prefix="/personalization", tags=["Personalization"])


@router.get("/me")
def get_my_personalization(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Fetch user's persisted theme, custom colors, saved themes, and dashboard layout."""
    pref = get_or_create_personalization(db, user.id)
    return {"personalization": serialize_personalization(pref)}


@router.put("/me")
async def put_my_personalization(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Persist user's theme, 11-token color configuration, saved themes, and widget layout."""
    body = await parse_json_body(request)
    return {"personalization": update_personalization(db, user.id, body)}


@router.post("/reset")
async def reset_my_personalization(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Reset theme and/or dashboard layout back to House of Ravana defaults."""
    body = await parse_json_body(request)
    scope = str(body.get("scope", "all")).lower()
    if scope not in ("all", "theme", "layout"):
        scope = "all"
    return {"personalization": reset_personalization(db, user.id, scope=scope)}
