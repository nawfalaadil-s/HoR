"""Server-side Administrator and Moderation API endpoints for House of Ravana."""

import json
import logging
import urllib.parse

from django.contrib.auth.models import Group, User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .auth import AuthorizationManager, InputSanitizer, JWTManager
from .models import SupabaseIdentity
from .supabase_client import (
    invalidate_supabase_security_cache,
    is_supabase_admin_configured,
    supabase_auth_admin,
    supabase_rest,
)
from .user_bridge import resolve_user_identifier

logger = logging.getLogger("cassie.security")

ALLOWED_ASSIGNABLE_ROLES = frozenset({"user", "moderator", "council", "admin"})


def _safe_payload(request) -> dict:
    try:
        data = json.loads(request.body.decode("utf-8", errors="ignore") or "{}")
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, ValueError):
        return {}


@require_http_methods(["GET"])
@AuthorizationManager.require_any_role("moderator", "admin", "superadmin")
@AuthorizationManager.require_admin_mfa
def admin_users(request):
    """List users with pagination and search (moderator/admin only)."""
    limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 25), min_val=1, max_val=100) or 25
    offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0
    search = InputSanitizer.sanitize_string(request.GET.get("search", ""), max_length=100)

    qs = User.objects.select_related("supabase_identity").prefetch_related("groups").order_by("-date_joined")
    if search:
        qs = qs.filter(Q(username__icontains=search) | Q(email__icontains=search))

    total = qs.count()
    users = []
    for u in qs[offset:offset + limit]:
        identity = getattr(u, "supabase_identity", None)
        meta = identity.metadata if identity and isinstance(identity.metadata, dict) else {}
        users.append({
            "id": u.id,
            "supabase_user_id": str(identity.supabase_user_id) if identity else None,
            "username": u.username,
            "email": u.email,
            "is_active": u.is_active,
            "is_banned": (not u.is_active) or bool(meta.get("is_banned", False)),
            "roles": sorted(set(u.groups.values_list("name", flat=True)) | ({"admin"} if u.is_staff else set()) | ({"superadmin"} if u.is_superuser else set())),
            "date_joined": u.date_joined.isoformat(),
        })

    return JsonResponse({"users": users, "count": len(users), "total": total, "limit": limit, "offset": offset})


@csrf_exempt
@require_http_methods(["POST"])
@AuthorizationManager.require_any_role("moderator", "admin", "superadmin")
@AuthorizationManager.require_admin_mfa
def admin_ban_user(request, user_id: str):
    """Ban a user across Django and Supabase, revoking active refresh tokens."""
    target = resolve_user_identifier(user_id)
    if not target:
        return JsonResponse({"error": "User not found"}, status=404)

    if target.pk == request.user.pk:
        return JsonResponse({"error": "Cannot ban yourself"}, status=400)

    body = _safe_payload(request)
    reason = InputSanitizer.sanitize_string(body.get("reason", ""), max_length=500)
    permanent = bool(body.get("permanent", False))
    if not reason:
        return JsonResponse({"error": "reason is required"}, status=400)

    if permanent and not AuthorizationManager.has_role(request.user, "admin", request):
        return JsonResponse({"error": "Only administrators can issue permanent bans"}, status=403)

    if AuthorizationManager.has_role(target, "admin") and not AuthorizationManager.has_role(request.user, "superadmin", request):
        return JsonResponse({"error": "Cannot ban an administrator"}, status=403)

    with transaction.atomic():
        target.is_active = False
        target.save(update_fields=["is_active"])
        JWTManager.revoke_user_tokens(target.pk)

        identity = SupabaseIdentity.objects.filter(user_id=target.pk).first()
        sb_uid = str(identity.supabase_user_id) if identity else None
        if identity:
            meta = dict(identity.metadata or {})
            meta["is_banned"] = True
            meta["ban_reason"] = reason
            meta["banned_permanent"] = permanent
            identity.metadata = meta
            identity.save(update_fields=["metadata", "updated_at"])

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": True, "ban_reason": reason})
            supabase_auth_admin("POST", f"users/{encoded}/logout", {})

    logger.warning(
        "User banned: target=%s by=%s permanent=%s reason=%s",
        target.pk,
        request.user.pk,
        permanent,
        reason,
    )
    return JsonResponse({"banned": True, "user_id": target.pk, "permanent": permanent})


