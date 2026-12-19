# Developer: Nawfal Aadil S (Co-Founder)
"""Privacy preferences, user-scoped JSON data export, and cross-store verified account deletion."""

from __future__ import annotations

import logging
import urllib.parse
import uuid
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import InputSanitizer, JWTManager, verify_password
from app.models.kingdom import Guild, GuildMembership, UserDiscovery
from app.models.legacy import (
    CollaborativeMission,
    LegacyPassing,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    RemembranceEvent,
    RitualParticipation,
    WelcomeCeremony,
    WisdomTeaching,
)
from app.models.memory import (
    AccessibilityAudit,
    AccessibilityPreference,
    Anniversary,
    BreakReminder,
    CommunityEvent,
    Contribution,
    ContributionMetric,
    CouncilMember,
    CouncilProposal,
    DailyReflection,
    ImpactMetric,
    LanguagePreference,
    LegacyBook,
    LivingMemory,
    MeaningfulConversation,
    MentorshipRelationship,
    Milestone,
    RealWorldImpact,
    UsageSession,
    UserSkill,
)
from app.models.onboarding import CompanionMatch, OnboardingJourney, Relationship
from app.models.personalization import AnonymousIdentity, UserPersonalization
from app.models.quest import (
    BehaviorReward,
    GhostModePreference,
    GhostModeSession,
    QuestCompletion,
    QuestStreak,
    UserQuest,
)
from app.models.user import SupabaseIdentity, User, UserPrivacyPreference
from app.models.wellbeing import (
    BurnoutIndicator,
    HappinessJourney,
    HappinessMetric,
    LonelinessSignal,
    MoodCheck,
    OverwhelmSignal,
    SupportInteraction,
    WellbeingCheck,
)
from app.repositories.base import get_or_create_privacy_preference
from app.services.supabase_service import (
    invalidate_supabase_security_cache,
    is_real_config_value,
    is_supabase_admin_configured,
    supabase_auth_admin,
    supabase_rest,
    supabase_storage,
)
from app.utils.helpers import sa_model_to_dict

security_logger = logging.getLogger("cassie.security")

ALLOWED_MESSAGE_POLICIES = {"everyone", "followers", "friends", "none"}


def get_supabase_uid(db: Session, user: User, auth_payload: Optional[dict]) -> Optional[str]:
    payload = auth_payload or {}
    candidate = payload.get("supabase_user_id") or payload.get("sub")
    if candidate:
        try:
            return str(UUID(str(candidate)))
        except (TypeError, ValueError, AttributeError):
            pass
    identity = db.scalar(select(SupabaseIdentity).where(SupabaseIdentity.user_id == user.id))
    return str(identity.supabase_user_id) if identity else None


def serialize_privacy(pref: UserPrivacyPreference) -> dict[str, Any]:
    return {
        "is_private": bool(pref.is_private),
        "allow_messages_from": pref.allow_messages_from,
        "cassie_memory_consent": bool(pref.cassie_memory_consent),
        "cassie_retention_days": int(pref.cassie_retention_days),
        "ai_provider_disclosure_accepted": bool(pref.ai_provider_disclosure_accepted),
        "updated_at": pref.updated_at.isoformat() if pref.updated_at else None,
    }


def read_privacy_preferences(db: Session, user: User, auth_payload: Optional[dict]) -> dict[str, Any]:
    pref = get_or_create_privacy_preference(db, user.id)
    sb_uid = get_supabase_uid(db, user, auth_payload)

    if sb_uid and is_supabase_admin_configured():
        encoded = urllib.parse.quote(sb_uid, safe="")
        status_code, rows = supabase_rest(
            "GET",
            f"profiles?user_id=eq.{encoded}&select=is_private,allow_messages_from,cassie_memory_consent,cassie_retention_days",
        )
        if status_code == 200 and isinstance(rows, list) and rows:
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
                db.commit()
                db.refresh(pref)

    return serialize_privacy(pref)


