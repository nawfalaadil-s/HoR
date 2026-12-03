"""Privacy preferences, cross-store data export, and verified account deletion views."""

import json
import logging
import urllib.parse
from datetime import date, datetime
from typing import Any
from uuid import UUID

from django.contrib.auth import logout
from django.db import transaction
from django.forms.models import model_to_dict
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .auth import InputSanitizer, JWTManager, authenticate_api
from .models import (
    AccessibilityPreference,
    Anniversary,
    BehaviorReward,
    BreakReminder,
    BurnoutIndicator,
    CompanionMatch,
    Contribution,
    ContributionMetric,
    DailyReflection,
    GhostModePreference,
    GhostModeSession,
    Guild,
    GuildMembership,
    HappinessJourney,
    HappinessMetric,
    LanguagePreference,
    LegacyBook,
    LegacyPassing,
    LegacyProject,
    LivingMemory,
    LonelinessSignal,
    MeaningfulConversation,
    MemberLegacy,
    MentorshipRelationship,
    Milestone,
    MoodCheck,
    OnboardingJourney,
    OverwhelmSignal,
    RealWorldImpact,
    Relationship,
    RitualParticipation,
    SupabaseIdentity,
    SupportInteraction,
    UsageSession,
    UserDiscovery,
    UserPrivacyPreference,
    UserQuest,
    UserSkill,
    WellbeingCheck,
    WisdomTeaching,
)
from .supabase_client import (
    invalidate_supabase_security_cache,
    is_supabase_admin_configured,
    supabase_auth_admin,
    supabase_rest,
)

security_logger = logging.getLogger("cassie.security")

ALLOWED_MESSAGE_POLICIES = {"everyone", "followers", "friends", "none"}


def _parse_json_body(request) -> dict[str, Any]:
    if hasattr(request, "sanitized_payload") and isinstance(request.sanitized_payload, dict):
        return request.sanitized_payload
    if not request.body:
        return {}
    try:
        parsed = json.loads(request.body.decode("utf-8", errors="ignore"))
        return parsed if isinstance(parsed, dict) else {}
    except (json.JSONDecodeError, ValueError):
        return {}


def _json_safe(value: Any) -> Any:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    if isinstance(value, dict):
        return {str(k): _json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_json_safe(item) for item in value]
    return value


def _serialize_queryset(qs) -> list[dict[str, Any]]:
    return [_json_safe(model_to_dict(obj)) for obj in qs]


def _get_supabase_uid(request) -> str | None:
    payload = getattr(request, "auth_payload", None) or {}
    candidate = payload.get("supabase_user_id") or payload.get("sub")
    if candidate:
        try:
            return str(UUID(str(candidate)))
        except (TypeError, ValueError, AttributeError):
            pass
    identity = SupabaseIdentity.objects.filter(user_id=request.user.pk).only("supabase_user_id").first()
    return str(identity.supabase_user_id) if identity else None


