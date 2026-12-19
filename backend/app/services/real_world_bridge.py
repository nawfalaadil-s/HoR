# Developer: Nawfal Aadil S (Co-Founder)
"""Real World Bridge — connects the digital kingdom with real-life actions and impact."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.base import utcnow
from app.models.kingdom import WorldEvent
from app.models.legacy import (
    CollaborativeMission,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    SeasonalFestival,
    WisdomTeaching,
)
from app.models.memory import MentorshipRelationship, RealWorldImpact
from app.models.user import User

logger = logging.getLogger("cassie")


class RealWorldBridge:
    """Bridges House of Ravana actions with real-world impact, time capsules, and archives."""

    def __init__(self, db: Session, user: User):
        self.db = db
        self.user = user

    def record_real_world_impact(
        self,
        category: str,
        title: str,
        description: str,
        impact_score: int = 1,
        related_users: list[int] | None = None,
        evidence: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        try:
            impact = RealWorldImpact(
                user_id=self.user.id,
                category=category,
                title=title,
                description=description,
                impact_score=impact_score,
                related_users=related_users or [],
                evidence=evidence or {},
                occurred_at=utcnow(),
            )
            self.db.add(impact)
            self.db.flush()

            self._update_legacy_for_impact(impact)
            self._check_kingdom_achievements(impact)
            self.db.commit()
            self.db.refresh(impact)

            return {
                "success": True,
                "impact_id": str(impact.id),
                "message": f"Your real-world impact has been recorded: {title}",
                "cassie_note": "Cassie celebrates your real-world contribution. The kingdom grows through you.",
            }
        except Exception as exc:
            self.db.rollback()
            logger.error("Error recording real-world impact: %s", exc)
            return {"success": False, "error": str(exc)}

    def _update_legacy_for_impact(self, impact: RealWorldImpact) -> None:
        legacy = self.db.query(MemberLegacy).filter(MemberLegacy.user_id == self.user.id).first()
        if not legacy:
            legacy = MemberLegacy(user_id=self.user.id)
            self.db.add(legacy)

        if impact.category == "friendship_formed":
            legacy.friendships_formed += 1
        elif impact.category == "people_helped":
            legacy.lives_touched += len(impact.related_users) if impact.related_users else 1
        elif impact.category == "learning_shared":
            legacy.teachings_count += 1
        elif impact.category == "mentorship":
            legacy.mentorship_count += 1
        elif impact.category == "creative_contribution":
            legacy.creations_count += 1

        legacy.total_impact_score += impact.impact_score
        self._update_legacy_level(legacy)
        legacy.last_legacy_activity = utcnow()

    def _update_legacy_level(self, legacy: MemberLegacy) -> None:
        score = legacy.total_impact_score
        if score >= 1000:
            legacy.legacy_level = "immortal"
        elif score >= 500:
            legacy.legacy_level = "legend"
        elif score >= 200:
            legacy.legacy_level = "elder"
        elif score >= 100:
            legacy.legacy_level = "contributor"
        elif score >= 50:
            legacy.legacy_level = "member"
        else:
            legacy.legacy_level = "newcomer"

    def _check_kingdom_achievements(self, impact: RealWorldImpact) -> None:
        return None

    def get_real_world_opportunities(self) -> list[dict[str, Any]]:
        return [
            {
                "type": "learning",
                "category": "Learn Something New",
                "title": "Share Your Knowledge",
                "description": "Teach someone a skill you've mastered. Write a guide, create a tutorial, or mentor someone.",
                "impact_score": 10,
                "cassie_note": "Cassie knows you have wisdom to share. Someone is waiting to learn from you.",
            },
            {
                "type": "volunteering",
                "category": "Volunteer Work",
                "title": "Help Your Community",
                "description": "Volunteer at a local organization, help a neighbor, or contribute to a cause you care about.",
                "impact_score": 15,
                "cassie_note": "Cassie believes in your kindness. The world needs more of it.",
            },
            {
                "type": "creativity",
                "category": "Create Something",
                "title": "Express Your Creativity",
                "description": "Create art, write a story, compose music, build something, or express yourself in any medium.",
                "impact_score": 10,
                "cassie_note": "Cassie has seen your creative potential. The world needs your unique vision.",
            },
            {
                "type": "health",
                "category": "Health & Wellness",
                "title": "Nurture Yourself",
                "description": "Take care of your physical or mental health. Exercise, meditate, rest, or practice self-care.",
                "impact_score": 5,
                "cassie_note": "Cassie cares about your wellbeing. You deserve care and attention too.",
            },
            {
                "type": "social",
                "category": "Connect in Person",
                "title": "Meet Someone",
                "description": "Organize a local meetup, have coffee with a friend, or connect with someone face-to-face.",
                "impact_score": 10,
                "cassie_note": "Cassie knows the magic of real-world connections. Someone would love to meet you.",
            },
            {
                "type": "service",
                "category": "Service to Others",
                "title": "Make a Difference",
                "description": "Help someone in need, donate to a cause, or contribute to your community in a meaningful way.",
                "impact_score": 20,
                "cassie_note": "Cassie has witnessed your compassion. Your service creates ripples of kindness.",
            },
            {
                "type": "personal",
                "category": "Personal Growth",
                "title": "Work on a Goal",
                "description": "Make progress on a personal goal. Learn a new skill, complete a project, or overcome a challenge.",
                "impact_score": 10,
                "cassie_note": "Cassie believes in your growth. Every step forward is a victory.",
            },
        ]

    def get_real_world_impact_history(self) -> list[dict[str, Any]]:
        impacts = (
            self.db.query(RealWorldImpact)
            .filter(RealWorldImpact.user_id == self.user.id)
            .order_by(RealWorldImpact.occurred_at.desc())
            .limit(20)
            .all()
        )
        return [
            {
                "id": str(i.id),
                "category": i.get_category_display(),
                "title": i.title,
                "description": i.description,
                "impact_score": i.impact_score,
                "lives_touched": len(i.related_users) if i.related_users else 0,
                "occurred_at": i.occurred_at.isoformat(),
                "verified": i.verified,
            }
            for i in impacts
        ]

    def get_real_world_impact_stats(self) -> dict[str, Any]:
        impacts = self.db.query(RealWorldImpact).filter(RealWorldImpact.user_id == self.user.id).all()
        total_score = (
            self.db.query(func.coalesce(func.sum(RealWorldImpact.impact_score), 0))
            .filter(RealWorldImpact.user_id == self.user.id)
            .scalar()
            or 0
        )
        stats: dict[str, Any] = {
            "total_impacts": len(impacts),
            "total_impact_score": total_score,
            "lives_touched": sum(len(i.related_users) if i.related_users else 0 for i in impacts),
            "by_category": {},
        }
        for impact in impacts:
            category = impact.get_category_display()
            bucket = stats["by_category"].setdefault(category, {"count": 0, "total_score": 0})
            bucket["count"] += 1
            bucket["total_score"] += impact.impact_score
        return stats

    def get_legacy_continuation_plan(self) -> dict[str, Any]:
        plan: dict[str, Any] = {
            "has_legacy_projects": False,
            "has_wisdom_teachings": False,
            "has_mentees": False,
            "recommendations": [],
        }
        projects = (
            self.db.query(LegacyProject)
            .filter(LegacyProject.creator_id == self.user.id, LegacyProject.is_active.is_(True))
            .all()
        )
        if projects:
            plan["has_legacy_projects"] = True
            for p in projects:
                plan["recommendations"].append({
                    "type": "legacy_project",
                    "title": f"Pass on '{p.title}'",
                    "description": f"Find a successor to continue your {p.get_project_type_display().lower()}.",
                    "project_id": str(p.id),
                })

        if self.db.query(WisdomTeaching).filter(WisdomTeaching.teacher_id == self.user.id).first():
            plan["has_wisdom_teachings"] = True
            plan["recommendations"].append({
                "type": "wisdom",
                "title": "Share Your Wisdom",
                "description": "Your teachings have impacted many. Consider creating a collection or finding students to pass them to.",
            })

        if (
            self.db.query(MentorshipRelationship)
            .filter(MentorshipRelationship.mentor_id == self.user.id, MentorshipRelationship.status == "active")
            .first()
        ):
            plan["has_mentees"] = True
            plan["recommendations"].append({
                "type": "mentorship",
                "title": "Graduate Your Mentees",
                "description": "Your mentees are growing. Help them become mentors themselves.",
            })

        if not plan["has_legacy_projects"]:
            plan["recommendations"].append({
                "type": "start_legacy",
                "title": "Start a Legacy Project",
                "description": "Create something that will outlast you. A project, a teaching, a tradition.",
            })
        return plan

    def get_wisdom_archive(self) -> list[dict[str, Any]]:
        teachings = (
            self.db.query(WisdomTeaching)
            .filter(WisdomTeaching.teacher_id == self.user.id)
            .order_by(WisdomTeaching.times_accessed.desc())
            .all()
        )
        return [
            {
                "id": str(t.id),
                "title": t.title,
                "type": t.get_teaching_type_display(),
                "description": t.description,
                "times_accessed": t.times_accessed,
                "students_count": len(t.students) if t.students else 0,
                "is_featured": t.is_featured,
                "is_timeless": t.is_timeless,
                "taught_at": t.taught_at.isoformat(),
            }
            for t in teachings
        ]

    def get_time_capsule_suggestions(self) -> list[dict[str, Any]]:
        return [
            {
                "type": "story",
                "title": "Write Your Story",
                "description": "Write the story of your journey in the kingdom. Your experiences, lessons, and growth.",
                "cassie_note": "Cassie knows your story matters. Future members will learn from your journey.",
            },
            {
                "type": "wisdom",
                "title": "Share Your Wisdom",
                "description": "Create a teaching or guide based on what you've learned. Pass on your knowledge.",
                "cassie_note": "Your wisdom could light the path for someone else.",
            },
            {
                "type": "tradition",
                "title": "Create a Tradition",
                "description": "Start a tradition that will continue after you're gone. A ritual, a celebration, a practice.",
                "cassie_note": "Traditions are the heart of the kingdom. Yours could last for generations.",
            },
            {
                "type": "creation",
                "title": "Build Something Lasting",
                "description": "Create a project, tool, or resource that will continue to help others.",
                "cassie_note": "Your creation could touch thousands of lives.",
            },
            {
                "type": "message",
                "title": "Leave a Message",
                "description": "Write a message to future members of the kingdom. Your words could inspire them.",
                "cassie_note": "Your words have power. Someone in the future needs to hear them.",
            },
        ]

    def get_mentorship_generations(self) -> dict[str, Any]:
        generations: dict[str, Any] = {"direct_mentees": [], "indirect_mentees": [], "total_impact": 0}
        direct = (
            self.db.query(MentorshipRelationship)
            .filter(MentorshipRelationship.mentor_id == self.user.id, MentorshipRelationship.status == "active")
            .all()
        )
        for m in direct:
            generations["direct_mentees"].append({
                "username": m.mentee.username if m.mentee else None,
                "user_id": m.mentee_id,
                "started_at": m.started_at.isoformat(),
                "sessions_completed": m.sessions_completed,
            })

        graduated = (
            self.db.query(MentorshipGraduation)
            .filter(MentorshipGraduation.mentor_id == self.user.id, MentorshipGraduation.mentee_became_mentor.is_(True))
            .all()
        )
        for grad in graduated:
            their = (
                self.db.query(MentorshipRelationship)
                .filter(MentorshipRelationship.mentor_id == grad.mentee_id, MentorshipRelationship.status == "active")
                .all()
            )
            for m in their:
                generations["indirect_mentees"].append({
                    "username": m.mentee.username if m.mentee else None,
                    "user_id": m.mentee_id,
                    "through": grad.mentee.username if grad.mentee else None,
                    "generation": 2,
                })

        generations["total_impact"] = len(generations["direct_mentees"]) + len(generations["indirect_mentees"])
        return generations

    def get_family_generations(self) -> dict[str, Any]:
        return {
            "family_members": [],
            "generations": 1,
            "family_legacy": "Your family's story in the kingdom is just beginning.",
        }

    def get_preserved_creations(self) -> list[dict[str, Any]]:
        creations = (
            self.db.query(LegacyProject)
            .filter(LegacyProject.creator_id == self.user.id, LegacyProject.is_active.is_(True))
            .order_by(LegacyProject.total_impact_score.desc())
            .all()
        )
        return [
            {
                "id": str(c.id),
                "title": c.title,
                "type": c.get_project_type_display(),
                "status": c.get_status_display(),
                "lives_touched": c.lives_touched,
                "times_used": c.times_used,
                "stewards": [u.username for u in (c.stewards or [])],
                "successor": c.successor.username if c.successor else None,
                "created_at": c.created_at.isoformat(),
            }
            for c in creations
        ]

    def get_wisdom_archives(self) -> list[dict[str, Any]]:
        teachings = (
            self.db.query(WisdomTeaching)
            .order_by(WisdomTeaching.times_accessed.desc(), WisdomTeaching.is_featured.desc())
            .limit(20)
            .all()
        )
        return [
            {
                "id": str(t.id),
                "title": t.title,
                "type": t.get_teaching_type_display(),
                "teacher": t.teacher.username if t.teacher else None,
                "description": (t.description or "")[:200],
                "times_accessed": t.times_accessed,
                "is_featured": t.is_featured,
                "is_timeless": t.is_timeless,
            }
            for t in teachings
        ]

    def create_time_capsule(
        self,
        title: str,
        content: str,
        open_date: datetime | None = None,
        capsule_type: str = "story",
    ) -> dict[str, Any]:
        try:
            legacy = LegacyProject(
                creator_id=self.user.id,
                title=title,
                description=content,
                project_type="wisdom",
                status="growing",
                content={
                    "type": capsule_type,
                    "content": content,
                    "open_date": open_date.isoformat() if open_date else None,
                },
            )
            self.db.add(legacy)
            self.db.commit()
            self.db.refresh(legacy)
            return {
                "success": True,
                "capsule_id": str(legacy.id),
                "message": f"Time capsule '{title}' has been created and will be preserved for the future.",
                "cassie_note": "Cassie will guard this capsule until the time is right to open it.",
            }
        except Exception as exc:
            self.db.rollback()
            logger.error("Error creating time capsule: %s", exc)
            return {"success": False, "error": str(exc)}

    def get_kingdom_history_archive(self) -> list[dict[str, Any]]:
        history: list[dict[str, Any]] = [
            {
                "type": "founding",
                "title": "The Kingdom Begins",
                "description": "House of Ravana was founded on the principle that every member matters.",
                "era": "Year 1",
                "significance": "legendary",
            }
        ]
        for f in self.db.query(SeasonalFestival).order_by(SeasonalFestival.year.desc(), SeasonalFestival.started_at.desc()).limit(10):
            history.append({
                "type": "festival",
                "title": f.title,
                "description": f.lore or (f.description or "")[:200],
                "era": f"Year {f.year}",
                "occurred_at": f.started_at.isoformat(),
            })
        for e in self.db.query(WorldEvent).filter(WorldEvent.status.in_(["completed", "legendary"])).order_by(WorldEvent.ended_at.desc()).limit(10):
            history.append({
                "type": "world_event",
                "title": e.title,
                "description": e.lore or (e.description or "")[:200],
                "era": "Kingdom Era",
                "significance": e.get_status_display(),
            })
        for m in self.db.query(CollaborativeMission).filter(CollaborativeMission.status.in_(["completed", "legendary"])).order_by(CollaborativeMission.completed_at.desc()).limit(10):
            history.append({
                "type": "mission",
                "title": m.title,
                "description": (m.description or "")[:200],
                "era": "Current Era",
                "participants": m.participants_count,
            })
        return history[:20]
