# Developer: Nawfal Aadil S (Co-Founder)
"""Personal Legacy progression engine and overview service (expandable tier architecture)."""

from __future__ import annotations

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.kingdom import GuildMembership, UserDiscovery
from app.models.legacy import LegacyProject, MemberLegacy, RitualParticipation, WisdomTeaching
from app.models.memory import (
    Contribution,
    DailyReflection,
    LegacyBook,
    LivingMemory,
    Milestone,
)
from app.models.quest import QuestCompletion
from app.models.user import User
from app.services.identity_service import get_or_create_anonymous_identity

# Expandable legacy progression architecture: add new tiers or adjust thresholds cleanly here
LEGACY_TIERS: tuple[dict[str, Any], ...] = (
    {"id": "beginning", "title": "Beginning of the Journey", "min_points": 0, "badge": "Spark"},
    {"id": "first_legacy", "title": "First Legacy", "min_points": 100, "badge": "Lantern"},
    {"id": "kingdom_builder", "title": "Kingdom Builder", "min_points": 300, "badge": "Architect"},
    {"id": "eternal_contributor", "title": "Eternal Contributor", "min_points": 650, "badge": "Chronicler"},
    {"id": "legendary_status", "title": "Legendary Status", "min_points": 1200, "badge": "Sovereign"},
)


def compute_tier(points: int) -> dict[str, Any]:
    current = LEGACY_TIERS[0]
    next_tier = LEGACY_TIERS[1] if len(LEGACY_TIERS) > 1 else None
    for idx, tier in enumerate(LEGACY_TIERS):
        if points >= tier["min_points"]:
            current = tier
            next_tier = LEGACY_TIERS[idx + 1] if idx + 1 < len(LEGACY_TIERS) else None

    if next_tier is None:
        progress_pct = 100
        points_to_next = 0
    else:
        span = max(1, next_tier["min_points"] - current["min_points"])
        earned_in_tier = max(0, points - current["min_points"])
        progress_pct = min(100, int((earned_in_tier / span) * 100))
        points_to_next = max(0, next_tier["min_points"] - points)

    return {
        "current_tier": current,
        "next_tier": next_tier,
        "progress_percent": progress_pct,
        "points_to_next": points_to_next,
        "all_tiers": list(LEGACY_TIERS),
    }


