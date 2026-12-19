# Developer: Nawfal Aadil S (Co-Founder)
"""Privacy-preserving administrator, moderation queue, analytics, and audit logging service."""

from __future__ import annotations

import logging
import urllib.parse
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session, joinedload

from app.core.cache import cache
from app.core.security import AuthorizationManager, InputSanitizer, JWTManager
from app.models.kingdom import Guild
from app.models.legacy import LegacyProject
from app.models.memory import Contribution, DailyReflection, UsageSession
from app.models.personalization import AdminAuditLog, AnonymousIdentity, ModerationCase
from app.models.user import Group, SupabaseIdentity, User
from app.services.identity_service import get_or_create_anonymous_identity
from app.services.supabase_service import (
    invalidate_supabase_security_cache,
    is_supabase_admin_configured,
    resolve_user_identifier,
    supabase_auth_admin,
    supabase_rest,
)

logger = logging.getLogger("cassie.security")

ALLOWED_ASSIGNABLE_ROLES = frozenset({"user", "moderator", "council", "admin"})


def _record_audit_log(
    db: Session,
    actor: User,
    action: str,
    target_type: str,
    target_id: str,
    details: dict[str, Any] | None = None,
) -> AdminAuditLog:
    actor_identity = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.user_id == actor.id))
    entry = AdminAuditLog(
        actor_user_id=actor.id,
        actor_public_id=actor_identity.public_id if actor_identity else None,
        action=action,
        target_type=target_type,
        target_id=str(target_id),
        details=details or {},
    )
    db.add(entry)
    return entry


def _resolve_user_by_any(db: Session, identifier: str) -> Optional[User]:
    """Resolve user by public_id, username, Supabase UUID, or internal ID."""
    clean = InputSanitizer.sanitize_string(str(identifier), max_length=128)
    if clean.startswith("hor_"):
        ident = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.public_id == clean))
        if ident is not None:
            return db.get(User, ident.user_id)
    resolved = resolve_user_identifier(db, clean)
    if resolved is not None:
        return resolved
    return db.scalar(select(User).where(func.lower(User.username) == clean.casefold()))


