# Developer: Nawfal Aadil S (Co-Founder)
"""Living Experience Engine & Offline Evolution FastAPI endpoints."""

from __future__ import annotations

import logging
import random
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import (
    AuthorizationManager,
    InputSanitizer,
    assert_record_owner,
    get_current_user,
    require_admin_mfa,
    require_role,
)
from app.db.base import utcnow
from app.db.session import get_db
from app.models.kingdom import (
    Guild,
    GuildMembership,
    HiddenDiscovery,
    Kingdom,
    UserDiscovery,
    WorldEvent,
    WorldState,
)
from app.models.memory import LivingMemory
from app.models.onboarding import OnboardingJourney, PathChoice, Relationship, RelationshipMilestone, StrengthDiscovery
from app.models.quest import QuestCompletion, QuestStreak, QuestTemplate, UserQuest
from app.models.user import User
from app.models.wellbeing import BurnoutIndicator, MoodCheck, OverwhelmSignal
from app.repositories.base import get_or_create_kingdom
from app.utils.helpers import parse_json_body, parse_uuid, resolve_authorized_user

logger = logging.getLogger("cassie")
router = APIRouter(tags=["living-engine"])


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _serialize_quest(quest: UserQuest) -> dict[str, Any]:
    tmpl = quest.quest_template
    return {
        "id": str(quest.id),
        "user_id": quest.user_id,
        "quest_template_id": str(tmpl.id),
        "quest_template_name": tmpl.name,
        "quest_type": tmpl.quest_type,
        "quest_type_display": tmpl.get_quest_type_display(),
        "category": tmpl.category,
        "category_display": tmpl.get_category_display(),
        "difficulty": tmpl.difficulty,
        "difficulty_display": tmpl.get_difficulty_display(),
        "title": quest.custom_title or tmpl.name,
        "description": quest.custom_description or tmpl.description_template,
        "objectives": tmpl.objectives,
        "objectives_progress": quest.objectives_progress,
        "status": quest.status,
        "xp_reward": tmpl.xp_reward,
        "contribution_points": tmpl.contribution_points,
        "special_rewards": tmpl.special_rewards,
        "started_at": quest.started_at.isoformat() if quest.started_at else None,
        "completed_at": quest.completed_at.isoformat() if quest.completed_at else None,
        "expires_at": quest.expires_at.isoformat() if quest.expires_at else None,
        "assigned_by": quest.assigned_by,
        "assignment_reason": quest.assignment_reason,
        "personalization_data": quest.personalization_data,
        "created_at": quest.created_at.isoformat(),
    }