def build_personal_legacy_overview(db: Session, user: User) -> dict[str, Any]:
    """Build real DB-backed Personal Legacy profile, milestones, collections, and progression."""
    identity = get_or_create_anonymous_identity(db, user)
    member_legacy = db.scalar(select(MemberLegacy).where(MemberLegacy.user_id == user.id))

    milestones_rows = db.scalars(
        select(Milestone).where(Milestone.user_id == user.id).order_by(Milestone.achieved_at.desc()).limit(20)
    ).all()
    projects_rows = db.scalars(
        select(LegacyProject).where(LegacyProject.creator_id == user.id).order_by(LegacyProject.created_at.desc()).limit(20)
    ).all()
    teachings_count = int(db.scalar(select(func.count(WisdomTeaching.id)).where(WisdomTeaching.teacher_id == user.id)) or 0)
    contributions_count = int(db.scalar(select(func.count(Contribution.id)).where(Contribution.user_id == user.id)) or 0)
    contribution_points = int(
        db.scalar(select(func.coalesce(func.sum(Contribution.points_earned), 0)).where(Contribution.user_id == user.id)) or 0
    )
    reflections_count = int(db.scalar(select(func.count(DailyReflection.id)).where(DailyReflection.user_id == user.id)) or 0)
    quests_completed = int(db.scalar(select(func.count(QuestCompletion.id)).where(QuestCompletion.user_id == user.id)) or 0)
    guilds_joined = int(
        db.scalar(
            select(func.count(GuildMembership.id)).where(GuildMembership.user_id == user.id, GuildMembership.is_active.is_(True))
        )
        or 0
    )
    discoveries_count = int(db.scalar(select(func.count(UserDiscovery.id)).where(UserDiscovery.user_id == user.id)) or 0)
    memories_count = int(db.scalar(select(func.count(LivingMemory.id)).where(LivingMemory.user_id == user.id)) or 0)
    books_rows = db.scalars(
        select(LegacyBook).where(LegacyBook.user_id == user.id).order_by(LegacyBook.generated_at.desc()).limit(10)
    ).all()
    rituals_count = int(db.scalar(select(func.count(RitualParticipation.id)).where(RitualParticipation.user_id == user.id)) or 0)

    total_points = (
        contribution_points
        + len(milestones_rows) * 40
        + len(projects_rows) * 60
        + teachings_count * 45
        + reflections_count * 15
        + quests_completed * 35
        + guilds_joined * 25
        + discoveries_count * 30
        + rituals_count * 20
        + (member_legacy.total_impact_score if member_legacy else 0)
    )
    tier_info = compute_tier(total_points)

    achievements = [
        {
            "id": "sanctuary_arrival",
            "title": "Sanctuary Arrival",
            "description": "Created a private anonymous identity in the House of Ravana.",
            "unlocked": True,
            "category": "identity",
        },
        {
            "id": "first_reflection",
            "title": "Reflective Mind",
            "description": "Recorded at least one daily wellbeing reflection.",
            "unlocked": reflections_count >= 1,
            "category": "wellbeing",
        },
        {
            "id": "guild_citizen",
            "title": "Guild Citizen",
            "description": "Joined a community guild inside the Living Kingdom.",
            "unlocked": guilds_joined >= 1,
            "category": "kingdom",
        },
        {
            "id": "legacy_architect",
            "title": "Legacy Architect",
            "description": "Launched a personal legacy project or shared wisdom teaching.",
            "unlocked": (len(projects_rows) + teachings_count) >= 1,
            "category": "legacy",
        },
        {
            "id": "keeper_of_contributions",
            "title": "Kindness Contributor",
            "description": "Logged 3 or more community contributions.",
            "unlocked": contributions_count >= 3,
            "category": "community",
        },
        {
            "id": "seeker_of_lore",
            "title": "Kingdom Explorer",
            "description": "Uncovered at least one hidden kingdom discovery or quest.",
            "unlocked": (discoveries_count + quests_completed) >= 1,
            "category": "adventure",
        },
    ]

    timeline: list[dict[str, Any]] = [
        {
            "id": f"joined-{identity.public_id}",
            "type": "identity",
            "title": "Entered the Sanctuary",
            "description": f"Claimed anonymous identity @{user.username} ({identity.public_id}).",
            "occurred_at": user.date_joined.isoformat() if user.date_joined else None,
        }
    ]
    for m in milestones_rows[:10]:
        timeline.append({
            "id": f"milestone-{m.id}",
            "type": "milestone",
            "title": m.title,
            "description": m.description,
            "occurred_at": m.achieved_at.isoformat() if m.achieved_at else None,
        })
    for p in projects_rows[:10]:
        timeline.append({
            "id": f"project-{p.id}",
            "type": "legacy_project",
            "title": p.title,
            "description": (p.description or "")[:180],
            "occurred_at": p.created_at.isoformat() if p.created_at else None,
        })
    timeline.sort(key=lambda item: item.get("occurred_at") or "", reverse=True)

    return {
        "identity": {
            "public_id": identity.public_id,
            "username": user.username,
            "legacy_title": identity.legacy_title,
            "avatar_style": identity.avatar_style,
            "avatar_seed": identity.avatar_seed,
            "avatar_config": identity.avatar_config,
        },
        "progression": {
            "legacy_points": total_points,
            **tier_info,
        },
        "metrics": {
            "milestones_count": len(milestones_rows),
            "legacy_projects_count": len(projects_rows),
            "wisdom_teachings_count": teachings_count,
            "contributions_count": contributions_count,
            "contribution_points": contribution_points,
            "reflections_count": reflections_count,
            "quests_completed": quests_completed,
            "guilds_joined": guilds_joined,
            "discoveries_count": discoveries_count,
            "memories_count": memories_count,
            "legacy_books_count": len(books_rows),
            "rituals_attended": rituals_count,
        },
        "achievements": achievements,
        "milestones": [
            {
                "id": str(m.id),
                "title": m.title,
                "description": m.description,
                "type": m.milestone_type,
                "achieved_at": m.achieved_at.isoformat() if m.achieved_at else None,
            }
            for m in milestones_rows
        ],
        "collections": [
            {
                "id": str(b.id),
                "title": b.title,
                "description": b.summary,
                "book_type": b.book_type,
                "updated_at": b.generated_at.isoformat() if b.generated_at else None,
            }
            for b in books_rows
        ],
        "timeline": timeline[:20],
    }