def get_admin_overview(db: Session) -> dict[str, Any]:
    """Compute real database metrics and aggregated 7-day trends (zero fabricated metrics, zero PII)."""
    now = datetime.now(timezone.utc)
    day_ago = now - timedelta(days=1)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    total_accounts = int(db.scalar(select(func.count(User.id))) or 0)
    active_accounts = int(db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0)
    suspended_accounts = int(db.scalar(select(func.count(User.id)).where(User.is_active.is_(False))) or 0)

    new_24h = int(db.scalar(select(func.count(User.id)).where(User.date_joined >= day_ago)) or 0)
    new_7d = int(db.scalar(select(func.count(User.id)).where(User.date_joined >= week_ago)) or 0)
    new_30d = int(db.scalar(select(func.count(User.id)).where(User.date_joined >= month_ago)) or 0)

    dau = int(db.scalar(select(func.count(User.id)).where(User.last_login >= day_ago)) or 0)
    wau = int(db.scalar(select(func.count(User.id)).where(User.last_login >= week_ago)) or 0)
    mau = int(db.scalar(select(func.count(User.id)).where(User.last_login >= month_ago)) or 0)

    total_communities = int(db.scalar(select(func.count(Guild.id))) or 0)
    total_published_legacy = int(db.scalar(select(func.count(LegacyProject.id))) or 0)
    total_contributions = int(db.scalar(select(func.count(Contribution.id))) or 0)
    total_reflections = int(db.scalar(select(func.count(DailyReflection.id))) or 0)

    total_reports = int(db.scalar(select(func.count(ModerationCase.id))) or 0)
    pending_moderation = int(
        db.scalar(
            select(func.count(ModerationCase.id)).where(
                ModerationCase.status.in_(["pending", "reviewing", "appealed"])
            )
        )
        or 0
    )

    supabase_posts_count = 0
    supabase_reports_count = 0
    supabase_pending_reports = 0
    if is_supabase_admin_configured():
        sc_p, p_rows = supabase_rest("GET", "posts?select=id&is_removed=eq.false&limit=1000")
        if sc_p == 200 and isinstance(p_rows, list):
            supabase_posts_count = len(p_rows)
        sc_r, r_rows = supabase_rest("GET", "reports?select=id,status&limit=1000")
        if sc_r == 200 and isinstance(r_rows, list):
            supabase_reports_count = len(r_rows)
            supabase_pending_reports = sum(1 for r in r_rows if r.get("status") in ("pending", "reviewing"))

    # Aggregated 7-day trend buckets from actual DB timestamps
    users_week = db.scalars(select(User.date_joined, User.last_login).where(User.date_joined >= week_ago)).all()
    sessions_week = db.scalars(select(UsageSession.started_at).where(UsageSession.started_at >= week_ago)).all()
    projects_week = db.scalars(select(LegacyProject.created_at).where(LegacyProject.created_at >= week_ago)).all()

    reg_rows = db.scalars(select(User).where(User.date_joined >= week_ago)).all()
    active_rows = db.scalars(select(User).where(User.last_login >= week_ago)).all()

    trends = []
    for offset_days in range(6, -1, -1):
        day_start = (now - timedelta(days=offset_days)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        label = day_start.strftime("%b %d")

        def _in_day(dt: Optional[datetime]) -> bool:
            if dt is None:
                return False
            aware = dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
            return day_start <= aware < day_end

        trends.append({
            "date": label,
            "registrations": sum(1 for u in reg_rows if _in_day(u.date_joined)),
            "active_users": sum(1 for u in active_rows if _in_day(u.last_login)),
            "sessions": sum(1 for dt in sessions_week if _in_day(dt)),
            "creations": sum(1 for dt in projects_week if _in_day(dt)),
        })

    # Real platform & database health probe
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False

    cache_health = "redis" if getattr(cache, "_client", None) is not None else "in_memory"
    recent_error_events = int(
        db.scalar(
            select(func.count(AdminAuditLog.id)).where(
                AdminAuditLog.action.ilike("%error%"),
                AdminAuditLog.created_at >= day_ago,
            )
        )
        or 0
    )

    return {
        "metrics": {
            "total_accounts": total_accounts,
            "active_accounts": active_accounts,
            "suspended_accounts": suspended_accounts,
            "new_registrations_24h": new_24h,
            "new_registrations_7d": new_7d,
            "new_registrations_30d": new_30d,
            "dau": dau,
            "wau": wau,
            "mau": mau,
            "total_communities": total_communities,
            "total_published_posts": total_published_legacy + supabase_posts_count,
            "total_contributions": total_contributions,
            "total_reflections": total_reflections,
            "reported_content": total_reports + supabase_reports_count,
            "pending_moderation_cases": pending_moderation + supabase_pending_reports,
        },
        "health": {
            "api_status": "healthy",
            "database_status": "healthy" if db_ok else "degraded",
            "cache_backend": cache_health,
            "background_tasks_status": "on_demand",
            "system_errors_24h": recent_error_events,
        },
        "trends": trends,
        "feature_usage": {
            "legacy_projects": total_published_legacy,
            "contributions": total_contributions,
            "reflections": total_reflections,
            "communities": total_communities,
        },
    }


def list_users_paginated(db: Session, limit: int, offset: int, search: str = "") -> dict[str, Any]:
    """List users in a privacy-preserving way: public_id, username, status, roles, activity counts (NO email/PII)."""
    stmt = (
        select(User)
        .options(joinedload(User.supabase_identity), joinedload(User.groups))
        .order_by(User.date_joined.desc())
    )
    if search:
        pattern = f"%{search}%"
        matching_ids = select(AnonymousIdentity.user_id).where(AnonymousIdentity.public_id.ilike(pattern))
        stmt = stmt.where(or_(User.username.ilike(pattern), User.id.in_(matching_ids)))

    count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
    total = int(db.scalar(count_stmt) or 0)
    rows = db.scalars(stmt.offset(offset).limit(limit)).unique().all()

    users = []
    for u in rows:
        identity = u.supabase_identity
        anon_ident = get_or_create_anonymous_identity(db, u)
        meta = identity.meta if identity and isinstance(identity.meta, dict) else {}
        roles = sorted(
            {g.name for g in u.groups}
            | ({"admin"} if u.is_staff else set())
            | ({"superadmin"} if u.is_superuser else set())
        )
        contrib_cnt = int(db.scalar(select(func.count(Contribution.id)).where(Contribution.user_id == u.id)) or 0)
        legacy_cnt = int(db.scalar(select(func.count(LegacyProject.id)).where(LegacyProject.creator_id == u.id)) or 0)
        mod_history_cnt = int(
            db.scalar(select(func.count(ModerationCase.id)).where(ModerationCase.reported_user_id == u.id)) or 0
        )

        users.append({
            "public_id": anon_ident.public_id,
            "username": u.username,
            "legacy_title": anon_ident.legacy_title,
            "is_active": u.is_active,
            "is_banned": (not u.is_active) or bool(meta.get("is_banned", False)),
            "ban_reason": meta.get("ban_reason"),
            "roles": roles,
            "date_joined": u.date_joined.isoformat() if u.date_joined else None,
            "last_login": u.last_login.isoformat() if u.last_login else None,
            "activity_summary": {
                "contributions": contrib_cnt,
                "legacy_projects": legacy_cnt,
                "moderation_reports": mod_history_cnt,
            },
        })

    return {"users": users, "count": len(users), "total": total, "limit": limit, "offset": offset}


def ban_user(db: Session, actor: User, actor_payload: dict | None, user_id: str, reason: str, permanent: bool) -> dict[str, Any]:
    target = _resolve_user_by_any(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == actor.id:
        raise HTTPException(status_code=400, detail="Cannot suspend or ban yourself")

    clean_reason = InputSanitizer.sanitize_string(reason, max_length=500)
    if not clean_reason:
        raise HTTPException(status_code=400, detail="reason is required")

    if permanent and not AuthorizationManager.has_role(db, actor, "admin", actor_payload):
        raise HTTPException(status_code=403, detail="Only administrators can issue permanent bans")

    if AuthorizationManager.has_role(db, target, "admin") and not AuthorizationManager.has_role(db, actor, "superadmin", actor_payload):
        raise HTTPException(status_code=403, detail="Cannot suspend or ban an administrator")

    target.is_active = False
    JWTManager.revoke_user_tokens(target.id)

    target_anon = get_or_create_anonymous_identity(db, target)
    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == target.id))
    sb_uid = str(identity.supabase_user_id) if identity else None
    if identity is not None:
        meta = dict(identity.meta or {})
        meta["is_banned"] = True
        meta["ban_reason"] = clean_reason
        meta["banned_permanent"] = permanent
        identity.meta = meta

    _record_audit_log(
        db,
        actor,
        action="user_suspended" if not permanent else "user_banned_permanent",
        target_type="user",
        target_id=target_anon.public_id,
        details={"username": target.username, "permanent": permanent, "reason": clean_reason},
    )
    db.commit()

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": True, "ban_reason": clean_reason})
            supabase_auth_admin("POST", f"users/{encoded}/logout", {})

    logger.warning("User suspended: target=%s by=%s permanent=%s", target_anon.public_id, actor.id, permanent)
    return {"banned": True, "public_id": target_anon.public_id, "user_id": target.id, "permanent": permanent}


