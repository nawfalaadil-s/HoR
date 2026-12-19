# Developer: Nawfal Aadil S (Co-Founder)
"""Server-side administrator & moderation endpoints (privacy-preserving, RBAC + MFA protected)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.security import InputSanitizer, get_current_user, require_admin_mfa, require_any_role, require_role
from app.db.session import get_db
from app.models.user import User
from app.services.admin_service import (
    ban_user,
    create_moderation_case,
    fetch_audit_logs,
    get_admin_overview,
    list_moderation_cases,
    list_users_paginated,
    submit_moderation_appeal,
    unban_user,
    update_moderation_case,
    update_user_role,
)
from app.utils.helpers import parse_json_body

router = APIRouter(prefix="/admin", tags=["Admin & Moderation"])


@router.get("/overview")
def admin_overview(
    _actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    """Real database overview metrics, platform health, and aggregated activity trends."""
    return get_admin_overview(db)


@router.get("/users")
def admin_users(
    request: Request,
    limit: int = 25,
    offset: int = 0,
    search: str = "",
    _actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 25
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    clean_search = InputSanitizer.sanitize_string(search, max_length=100)
    return list_users_paginated(db, clean_limit, clean_offset, clean_search)


@router.post("/users/{user_id}/ban")
@router.post("/users/{user_id}/suspend")
async def admin_ban_user(
    user_id: str,
    request: Request,
    actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    payload = getattr(request.state, "auth_payload", None)
    return ban_user(
        db,
        actor,
        payload,
        user_id,
        reason=str(body.get("reason", "")),
        permanent=bool(body.get("permanent", False)),
    )


@router.post("/users/{user_id}/unban")
@router.post("/users/{user_id}/reactivate")
def admin_unban_user(
    user_id: str,
    actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    return unban_user(db, actor, user_id)


@router.post("/users/{user_id}/role")
async def admin_update_role(
    user_id: str,
    request: Request,
    actor: User = Depends(require_role("admin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    payload = getattr(request.state, "auth_payload", None)
    return update_user_role(
        db,
        actor,
        user_id,
        role=str(body.get("role", "")),
        action=str(body.get("action", "grant")),
        actor_payload=payload,
    )


@router.get("/moderation")
def admin_list_moderation(
    status: str = "all",
    limit: int = 50,
    offset: int = 0,
    _actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    return list_moderation_cases(db, status_filter=status, limit=clean_limit, offset=clean_offset)


@router.post("/moderation", status_code=201)
async def submit_moderation_report(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allow any authenticated member to submit a privacy-preserving moderation report."""
    body = await parse_json_body(request)
    return {"case": create_moderation_case(db, user, body)}


@router.patch("/moderation/{case_id}")
async def admin_update_moderation(
    case_id: str,
    request: Request,
    actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    return {"case": update_moderation_case(db, actor, case_id, body)}


@router.post("/moderation/{case_id}/appeal")
async def appeal_moderation_case(
    case_id: str,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    body = await parse_json_body(request)
    return {"case": submit_moderation_appeal(db, user, case_id, str(body.get("appeal_text", "")))}


@router.get("/audit-logs")
def admin_audit_logs(
    limit: int = 50,
    offset: int = 0,
    _actor: User = Depends(require_any_role("moderator", "admin", "superadmin")),
    _mfa: User = Depends(require_admin_mfa),
    db: Session = Depends(get_db),
):
    clean_limit = InputSanitizer.sanitize_integer(limit, min_val=1, max_val=100) or 50
    clean_offset = InputSanitizer.sanitize_integer(offset, min_val=0, max_val=100_000) or 0
    return fetch_audit_logs(db, clean_limit, clean_offset)