def update_privacy_preferences(
    db: Session,
    user: User,
    auth_payload: Optional[dict],
    body: dict[str, Any],
) -> dict[str, Any]:
    pref = get_or_create_privacy_preference(db, user.id)
    sb_uid = get_supabase_uid(db, user, auth_payload)
    sb_patch: dict[str, Any] = {}

    if "is_private" in body:
        if not isinstance(body["is_private"], bool):
            raise HTTPException(status_code=400, detail="is_private must be a boolean")
        pref.is_private = body["is_private"]
        sb_patch["is_private"] = pref.is_private

    if "allow_messages_from" in body:
        policy = str(body["allow_messages_from"] or "").strip().lower()
        if policy not in ALLOWED_MESSAGE_POLICIES:
            raise HTTPException(status_code=400, detail="allow_messages_from must be one of everyone, followers, friends, none")
        pref.allow_messages_from = policy
        sb_patch["allow_messages_from"] = policy

    if "cassie_memory_consent" in body:
        if not isinstance(body["cassie_memory_consent"], bool):
            raise HTTPException(status_code=400, detail="cassie_memory_consent must be a boolean")
        pref.cassie_memory_consent = body["cassie_memory_consent"]
        sb_patch["cassie_memory_consent"] = pref.cassie_memory_consent

    if "cassie_retention_days" in body:
        try:
            days = int(body["cassie_retention_days"])
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="cassie_retention_days must be an integer between 1 and 365")
        if days < 1 or days > 365:
            raise HTTPException(status_code=400, detail="cassie_retention_days must be between 1 and 365")
        pref.cassie_retention_days = days
        sb_patch["cassie_retention_days"] = days

    if "ai_provider_disclosure_accepted" in body:
        if not isinstance(body["ai_provider_disclosure_accepted"], bool):
            raise HTTPException(status_code=400, detail="ai_provider_disclosure_accepted must be a boolean")
        pref.ai_provider_disclosure_accepted = body["ai_provider_disclosure_accepted"]

    if sb_patch and sb_uid and is_supabase_admin_configured():
        encoded = urllib.parse.quote(sb_uid, safe="")
        status_code, _ = supabase_rest("PATCH", f"profiles?user_id=eq.{encoded}", body=sb_patch)
        if status_code is None or status_code >= 400:
            raise HTTPException(status_code=502, detail="Failed to sync privacy preferences to profile store")

    db.commit()
    db.refresh(pref)
    return serialize_privacy(pref)


def _dump_rows(db: Session, stmt) -> list[dict[str, Any]]:
    return [sa_model_to_dict(obj) for obj in db.scalars(stmt).all()]