def unban_user(db: Session, actor: User, user_id: str) -> dict[str, Any]:
    target = _resolve_user_by_any(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")

    target.is_active = True
    target_anon = get_or_create_anonymous_identity(db, target)
    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == target.id))
    sb_uid = str(identity.supabase_user_id) if identity else None
    if identity is not None:
        meta = dict(identity.meta or {})
        meta["is_banned"] = False
        meta.pop("ban_reason", None)
        meta.pop("banned_permanent", None)
        identity.meta = meta

    _record_audit_log(
        db,
        actor,
        action="user_reactivated",
        target_type="user",
        target_id=target_anon.public_id,
        details={"username": target.username},
    )
    db.commit()

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": False, "ban_reason": None})

    logger.info("User reactivated: target=%s by=%s", target_anon.public_id, actor.id)
    return {"banned": False, "public_id": target_anon.public_id, "user_id": target.id}


def update_user_role(
    db: Session, actor: User, user_id: str, role: str, action: str, actor_payload: dict | None = None
) -> dict[str, Any]:
    target = _resolve_user_by_any(db, user_id)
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
    if role == "admin" and not AuthorizationManager.has_role(db, actor, "superadmin", actor_payload):
        # Allow superadmin, or staff/superuser acting in non-privilege-escalation context
        if not actor.is_superuser:
            raise HTTPException(status_code=403, detail="Only superadmins can grant or revoke the admin role")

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

    target_anon = get_or_create_anonymous_identity(db, target)
    _record_audit_log(
        db,
        actor,
        action=f"role_{action}",
        target_type="user",
        target_id=target_anon.public_id,
        details={"username": target.username, "role": role, "action": action},
    )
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

    logger.warning("Role updated: target=%s role=%s action=%s by=%s", target_anon.public_id, role, action, actor.id)
    return {
        "public_id": target_anon.public_id,
        "user_id": target.id,
        "roles": AuthorizationManager.get_user_roles(db, target),
    }