def _get_user_context(db: Session, user: User) -> dict[str, Any]:
    context: dict[str, Any] = {"user_id": user.id, "username": user.username}
    now = utcnow()

    strengths = db.query(StrengthDiscovery).filter(StrengthDiscovery.user_id == user.id).all()
    context["strengths"] = [sd.strength_category for sd in strengths]
    context["strength_scores"] = {sd.strength_category: sd.strength_score for sd in strengths}

    path_choice = db.query(PathChoice).filter(PathChoice.user_id == user.id).first()
    context["path_type"] = path_choice.path_type if path_choice else None
    context["path_attributes"] = path_choice.path_attributes if path_choice else {}

    onboarding = db.query(OnboardingJourney).filter(OnboardingJourney.user_id == user.id).first()
    context["onboarding_stage"] = onboarding.current_stage if onboarding else None
    context["interest_areas"] = onboarding.interest_areas if onboarding else []

    recent_mood = (
        db.query(MoodCheck).filter(MoodCheck.user_id == user.id).order_by(MoodCheck.checked_at.desc()).first()
    )
    context["current_mood"] = recent_mood.mood_level if recent_mood else None
    if recent_mood:
        context["mood_score"] = recent_mood.mood_score

    has_burnout = (
        db.query(BurnoutIndicator.id)
        .filter(BurnoutIndicator.user_id == user.id, BurnoutIndicator.is_resolved.is_(False))
        .first()
        is not None
    )
    has_overwhelm = (
        db.query(OverwhelmSignal.id)
        .filter(OverwhelmSignal.user_id == user.id, OverwhelmSignal.is_resolved.is_(False))
        .first()
        is not None
    )
    context["needs_break"] = has_burnout or has_overwhelm

    relationships = (
        db.query(Relationship)
        .filter(
            or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id),
            Relationship.is_active.is_(True),
        )
        .all()
    )
    context["friend_count"] = len(relationships)
    context["close_friends"] = sum(
        1 for r in relationships if r.trust_level in {"close_friend", "trusted", "bonded"}
    )

    guild_memberships = (
        db.query(GuildMembership)
        .filter(GuildMembership.user_id == user.id, GuildMembership.is_active.is_(True))
        .all()
    )
    context["guilds"] = [gm.guild_id for gm in guild_memberships]
    context["guild_count"] = len(guild_memberships)

    recent_completed = (
        db.query(QuestCompletion)
        .options(joinedload(QuestCompletion.quest_template))
        .filter(QuestCompletion.user_id == user.id, QuestCompletion.completed_at >= now - timedelta(days=90))
        .all()
    )
    context["recently_completed_quests"] = [c.quest_template_id for c in recent_completed]
    context["recent_quest_types"] = [
        c.quest_template.quest_type for c in recent_completed if c.quest_template
    ]

    active_quests = (
        db.query(UserQuest)
        .options(joinedload(UserQuest.quest_template))
        .filter(
            UserQuest.user_id == user.id,
            UserQuest.status.in_(["available", "active", "in_progress"]),
        )
        .all()
    )
    context["active_quest_count"] = len(active_quests)
    context["active_quest_types"] = [q.quest_template.quest_type for q in active_quests if q.quest_template]

    discoveries = db.query(UserDiscovery).filter(UserDiscovery.user_id == user.id).all()
    context["discoveries_made"] = [ud.discovery_id for ud in discoveries]

    kingdom = get_or_create_kingdom(db)
    context["kingdom_season"] = kingdom.current_season
    context["kingdom_mood"] = kingdom.world_mood
    context["kingdom_energy"] = kingdom.world_energy

    active_events = (
        db.query(WorldEvent)
        .filter(
            WorldEvent.kingdom_id == kingdom.id,
            WorldEvent.status.in_(["upcoming", "active", "ongoing"]),
        )
        .all()
    )
    context["active_world_events"] = [
        {"id": str(e.id), "type": e.event_type, "title": e.title, "description": e.description}
        for e in active_events
    ]

    community_needs: list[str] = []
    if kingdom.total_friendships < kingdom.total_members * 2:
        community_needs.append("connections")
    if kingdom.total_impact_score < kingdom.total_members * 10:
        community_needs.append("contributions")
    if kingdom.total_quests_completed < kingdom.total_members * 5:
        community_needs.append("quests")
    context["community_needs"] = community_needs
    return context


