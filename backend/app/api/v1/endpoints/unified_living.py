# Developer: Nawfal Aadil S (Co-Founder)
"""Unified Living Experience FastAPI endpoints — single source of truth for the kingdom."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user
from app.db.base import utcnow
from app.db.session import get_db
from app.models.kingdom import (
    Guild,
    GuildMembership,
    UserDiscovery,
    WorldEvent,
)
from app.models.legacy import (
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    SeasonalFestival,
)
from app.models.memory import Contribution, CouncilMember, LivingMemory, RealWorldImpact, UserSkill
from app.models.onboarding import OnboardingJourney, PathChoice, Relationship, RelationshipMilestone, StrengthDiscovery
from app.models.quest import QuestCompletion, UserQuest
from app.models.user import User
from app.models.wellbeing import BurnoutIndicator, LonelinessSignal, MoodCheck, OverwhelmSignal
from app.repositories.base import get_or_create_kingdom
from app.services.civilization_system import CivilizationSystem
from app.services.legacy_continuation import LegacyContinuationSystem
from app.services.real_world_bridge import RealWorldBridge
from app.utils.helpers import parse_json_body, resolve_authorized_user

logger = logging.getLogger("cassie")
router = APIRouter(tags=["unified-living"])


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


class UnifiedLivingExperience:
    """Orchestrates quests, relationships, memories, wellbeing, legacy, and kingdom state."""

    def __init__(self, db: Session, user: User):
        self.db = db
        self.user = user
        self.kingdom = get_or_create_kingdom(db)
        self.context = self._build_comprehensive_context()

    def _build_comprehensive_context(self) -> dict[str, Any]:
        context: dict[str, Any] = {
            "user_id": self.user.id,
            "username": self.user.username,
            "timestamp": utcnow().isoformat(),
        }

        journey = self.db.query(OnboardingJourney).filter(OnboardingJourney.user_id == self.user.id).first()
        context["journey"] = (
            {
                "path_type": journey.chosen_path,
                "interest_areas": journey.interest_areas,
                "strengths": journey.discovered_strengths,
                "completed": journey.completed_at is not None or journey.current_stage == "completed",
            }
            if journey
            else None
        )

        path = self.db.query(PathChoice).filter(PathChoice.user_id == self.user.id).first()
        context["path"] = (
            {
                "path_type": path.path_type,
                "path_name": path.get_path_type_display(),
                "chosen_at": path.chosen_at.isoformat(),
            }
            if path
            else None
        )

        relationships = (
            self.db.query(Relationship)
            .filter(
                or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id),
                Relationship.is_active.is_(True),
            )
            .all()
        )
        close_levels = {"close_friend", "trusted", "bonded", "lifelong"}
        context["relationships"] = {
            "total": len(relationships),
            "close_friends": sum(1 for r in relationships if r.trust_level in close_levels),
            "trust_levels": [r.trust_level for r in relationships],
        }

        active_quests = (
            self.db.query(UserQuest)
            .filter(
                UserQuest.user_id == self.user.id,
                UserQuest.status.in_(["available", "active", "in_progress"]),
            )
            .all()
        )
        completed_quests = self.db.query(QuestCompletion).filter(QuestCompletion.user_id == self.user.id).all()
        context["quests"] = {
            "active_count": len(active_quests),
            "completed_count": len(completed_quests),
            "total_xp": sum(q.xp_awarded for q in completed_quests),
        }

        guilds = (
            self.db.query(GuildMembership)
            .options(joinedload(GuildMembership.guild))
            .filter(GuildMembership.user_id == self.user.id, GuildMembership.is_active.is_(True))
            .all()
        )
        context["guilds"] = {
            "count": len(guilds),
            "names": [g.guild.name for g in guilds if g.guild],
        }

        discoveries = (
            self.db.query(UserDiscovery)
            .options(joinedload(UserDiscovery.discovery))
            .filter(UserDiscovery.user_id == self.user.id)
            .order_by(UserDiscovery.discovered_at.desc())
            .all()
        )
        context["discoveries"] = {
            "count": len(discoveries),
            "recent": [d.discovery.name for d in discoveries[:5] if d.discovery],
        }

        contributions = (
            self.db.query(Contribution)
            .filter(Contribution.user_id == self.user.id, Contribution.verified.is_(True))
            .all()
        )
        context["contributions"] = {
            "count": len(contributions),
            "total_points": sum(c.points_earned for c in contributions),
        }

        impacts = self.db.query(RealWorldImpact).filter(RealWorldImpact.user_id == self.user.id).all()
        context["real_world_impact"] = {
            "count": len(impacts),
            "total_score": sum(i.impact_score for i in impacts),
            "lives_touched": sum(len(i.related_users) if i.related_users else 0 for i in impacts),
        }

        legacy = self.db.query(MemberLegacy).filter(MemberLegacy.user_id == self.user.id).first()
        if legacy:
            context["legacy"] = {
                "level": legacy.legacy_level,
                "level_display": legacy.get_legacy_level_display(),
                "total_impact_score": legacy.total_impact_score,
                "creations_count": legacy.creations_count,
                "teachings_count": legacy.teachings_count,
                "mentorship_count": legacy.mentorship_count,
                "friendships_formed": legacy.friendships_formed,
                "lives_touched": legacy.lives_touched,
            }
        else:
            context["legacy"] = {
                "level": "newcomer",
                "level_display": "Newcomer",
                "total_impact_score": 0,
            }

        recent_mood = (
            self.db.query(MoodCheck)
            .filter(MoodCheck.user_id == self.user.id)
            .order_by(MoodCheck.checked_at.desc())
            .first()
        )
        context["wellbeing"] = {
            "current_mood": recent_mood.mood_level if recent_mood else "good",
            "has_burnout": (
                self.db.query(BurnoutIndicator.id)
                .filter(BurnoutIndicator.user_id == self.user.id, BurnoutIndicator.is_resolved.is_(False))
                .first()
                is not None
            ),
            "has_overwhelm": (
                self.db.query(OverwhelmSignal.id)
                .filter(OverwhelmSignal.user_id == self.user.id, OverwhelmSignal.is_resolved.is_(False))
                .first()
                is not None
            ),
            "has_loneliness": (
                self.db.query(LonelinessSignal.id)
                .filter(LonelinessSignal.user_id == self.user.id, LonelinessSignal.is_resolved.is_(False))
                .first()
                is not None
            ),
        }

        memories = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == self.user.id)
            .order_by(LivingMemory.occurred_at.desc())
            .all()
        )
        context["memories"] = {
            "total_count": len(memories),
            "recent": [
                {
                    "title": m.title,
                    "memory_type": m.memory_type,
                    "occurred_at": m.occurred_at.isoformat(),
                }
                for m in memories[:5]
            ],
        }

        council_rows = (
            self.db.query(CouncilMember)
            .filter(CouncilMember.user_id == self.user.id, CouncilMember.is_active.is_(True))
            .all()
        )
        context["council"] = {
            "is_member": len(council_rows) > 0,
            "roles": [c.role for c in council_rows],
        }

        skills = self.db.query(UserSkill).filter(UserSkill.user_id == self.user.id).all()
        context["skills"] = {
            "count": len(skills),
            "teaching": sum(1 for s in skills if s.proficiency == "teaching"),
            "proficient": sum(1 for s in skills if s.proficiency == "proficient"),
        }
        return context

    def get_kingdom_home(self) -> dict[str, Any]:
        recs = self._orchestrate_recommendations()
        status_payload = self._orchestrate_kingdom_status()
        return {
            "why_am_i_here": self._orchestrate_daily_purpose(),
            "who_needs_me": recs,
            "who_remembered_me": self._orchestrate_memories(),
            "what_changed": status_payload,
            "what_will_i_create": {
                "opportunities": recs,
                "serendipity": self._orchestrate_serendipity(),
            },
            "kingdom": {
                "greeting": self._get_greeting(),
                "status": status_payload,
                "active_events": self._get_active_events(),
                "upcoming_festivals": self._get_upcoming_festivals(),
            },
            "connections": self._orchestrate_connections(),
            "surprises": self._orchestrate_surprises(),
            "user_context": self.context,
            "generated_at": utcnow().isoformat(),
            "cassie_presence": (
                "Cassie is here, watching over the kingdom, connecting hearts and creating moments of meaning."
            ),
        }

    def _orchestrate_daily_purpose(self) -> dict[str, Any]:
        wellbeing = self.context.get("wellbeing", {})
        if wellbeing.get("has_burnout") or wellbeing.get("has_overwhelm"):
            return {
                "message": "Today is about gentle rest and reflection. You've been working hard, and that's valuable.",
                "suggested_action": "Take a moment to breathe, journal, or simply be present with yourself.",
                "cassie_insight": "Cassie noticed you've been pushing yourself. Rest is part of growth.",
                "type": "rest",
            }
        mood = wellbeing.get("current_mood", "good")
        if mood in ["low", "struggling"]:
            return {
                "message": "Even on difficult days, small steps matter. Your presence in the kingdom matters.",
                "suggested_action": "Consider a gentle quest or reach out to someone who cares about you.",
                "cassie_insight": "Cassie is here for you. Sometimes the bravest thing is to ask for help.",
                "type": "support",
            }
        if self.context.get("quests", {}).get("active_count", 0) > 0:
            path = (self.context.get("path") or {}).get("path_name", "member")
            return {
                "message": f"Continue your journey as a {path}. The kingdom grows because of you.",
                "suggested_action": "Focus on your active quests, help a friend, or contribute to the community.",
                "cassie_insight": "You're making progress. Every step forward matters.",
                "type": "progress",
            }
        return {
            "message": "A fresh day in the kingdom awaits. Your unique gifts are needed here.",
            "suggested_action": "Explore the kingdom, connect with a friend, or discover something new.",
            "cassie_insight": "Cassie has been thinking about you. There are new paths waiting to be discovered.",
            "type": "exploration",
        }

    def _orchestrate_recommendations(self) -> list[dict[str, Any]]:
        recommendations: list[dict[str, Any]] = []
        if self.context.get("quests", {}).get("active_count", 0) < 3:
            recommendations.append({
                "type": "quest",
                "priority": "high",
                "title": "New Quest Available",
                "description": "The kingdom has a new quest for you. Accept it to continue your journey.",
                "action": "view_quests",
                "cassie_note": "Cassie selected this quest based on your strengths and the kingdom's needs.",
            })
        if self.context.get("relationships", {}).get("total", 0) < 3:
            recommendations.append({
                "type": "social",
                "priority": "medium",
                "title": "Build Connections",
                "description": "The kingdom is more vibrant with friends. Consider connecting with fellow members.",
                "action": "explore_community",
                "cassie_note": "Cassie noticed you might enjoy meeting new people who share your interests.",
            })
        if self.context.get("guilds", {}).get("count", 0) == 0:
            recommendations.append({
                "type": "guild",
                "priority": "medium",
                "title": "Join a Guild",
                "description": "Guilds are communities of shared purpose. Find one that resonates with you.",
                "action": "browse_guilds",
                "cassie_note": "Cassie thinks you'd thrive in a community that shares your passions.",
            })
        if self.context.get("discoveries", {}).get("count", 0) < 3:
            recommendations.append({
                "type": "exploration",
                "priority": "low",
                "title": "Explore the Kingdom",
                "description": "Hidden discoveries await those who explore. Venture forth and see what you find.",
                "action": "explore",
                "cassie_note": "Cassie senses curiosity in you. The kingdom has secrets waiting to be found.",
            })
        if self.context.get("contributions", {}).get("count", 0) < 5:
            recommendations.append({
                "type": "contribution",
                "priority": "medium",
                "title": "Share Your Gifts",
                "description": "Your unique skills could help others. Consider making a contribution.",
                "action": "view_opportunities",
                "cassie_note": "Cassie believes your talents could light up someone else's journey.",
            })
        if self.context.get("legacy", {}).get("level", "newcomer") in ["newcomer", "member"]:
            recommendations.append({
                "type": "legacy",
                "priority": "low",
                "title": "Build Your Legacy",
                "description": "Start creating something that outlasts you. A teaching, a project, a tradition.",
                "action": "explore_legacy",
                "cassie_note": "Cassie sees potential in you to leave a lasting mark on the kingdom.",
            })
        return recommendations

    def _orchestrate_memories(self) -> list[dict[str, Any]]:
        now = utcnow()
        memories: list[dict[str, Any]] = []
        recent = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == self.user.id)
            .order_by(LivingMemory.occurred_at.desc())
            .limit(5)
            .all()
        )
        for m in recent:
            memories.append({
                "type": "recent",
                "title": m.title,
                "description": m.description,
                "memory_type": m.memory_type,
                "occurred_at": m.occurred_at.isoformat(),
                "cassie_note": self._get_memory_insight(m),
            })

        for m in self.db.query(LivingMemory).filter(LivingMemory.user_id == self.user.id).all():
            if m.occurred_at.month == now.month and m.occurred_at.day == now.day:
                years_ago = now.year - m.occurred_at.year
                memories.append({
                    "type": "anniversary",
                    "title": f"Anniversary: {m.title}",
                    "description": f"{years_ago} year{'s' if years_ago > 1 else ''} ago today: {m.description}",
                    "memory_type": m.memory_type,
                    "occurred_at": m.occurred_at.isoformat(),
                    "cassie_note": f"Cassie remembered this moment from {years_ago} year{'s' if years_ago > 1 else ''} ago.",
                })

        old_rels = (
            self.db.query(Relationship)
            .filter(
                or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id),
                Relationship.is_active.is_(True),
                Relationship.last_interaction < now - timedelta(days=60),
            )
            .order_by(Relationship.last_interaction.asc())
            .limit(3)
            .all()
        )
        for rel in old_rels:
            other = rel.user_b if rel.user_a_id == self.user.id else rel.user_a
            if other:
                memories.append({
                    "type": "forgotten_friend",
                    "title": f"{other.username} has been on your mind",
                    "description": f"You've been friends for {rel.total_interactions} interactions. It's been a while.",
                    "memory_type": "meaningful_conversation",
                    "occurred_at": rel.last_interaction.isoformat() if rel.last_interaction else None,
                    "cassie_note": (
                        f"Cassie noticed you haven't connected with {other.username} recently. "
                        "They might appreciate hearing from you."
                    ),
                })
        return memories[:10]

    def _get_memory_insight(self, memory: LivingMemory) -> str:
        insights = {
            "first_friend": "This is where your journey in the kingdom began.",
            "first_guild": "You found your community here.",
            "first_quest": "Your first step into the kingdom's adventures.",
            "first_project": "You created something meaningful here.",
            "anniversary": "A moment worth remembering year after year.",
            "meaningful_conversation": "Words that changed both of you.",
            "milestone": "A marker of how far you've come.",
            "achievement": "Your dedication paid off.",
        }
        return insights.get(memory.memory_type, "A moment that shaped your journey.")

    def _orchestrate_connections(self) -> list[dict[str, Any]]:
        connections: list[dict[str, Any]] = []
        memories = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == self.user.id)
            .order_by(LivingMemory.occurred_at.desc())
            .limit(50)
            .all()
        )
        added = 0
        for memory in memories:
            if not memory.context_data or "related_user_id" not in memory.context_data:
                continue
            rel_uid = memory.context_data.get("related_user_id")
            if rel_uid and rel_uid != self.user.id:
                try:
                    related_user = self.db.query(User).filter(User.id == int(rel_uid)).first()
                except (TypeError, ValueError):
                    related_user = None
                if related_user:
                    connections.append({
                        "type": "memory_person",
                        "connection": f"You share a memory with {related_user.username}",
                        "person": related_user.username,
                        "user_id": related_user.id,
                        "strength": "strong",
                        "cassie_note": f"Cassie remembered this moment you shared with {related_user.username}.",
                    })
                    added += 1
                    if added >= 5:
                        break

        completed = (
            self.db.query(QuestCompletion)
            .options(joinedload(QuestCompletion.quest_template))
            .filter(QuestCompletion.user_id == self.user.id)
            .all()
        )
        quest_types = {c.quest_template.quest_type for c in completed if c.quest_template}
        if quest_types:
            from app.models.quest import QuestTemplate

            other_ids = (
                self.db.query(QuestCompletion.user_id)
                .join(QuestTemplate)
                .filter(QuestTemplate.quest_type.in_(list(quest_types)), QuestCompletion.user_id != self.user.id)
                .distinct()
                .limit(5)
                .all()
            )
            for (oid,) in other_ids:
                other_user = self.db.query(User).filter(User.id == oid).first()
                if other_user:
                    connections.append({
                        "type": "quest_person",
                        "connection": f"{other_user.username} also completed similar quests",
                        "person": other_user.username,
                        "user_id": other_user.id,
                        "strength": "medium",
                        "cassie_note": f"Cassie noticed you and {other_user.username} walk similar paths.",
                    })
        return connections[:15]

    def _orchestrate_serendipity(self) -> list[dict[str, Any]]:
        now = utcnow()
        moments: list[dict[str, Any]] = []
        user_strengths = [
            s.strength_category for s in self.db.query(StrengthDiscovery).filter(StrengthDiscovery.user_id == self.user.id).all()
        ]
        if user_strengths:
            moments.append({
                "type": "perfect_timing",
                "title": "Someone needs your guidance",
                "description": f"Your strengths in {', '.join(user_strengths[:2])} could help someone today.",
                "serendipity_score": 85,
                "cassie_note": "Cassie sensed an opportunity for you to share your gifts.",
            })

        old_friend = (
            self.db.query(Relationship)
            .filter(
                or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id),
                Relationship.is_active.is_(True),
                Relationship.last_interaction < now - timedelta(days=30),
            )
            .order_by(Relationship.last_interaction.asc())
            .first()
        )
        if old_friend:
            other = old_friend.user_b if old_friend.user_a_id == self.user.id else old_friend.user_a
            if other:
                days_since = (now - _aware(old_friend.last_interaction)).days if old_friend.last_interaction else 999
                moments.append({
                    "type": "reconnection",
                    "title": f"{other.username} has been on your mind",
                    "description": f"It's been {days_since} days since you connected. They might appreciate hearing from you.",
                    "person": other.username,
                    "user_id": other.id,
                    "serendipity_score": 90,
                    "cassie_note": f"Cassie sensed a connection waiting to be renewed with {other.username}.",
                })
        return moments[:5]

    def _orchestrate_surprises(self) -> list[dict[str, Any]]:
        now = utcnow()
        surprises: list[dict[str, Any]] = []
        user_rels = (
            self.db.query(Relationship)
            .filter(or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id), Relationship.is_active.is_(True))
            .all()
        )
        rel_ids = [r.id for r in user_rels]
        if rel_ids:
            milestones = (
                self.db.query(RelationshipMilestone)
                .options(joinedload(RelationshipMilestone.relationship_obj))
                .filter(
                    RelationshipMilestone.relationship_id.in_(rel_ids),
                    RelationshipMilestone.occurred_at >= now - timedelta(days=7),
                )
                .order_by(RelationshipMilestone.occurred_at.desc())
                .limit(3)
                .all()
            )
            for m in milestones:
                rel = m.relationship_obj
                other = rel.user_b if rel.user_a_id == self.user.id else rel.user_a
                if other:
                    surprises.append({
                        "type": "remembered",
                        "title": f"{other.username} remembered you",
                        "description": m.description,
                        "milestone_type": m.get_milestone_type_display(),
                        "occurred_at": m.occurred_at.isoformat(),
                        "cassie_note": f"Cassie wanted you to know that {other.username} is thinking of you.",
                    })

        deepened = (
            self.db.query(Relationship)
            .filter(
                or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id),
                Relationship.is_active.is_(True),
                Relationship.trust_level.in_(["close_friend", "trusted", "bonded", "lifelong"]),
                Relationship.updated_at >= now - timedelta(days=7),
            )
            .order_by(Relationship.updated_at.desc())
            .limit(3)
            .all()
        )
        for rel in deepened:
            other = rel.user_b if rel.user_a_id == self.user.id else rel.user_a
            if other:
                surprises.append({
                    "type": "friendship_grew",
                    "title": f"Your friendship with {other.username} deepened",
                    "description": f"You've reached {rel.get_trust_level_display()} level. Trust is built through shared experiences.",
                    "trust_level": rel.trust_level,
                    "trust_score": rel.trust_score,
                    "occurred_at": rel.updated_at.isoformat() if rel.updated_at else None,
                    "cassie_note": f"Cassie celebrated this moment of connection with you and {other.username}.",
                })

        graduations = (
            self.db.query(MentorshipGraduation)
            .options(joinedload(MentorshipGraduation.mentee))
            .filter(
                MentorshipGraduation.mentor_id == self.user.id,
                MentorshipGraduation.mentee_became_mentor.is_(True),
                MentorshipGraduation.graduated_at >= now - timedelta(days=30),
            )
            .order_by(MentorshipGraduation.graduated_at.desc())
            .limit(3)
            .all()
        )
        for g in graduations:
            if g.mentee:
                surprises.append({
                    "type": "student_became_mentor",
                    "title": f"{g.mentee.username} became a mentor",
                    "description": "Your guidance helped them grow. Now they're passing it forward.",
                    "mentee": g.mentee.username,
                    "mentee_id": g.mentee_id,
                    "occurred_at": g.graduated_at.isoformat(),
                    "cassie_note": f"Cassie witnessed your legacy continue through {g.mentee.username}.",
                })

        legacies = (
            self.db.query(LegacyProject)
            .filter(
                LegacyProject.creator_id == self.user.id,
                LegacyProject.status.in_(["established", "enduring", "legendary"]),
                LegacyProject.last_updated >= now - timedelta(days=30),
            )
            .order_by(LegacyProject.last_updated.desc())
            .limit(3)
            .all()
        )
        for legacy in legacies:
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
                "cassie_note": f"Cassie watched your creation '{legacy.title}' continue to touch lives.",
            })

        new_disc = (
            self.db.query(UserDiscovery)
            .options(joinedload(UserDiscovery.discovery))
            .filter(UserDiscovery.user_id == self.user.id, UserDiscovery.discovered_at >= now - timedelta(days=30))
            .order_by(UserDiscovery.discovered_at.desc())
            .limit(3)
            .all()
        )
        for ud in new_disc:
            if ud.discovery:
                surprises.append({
                    "type": "place_reopened",
                    "title": f"You discovered: {ud.discovery.name}",
                    "description": ud.discovery.lore or (ud.discovery.description or "")[:200],
                    "location": ud.discovery.location,
                    "occurred_at": ud.discovered_at.isoformat(),
                    "cassie_note": f"Cassie guided you to a hidden place: {ud.discovery.name}.",
                })

        festivals = (
            self.db.query(SeasonalFestival)
            .filter(SeasonalFestival.started_at >= now - timedelta(days=7), SeasonalFestival.started_at <= now + timedelta(days=7))
            .order_by(SeasonalFestival.started_at.asc())
            .limit(3)
            .all()
        )
        for festival in festivals:
            surprises.append({
                "type": "festival_begins",
                "title": f"{festival.title} is beginning",
                "description": festival.lore or (festival.description or "")[:200],
                "festival_type": festival.get_festival_type_display(),
                "started_at": festival.started_at.isoformat(),
                "activities": (festival.activities or [])[:3],
                "cassie_note": f"Cassie invites you to celebrate {festival.title} with the kingdom.",
            })

        first_friendship = (
            self.db.query(Relationship)
            .filter(or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id), Relationship.is_active.is_(True))
            .order_by(Relationship.created_at.asc())
            .first()
        )
        if first_friendship:
            other = first_friendship.user_b if first_friendship.user_a_id == self.user.id else first_friendship.user_a
            days_since = (now - _aware(first_friendship.last_interaction)).days if first_friendship.last_interaction else 999
            if days_since > 14 and other:
                surprises.append({
                    "type": "first_friend_returned",
                    "title": f"{other.username} - your first friend - is back",
                    "description": (
                        f"You've been friends since {first_friendship.created_at.strftime('%B %Y')}. "
                        "They've returned to the kingdom."
                    ),
                    "person": other.username,
                    "user_id": other.id,
                    "friendship_date": first_friendship.created_at.isoformat(),
                    "days_since_interaction": days_since,
                    "cassie_note": f"Cassie noticed your first friend {other.username} has returned. What a beautiful moment.",
                })

        return surprises[:7]

    def _orchestrate_kingdom_status(self) -> dict[str, Any]:
        week_ago = utcnow() - timedelta(days=7)
        return {
            "kingdom_name": self.kingdom.name,
            "year": self.kingdom.year_count,
            "season": self.kingdom.current_season,
            "season_progress": self.kingdom.season_progress,
            "day": self.kingdom.day_count,
            "world_mood": self.kingdom.world_mood,
            "world_energy": self.kingdom.world_energy,
            "total_members": self.kingdom.total_members,
            "active_world_events": (
                self.db.query(WorldEvent)
                .filter(WorldEvent.kingdom_id == self.kingdom.id, WorldEvent.status.in_(["upcoming", "active", "ongoing"]))
                .count()
            ),
            "active_guilds": self.db.query(Guild).filter(Guild.status.in_(["active", "growing", "established", "legendary"])).count(),
            "active_relationships": self.db.query(Relationship).filter(Relationship.is_active.is_(True)).count(),
            "memories_created_this_week": self.db.query(LivingMemory).filter(LivingMemory.occurred_at >= week_ago).count(),
            "impacts_made_this_week": self.db.query(RealWorldImpact).filter(RealWorldImpact.occurred_at >= week_ago).count(),
            "is_alive": True,
            "cassie_watching": True,
        }

    def _get_greeting(self) -> dict[str, Any]:
        last_memory = (
            self.db.query(LivingMemory)
            .filter(LivingMemory.user_id == self.user.id)
            .order_by(LivingMemory.occurred_at.desc())
            .first()
        )
        if not last_memory:
            return {
                "type": "first_visit",
                "message": "Welcome, traveler. The kingdom has been waiting for you.",
                "ritual": "Welcome Ceremony",
                "cassie_welcome": "Cassie greets you with open arms. Your journey begins now.",
            }

        now = utcnow()
        days_since = (now - (_aware(last_memory.occurred_at) or now)).days
        greeting: dict[str, Any] = {
            "type": "standard",
            "message": f"Welcome back, {self.user.username}.",
            "ritual": "Daily Return",
            "cassie_welcome": "Cassie noticed you're back. Your presence matters.",
        }
        if days_since == 0:
            greeting.update({
                "type": "returning_today",
                "message": f"Welcome back, {self.user.username}. The kingdom feels brighter with you here.",
                "ritual": "Daily Return",
                "cassie_welcome": "Cassie noticed you're back. Your presence matters.",
            })
        elif days_since < 7:
            greeting.update({
                "type": "returning_soon",
                "message": f"Welcome back, {self.user.username}. We've missed you.",
                "ritual": "Friendly Return",
                "cassie_welcome": "Cassie is glad you're back. Let's see what changed while you were away.",
            })
        elif days_since < 30:
            greeting.update({
                "type": "returning",
                "message": f"Welcome home, {self.user.username}. The kingdom has changed in your absence.",
                "ritual": "Homecoming",
                "cassie_welcome": "Cassie has been keeping track of the kingdom's changes for you.",
            })
        else:
            greeting.update({
                "type": "long_return",
                "message": f"Welcome back, {self.user.username}. It's been too long.",
                "ritual": "Grand Homecoming",
                "cassie_welcome": "Cassie is overjoyed to see you. So much has happened!",
            })

        active_festival = (
            self.db.query(SeasonalFestival)
            .filter(SeasonalFestival.started_at <= now, SeasonalFestival.ended_at >= now)
            .first()
        )
        if active_festival:
            greeting["message"] += f" {active_festival.title} is underway!"
            greeting["ritual"] = f"Festival Greeting - {active_festival.title}"
        return greeting

    def _get_active_events(self) -> list[dict[str, Any]]:
        events = (
            self.db.query(WorldEvent)
            .filter(WorldEvent.kingdom_id == self.kingdom.id, WorldEvent.status.in_(["upcoming", "active", "ongoing"]))
            .order_by(WorldEvent.started_at.desc())
            .limit(5)
            .all()
        )
        return [
            {
                "title": e.title,
                "type": e.get_event_type_display(),
                "description": e.lore or (e.description or "")[:200],
                "status": e.get_status_display(),
            }
            for e in events
        ]

    def _get_upcoming_festivals(self) -> list[dict[str, Any]]:
        now = utcnow()
        festivals = (
            self.db.query(SeasonalFestival)
            .filter(SeasonalFestival.started_at >= now - timedelta(days=7), SeasonalFestival.started_at <= now + timedelta(days=30))
            .order_by(SeasonalFestival.started_at.asc())
            .limit(5)
            .all()
        )
        return [
            {
                "title": f.title,
                "type": f.get_festival_type_display(),
                "season": f.season,
                "year": f.year,
                "started_at": f.started_at.isoformat(),
            }
            for f in festivals
        ]


@router.get("/home/{user_id}")
def kingdom_home_unified(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    experience = UnifiedLivingExperience(db, user)
    return {"home": experience.get_kingdom_home()}


@router.get("/cassie-moment/{user_id}/{moment_type}")
def cassie_moment_unified(
    user_id: str,
    moment_type: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    experience = UnifiedLivingExperience(db, user)
    if moment_type == "surprise":
        data: dict[str, Any] = {"surprises": experience._orchestrate_surprises()}
    elif moment_type == "serendipity":
        data = {"serendipity": experience._orchestrate_serendipity()}
    elif moment_type == "memory":
        data = {"memories": experience._orchestrate_memories()}
    elif moment_type == "connection":
        data = {"connections": experience._orchestrate_connections()}
    else:
        raise HTTPException(status_code=400, detail="Unknown moment type")

    data["cassie_note"] = "Cassie is always here, creating moments of meaning."
    data["timestamp"] = utcnow().isoformat()
    return data


@router.get("/culture/{user_id}")
def kingdom_culture_unified(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resolve_authorized_user(db, request, current_user, user_id)
    civilization = CivilizationSystem(db)
    return {"culture": civilization.get_community_identity()}


@router.get("/legacy-report/{user_id}")
def legacy_report_unified(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    legacy = LegacyContinuationSystem(db, user)
    return {"legacy_report": legacy.get_legacy_impact_report()}


@router.post("/real-world-impact/{user_id}")
async def record_real_world_impact_unified(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = resolve_authorized_user(db, request, current_user, user_id)
    body = await parse_json_body(request)
    category = body.get("category")
    title = body.get("title")
    description = body.get("description")
    if not category or not title or not description:
        raise HTTPException(status_code=400, detail="Missing required fields")

    bridge = RealWorldBridge(db, user)
    return bridge.record_real_world_impact(
        category=category,
        title=title,
        description=description,
        impact_score=int(body.get("impact_score", 1)),
        related_users=body.get("related_users", []),
        evidence=body.get("evidence", {}),
    )
