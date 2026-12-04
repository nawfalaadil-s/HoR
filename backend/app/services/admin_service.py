"""Server-side administrator and moderation service."""

from __future__ import annotations

import logging
import urllib.parse
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import AuthorizationManager, InputSanitizer, JWTManager
from app.models.user import Group, SupabaseIdentity, User
from app.services.supabase_service import (
    invalidate_supabase_security_cache,
    is_supabase_admin_configured,
    resolve_user_identifier,
    supabase_auth_admin,
    supabase_rest,
)

logger = logging.getLogger("cassie.security")

ALLOWED_ASSIGNABLE_ROLES = frozenset({"user", "moderator", "council", "admin"})


def list_users_paginated(db: Session, limit: int, offset: int, search: str = "") -> dict[str, Any]:
    stmt = select(User).options(joinedload(User.supabase_identity), joinedload(User.groups)).order_by(User.date_joined.desc())
    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(or_(User.username.ilike(pattern), User.email.ilike(pattern)))

    count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
    total = int(db.scalar(count_stmt) or 0)
    rows = db.scalars(stmt.offset(offset).limit(limit)).unique().all()

    users = []
    for u in rows:
        identity = u.supabase_identity
        meta = identity.meta if identity and isinstance(identity.meta, dict) else {}
        roles = sorted(
            {g.name for g in u.groups}
            | ({"admin"} if u.is_staff else set())
            | ({"superadmin"} if u.is_superuser else set())
        )
        users.append({
            "id": u.id,
            "supabase_user_id": str(identity.supabase_user_id) if identity else None,
            "username": u.username,
            "email": u.email,
            "is_active": u.is_active,
            "is_banned": (not u.is_active) or bool(meta.get("is_banned", False)),
            "roles": roles,
            "date_joined": u.date_joined.isoformat() if u.date_joined else None,
        })

    return {"users": users, "count": len(users), "total": total, "limit": limit, "offset": offset}


def ban_user(db: Session, actor: User, actor_payload: dict | None, user_id: str, reason: str, permanent: bool) -> dict[str, Any]:
    target = resolve_user_identifier(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == actor.id:
        raise HTTPException(status_code=400, detail="Cannot ban yourself")

    clean_reason = InputSanitizer.sanitize_string(reason, max_length=500)
    if not clean_reason:
        raise HTTPException(status_code=400, detail="reason is required")

    if permanent and not AuthorizationManager.has_role(db, actor, "admin", actor_payload):
        raise HTTPException(status_code=403, detail="Only administrators can issue permanent bans")

    if AuthorizationManager.has_role(db, target, "admin") and not AuthorizationManager.has_role(db, actor, "superadmin", actor_payload):
        raise HTTPException(status_code=403, detail="Cannot ban an administrator")

    target.is_active = False
    JWTManager.revoke_user_tokens(target.id)

    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == target.id))
    sb_uid = str(identity.supabase_user_id) if identity else None
    if identity is not None:
        meta = dict(identity.meta or {})
        meta["is_banned"] = True
        meta["ban_reason"] = clean_reason
        meta["banned_permanent"] = permanent
        identity.meta = meta

    db.commit()

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": True, "ban_reason": clean_reason})
            supabase_auth_admin("POST", f"users/{encoded}/logout", {})

    logger.warning("User banned: target=%s by=%s permanent=%s reason=%s", target.id, actor.id, permanent, clean_reason)
    return {"banned": True, "user_id": target.id, "permanent": permanent}


def unban_user(db: Session, actor: User, user_id: str) -> dict[str, Any]:
    target = resolve_user_identifier(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")

    target.is_active = True
    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == target.id))
    sb_uid = str(identity.supabase_user_id) if identity else None
    if identity is not None:
        meta = dict(identity.meta or {})
        meta["is_banned"] = False
        meta.pop("ban_reason", None)
        meta.pop("banned_permanent", None)
        identity.meta = meta

    db.commit()

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": False, "ban_reason": None})

    logger.info("User unbanned: target=%s by=%s", target.id, actor.id)
    return {"banned": False, "user_id": target.id}


def update_user_role(db: Session, actor: User, user_id: str, role: str, action: str) -> dict[str, Any]:
    target = resolve_user_identifier(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if role not in ALLOWED_ASSIGNABLE_ROLES:
        raise HTTPException(
            status_code=400,
            detail={"error": "Invalid role", "allowed_roles": sorted(ALLOWED_ASSIGNABLE_ROLES)},
        )
    if action not in ("grant", "revoke"):
        raise HTTPException(status_code=400, detail="action must be 'grant' or 'revoke'")
    if target.id == actor.id and role == "admin" and action == "revoke":
        raise HTTPException(status_code=400, detail="Administrators cannot revoke their own admin role")

    group = db.scalar(select(Group).where(Group.name == role))
    if group is None:
        group = Group(name=role)
        db.add(group)
        db.flush()

    if action == "grant":
        if group not in target.groups:
            target.groups.append(group)
    else:
        if group in target.groups:
            target.groups.remove(group)
    db.commit()
    db.refresh(target)

    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == target.id))
    sb_uid = str(identity.supabase_user_id) if identity else None
    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured() and role in ("admin", "moderator"):
            encoded = urllib.parse.quote(sb_uid, safe="")
            patch = {"is_admin": action == "grant"} if role == "admin" else {"is_moderator": action == "grant"}
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", patch)

    logger.warning("Role updated: target=%s role=%s action=%s by=%s", target.id, role, action, actor.id)
    return {"user_id": target.id, "roles": AuthorizationManager.get_user_roles(db, target)}


def fetch_audit_logs(limit: int, offset: int) -> dict[str, Any]:
    mod_logs: list[Any] = []
    role_logs: list[Any] = []
    if is_supabase_admin_configured():
        status_code, rows = supabase_rest("GET", f"moderation_log?select=*&order=created_at.desc&limit={limit}&offset={offset}")
        if status_code == 200 and isinstance(rows, list):
            mod_logs = rows
        r_status, r_rows = supabase_rest("GET", f"admin_role_log?select=*&order=created_at.desc&limit={limit}&offset={offset}")
        if r_status == 200 and isinstance(r_rows, list):
            role_logs = r_rows
    return {"moderation_logs": mod_logs, "role_logs": role_logs, "limit": limit, "offset": offset}