def serialize_moderation_case(db: Session, case: ModerationCase) -> dict[str, Any]:
    reported_pub = None
    reported_username = None
    if case.reported_user_id:
        u = db.get(User, case.reported_user_id)
        if u:
            reported_username = u.username
            ident = db.scalar(select(AnonymousIdentity).where(AnonymousIdentity.user_id == u.id))
            reported_pub = ident.public_id if ident else None
    return {
        "id": str(case.id),
        "target_type": case.target_type,
        "target_id": case.target_id,
        "reported_public_id": reported_pub,
        "reported_username": reported_username,
        "reason": case.reason,
        "details": case.details,
        "status": case.status,
        "moderator_notes": case.moderator_notes,
        "action_taken": case.action_taken,
        "appeal_text": case.appeal_text,
        "appeal_status": case.appeal_status,
        "action_history": case.action_history or [],
        "created_at": case.created_at.isoformat() if case.created_at else None,
        "updated_at": case.updated_at.isoformat() if case.updated_at else None,
    }


def create_moderation_case(db: Session, reporter: User, payload: dict[str, Any]) -> dict[str, Any]:
    target_type = str(payload.get("target_type", "post")).strip().lower()
    if target_type not in ModerationCase.TARGET_TYPES:
        raise HTTPException(status_code=400, detail=f"target_type must be one of: {', '.join(ModerationCase.TARGET_TYPES)}")
    target_id = InputSanitizer.sanitize_string(str(payload.get("target_id", "")), max_length=128)
    reason = InputSanitizer.sanitize_string(str(payload.get("reason", "")), max_length=160)
    details = InputSanitizer.sanitize_string(str(payload.get("details", "")), max_length=1000)
    if not target_id or not reason:
        raise HTTPException(status_code=400, detail="target_id and reason are required")

    reported_user_id: Optional[int] = None
    if payload.get("reported_user_identifier"):
        ru = _resolve_user_by_any(db, str(payload["reported_user_identifier"]))
        if ru:
            reported_user_id = ru.id

    now_iso = datetime.now(timezone.utc).isoformat()
    case = ModerationCase(
        target_type=target_type,
        target_id=target_id,
        reported_user_id=reported_user_id,
        reporter_user_id=reporter.id,
        reason=reason,
        details=details,
        status="pending",
        appeal_status="none",
        action_history=[{"event": "submitted", "at": now_iso, "reason": reason}],
    )
    db.add(case)
    db.commit()
    db.refresh(case)
    return serialize_moderation_case(db, case)