def _calculate_quest_suitability(quest_template: QuestTemplate, user_context: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    score = 0
    reasons: dict[str, Any] = {}

    if quest_template.personality_fit:
        matching_strengths = set(quest_template.personality_fit) & set(user_context.get("strengths", []))
        if matching_strengths:
            score += 30
            reasons["strength_match"] = list(matching_strengths)

    if quest_template.interest_areas:
        matching_interests = set(quest_template.interest_areas) & set(user_context.get("interest_areas", []))
        if matching_interests:
            score += 20
            reasons["interest_match"] = list(matching_interests)

    path_type = user_context.get("path_type")
    if quest_template.category and path_type:
        if path_type == "helper" and quest_template.category in ["helping", "teaching"]:
            score += 25
            reasons["path_alignment"] = f"Matches {path_type} path"
        elif path_type == "creator" and quest_template.category == "creating":
            score += 25
            reasons["path_alignment"] = f"Matches {path_type} path"
        elif path_type == "explorer" and quest_template.category in ["exploring", "learning"]:
            score += 25
            reasons["path_alignment"] = f"Matches {path_type} path"

    if quest_template.mood_suitability and user_context.get("current_mood"):
        if user_context["current_mood"] in quest_template.mood_suitability:
            score += 15
            reasons["mood_match"] = user_context["current_mood"]

    if user_context.get("needs_break") and quest_template.difficulty in ["hard", "epic", "legendary"]:
        score -= 50
        reasons["difficulty_penalty"] = "User needs rest"

    if quest_template.quest_type == "seasonal":
        score += 20
        reasons["seasonal_bonus"] = "Current season quest"

    if quest_template.quest_type == "world_event" and user_context.get("active_world_events"):
        score += 25
        reasons["world_event"] = "Active world event"

    if quest_template.category in user_context.get("community_needs", []):
        score += 20
        reasons["community_need"] = quest_template.category

    if quest_template.id in user_context.get("recently_completed_quests", []):
        score -= 100
        reasons["recently_completed"] = True

    if quest_template.quest_type in user_context.get("recent_quest_types", []):
        score -= 10
        reasons["type_variety"] = "Prefer different quest types"

    if quest_template.required_guilds:
        user_guilds = set(user_context.get("guilds", []))
        if not set(quest_template.required_guilds).intersection(user_guilds):
            score -= 50
            reasons["guild_requirement"] = "Not in required guild"

    if quest_template.min_friendships > user_context.get("friend_count", 0):
        score -= 30
        reasons["friendship_requirement"] = f"Needs {quest_template.min_friendships} friends"

    return score, reasons


def _personalize_quest_description(quest_template: QuestTemplate, user_context: dict[str, Any]) -> str:
    description = quest_template.description_template
    if "{username}" in description:
        description = description.replace("{username}", user_context.get("username", "Traveler"))
    if "{path}" in description:
        path = user_context.get("path_type") or "wanderer"
        description = description.replace("{path}", path.replace("_", " ").title())
    if "{strength}" in description and user_context.get("strengths"):
        strength = random.choice(user_context["strengths"])
        description = description.replace("{strength}", strength.replace("_", " ").title())
    if "{friend}" in description:
        replacement = "a friend" if user_context.get("close_friends", 0) > 0 else "someone new"
        description = description.replace("{friend}", replacement)
    return description


def _generate_quest_personalization(quest_template: QuestTemplate, user_context: dict[str, Any]) -> dict[str, Any]:
    score, reasons = _calculate_quest_suitability(quest_template, user_context)
    return {
        "user_context_snapshot": {
            "path_type": user_context.get("path_type"),
            "strengths": user_context.get("strengths", [])[:3],
            "mood": user_context.get("current_mood"),
            "friend_count": user_context.get("friend_count", 0),
        },
        "suitability_score": score,
        "suitability_reasons": reasons,
        "generated_at": utcnow().isoformat(),
    }


def _are_quest_objectives_completed(quest: UserQuest) -> bool:
    template_objectives = quest.quest_template.objectives if isinstance(quest.quest_template.objectives, list) else []
    if not template_objectives:
        return True

    progress = quest.objectives_progress
    if isinstance(progress, dict):
        if progress.get("completed") is True:
            return True
        if len(progress) >= len(template_objectives):
            return all(
                bool(val.get("completed")) if isinstance(val, dict) else bool(val)
                for val in progress.values()
            )
        return False
    if isinstance(progress, list):
        return len(progress) >= len(template_objectives) and all(
            bool(item.get("completed")) if isinstance(item, dict) else bool(item)
            for item in progress
        )
    return False


@router.get("/quests/generate/{user_id}")
def generate_quest(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    user_context = _get_user_context(db, user)
    quest_templates = (
        db.query(QuestTemplate)
        .filter(QuestTemplate.is_active.is_(True), QuestTemplate.is_hidden.is_(False))
        .all()
    )

    scored_quests: list[tuple[int, QuestTemplate, dict[str, Any]]] = []
    fallback_quests: list[tuple[int, QuestTemplate, dict[str, Any]]] = []
    for template in quest_templates:
        score, reasons = _calculate_quest_suitability(template, user_context)
        if score > 0:
            scored_quests.append((score, template, reasons))
        elif score >= 0:
            fallback_quests.append((1, template, reasons))

    scored_quests.sort(key=lambda x: x[0], reverse=True)
    top_candidates = scored_quests[:3] or fallback_quests[:3]
    if not top_candidates:
        raise HTTPException(
            status_code=404,
            detail="No suitable quests found. Keep exploring the kingdom! New quests will appear as you grow.",
        )

    weights = [max(score, 1) for score, _, _ in top_candidates]
    selected_score, selected_template, selected_reasons = random.choices(top_candidates, weights=weights, k=1)[0]

    user_quest = UserQuest(
        user_id=user.id,
        quest_template_id=selected_template.id,
        custom_title=selected_template.name,
        custom_description=_personalize_quest_description(selected_template, user_context),
        personalization_data=_generate_quest_personalization(selected_template, user_context),
        status="available",
        assigned_by="system",
        assignment_reason=f"Matched based on your {user_context.get('path_type', 'journey')} and current kingdom needs",
        expires_at=utcnow() + timedelta(days=7),
    )
    db.add(user_quest)
    db.commit()
    db.refresh(user_quest)
    logger.info("Generated quest '%s' for user %s (score: %s)", selected_template.name, user.username, selected_score)

    return {
        "quest": _serialize_quest(user_quest),
        "suitability_score": selected_score,
        "suitability_reasons": selected_reasons,
    }


@router.get("/quests/user/{user_id}")
def user_quests(
    user_id: str,
    request: Request,
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    query = (
        db.query(UserQuest)
        .options(joinedload(UserQuest.quest_template))
        .filter(UserQuest.user_id == user.id)
        .order_by(UserQuest.created_at.desc())
    )
    if status:
        query = query.filter(UserQuest.status == status)
    quests = [_serialize_quest(q) for q in query.all()]
    return {"quests": quests, "count": len(quests)}


@router.patch("/quests/{quest_id}/progress")
async def update_quest_progress(
    quest_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    qid = parse_uuid(quest_id, "quest_id")
    quest = (
        db.query(UserQuest)
        .options(joinedload(UserQuest.quest_template))
        .filter(UserQuest.id == qid)
        .first()
    )
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")
    assert_record_owner(db, current_user, quest, ("user_id",))

    body = await parse_json_body(request)
    if "status" in body:
        new_status = body["status"]
        valid_statuses = {c[0] for c in UserQuest.QUEST_STATUS}
        if new_status not in valid_statuses:
            raise HTTPException(
                status_code=400,
                detail={"error": "Invalid status", "valid_statuses": sorted(valid_statuses)},
            )
        if new_status == "completed":
            raise HTTPException(status_code=400, detail="Use the quest completion endpoint to complete a quest")
        quest.status = new_status
        if new_status == "in_progress" and not quest.started_at:
            quest.started_at = utcnow()

    if "objectives_progress" in body:
        progress = body["objectives_progress"]
        if not isinstance(progress, (dict, list)):
            raise HTTPException(status_code=400, detail="objectives_progress must be an object or list")
        quest.objectives_progress = progress

    db.commit()
    db.refresh(quest)
    return {"quest": _serialize_quest(quest)}


@router.post("/quests/{quest_id}/complete")
async def complete_quest(
    quest_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    qid = parse_uuid(quest_id, "quest_id")
    body = await parse_json_body(request)

    quest = (
        db.query(UserQuest)
        .options(joinedload(UserQuest.quest_template), joinedload(UserQuest.user))
        .filter(UserQuest.id == qid)
        .with_for_update()
        .first()
    )
    if not quest:
        raise HTTPException(status_code=404, detail="Quest not found")

    if quest.user_id != current_user.id and not AuthorizationManager.has_role(
        db, current_user, "admin", getattr(request.state, "auth_payload", None)
    ):
        raise HTTPException(status_code=403, detail="Forbidden")

    if quest.status == "completed":
        raise HTTPException(status_code=400, detail="Quest already completed")

    if not _are_quest_objectives_completed(quest):
        raise HTTPException(status_code=400, detail="Quest objectives are not yet completed")

    now = utcnow()
    quest.status = "completed"
    quest.completed_at = now
    quest.xp_earned = quest.quest_template.xp_reward
    quest.contribution_points_earned = quest.quest_template.contribution_points

    rating = body.get("rating")
    if rating is not None:
        rating = InputSanitizer.sanitize_integer(rating, min_val=1, max_val=5)

    completion = QuestCompletion(
        user_id=quest.user_id,
        quest_id=quest.id,
        quest_template_id=quest.quest_template_id,
        xp_awarded=quest.quest_template.xp_reward,
        contribution_points_awarded=quest.quest_template.contribution_points,
        special_rewards_earned=quest.quest_template.special_rewards,
        objectives_completed=quest.objectives_progress,
        user_reflection=InputSanitizer.sanitize_string(body.get("reflection", ""), max_length=2000),
        user_rating=rating,
    )
    db.add(completion)

    streak = (
        db.query(QuestStreak)
        .filter(QuestStreak.user_id == quest.user_id, QuestStreak.streak_type == "daily")
        .with_for_update()
        .first()
    )
    if not streak:
        streak = QuestStreak(
            user_id=quest.user_id,
            streak_type="daily",
            current_streak=0,
            longest_streak=0,
            total_completions=0,
        )
        db.add(streak)
    streak.current_streak += 1
    streak.total_completions += 1
    streak.last_completion_date = now.date()
    if streak.current_streak > streak.longest_streak:
        streak.longest_streak = streak.current_streak

    kingdom = get_or_create_kingdom(db)
    kingdom.total_quests_completed += 1

    if quest.quest_template.difficulty in ["epic", "legendary"]:
        db.add(
            LivingMemory(
                user_id=quest.user_id,
                memory_type="first_quest",
                title=f"Completed {quest.quest_template.get_difficulty_display()} Quest",
                description=f"Completed quest: {quest.custom_title or quest.quest_template.name}",
                context_data={
                    "quest_id": str(quest.id),
                    "difficulty": quest.quest_template.difficulty,
                    "xp_earned": quest.xp_earned,
                },
                occurred_at=now,
            )
        )

    db.commit()
    db.refresh(completion)
    db.refresh(streak)
    db.refresh(quest)
    logger.info("User %s completed quest: %s", quest.user.username, quest.custom_title or quest.quest_template.name)

    return {
        "completion": {
            "id": str(completion.id),
            "xp_awarded": completion.xp_awarded,
            "contribution_points_awarded": completion.contribution_points_awarded,
            "special_rewards": completion.special_rewards_earned,
        },
        "streak": {
            "current_streak": streak.current_streak,
            "longest_streak": streak.longest_streak,
        },
        "quest": _serialize_quest(quest),
    }


def _generate_daily_purpose(db: Session, user: User, context: dict[str, Any]) -> dict[str, Any]:
    has_active_quests = (
        db.query(UserQuest.id)
        .filter(UserQuest.user_id == user.id, UserQuest.status.in_(["available", "active", "in_progress"]))
        .first()
        is not None
    )
    mood = context.get("current_mood", "good")
    if context.get("needs_break"):
        purpose = "Today is about gentle rest and reflection. You've been working hard, and that's valuable."
        action = "Take a moment to breathe, journal, or simply be present with yourself."
    elif not has_active_quests:
        purpose = "A fresh day in the kingdom awaits. Your unique gifts are needed here."
        action = "Explore the kingdom, connect with a friend, or discover something new."
    elif mood in ["low", "struggling"]:
        purpose = "Even on difficult days, small steps matter. Your presence in the kingdom matters."
        action = "Consider a gentle quest or reach out to someone who cares about you."
    else:
        purpose = f"Continue your journey as a {context.get('path_type', 'member')}. The kingdom grows because of you."
        action = "Focus on your active quests, help a friend, or contribute to the community."

    return {
        "message": purpose,
        "suggested_action": action,
        "mood_aware": mood,
        "has_active_quests": has_active_quests,
    }


def _get_cassie_memories(db: Session, user: User) -> list[dict[str, Any]]:
    memories = (
        db.query(LivingMemory)
        .filter(LivingMemory.user_id == user.id)
        .order_by(LivingMemory.occurred_at.desc())
        .limit(10)
        .all()
    )
    return [
        {
            "id": str(m.id),
            "type": m.memory_type,
            "type_display": m.get_memory_type_display(),
            "title": m.title,
            "description": m.description,
            "occurred_at": m.occurred_at.isoformat(),
            "celebrated": m.celebrated,
        }
        for m in memories
    ]


def _get_relationship_updates(db: Session, user: User) -> dict[str, Any]:
    relationships = (
        db.query(Relationship)
        .filter(
            or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id),
            Relationship.is_active.is_(True),
        )
        .order_by(Relationship.last_interaction.desc())
        .limit(10)
        .all()
    )
    rel_list = []
    rel_ids = []
    for rel in relationships:
        rel_ids.append(rel.id)
        other_user = rel.user_b if rel.user_a_id == user.id else rel.user_a
        rel_list.append({
            "id": str(rel.id),
            "other_user_id": other_user.id if other_user else None,
            "other_username": other_user.username if other_user else None,
            "relationship_type": rel.relationship_type,
            "trust_level": rel.trust_level,
            "trust_score": rel.trust_score,
            "last_interaction": rel.last_interaction.isoformat() if rel.last_interaction else None,
            "total_interactions": rel.total_interactions,
        })

    milestone_list: list[dict[str, Any]] = []
    if rel_ids:
        milestones = (
            db.query(RelationshipMilestone)
            .filter(RelationshipMilestone.relationship_id.in_(rel_ids))
            .order_by(RelationshipMilestone.occurred_at.desc())
            .limit(5)
            .all()
        )
        milestone_list = [
            {
                "id": str(m.id),
                "relationship_id": str(m.relationship_id),
                "type": m.milestone_type,
                "title": m.title,
                "description": m.description,
                "occurred_at": m.occurred_at.isoformat(),
            }
            for m in milestones
        ]

    return {
        "relationships": rel_list,
        "recent_milestones": milestone_list,
        "total_relationships": len(rel_list),
    }


def _get_kingdom_changes(db: Session, kingdom: Kingdom) -> dict[str, Any]:
    active_events = (
        db.query(WorldEvent)
        .filter(
            WorldEvent.kingdom_id == kingdom.id,
            WorldEvent.status.in_(["upcoming", "active", "ongoing"]),
        )
        .order_by(WorldEvent.created_at.desc())
        .limit(5)
        .all()
    )
    recent_states = (
        db.query(WorldState)
        .filter(WorldState.kingdom_id == kingdom.id)
        .order_by(WorldState.started_at.desc())
        .limit(5)
        .all()
    )
    return {
        "current_season": kingdom.current_season,
        "season_progress": kingdom.season_progress,
        "world_mood": kingdom.world_mood,
        "world_energy": kingdom.world_energy,
        "active_events": [
            {
                "id": str(e.id),
                "type": e.event_type,
                "title": e.title,
                "description": e.description,
                "status": e.status,
                "completion_percentage": e.completion_percentage,
                "started_at": e.started_at.isoformat() if e.started_at else None,
            }
            for e in active_events
        ],
        "recent_world_states": [
            {
                "id": str(s.id),
                "type": s.state_type,
                "title": s.title,
                "description": s.description,
                "location": s.location,
                "started_at": s.started_at.isoformat(),
                "is_permanent": s.is_permanent,
            }
            for s in recent_states
        ],
        "day_count": kingdom.day_count,
        "year_count": kingdom.year_count,
    }


def _generate_recommendations(db: Session, user: User, context: dict[str, Any]) -> list[dict[str, Any]]:
    recommendations: list[dict[str, Any]] = []
    active_count = (
        db.query(UserQuest)
        .filter(UserQuest.user_id == user.id, UserQuest.status.in_(["available", "active", "in_progress"]))
        .count()
    )
    if active_count < 3:
        recommendations.append({
            "type": "quest",
            "priority": "high",
            "title": "New Quest Available",
            "description": "The kingdom has a new quest for you. Accept it to continue your journey.",
            "action": "view_quests",
        })
    if context.get("friend_count", 0) < 3:
        recommendations.append({
            "type": "social",
            "priority": "medium",
            "title": "Build Connections",
            "description": "The kingdom is more vibrant with friends. Consider connecting with fellow members.",
            "action": "explore_community",
        })
    if context.get("guild_count", 0) == 0:
        recommendations.append({
            "type": "guild",
            "priority": "medium",
            "title": "Join a Guild",
            "description": "Guilds are communities of shared purpose. Find one that resonates with you.",
            "action": "browse_guilds",
        })
    if len(context.get("discoveries_made", [])) < 3:
        recommendations.append({
            "type": "exploration",
            "priority": "low",
            "title": "Explore the Kingdom",
            "description": "Hidden discoveries await those who explore. Venture forth and see what you find.",
            "action": "explore",
        })
    if context.get("active_world_events"):
        recommendations.append({
            "type": "world_event",
            "priority": "high",
            "title": "Kingdom Event Active",
            "description": f"A {context['active_world_events'][0]['type']} is underway. Participate to shape the kingdom's future.",
            "action": "view_events",
        })
    last_mood = db.query(MoodCheck).filter(MoodCheck.user_id == user.id).order_by(MoodCheck.checked_at.desc()).first()
    if not last_mood or (utcnow() - (_aware(last_mood.checked_at) or utcnow())).days > 7:
        recommendations.append({
            "type": "wellbeing",
            "priority": "medium",
            "title": "Time for Reflection",
            "description": "How are you feeling? A quick check-in helps Cassie support you better.",
            "action": "mood_checkin",
        })
    return recommendations


def _generate_summary(db: Session, user: User, context: dict[str, Any], kingdom: Kingdom) -> dict[str, Any]:
    total_quests = db.query(UserQuest).filter(UserQuest.user_id == user.id).count()
    completed_quests = db.query(UserQuest).filter(UserQuest.user_id == user.id, UserQuest.status == "completed").count()
    return {
        "username": user.username,
        "path_type": context.get("path_type", "wanderer"),
        "strengths": context.get("strengths", [])[:3],
        "total_quests": total_quests,
        "completed_quests": completed_quests,
        "completion_rate": round((completed_quests / total_quests * 100) if total_quests > 0 else 0, 1),
        "relationships": context.get("friend_count", 0),
        "close_friends": context.get("close_friends", 0),
        "guilds": context.get("guild_count", 0),
        "discoveries": len(context.get("discoveries_made", [])),
        "current_mood": context.get("current_mood", "good"),
        "kingdom_day": kingdom.day_count,
        "kingdom_year": kingdom.year_count,
    }


@router.get("/living-dashboard/{user_id}")
def living_dashboard(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    user_context = _get_user_context(db, user)
    kingdom = get_or_create_kingdom(db)
    dashboard = {
        "daily_purpose": _generate_daily_purpose(db, user, user_context),
        "cassie_memories": _get_cassie_memories(db, user),
        "relationship_updates": _get_relationship_updates(db, user),
        "kingdom_changes": _get_kingdom_changes(db, kingdom),
        "recommendations": _generate_recommendations(db, user, user_context),
        "summary": _generate_summary(db, user, user_context, kingdom),
        "generated_at": utcnow().isoformat(),
    }
    return {"dashboard": dashboard}


@router.post("/evolve-kingdom")
def evolve_kingdom(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_role("admin")),
    _mfa: None = Depends(require_admin_mfa),
):
    kingdom = get_or_create_kingdom(db)
    now = utcnow()
    changes: list[dict[str, Any]] = []

    # 1. Seasons
    kingdom.day_count += 1
    if kingdom.day_count % 90 == 0:
        seasons = ["spring", "summer", "autumn", "winter"]
        idx = seasons.index(kingdom.current_season) if kingdom.current_season in seasons else 0
        old_season = kingdom.current_season
        kingdom.current_season = seasons[(idx + 1) % len(seasons)]
        if kingdom.current_season == "spring":
            kingdom.year_count += 1
        kingdom.season_progress = 0
        db.add(
            WorldState(
                kingdom_id=kingdom.id,
                state_type="weather",
                title=f"Season Changed: {old_season.title()} to {kingdom.current_season.title()}",
                description=f"The kingdom has entered {kingdom.current_season}. New adventures await!",
                started_at=now,
                is_permanent=False,
                impact_score=10,
            )
        )
        changes.append(
            {"type": "season_change", "from": old_season, "to": kingdom.current_season, "year": kingdom.year_count}
        )
    else:
        kingdom.season_progress = min(100, kingdom.season_progress + 1)

    # 2. World events
    for event in db.query(WorldEvent).filter(WorldEvent.kingdom_id == kingdom.id, WorldEvent.status == "ongoing").all():
        dl = _aware(event.deadline)
        if dl and now >= dl:
            event.status = "completed"
            event.ended_at = now
            changes.append({
                "type": "event_completed" if event.completion_percentage >= 100 else "event_failed",
                "event_id": str(event.id),
                "event_title": event.title,
            })

    for event in db.query(WorldEvent).filter(WorldEvent.kingdom_id == kingdom.id, WorldEvent.status == "upcoming").all():
        if random.random() < 0.1:
            event.status = "active"
            event.started_at = now
            changes.append({"type": "event_activated", "event_id": str(event.id), "event_title": event.title})

    # 3. Guilds
    for guild in db.query(Guild).filter(Guild.last_active < now - timedelta(days=30)).limit(5).all():
        if guild.status == "active":
            guild.status = "forming"
        changes.append({"type": "guild_inactive", "guild_id": str(guild.id), "guild_name": guild.name})

    # 4. Relationships
    for rel in (
        db.query(Relationship)
        .filter(Relationship.last_interaction < now - timedelta(days=60), Relationship.trust_score > 0)
        .limit(10)
        .all()
    ):
        rel.trust_score = max(0, rel.trust_score - 1)
        changes.append({"type": "relationship_decay", "relationship_id": str(rel.id), "new_trust_score": rel.trust_score})

    # 5. Discoveries
    for discovery in db.query(HiddenDiscovery).filter(HiddenDiscovery.is_hidden.is_(True)).all():
        if random.random() < 0.05:
            discovery.is_hidden = False
            changes.append({"type": "discovery_revealed", "discovery_id": str(discovery.id), "discovery_name": discovery.name})

    # 6. Quests expiration
    for quest in (
        db.query(UserQuest)
        .filter(UserQuest.expires_at < now, UserQuest.status.in_(["available", "active", "in_progress"]))
        .all()
    ):
        quest.status = "expired"
        changes.append({"type": "quest_expired", "quest_id": str(quest.id), "user_id": quest.user_id})

    db.commit()
    logger.info("Kingdom evolution completed: %s changes", len(changes))
    return {"evolution": {"timestamp": now.isoformat(), "changes": changes}, "changes_count": len(changes)}


@router.get("/evolution-status")
def evolution_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    kingdom = db.query(Kingdom).order_by(Kingdom.updated_at.desc()).first()
    last_ts = kingdom.updated_at.isoformat() if kingdom and kingdom.updated_at else None
    return {
        "status": "active",
        "last_evolution": last_ts,
        "next_evolution": None,
        "evolution_frequency": "on_demand",
        "features": {
            "season_evolution": True,
            "world_event_evolution": True,
            "guild_evolution": True,
            "relationship_evolution": True,
            "discovery_evolution": True,
            "quest_evolution": True,
        },
    }