def _serialize_privacy(pref: UserPrivacyPreference) -> dict[str, Any]:
    return {
        "is_private": bool(pref.is_private),
        "allow_messages_from": pref.allow_messages_from,
        "cassie_memory_consent": bool(pref.cassie_memory_consent),
        "cassie_retention_days": int(pref.cassie_retention_days),
        "ai_provider_disclosure_accepted": bool(pref.ai_provider_disclosure_accepted),
        "updated_at": pref.updated_at.isoformat() if pref.updated_at else None,
    }


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
@authenticate_api
def privacy_preferences(request):
    """Read or update authenticated user's privacy and Cassie AI memory preferences."""
    pref, _ = UserPrivacyPreference.objects.get_or_create(user=request.user)
    sb_uid = _get_supabase_uid(request)

    if request.method == "GET":
        if sb_uid and is_supabase_admin_configured():
            encoded = urllib.parse.quote(sb_uid, safe="")
            status, rows = supabase_rest(
                "GET",
                f"profiles?user_id=eq.{encoded}&select=is_private,allow_messages_from,cassie_memory_consent,cassie_retention_days",
            )
            if status == 200 and isinstance(rows, list) and rows:
                row = rows[0]
                changed = False
                if "is_private" in row and bool(row["is_private"]) != pref.is_private:
                    pref.is_private = bool(row["is_private"])
                    changed = True
                if row.get("allow_messages_from") in ALLOWED_MESSAGE_POLICIES and row["allow_messages_from"] != pref.allow_messages_from:
                    pref.allow_messages_from = row["allow_messages_from"]
                    changed = True
                if "cassie_memory_consent" in row and bool(row["cassie_memory_consent"]) != pref.cassie_memory_consent:
                    pref.cassie_memory_consent = bool(row["cassie_memory_consent"])
                    changed = True
                retention = row.get("cassie_retention_days")
                if isinstance(retention, int) and 1 <= retention <= 365 and retention != pref.cassie_retention_days:
                    pref.cassie_retention_days = retention
                    changed = True
                if changed:
                    pref.save()
        return JsonResponse({"preferences": _serialize_privacy(pref)})

    body = _parse_json_body(request)
    sb_patch: dict[str, Any] = {}

    if "is_private" in body:
        if not isinstance(body["is_private"], bool):
            return JsonResponse({"error": "is_private must be a boolean"}, status=400)
        pref.is_private = body["is_private"]
        sb_patch["is_private"] = pref.is_private

    if "allow_messages_from" in body:
        policy = str(body["allow_messages_from"] or "").strip().lower()
        if policy not in ALLOWED_MESSAGE_POLICIES:
            return JsonResponse({"error": "allow_messages_from must be one of everyone, followers, friends, none"}, status=400)
        pref.allow_messages_from = policy
        sb_patch["allow_messages_from"] = policy

    if "cassie_memory_consent" in body:
        if not isinstance(body["cassie_memory_consent"], bool):
            return JsonResponse({"error": "cassie_memory_consent must be a boolean"}, status=400)
        pref.cassie_memory_consent = body["cassie_memory_consent"]
        sb_patch["cassie_memory_consent"] = pref.cassie_memory_consent

    if "cassie_retention_days" in body:
        try:
            days = int(body["cassie_retention_days"])
        except (TypeError, ValueError):
            return JsonResponse({"error": "cassie_retention_days must be an integer between 1 and 365"}, status=400)
        if days < 1 or days > 365:
            return JsonResponse({"error": "cassie_retention_days must be between 1 and 365"}, status=400)
        pref.cassie_retention_days = days
        sb_patch["cassie_retention_days"] = days

    if "ai_provider_disclosure_accepted" in body:
        if not isinstance(body["ai_provider_disclosure_accepted"], bool):
            return JsonResponse({"error": "ai_provider_disclosure_accepted must be a boolean"}, status=400)
        pref.ai_provider_disclosure_accepted = body["ai_provider_disclosure_accepted"]

    if sb_patch and sb_uid and is_supabase_admin_configured():
        encoded = urllib.parse.quote(sb_uid, safe="")
        status, _ = supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", body=sb_patch)
        if status is None or status >= 400:
            return JsonResponse({"error": "Failed to sync privacy preferences to profile store"}, status=502)

    pref.save()
    return JsonResponse({"preferences": _serialize_privacy(pref)})