def build_user_export(db: Session, user: User, auth_payload: Optional[dict]) -> tuple[dict[str, Any], str]:
    sb_uid = get_supabase_uid(db, user, auth_payload)
    pref = get_or_create_privacy_preference(db, user.id)

    backend_data = {
        "anonymous_identity": _dump_rows(db, select(AnonymousIdentity).where(AnonymousIdentity.user_id == user.id)),
        "personalization": _dump_rows(db, select(UserPersonalization).where(UserPersonalization.user_id == user.id)),
        "privacy_preferences": serialize_privacy(pref),
        "accessibility_preferences": _dump_rows(db, select(AccessibilityPreference).where(AccessibilityPreference.user_id == user.id)),
        "accessibility_audits": _dump_rows(db, select(AccessibilityAudit).where(AccessibilityAudit.reported_by_id == user.id)),
        "language_preferences": _dump_rows(db, select(LanguagePreference).where(LanguagePreference.user_id == user.id)),
        "ghost_mode_preferences": _dump_rows(db, select(GhostModePreference).where(GhostModePreference.user_id == user.id)),
        "ghost_mode_sessions": _dump_rows(db, select(GhostModeSession).where(GhostModeSession.user_id == user.id)),
        "memories": _dump_rows(db, select(LivingMemory).where(LivingMemory.user_id == user.id)),
        "legacy_books": _dump_rows(db, select(LegacyBook).where(LegacyBook.user_id == user.id)),
        "impact_events": _dump_rows(db, select(RealWorldImpact).where(RealWorldImpact.user_id == user.id)),
        "impact_metrics": _dump_rows(db, select(ImpactMetric).where(ImpactMetric.user_id == user.id)),
        "anniversaries": _dump_rows(db, select(Anniversary).where(Anniversary.user_id == user.id)),
        "milestones": _dump_rows(db, select(Milestone).where(Milestone.user_id == user.id)),
        "meaningful_conversations": _dump_rows(db, select(MeaningfulConversation).where(MeaningfulConversation.user_id == user.id)),
        "usage_sessions": _dump_rows(db, select(UsageSession).where(UsageSession.user_id == user.id)),
        "break_reminders": _dump_rows(db, select(BreakReminder).where(BreakReminder.user_id == user.id)),
        "daily_reflections": _dump_rows(db, select(DailyReflection).where(DailyReflection.user_id == user.id)),
        "contributions": _dump_rows(db, select(Contribution).where(Contribution.user_id == user.id)),
        "contribution_metrics": _dump_rows(db, select(ContributionMetric).where(ContributionMetric.user_id == user.id)),
        "user_skills": _dump_rows(db, select(UserSkill).where(UserSkill.user_id == user.id)),
        "quests": _dump_rows(db, select(UserQuest).where(UserQuest.user_id == user.id)),
        "quest_completions": _dump_rows(db, select(QuestCompletion).where(QuestCompletion.user_id == user.id)),
        "quest_streaks": _dump_rows(db, select(QuestStreak).where(QuestStreak.user_id == user.id)),
        "behavior_rewards": _dump_rows(db, select(BehaviorReward).where(BehaviorReward.user_id == user.id)),
        "council_memberships": _dump_rows(db, select(CouncilMember).where(CouncilMember.user_id == user.id)),
        "council_proposals": _dump_rows(db, select(CouncilProposal).where(CouncilProposal.proposer_id == user.id)),
        "community_events_organized": _dump_rows(db, select(CommunityEvent).where(CommunityEvent.organizer_id == user.id)),
        "onboarding_journey": _dump_rows(db, select(OnboardingJourney).where(OnboardingJourney.user_id == user.id)),
        "relationships": _dump_rows(
            db, select(Relationship).where(or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id))
        ),
        "companion_matches": _dump_rows(
            db, select(CompanionMatch).where(or_(CompanionMatch.user_a_id == user.id, CompanionMatch.user_b_id == user.id))
        ),
        "guild_memberships": _dump_rows(db, select(GuildMembership).where(GuildMembership.user_id == user.id)),
        "user_discoveries": _dump_rows(db, select(UserDiscovery).where(UserDiscovery.user_id == user.id)),
        "mood_checks": _dump_rows(db, select(MoodCheck).where(MoodCheck.user_id == user.id)),
        "burnout_indicators": _dump_rows(db, select(BurnoutIndicator).where(BurnoutIndicator.user_id == user.id)),
        "loneliness_signals": _dump_rows(db, select(LonelinessSignal).where(LonelinessSignal.user_id == user.id)),
        "support_interactions": _dump_rows(db, select(SupportInteraction).where(SupportInteraction.user_id == user.id)),
        "happiness_metrics": _dump_rows(db, select(HappinessMetric).where(HappinessMetric.user_id == user.id)),
        "wellbeing_checks": _dump_rows(db, select(WellbeingCheck).where(WellbeingCheck.user_id == user.id)),
        "overwhelm_signals": _dump_rows(db, select(OverwhelmSignal).where(OverwhelmSignal.user_id == user.id)),
        "happiness_journey": _dump_rows(db, select(HappinessJourney).where(HappinessJourney.user_id == user.id)),
        "legacy_projects": _dump_rows(db, select(LegacyProject).where(LegacyProject.creator_id == user.id)),
        "wisdom_teachings": _dump_rows(db, select(WisdomTeaching).where(WisdomTeaching.teacher_id == user.id)),
        "ritual_participations": _dump_rows(db, select(RitualParticipation).where(RitualParticipation.user_id == user.id)),
        "mentorship_graduations": _dump_rows(
            db,
            select(MentorshipGraduation).where(
                or_(MentorshipGraduation.mentor_id == user.id, MentorshipGraduation.mentee_id == user.id)
            ),
        ),
        "welcome_ceremonies": _dump_rows(db, select(WelcomeCeremony).where(WelcomeCeremony.new_member_id == user.id)),
        "remembrance_events": _dump_rows(db, select(RemembranceEvent).where(RemembranceEvent.organizer_id == user.id)),
        "collaborative_missions": _dump_rows(
            db, select(CollaborativeMission).where(CollaborativeMission.mission_leader_id == user.id)
        ),
        "mentorships": _dump_rows(
            db,
            select(MentorshipRelationship).where(
                or_(MentorshipRelationship.mentor_id == user.id, MentorshipRelationship.mentee_id == user.id)
            ),
        ),
        "member_legacy": _dump_rows(db, select(MemberLegacy).where(MemberLegacy.user_id == user.id)),
        "legacies_passed": _dump_rows(
            db,
            select(LegacyPassing).where(or_(LegacyPassing.from_member_id == user.id, LegacyPassing.to_member_id == user.id)),
        ),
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
            status_code, rows = supabase_rest("GET", path)
            supabase_data[key] = rows if status_code == 200 and isinstance(rows, list) else []

    payload = {
        "schema_version": "2026-12-03",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "account": {
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "date_joined": user.date_joined.isoformat() if user.date_joined else None,
            "last_login": user.last_login.isoformat() if user.last_login else None,
            "supabase_user_id": sb_uid,
        },
        "backend_data": backend_data,
        "supabase_data": supabase_data,
    }
    safe_username = InputSanitizer.sanitize_username(user.username) or f"user_{user.id}"
    security_logger.info("Personal data export completed for user=%s", user.id)
    return payload, f"house-of-ravana-export-{safe_username}.json"


