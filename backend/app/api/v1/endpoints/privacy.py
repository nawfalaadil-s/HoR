# Developer: Nawfal Aadil S (Co-Founder)
"""Privacy preferences, data export, and verified account deletion endpoints."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.security import JWTManager, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.privacy_service import (
    build_user_export,
    delete_user_account,
    read_privacy_preferences,
    update_privacy_preferences,
)
from app.utils.helpers import parse_json_body

router = APIRouter(tags=["Privacy & Account"])


@router.get("/privacy/preferences")
def get_privacy_preferences(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    return {"preferences": read_privacy_preferences(db, current_user, payload)}


@router.patch("/privacy/preferences")
async def patch_privacy_preferences(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    body = await parse_json_body(request)
    return {"preferences": update_privacy_preferences(db, current_user, payload, body)}


@router.get("/account/export")
def export_account_data(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    export_payload, filename = build_user_export(db, current_user, payload)
    return JSONResponse(
        content=json.loads(json.dumps(export_payload, indent=2)),
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/account")
@router.delete("/account/delete")
@router.post("/account/delete")
async def remove_account(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payload = getattr(request.state, "auth_payload", None)
    body = await parse_json_body(request)
    result = delete_user_account(
        db,
        current_user,
        payload,
        confirm_text=str(body.get("confirm_text") or ""),
        password=str(body.get("password") or ""),
    )
    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        JWTManager.revoke_access_token(auth_header[7:].strip())
    response = JSONResponse(result)
    response.delete_cookie("refresh_token")
    response.delete_cookie("hor_csrftoken")
    return response