@require_http_methods(["GET"])
@authenticate_api
def export_user_data(request):
    """Export all personal records belonging to the authenticated caller as JSON."""
    user = request.user
    sb_uid = _get_supabase_uid(request)
    pref, _ = UserPrivacyPreference.objects.get_or_create(user=user)

    relationships = list(
        Relationship.objects.filter(user_a=user) | Relationship.objects.filter(user_b=user)
    )
    mentorships = list(
        MentorshipRelationship.objects.filter(mentor=user) | MentorshipRelationship.objects.filter(mentee=user)
    )
    legacies_passed = list(
        LegacyPassing.objects.filter(from_member=user) | LegacyPassing.objects.filter(to_member=user)
    )

    django_data = {
        "privacy_preferences": _serialize_privacy(pref),
        "accessibility_preferences": _serialize_queryset(AccessibilityPreference.objects.filter(user=user)),
        "language_preferences": _serialize_queryset(LanguagePreference.objects.filter(user=user)),
        "ghost_mode_preferences": _serialize_queryset(GhostModePreference.objects.filter(user=user)),
        "ghost_mode_sessions": _serialize_queryset(GhostModeSession.objects.filter(user=user)),
        "memories": _serialize_queryset(LivingMemory.objects.filter(user=user)),
        "legacy_books": _serialize_queryset(LegacyBook.objects.filter(user=user)),
        "impact_events": _serialize_queryset(RealWorldImpact.objects.filter(user=user)),
        "impact_metrics": _serialize_queryset(list(filter(None, [getattr(user, "impact_metrics", None)]))),
        "anniversaries": _serialize_queryset(Anniversary.objects.filter(user=user)),
        "milestones": _serialize_queryset(Milestone.objects.filter(user=user)),
        "meaningful_conversations": _serialize_queryset(MeaningfulConversation.objects.filter(user=user)),
        "usage_sessions": _serialize_queryset(UsageSession.objects.filter(user=user)),
        "break_reminders": _serialize_queryset(BreakReminder.objects.filter(user=user)),
        "daily_reflections": _serialize_queryset(DailyReflection.objects.filter(user=user)),
        "contributions": _serialize_queryset(Contribution.objects.filter(user=user)),
        "contribution_metrics": _serialize_queryset(ContributionMetric.objects.filter(user=user)),
        "user_skills": _serialize_queryset(UserSkill.objects.filter(user=user)),
        "quests": _serialize_queryset(UserQuest.objects.filter(user=user)),
        "behavior_rewards": _serialize_queryset(BehaviorReward.objects.filter(user=user)),
        "onboarding_journey": _serialize_queryset(OnboardingJourney.objects.filter(user=user)),
        "relationships": _serialize_queryset(relationships),
        "companion_matches": _serialize_queryset(
            CompanionMatch.objects.filter(user_a=user) | CompanionMatch.objects.filter(user_b=user)
        ),
        "guild_memberships": _serialize_queryset(GuildMembership.objects.filter(user=user)),
        "user_discoveries": _serialize_queryset(UserDiscovery.objects.filter(user=user)),
        "mood_checks": _serialize_queryset(MoodCheck.objects.filter(user=user)),
        "burnout_indicators": _serialize_queryset(BurnoutIndicator.objects.filter(user=user)),
        "loneliness_signals": _serialize_queryset(LonelinessSignal.objects.filter(user=user)),
        "support_interactions": _serialize_queryset(SupportInteraction.objects.filter(user=user)),
        "happiness_metrics": _serialize_queryset(HappinessMetric.objects.filter(user=user)),
        "wellbeing_checks": _serialize_queryset(WellbeingCheck.objects.filter(user=user)),
        "overwhelm_signals": _serialize_queryset(OverwhelmSignal.objects.filter(user=user)),
        "happiness_journey": _serialize_queryset(HappinessJourney.objects.filter(user=user)),
        "legacy_projects": _serialize_queryset(LegacyProject.objects.filter(creator=user)),
        "wisdom_teachings": _serialize_queryset(WisdomTeaching.objects.filter(teacher=user)),
        "ritual_participations": _serialize_queryset(RitualParticipation.objects.filter(user=user)),
        "mentorships": _serialize_queryset(mentorships),
        "member_legacy": _serialize_queryset(MemberLegacy.objects.filter(user=user)),
        "legacies_passed": _serialize_queryset(legacies_passed),
    }

    supabase_data: dict[str, Any] = {"available": False}
    if sb_uid and is_supabase_admin_configured():
        encoded = urllib.parse.quote(sb_uid, safe="")
        queries = {
            "profile": f"profiles?user_id=eq.{encoded}&select=user_id,username,display_name,avatar_url,bio,website,language,theme,is_private,allow_messages_from,cassie_memory_consent,cassie_retention_days,followers_count,following_count,posts_count,xp,level,created_at,updated_at",
            "posts": f"posts?user_id=eq.{encoded}&order=created_at.desc&limit=500",
            "comments": f"comments?user_id=eq.{encoded}&order=created_at.desc&limit=500",
            "likes": f"likes?user_id=eq.{encoded}&limit=500",
            "bookmarks": f"bookmarks?user_id=eq.{encoded}&limit=500",
            "follows": f"follows?or=(follower_id.eq.{encoded},following_id.eq.{encoded})&limit=500",
            "friend_requests": f"friend_requests?or=(sender_id.eq.{encoded},receiver_id.eq.{encoded})&limit=500",
            "notifications": f"notifications?user_id=eq.{encoded}&order=created_at.desc&limit=500",
            "user_blocks": f"user_blocks?blocker_id=eq.{encoded}&limit=500",
            "cassie_chats": f"cassie_chats?user_id=eq.{encoded}&order=created_at.asc&limit=500",
            "conversation_participations": f"conversation_participants?user_id=eq.{encoded}&limit=500",
            "messages_sent": f"messages?sender_id=eq.{encoded}&order=created_at.desc&limit=500",
        }
        supabase_data = {"available": True}
        for key, path in queries.items():
            status, rows = supabase_rest("GET", path)
            supabase_data[key] = rows if status == 200 and isinstance(rows, list) else []

    payload = {
        "schema_version": "2026-12-03",
        "exported_at": timezone.now().isoformat(),
        "account": {
            "django_user_id": user.pk,
            "username": user.username,
            "email": user.email,
            "date_joined": user.date_joined.isoformat() if user.date_joined else None,
            "last_login": user.last_login.isoformat() if user.last_login else None,
            "supabase_user_id": sb_uid,
        },
        "django_data": django_data,
        "supabase_data": supabase_data,
    }
    security_logger.info("Personal data export completed for user=%s", user.pk)
    response = JsonResponse(payload, json_dumps_params={"indent": 2})
    safe_username = InputSanitizer.sanitize_username(user.username) or f"user_{user.pk}"
    response["Content-Disposition"] = f'attachment; filename="house-of-ravana-export-{safe_username}.json"'
    return response