def _cleanup_supabase_storage(sb_uid: str) -> list[str]:
    """Delete objects owned under `{sb_uid}/` in user-upload buckets when Storage is configured."""
    cleaned_buckets: list[str] = []
    if not is_real_config_value(settings.SUPABASE_URL):
        return cleaned_buckets

    for bucket in ("avatars", "post-images", "album-images"):
        list_status, items = supabase_storage(
            "POST",
            f"object/list/{bucket}",
            body={"prefix": f"{sb_uid}/", "limit": 200},
        )
        if list_status == 200 and isinstance(items, list) and items:
            prefixes = [f"{sb_uid}/{item['name']}" for item in items if isinstance(item, dict) and item.get("name")]
            if prefixes:
                del_status, _ = supabase_storage("DELETE", f"object/{bucket}", body={"prefixes": prefixes})
                if del_status is None or del_status >= 500:
                    security_logger.warning("Partial storage cleanup failure for bucket=%s user=%s", bucket, sb_uid)
                else:
                    cleaned_buckets.append(bucket)
        elif list_status in (200, 404):
            cleaned_buckets.append(bucket)
    return cleaned_buckets


def _delete_supabase_user_records(sb_uid: str) -> tuple[bool, Optional[str], list[str]]:
    encoded = urllib.parse.quote(sb_uid, safe="")
    steps_completed: list[str] = []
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
        table_name = path.split("?")[0]
        status_code, _ = supabase_rest("DELETE", path)
        if status_code is None or (status_code >= 400 and status_code != 404):
            return False, f"Supabase cleanup failed at {table_name} (status={status_code})", steps_completed
        steps_completed.append(f"supabase_table:{table_name}")

    cleaned_buckets = _cleanup_supabase_storage(sb_uid)
    if cleaned_buckets:
        steps_completed.append("supabase_storage:" + ",".join(cleaned_buckets))

    prof_status, _ = supabase_rest("DELETE", f"profiles?user_id=eq.{encoded}")
    if prof_status is None or (prof_status >= 400 and prof_status != 404):
        return False, f"Supabase profile deletion failed (status={prof_status})", steps_completed
    steps_completed.append("supabase_table:profiles")

    auth_status, _ = supabase_auth_admin("DELETE", f"users/{encoded}")
    if auth_status not in (200, 204, 404):
        return False, f"Failed to delete Supabase authentication user (status={auth_status})", steps_completed
    steps_completed.append("supabase_auth_user")

    invalidate_supabase_security_cache(sb_uid)
    return True, None, steps_completed


def delete_user_account(
    db: Session,
    user: User,
    auth_payload: Optional[dict],
    confirm_text: str,
    password: str = "",
) -> dict[str, Any]:
    if confirm_text.strip() != "DELETE":
        raise HTTPException(status_code=400, detail="Type DELETE to confirm permanent account deletion.")

    if user.has_usable_password():
        if not password or not verify_password(password, user.password_hash):
            raise HTTPException(status_code=403, detail="Current password verification failed.")

    workflow_id = str(uuid.uuid4())
    workflow_steps: list[str] = ["verified_confirmation"]
    sb_uid = get_supabase_uid(db, user, auth_payload)
    supabase_deleted = False

    if sb_uid:
        if not is_supabase_admin_configured():
            raise HTTPException(
                status_code=503,
                detail="Supabase account deletion is unavailable because server admin credentials are not configured.",
            )
        ok, err_msg, sb_steps = _delete_supabase_user_records(sb_uid)
        workflow_steps.extend(sb_steps)
        if not ok:
            security_logger.error(
                "Aborted account deletion workflow=%s user=%s steps=%s error=%s",
                workflow_id,
                user.id,
                workflow_steps,
                err_msg,
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Remote account deletion failed; your account was not deleted. Please try again.",
            )
        supabase_deleted = True

    user_id = user.id
    username = user.username

    role_priority = {"leader": 0, "elder": 1, "member": 2}
    for guild in db.scalars(select(Guild).where(Guild.founder_id == user_id)).all():
        candidates = db.scalars(
            select(GuildMembership).where(
                GuildMembership.guild_id == guild.id,
                GuildMembership.is_active.is_(True),
                GuildMembership.user_id != user_id,
            )
        ).all()
        candidates.sort(key=lambda m: (role_priority.get(m.role, 9), m.joined_at))
        successor = candidates[0] if candidates else None
        if successor is not None:
            guild.founder_id = successor.user_id
            if successor.role != "leader":
                successor.role = "leader"

    JWTManager.revoke_user_tokens(user_id)
    db.delete(user)
    db.commit()
    workflow_steps.extend(["revoked_tokens", "backend_user_deleted"])

    security_logger.info(
        "Deleted account workflow=%s user=%s (%s) supabase=%s steps=%s",
        workflow_id,
        user_id,
        username,
        supabase_deleted,
        workflow_steps,
    )
    return {
        "deleted": True,
        "backend_deleted": True,
        "supabase_deleted": supabase_deleted,
        "workflow_id": workflow_id,
        "steps_completed": workflow_steps,
        "message": "Your account and personal records have been permanently deleted.",
    }
