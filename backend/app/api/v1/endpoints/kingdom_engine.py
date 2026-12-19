# Developer: Nawfal Aadil S (Co-Founder)
"""Living Kingdom Engine FastAPI endpoints — emergent stories, NPCs, living places, serendipity, legends."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.db.base import utcnow
from app.db.session import get_db
from app.models.kingdom import Guild, GuildMembership, UserDiscovery, WorldEvent, WorldState
from app.models.legacy import (
    CollaborativeMission,
    CommunityRitual,
    LegacyPassing,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    RemembranceEvent,
    SeasonalFestival,
    WisdomTeaching,
)
from app.models.memory import Contribution, ContributionMetric, LivingMemory, RealWorldImpact
from app.models.onboarding import OnboardingJourney, Relationship, RelationshipMilestone, StrengthDiscovery
from app.models.quest import QuestCompletion, QuestTemplate, UserQuest
from app.models.user import User
from app.repositories.base import get_or_create_kingdom
from app.utils.helpers import parse_json_body, parse_uuid, resolve_authorized_user

logger = logging.getLogger("cassie")
router = APIRouter(tags=["kingdom-engine"])


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


@router.get("/kingdom-stories/{user_id}")
def kingdom_stories(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    stories: list[dict[str, Any]] = []

    relationships = (
        db.query(Relationship)
        .filter(
            or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id),
            Relationship.is_active.is_(True),
        )
        .order_by(Relationship.trust_score.desc())
        .limit(5)
        .all()
    )
    for rel in relationships:
        other_user = rel.user_b if rel.user_a_id == user.id else rel.user_a
        latest = (
            db.query(RelationshipMilestone)
            .filter(RelationshipMilestone.relationship_id == rel.id)
            .order_by(RelationshipMilestone.occurred_at.desc())
            .first()
        )
        if latest and other_user:
            stories.append({
                "type": "friendship",
                "title": f"Your bond with {other_user.username}",
                "description": latest.description,
                "milestone_type": latest.milestone_type,
                "trust_level": rel.trust_level,
                "occurred_at": latest.occurred_at.isoformat(),
                "other_user": other_user.username,
            })

    completions = (
        db.query(QuestCompletion)
        .options(joinedload(QuestCompletion.quest_template))
        .filter(QuestCompletion.user_id == user.id)
        .order_by(QuestCompletion.completed_at.desc())
        .limit(5)
        .all()
    )
    for c in completions:
        stories.append({
            "type": "quest",
            "title": f"Completed: {c.quest_template.name}",
            "description": c.user_reflection or "A quest completed with dedication.",
            "quest_name": c.quest_template.name,
            "difficulty": c.quest_template.difficulty,
            "occurred_at": c.completed_at.isoformat(),
            "impact": c.helped_users if c.helped_users else [],
        })

    impacts = (
        db.query(RealWorldImpact)
        .filter(RealWorldImpact.user_id == user.id)
        .order_by(RealWorldImpact.occurred_at.desc())
        .limit(5)
        .all()
    )
    for i in impacts:
        stories.append({
            "type": "impact",
            "title": i.title,
            "description": i.description,
            "category": i.category,
            "impact_score": i.impact_score,
            "occurred_at": i.occurred_at.isoformat(),
            "lives_touched": len(i.related_users) if i.related_users else 0,
        })

    memories = (
        db.query(LivingMemory)
        .filter(LivingMemory.user_id == user.id)
        .order_by(LivingMemory.occurred_at.desc())
        .limit(5)
        .all()
    )
    for m in memories:
        stories.append({
            "type": "memory",
            "title": m.title,
            "description": m.description,
            "memory_type": m.memory_type,
            "occurred_at": m.occurred_at.isoformat(),
            "celebrated": m.celebrated,
        })

    stories.sort(key=lambda x: x.get("occurred_at", ""), reverse=True)
    return {"stories": stories[:10], "total_stories": len(stories)}


@router.get("/kingdom-npcs/{user_id}")
def kingdom_npcs(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    get_or_create_kingdom(db)
    npcs: list[dict[str, Any]] = []

    top_contributors = (
        db.query(ContributionMetric)
        .options(joinedload(ContributionMetric.user))
        .filter(ContributionMetric.total_points > 100)
        .order_by(ContributionMetric.total_points.desc())
        .limit(5)
        .all()
    )
    for metric in top_contributors:
        if metric.user_id == user.id or not metric.user:
            continue
        recent_contribs = (
            db.query(Contribution)
            .options(joinedload(Contribution.contribution_type))
            .filter(Contribution.user_id == metric.user_id, Contribution.verified.is_(True))
            .order_by(Contribution.occurred_at.desc())
            .limit(3)
            .all()
        )
        npcs.append({
            "type": "keeper",
            "name": metric.user.username,
            "user_id": metric.user_id,
            "role": metric.get_reputation_level_display(),
            "reputation": metric.reputation_level,
            "total_contributions": metric.total_contributions,
            "recent_work": [
                {
                    "title": c.title,
                    "category": c.contribution_type.get_category_display(),
                    "description": (c.description or "")[:100],
                }
                for c in recent_contribs
                if c.contribution_type
            ],
            "memory": f"Has contributed {metric.total_contributions} times to the kingdom",
        })

    teachings = (
        db.query(WisdomTeaching)
        .options(joinedload(WisdomTeaching.teacher))
        .order_by(WisdomTeaching.times_accessed.desc())
        .limit(5)
        .all()
    )
    seen_teachers: set[int] = set()
    for t in teachings:
        if t.teacher_id == user.id or t.teacher_id in seen_teachers or not t.teacher:
            continue
        seen_teachers.add(t.teacher_id)
        npcs.append({
            "type": "historian",
            "name": t.teacher.username,
            "user_id": t.teacher_id,
            "teaching_title": t.title,
            "teaching_type": t.get_teaching_type_display(),
            "times_accessed": t.times_accessed,
            "students_count": len(t.students) if t.students else 0,
            "memory": f"Shared wisdom: {t.title}",
        })

    explorer_rows = (
        db.query(UserDiscovery.user_id, func.count(UserDiscovery.id).label("cnt"))
        .group_by(UserDiscovery.user_id)
        .having(func.count(UserDiscovery.id) >= 3)
        .order_by(func.count(UserDiscovery.id).desc())
        .limit(5)
        .all()
    )
    for uid, cnt in explorer_rows:
        if uid == user.id:
            continue
        explorer_user = db.query(User).filter(User.id == uid).first()
        if not explorer_user:
            continue
        user_discoveries = (
            db.query(UserDiscovery)
            .options(joinedload(UserDiscovery.discovery))
            .filter(UserDiscovery.user_id == explorer_user.id)
            .order_by(UserDiscovery.discovered_at.desc())
            .limit(3)
            .all()
        )
        npcs.append({
            "type": "traveler",
            "name": explorer_user.username,
            "user_id": explorer_user.id,
            "discoveries_count": cnt,
            "recent_discoveries": [
                {
                    "name": ud.discovery.name,
                    "rarity": ud.discovery.get_rarity_display(),
                    "type": ud.discovery.get_discovery_type_display(),
                }
                for ud in user_discoveries
                if ud.discovery
            ],
            "memory": f"Discovered {cnt} hidden places in the kingdom",
        })

    legacy_members = (
        db.query(MemberLegacy)
        .options(joinedload(MemberLegacy.user))
        .filter(MemberLegacy.legacy_level.in_(["legend", "immortal", "elder"]))
        .order_by(MemberLegacy.total_impact_score.desc())
        .limit(5)
        .all()
    )
    for legacy in legacy_members:
        if legacy.user_id == user.id or not legacy.user:
            continue
        npcs.append({
            "type": "spirit",
            "name": legacy.user.username,
            "user_id": legacy.user_id,
            "legacy_level": legacy.get_legacy_level_display(),
            "lives_touched": legacy.lives_touched,
            "friendships_formed": legacy.friendships_formed,
            "teachings_shared": legacy.wisdom_teachings_count,
            "memory": (
                legacy.legacy_story[:200]
                if legacy.legacy_story
                else f"A {legacy.get_legacy_level_display()} of the kingdom"
            ),
        })

    return {"npcs": npcs[:10], "total_npcs": len(npcs)}


@router.get("/living-places/{user_id}")
def living_places(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resolve_authorized_user(db, request, current_user, user_id)
    get_or_create_kingdom(db)
    places: list[dict[str, Any]] = []

    for guild in db.query(Guild).filter(Guild.member_count > 0).order_by(Guild.member_count.desc()).limit(10).all():
        memberships = (
            db.query(GuildMembership)
            .filter(GuildMembership.guild_id == guild.id, GuildMembership.is_active.is_(True))
            .all()
        )
        places.append({
            "type": "guild_hall",
            "name": guild.name,
            "guild_type": guild.get_guild_type_display(),
            "status": guild.get_status_display(),
            "member_count": guild.member_count,
            "level": guild.level,
            "quests_completed": sum(gm.quests_completed for gm in memberships),
            "total_contributions": sum(gm.contributions for gm in memberships),
            "purpose": (guild.purpose or "")[:200],
            "meeting_place": guild.meeting_place,
            "history": f"Founded with {guild.member_count} members, completed {guild.guild_quests_completed} quests together",
            "is_active": guild.status in ["active", "growing", "established", "legendary"],
        })

    discoveries = (
        db.query(UserDiscovery)
        .options(joinedload(UserDiscovery.discovery), joinedload(UserDiscovery.user))
        .order_by(UserDiscovery.discovered_at.desc())
        .limit(20)
        .all()
    )
    seen_disc = set()
    for ud in discoveries:
        if not ud.discovery or ud.discovery.is_hidden or ud.discovery_id in seen_disc:
            continue
        seen_disc.add(ud.discovery_id)
        places.append({
            "type": "discovery",
            "name": ud.discovery.name,
            "discovery_type": ud.discovery.get_discovery_type_display(),
            "rarity": ud.discovery.get_rarity_display(),
            "description": (ud.discovery.description or "")[:200],
            "lore": (ud.discovery.lore or "")[:200],
            "location": ud.discovery.location,
            "times_discovered": ud.discovery.times_discovered,
            "first_discovered_by": ud.user.username if ud.was_first and ud.user else "Unknown",
            "discovered_at": ud.discovered_at.isoformat(),
        })
        if len(seen_disc) >= 10:
            break

    rituals = (
        db.query(CommunityRitual)
        .filter(CommunityRitual.is_tradition.is_(True))
        .order_by(CommunityRitual.times_held.desc())
        .limit(5)
        .all()
    )
    for ritual in rituals:
        places.append({
            "type": "ritual_space",
            "name": ritual.title,
            "ritual_type": ritual.get_ritual_type_display(),
            "frequency": ritual.get_frequency_display(),
            "purpose": (ritual.purpose or "")[:200],
            "times_held": ritual.times_held,
            "attendance_count": ritual.attendance_count,
            "is_active": ritual.is_tradition,
        })

    legacies = (
        db.query(LegacyProject)
        .options(joinedload(LegacyProject.creator))
        .filter(LegacyProject.is_active.is_(True), LegacyProject.status.in_(["established", "enduring", "legendary"]))
        .order_by(LegacyProject.total_impact_score.desc())
        .limit(5)
        .all()
    )
    for legacy in legacies:
        places.append({
            "type": "legacy_site",
            "name": legacy.title,
            "project_type": legacy.get_project_type_display(),
            "status": legacy.get_status_display(),
            "creator": legacy.creator.username if legacy.creator else None,
            "lives_touched": legacy.lives_touched,
            "times_used": legacy.times_used,
            "description": (legacy.description or "")[:200],
        })

    return {"places": places[:15], "total_places": len(places)}


@router.get("/kingdom-history/{user_id}")
def kingdom_history(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resolve_authorized_user(db, request, current_user, user_id)
    kingdom = get_or_create_kingdom(db)
    history: list[dict[str, Any]] = [
        {
            "type": "kingdom_founding",
            "title": "The Kingdom Begins",
            "description": f"House of Ravana was founded in Year 1, {kingdom.current_season.title()}.",
            "year": 1,
            "season": kingdom.current_season,
            "is_legendary": True,
        }
    ]

    for festival in db.query(SeasonalFestival).order_by(SeasonalFestival.year.desc(), SeasonalFestival.started_at.desc()).limit(10).all():
        history.append({
            "type": "festival",
            "title": festival.title,
            "description": festival.lore or (festival.description or "")[:200],
            "festival_type": festival.get_festival_type_display(),
            "year": festival.year,
            "season": festival.season,
            "attendance": festival.attendance_count,
            "is_annual": festival.is_annual,
            "occurred_at": festival.started_at.isoformat(),
        })

    for event in (
        db.query(WorldEvent)
        .filter(WorldEvent.kingdom_id == kingdom.id, WorldEvent.status.in_(["completed", "legendary"]))
        .order_by(WorldEvent.ended_at.desc())
        .limit(10)
        .all()
    ):
        history.append({
            "type": "world_event",
            "title": event.title,
            "description": event.lore or (event.description or "")[:200],
            "event_type": event.get_event_type_display(),
            "status": event.get_status_display(),
            "completion_percentage": event.completion_percentage,
            "occurred_at": event.ended_at.isoformat() if event.ended_at else None,
        })

    for mission in (
        db.query(CollaborativeMission)
        .filter(CollaborativeMission.status.in_(["completed", "legendary"]))
        .order_by(CollaborativeMission.completed_at.desc())
        .limit(10)
        .all()
    ):
        history.append({
            "type": "mission",
            "title": mission.title,
            "description": (mission.description or "")[:200],
            "mission_type": mission.get_mission_type_display(),
            "participants_count": mission.participants_count,
            "is_legendary": mission.is_legendary,
            "occurred_at": mission.completed_at.isoformat() if mission.completed_at else None,
        })

    for remembrance in db.query(RemembranceEvent).order_by(RemembranceEvent.occurred_at.desc()).limit(10).all():
        history.append({
            "type": "remembrance",
            "title": remembrance.title,
            "description": (remembrance.description or "")[:200],
            "remembrance_type": remembrance.get_remembrance_type_display(),
            "participants_count": remembrance.participants_count,
            "occurred_at": remembrance.remembered_at.isoformat(),
        })

    total_members = db.query(User).count()
    total_friendships = db.query(Relationship).filter(Relationship.is_active.is_(True)).count()
    total_quests = db.query(QuestCompletion).count()
    total_impacts = db.query(RealWorldImpact).count()
    history.append({
        "type": "community_milestone",
        "title": f"Year {kingdom.year_count} - {kingdom.current_season.title()}",
        "description": (
            f"The kingdom has {total_members} members, {total_friendships} friendships, "
            f"{total_quests} quests completed, and {total_impacts} real-world impacts."
        ),
        "year": kingdom.year_count,
        "season": kingdom.current_season,
        "stats": {
            "members": total_members,
            "friendships": total_friendships,
            "quests": total_quests,
            "impacts": total_impacts,
        },
    })

    history.sort(key=lambda x: str(x.get("occurred_at") or x.get("year") or ""), reverse=True)
    return {
        "history": history[:20],
        "kingdom_year": kingdom.year_count,
        "kingdom_season": kingdom.current_season,
        "total_history": len(history),
    }


@router.get("/cassie-connections/{user_id}")
def cassie_connections(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    connections: list[dict[str, Any]] = []

    memories = (
        db.query(LivingMemory)
        .filter(LivingMemory.user_id == user.id)
        .order_by(LivingMemory.occurred_at.desc())
        .limit(10)
        .all()
    )
    mentioned_people: set[int] = set()
    for memory in memories:
        if memory.context_data and "related_user_id" in memory.context_data:
            rel_uid = memory.context_data["related_user_id"]
            if rel_uid and rel_uid != user.id:
                try:
                    mentioned_people.add(int(rel_uid))
                except (TypeError, ValueError):
                    pass
    for pid in mentioned_people:
        person = db.query(User).filter(User.id == pid).first()
        if person:
            connections.append({
                "type": "memory_person",
                "connection": f"You share a memory with {person.username}",
                "person": person.username,
                "user_id": person.id,
                "strength": "strong",
            })

    completed_user_quests = (
        db.query(UserQuest)
        .options(joinedload(UserQuest.quest_template))
        .filter(UserQuest.user_id == user.id, UserQuest.status == "completed")
        .all()
    )
    user_q_types = {q.quest_template.quest_type for q in completed_user_quests if q.quest_template}
    if user_q_types:
        similar = (
            db.query(QuestCompletion)
            .options(joinedload(QuestCompletion.user), joinedload(QuestCompletion.quest_template))
            .join(QuestTemplate)
            .filter(QuestTemplate.quest_type.in_(list(user_q_types)), QuestCompletion.user_id != user.id)
            .order_by(QuestCompletion.completed_at.desc())
            .limit(10)
            .all()
        )
        seen_people = set()
        for comp in similar:
            if comp.user_id not in seen_people and comp.user:
                seen_people.add(comp.user_id)
                connections.append({
                    "type": "quest_person",
                    "connection": f"{comp.user.username} also completed '{comp.quest_template.name}'",
                    "person": comp.user.username,
                    "user_id": comp.user_id,
                    "quest": comp.quest_template.name,
                    "strength": "medium",
                })

    user_journey = db.query(OnboardingJourney).filter(OnboardingJourney.user_id == user.id).first()
    if user_journey and user_journey.interest_areas:
        user_interests = set(user_journey.interest_areas)
        others = (
            db.query(OnboardingJourney)
            .options(joinedload(OnboardingJourney.user))
            .filter(OnboardingJourney.user_id != user.id)
            .all()
        )
        matched = 0
        for other in others:
            shared = set(other.interest_areas or []) & user_interests
            if shared and other.user:
                connections.append({
                    "type": "interest_person",
                    "connection": f"{other.user.username} shares your interest in {', '.join(list(shared)[:2])}",
                    "person": other.user.username,
                    "user_id": other.user_id,
                    "shared_interests": list(shared),
                    "strength": "medium",
                })
                matched += 1
                if matched >= 5:
                    break

    user_strengths = {sd.strength_category for sd in db.query(StrengthDiscovery).filter(StrengthDiscovery.user_id == user.id).all()}
    if user_strengths:
        active_templates = db.query(QuestTemplate).filter(QuestTemplate.is_active.is_(True)).all()
        matched_q = 0
        for tmpl in active_templates:
            overlap = set(tmpl.personality_fit or []) & user_strengths
            if overlap:
                connections.append({
                    "type": "opportunity",
                    "connection": f"Quest '{tmpl.name}' matches your strengths",
                    "quest": tmpl.name,
                    "quest_id": str(tmpl.id),
                    "matching_strengths": list(overlap),
                    "strength": "high",
                })
                matched_q += 1
                if matched_q >= 3:
                    break

    if user_journey and user_journey.interest_areas:
        user_interests = set(user_journey.interest_areas)
        legacies = (
            db.query(LegacyProject)
            .options(joinedload(LegacyProject.creator))
            .filter(LegacyProject.is_active.is_(True), LegacyProject.status.in_(["established", "enduring", "legendary"]))
            .limit(5)
            .all()
        )
        for legacy in legacies:
            tags = set((legacy.content or {}).get("tags", []))
            if tags & user_interests and legacy.creator:
                connections.append({
                    "type": "legacy",
                    "connection": f"'{legacy.title}' by {legacy.creator.username} aligns with your interests",
                    "project": legacy.title,
                    "creator": legacy.creator.username,
                    "creator_id": legacy.creator_id,
                    "lives_touched": legacy.lives_touched,
                    "strength": "medium",
                })

    return {"connections": connections[:15], "total_connections": len(connections)}


@router.get("/serendipity-moments/{user_id}")
def serendipity_moments(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    now = utcnow()
    moments: list[dict[str, Any]] = []

    user_strengths = [sd.strength_category for sd in db.query(StrengthDiscovery).filter(StrengthDiscovery.user_id == user.id).all()]
    if user_strengths:
        target_set = set(user_strengths[:3])
        others = (
            db.query(OnboardingJourney)
            .options(joinedload(OnboardingJourney.user))
            .filter(OnboardingJourney.user_id != user.id)
            .all()
        )
        added = 0
        for journey in others:
            shared = set(journey.interest_areas or []) & set(user_strengths)
            if set(journey.interest_areas or []) & target_set and journey.user:
                moments.append({
                    "type": "perfect_timing",
                    "title": f"{journey.user.username} is exploring interests you understand",
                    "description": "They're interested in areas where you have strength. Your guidance could help them.",
                    "person": journey.user.username,
                    "user_id": journey.user_id,
                    "shared_interests": list(shared),
                    "serendipity_score": 85,
                })
                added += 1
                if added >= 3:
                    break

    old_rels = (
        db.query(Relationship)
        .filter(
            or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id),
            Relationship.is_active.is_(True),
            Relationship.last_interaction < now - timedelta(days=30),
        )
        .order_by(Relationship.last_interaction.asc())
        .limit(3)
        .all()
    )
    for rel in old_rels:
        other = rel.user_b if rel.user_a_id == user.id else rel.user_a
        if not other:
            continue
        days_since = (now - _aware(rel.last_interaction)).days if rel.last_interaction else 999
        moments.append({
            "type": "reconnection",
            "title": f"{other.username} has been on your mind",
            "description": f"It's been {days_since} days since you connected. They might appreciate hearing from you.",
            "person": other.username,
            "user_id": other.id,
            "trust_level": rel.trust_level,
            "days_since_interaction": days_since,
            "serendipity_score": 90,
        })

    completed_qids = [c.quest_template_id for c in db.query(QuestCompletion).filter(QuestCompletion.user_id == user.id).all()]
    if completed_qids:
        other_ids = (
            db.query(QuestCompletion.user_id)
            .filter(QuestCompletion.quest_template_id.in_(completed_qids), QuestCompletion.user_id != user.id)
            .distinct()
            .limit(5)
            .all()
        )
        for (oid,) in other_ids:
            other_user = db.query(User).filter(User.id == oid).first()
            if not other_user:
                continue
            existing = (
                db.query(Relationship.id)
                .filter(
                    or_(
                        (Relationship.user_a_id == user.id) & (Relationship.user_b_id == other_user.id),
                        (Relationship.user_a_id == other_user.id) & (Relationship.user_b_id == user.id),
                    ),
                    Relationship.is_active.is_(True),
                )
                .first()
            )
            if not existing:
                moments.append({
                    "type": "synchronicity",
                    "title": f"You and {other_user.username} walk similar paths",
                    "description": "You've both completed the same quests. There's a connection here worth exploring.",
                    "person": other_user.username,
                    "user_id": other_user.id,
                    "serendipity_score": 75,
                })

    for impact in (
        db.query(RealWorldImpact)
        .filter(RealWorldImpact.user_id == user.id)
        .order_by(RealWorldImpact.occurred_at.desc())
        .limit(5)
        .all()
    ):
        if impact.related_users:
            helped_uid = impact.related_users[0]
            helped_user = db.query(User).filter(User.id == helped_uid).first()
            if helped_user and helped_user.id != user.id:
                moments.append({
                    "type": "legacy_ripple",
                    "title": f"Remember when you helped {helped_user.username}?",
                    "description": f"You {impact.category.replace('_', ' ')} and created ripples that still matter.",
                    "person": helped_user.username,
                    "user_id": helped_user.id,
                    "impact": impact.title,
                    "occurred_at": impact.occurred_at.isoformat(),
                    "serendipity_score": 95,
                })

    moments.sort(key=lambda x: x.get("serendipity_score", 0), reverse=True)
    return {"moments": moments[:5], "total_moments": len(moments)}


@router.get("/kingdom-surprises/{user_id}")
def kingdom_surprises(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    now = utcnow()
    surprises: list[dict[str, Any]] = []

    relationships = (
        db.query(Relationship)
        .filter(or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id), Relationship.is_active.is_(True))
        .all()
    )
    for rel in relationships:
        other = rel.user_b if rel.user_a_id == user.id else rel.user_a
        latest = (
            db.query(RelationshipMilestone)
            .filter(RelationshipMilestone.relationship_id == rel.id)
            .order_by(RelationshipMilestone.occurred_at.desc())
            .first()
        )
        if latest and other:
            days_ago = (now - (_aware(latest.occurred_at) or now)).days
            if days_ago <= 7:
                surprises.append({
                    "type": "remembered",
                    "title": f"{other.username} remembered you",
                    "description": latest.description,
                    "milestone_type": latest.get_milestone_type_display(),
                    "occurred_at": latest.occurred_at.isoformat(),
                    "days_ago": days_ago,
                })

    for rel in (
        db.query(Relationship)
        .filter(or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id), Relationship.is_active.is_(True))
        .order_by(Relationship.updated_at.desc())
        .limit(5)
        .all()
    ):
        if rel.trust_level in {"close_friend", "trusted", "bonded", "lifelong"}:
            other = rel.user_b if rel.user_a_id == user.id else rel.user_a
            days_ago = (now - _aware(rel.updated_at)).days if rel.updated_at else 0
            if days_ago <= 7 and other:
                surprises.append({
                    "type": "friendship_grew",
                    "title": f"Your friendship with {other.username} deepened",
                    "description": f"You've reached {rel.get_trust_level_display()} level. Trust is built through shared experiences.",
                    "trust_level": rel.trust_level,
                    "trust_score": rel.trust_score,
                    "occurred_at": rel.updated_at.isoformat() if rel.updated_at else None,
                })

    for grad in (
        db.query(MentorshipGraduation)
        .options(joinedload(MentorshipGraduation.mentee))
        .filter(MentorshipGraduation.mentor_id == user.id)
        .order_by(MentorshipGraduation.graduated_at.desc())
        .limit(5)
        .all()
    ):
        days_ago = (now - (_aware(grad.graduated_at) or now)).days
        if days_ago <= 30 and grad.mentee_became_mentor and grad.mentee:
            surprises.append({
                "type": "student_became_mentor",
                "title": f"{grad.mentee.username} became a mentor",
                "description": "Your guidance helped them grow. Now they're passing it forward.",
                "mentee": grad.mentee.username,
                "mentee_id": grad.mentee_id,
                "occurred_at": grad.graduated_at.isoformat(),
                "days_ago": days_ago,
            })

    for legacy in (
        db.query(LegacyProject)
        .filter(LegacyProject.creator_id == user.id)
        .order_by(LegacyProject.last_updated.desc())
        .limit(5)
        .all()
    ):
        if legacy.status in {"established", "enduring", "legendary"}:
            surprises.append({
                "type": "legacy_flourished",
                "title": f"'{legacy.title}' continues to grow",
                "description": (
                    f"Your {legacy.get_project_type_display().lower()} has touched "
                    f"{legacy.lives_touched} lives and been used {legacy.times_used} times."
                ),
                "project": legacy.title,
                "status": legacy.get_status_display(),
                "lives_touched": legacy.lives_touched,
                "times_used": legacy.times_used,
            })

    for state in (
        db.query(WorldState)
        .filter(WorldState.state_type == "discovery", WorldState.started_at >= now - timedelta(days=30))
        .order_by(WorldState.started_at.desc())
        .limit(5)
        .all()
    ):
        surprises.append({
            "type": "place_reopened",
            "title": state.title,
            "description": state.description,
            "location": state.location,
            "occurred_at": state.started_at.isoformat(),
        })

    for festival in (
        db.query(SeasonalFestival)
        .filter(SeasonalFestival.started_at >= now - timedelta(days=7), SeasonalFestival.started_at <= now + timedelta(days=7))
        .order_by(SeasonalFestival.started_at.asc())
        .limit(3)
        .all()
    ):
        surprises.append({
            "type": "festival_begins",
            "title": f"{festival.title} is beginning",
            "description": festival.lore or (festival.description or "")[:200],
            "festival_type": festival.get_festival_type_display(),
            "started_at": festival.started_at.isoformat(),
            "activities": (festival.activities or [])[:3],
        })

    first_rel = (
        db.query(Relationship)
        .filter(or_(Relationship.user_a_id == user.id, Relationship.user_b_id == user.id), Relationship.is_active.is_(True))
        .order_by(Relationship.created_at.asc())
        .first()
    )
    if first_rel:
        other = first_rel.user_b if first_rel.user_a_id == user.id else first_rel.user_a
        days_since = (now - _aware(first_rel.last_interaction)).days if first_rel.last_interaction else 999
        if days_since > 14 and other:
            surprises.append({
                "type": "first_friend_returned",
                "title": f"{other.username} - your first friend - is back",
                "description": (
                    f"You've been friends since {first_rel.created_at.strftime('%B %Y')}. "
                    "They've returned to the kingdom."
                ),
                "person": other.username,
                "user_id": other.id,
                "friendship_date": first_rel.created_at.isoformat(),
                "days_since_interaction": days_since,
            })

    surprises.sort(key=lambda x: x.get("type", ""), reverse=True)
    return {"surprises": surprises[:7], "total_surprises": len(surprises)}


@router.get("/personal-legend/{user_id}")
def personal_legend(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    legacy = db.query(MemberLegacy).filter(MemberLegacy.user_id == user.id).first()
    if not legacy:
        legacy = MemberLegacy(user_id=user.id)
        db.add(legacy)
        db.commit()
        db.refresh(legacy)

    recent_impacts = (
        db.query(RealWorldImpact)
        .filter(RealWorldImpact.user_id == user.id)
        .order_by(RealWorldImpact.occurred_at.desc())
        .limit(5)
        .all()
    )
    legend = {
        "legend_level": legacy.get_legacy_level_display(),
        "legacy_story": legacy.legacy_story or "Your story is still being written...",
        "epitaph": legacy.epitaph or "A member of the kingdom, contributing in their own unique way.",
        "creations": legacy.creations_count,
        "teachings": legacy.teachings_count,
        "mentorships": legacy.mentorship_count,
        "friendships_formed": legacy.friendships_formed,
        "lives_touched": legacy.lives_touched,
        "total_impact_score": legacy.total_impact_score,
        "kingdom_contributions": legacy.kingdom_contributions,
        "active_projects": legacy.active_legacy_projects,
        "completed_projects": legacy.completed_legacy_projects,
        "inherited_projects": legacy.legacy_projects_inherited,
        "wisdom_teachings": legacy.wisdom_teachings_count,
        "wisdom_impact": legacy.wisdom_impact_score,
        "traditions_established": legacy.traditions_established,
        "traditions_practiced": legacy.traditions_practiced,
        "joined_at": legacy.joined_at.isoformat(),
        "legacy_established_at": legacy.legacy_established_at.isoformat() if legacy.legacy_established_at else None,
        "last_legacy_activity": legacy.last_legacy_activity.isoformat() if legacy.last_legacy_activity else None,
        "recent_achievements": [
            {
                "title": imp.title,
                "category": imp.get_category_display(),
                "impact_score": imp.impact_score,
                "occurred_at": imp.occurred_at.isoformat(),
            }
            for imp in recent_impacts
        ],
    }
    return {"legend": legend}


@router.get("/contributions/leaderboard/{user_id}")
def contribution_leaderboard(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    top_contributors = (
        db.query(ContributionMetric)
        .options(joinedload(ContributionMetric.user))
        .order_by(ContributionMetric.total_points.desc())
        .limit(20)
        .all()
    )
    leaderboard = [
        {
            "user_id": m.user_id,
            "username": m.user.username if m.user else None,
            "reputation_level": m.get_reputation_level_display(),
            "total_contributions": m.total_contributions,
            "total_points": m.total_points,
            "helping_count": m.helping_count,
            "creating_count": m.creating_count,
            "teaching_count": m.teaching_count,
            "is_current_user": m.user_id == user.id,
        }
        for m in top_contributors
    ]

    user_metric = db.query(ContributionMetric).filter(ContributionMetric.user_id == user.id).first()
    if user_metric:
        user_rank = db.query(ContributionMetric).filter(ContributionMetric.total_points > user_metric.total_points).count() + 1
        user_contributions = {
            "reputation_level": user_metric.get_reputation_level_display(),
            "total_contributions": user_metric.total_contributions,
            "total_points": user_metric.total_points,
        }
    else:
        user_rank = 0
        user_contributions = {"reputation_level": "Helper", "total_contributions": 0, "total_points": 0}

    return {"leaderboard": leaderboard, "user_rank": user_rank, "user_contributions": user_contributions}


@router.post("/legacy/pass/{user_id}")
async def pass_legacy(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    body = await parse_json_body(request)
    to_user_id = body.get("to_user_id")
    passing_type = body.get("passing_type") or "stewardship"
    legacy_project_id = body.get("legacy_project_id")
    description = body.get("description") or ""

    to_user = None
    if to_user_id is not None:
        try:
            to_user = db.query(User).filter(User.id == int(to_user_id)).first()
        except (TypeError, ValueError):
            to_user = db.query(User).filter(User.username == str(to_user_id)).first()
    if not to_user:
        raise HTTPException(status_code=404, detail="Recipient not found")

    legacy_project = None
    if legacy_project_id:
        pid = parse_uuid(str(legacy_project_id), "legacy_project_id")
        legacy_project = db.query(LegacyProject).filter(LegacyProject.id == pid).first()
        if not legacy_project:
            raise HTTPException(status_code=404, detail="Legacy project not found")

    passing = LegacyPassing(
        from_member_id=user.id,
        to_member_id=to_user.id,
        passing_type=passing_type,
        legacy_project_id=legacy_project.id if legacy_project else None,
        description=description,
    )
    db.add(passing)
    if legacy_project and to_user not in (legacy_project.stewards or []):
        legacy_project.stewards.append(to_user)

    db.commit()
    db.refresh(passing)
    logger.info("User %s passed legacy to %s", user.username, to_user.username)
    return {
        "success": True,
        "passing_id": str(passing.id),
        "message": f"Legacy passed to {to_user.username}",
    }


@router.get("/kingdom-status/{user_id}")
def kingdom_status(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resolve_authorized_user(db, request, current_user, user_id)
    kingdom = get_or_create_kingdom(db)
    week_ago = utcnow() - timedelta(days=7)

    status_payload = {
        "kingdom_name": kingdom.name,
        "year": kingdom.year_count,
        "season": kingdom.current_season,
        "season_progress": kingdom.season_progress,
        "day": kingdom.day_count,
        "world_mood": kingdom.world_mood,
        "world_energy": kingdom.world_energy,
        "total_members": kingdom.total_members,
        "active_world_events": (
            db.query(WorldEvent)
            .filter(WorldEvent.kingdom_id == kingdom.id, WorldEvent.status.in_(["upcoming", "active", "ongoing"]))
            .count()
        ),
        "active_guilds": (
            db.query(Guild)
            .filter(Guild.status.in_(["active", "growing", "established", "legendary"]))
            .count()
        ),
        "active_relationships": db.query(Relationship).filter(Relationship.is_active.is_(True)).count(),
        "memories_created_this_week": db.query(LivingMemory).filter(LivingMemory.occurred_at >= week_ago).count(),
        "impacts_made_this_week": db.query(RealWorldImpact).filter(RealWorldImpact.occurred_at >= week_ago).count(),
        "is_alive": True,
    }
    return {"status": status_payload}