def _delete_supabase_user_records(sb_uid: str) -> tuple[bool, str | None]:
    """Delete user's social graph, messages sent, Cassie history, and Supabase Auth account."""
    encoded = urllib.parse.quote(sb_uid, safe="")

    # Clean records referencing auth.users / profiles before removing the auth account
    cleanup_paths = [
        f"cassie_chats?user_id=eq.{encoded}",
        f"user_blocks?blocker_id=eq.{encoded}",
        f"user_blocks?blocked_id=eq.{encoded}",
        f"notifications?user_id=eq.{encoded}",
        f"friend_requests?sender_id=eq.{encoded}",
        f"friend_requests?receiver_id=eq.{encoded}",
        f"follows?follower_id=eq.{encoded}",
        f"follows?following_id=eq.{encoded}",
        f"bookmarks?user_id=eq.{encoded}",
        f"likes?user_id=eq.{encoded}",
        f"comments?user_id=eq.{encoded}",
        f"messages?sender_id=eq.{encoded}",
        f"conversation_participants?user_id=eq.{encoded}",
        f"posts?user_id=eq.{encoded}",
    ]
    for path in cleanup_paths:
        status, _ = supabase_rest("DELETE", path)
        if status is not None and status >= 500:
            return False, f"Supabase cleanup failed at {path.split('?')[0]}"

    auth_status, _ = supabase_auth_admin("DELETE", f"users/{encoded}")
    if auth_status not in (200, 204, 404):
        return False, "Failed to delete Supabase authentication user"

    # Ensure profile row is removed even if auth user was already absent
    supabase_rest("DELETE", f"profiles?user_id=eq.{encoded}")
    invalidate_supabase_security_cache(sb_uid)
    return True, None


@csrf_exempt
@require_http_methods(["DELETE", "POST"])
@authenticate_api
def delete_account(request):
    """Verify confirmation and permanently delete the user's Django + Supabase account."""
    body = _parse_json_body(request)
    confirm_text = str(body.get("confirm_text") or "").strip()
    if confirm_text != "DELETE":
        return JsonResponse({"error": "Type DELETE to confirm permanent account deletion."}, status=400)

    user = request.user
    if user.has_usable_password():
        password = str(body.get("password") or "")
        if not password or not user.check_password(password):
            return JsonResponse({"error": "Current password verification failed."}, status=403)

    sb_uid = _get_supabase_uid(request)
    supabase_deleted = False

    if sb_uid:
        if not is_supabase_admin_configured():
            return JsonResponse(
                {"error": "Supabase account deletion is unavailable because server admin credentials are not configured."},
                status=503,
            )
        ok, err_msg = _delete_supabase_user_records(sb_uid)
        if not ok:
            security_logger.error("Aborted account deletion for user=%s: %s", user.pk, err_msg)
            return JsonResponse(
                {"error": "Remote account deletion failed; your account was not deleted. Please try again."},
                status=502,
            )
        supabase_deleted = True

    django_user_id = user.pk
    username = user.username

    with transaction.atomic():
        # Preserve multi-member guilds by transferring founder ownership if another active member exists.
        for guild in Guild.objects.filter(founder=user):
            successor_membership = (
                GuildMembership.objects.filter(guild=guild, is_active=True)
                .exclude(user=user)
                .order_by("role", "joined_at")
                .select_related("user")
                .first()
            )
            if successor_membership:
                guild.founder = successor_membership.user
                guild.save(update_fields=["founder"])
                if successor_membership.role != "leader":
                    successor_membership.role = "leader"
                    successor_membership.save(update_fields=["role"])

        JWTManager.revoke_user_tokens(django_user_id)
        user.delete()

    logout(request)
    security_logger.info("Deleted account django_user=%s (%s) supabase=%s", django_user_id, username, supabase_deleted)

    response = JsonResponse({
        "deleted": True,
        "django_deleted": True,
        "supabase_deleted": supabase_deleted,
        "message": "Your account and personal records have been permanently deleted.",
    })
    response.delete_cookie("refresh_token")
    response.delete_cookie("hor_csrftoken")
    return response