def list_moderation_cases(db: Session, status_filter: str = "all", limit: int = 50, offset: int = 0) -> dict[str, Any]:
    stmt = select(ModerationCase).order_by(ModerationCase.created_at.desc())
    if status_filter and status_filter != "all":
        stmt = stmt.where(ModerationCase.status == status_filter)
    total = int(db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0)
    rows = db.scalars(stmt.offset(offset).limit(limit)).all()
    return {
        "cases": [serialize_moderation_case(db, c) for c in rows],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


def update_moderation_case(db: Session, actor: User, case_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    import uuid as _uuid

    try:
        uid = _uuid.UUID(case_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid case ID") from exc

    case = db.get(ModerationCase, uid)
    if case is None:
        raise HTTPException(status_code=404, detail="Moderation case not found")

    new_status = str(payload.get("status", case.status)).strip().lower()
    if new_status not in ModerationCase.STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {', '.join(ModerationCase.STATUSES)}")

    notes = InputSanitizer.sanitize_string(str(payload.get("moderator_notes", case.moderator_notes)), max_length=1000)
    action_taken = InputSanitizer.sanitize_string(str(payload.get("action_taken", case.action_taken or "")), max_length=80) or None

    actor_ident = get_or_create_anonymous_identity(db, actor)
    history = list(case.action_history or [])
    history.append({
        "event": f"status:{new_status}",
        "actor_public_id": actor_ident.public_id,
        "action_taken": action_taken,
        "notes": notes,
        "at": datetime.now(timezone.utc).isoformat(),
    })

    case.status = new_status
    case.moderator_notes = notes
    case.action_taken = action_taken
    case.reviewed_by_id = actor.id
    case.action_history = history

    if "appeal_status" in payload and payload["appeal_status"] in ("accepted", "rejected", "pending", "none"):
        case.appeal_status = payload["appeal_status"]

    _record_audit_log(
        db,
        actor,
        action=f"moderation_{new_status}",
        target_type=case.target_type,
        target_id=str(case.id),
        details={"action_taken": action_taken, "appeal_status": case.appeal_status},
    )
    db.commit()
    db.refresh(case)
    return serialize_moderation_case(db, case)


def submit_moderation_appeal(db: Session, user: User, case_id: str, appeal_text: str) -> dict[str, Any]:
    import uuid as _uuid

    try:
        uid = _uuid.UUID(case_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid case ID") from exc

    case = db.get(ModerationCase, uid)
    if case is None:
        raise HTTPException(status_code=404, detail="Moderation case not found")
    if case.reported_user_id != user.id:
        raise HTTPException(status_code=403, detail="Only the affected user can appeal this case")

    clean_appeal = InputSanitizer.sanitize_string(appeal_text, max_length=1000)
    if not clean_appeal:
        raise HTTPException(status_code=400, detail="Appeal text is required")

    history = list(case.action_history or [])
    history.append({"event": "appeal_submitted", "at": datetime.now(timezone.utc).isoformat()})
    case.appeal_text = clean_appeal
    case.appeal_status = "pending"
    case.status = "appealed"
    case.action_history = history
    db.commit()
    db.refresh(case)
    return serialize_moderation_case(db, case)


def fetch_audit_logs(db: Session, limit: int, offset: int) -> dict[str, Any]:
    local_rows = db.scalars(
        select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc()).offset(offset).limit(limit)
    ).all()
    admin_logs = [
        {
            "id": str(row.id),
            "actor_public_id": row.actor_public_id,
            "action": row.action,
            "target_type": row.target_type,
            "target_id": row.target_id,
            "details": row.details,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in local_rows
    ]

    mod_logs: list[Any] = []
    role_logs: list[Any] = []
    if is_supabase_admin_configured():
        status_code, rows = supabase_rest("GET", f"moderation_log?select=*&order=created_at.desc&limit={limit}&offset={offset}")
        if status_code == 200 and isinstance(rows, list):
            mod_logs = rows
        r_status, r_rows = supabase_rest("GET", f"admin_role_log?select=*&order=created_at.desc&limit={limit}&offset={offset}")
        if r_status == 200 and isinstance(r_rows, list):
            role_logs = r_rows
    return {
        "admin_logs": admin_logs,
        "moderation_logs": mod_logs,
        "role_logs": role_logs,
        "limit": limit,
        "offset": offset,
    }