@csrf_exempt
@require_http_methods(["POST"])
@AuthorizationManager.require_any_role("moderator", "admin", "superadmin")
@AuthorizationManager.require_admin_mfa
def admin_unban_user(request, user_id: str):
    """Unban a user across Django and Supabase."""
    target = resolve_user_identifier(user_id)
    if not target:
        return JsonResponse({"error": "User not found"}, status=404)

    with transaction.atomic():
        target.is_active = True
        target.save(update_fields=["is_active"])

        identity = SupabaseIdentity.objects.filter(user_id=target.pk).first()
        sb_uid = str(identity.supabase_user_id) if identity else None
        if identity:
            meta = dict(identity.metadata or {})
            meta["is_banned"] = False
            meta.pop("ban_reason", None)
            meta.pop("banned_permanent", None)
            identity.metadata = meta
            identity.save(update_fields=["metadata", "updated_at"])

    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", {"is_banned": False, "ban_reason": None})

    logger.info("User unbanned: target=%s by=%s", target.pk, request.user.pk)
    return JsonResponse({"banned": False, "user_id": target.pk})


@csrf_exempt
@require_http_methods(["POST"])
@AuthorizationManager.require_role("admin")
@AuthorizationManager.require_admin_mfa
def admin_update_role(request, user_id: str):
    """Assign or revoke explicit roles (admin only, MFA required)."""
    target = resolve_user_identifier(user_id)
    if not target:
        return JsonResponse({"error": "User not found"}, status=404)

    body = _safe_payload(request)
    role = body.get("role")
    action = body.get("action", "grant")
    if role not in ALLOWED_ASSIGNABLE_ROLES:
        return JsonResponse({"error": "Invalid role", "allowed_roles": sorted(ALLOWED_ASSIGNABLE_ROLES)}, status=400)
    if action not in ("grant", "revoke"):
        return JsonResponse({"error": "action must be 'grant' or 'revoke'"}, status=400)

    if target.pk == request.user.pk and role == "admin" and action == "revoke":
        return JsonResponse({"error": "Administrators cannot revoke their own admin role"}, status=400)

    group, _ = Group.objects.get_or_create(name=role)
    if action == "grant":
        target.groups.add(group)
    else:
        target.groups.remove(group)

    identity = SupabaseIdentity.objects.filter(user_id=target.pk).first()
    sb_uid = str(identity.supabase_user_id) if identity else None
    if sb_uid:
        invalidate_supabase_security_cache(sb_uid)
        if is_supabase_admin_configured() and role in ("admin", "moderator"):
            encoded = urllib.parse.quote(sb_uid, safe="")
            patch = {"is_admin": action == "grant"} if role == "admin" else {"is_moderator": action == "grant"}
            supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", patch)

    logger.warning(
        "Role updated: target=%s role=%s action=%s by=%s",
        target.pk,
        role,
        action,
        request.user.pk,
    )
    return JsonResponse({
        "user_id": target.pk,
        "roles": AuthorizationManager.get_user_roles(target),
    })


@require_http_methods(["GET"])
@AuthorizationManager.require_role("admin")
@AuthorizationManager.require_admin_mfa
def admin_audit_logs(request):
    """Return paginated moderation and role-change audit logs (admin only)."""
    limit = InputSanitizer.sanitize_integer(request.GET.get("limit", 50), min_val=1, max_val=100) or 50
    offset = InputSanitizer.sanitize_integer(request.GET.get("offset", 0), min_val=0, max_val=100000) or 0

    mod_logs = []
    role_logs = []
    if is_supabase_admin_configured():
        status, rows = supabase_rest(
            "GET",
            f"moderation_log?select=*&order=created_at.desc&limit={limit}&offset={offset}",
        )
        if status == 200 and isinstance(rows, list):
            mod_logs = rows

        r_status, r_rows = supabase_rest(
            "GET",
            f"admin_role_log?select=*&order=created_at.desc&limit={limit}&offset={offset}",
        )
        if r_status == 200 and isinstance(r_rows, list):
            role_logs = r_rows

    return JsonResponse({
        "moderation_logs": mod_logs,
        "role_logs": role_logs,
        "limit": limit,
        "offset": offset,
    })
