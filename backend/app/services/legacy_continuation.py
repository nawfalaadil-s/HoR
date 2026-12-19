# Developer: Nawfal Aadil S (Co-Founder)
"""Legacy Continuation System — ensures legacy endures across successors and generations."""

from __future__ import annotations

import logging
from typing import Any

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.db.base import utcnow
from app.models.kingdom import WorldEvent
from app.models.legacy import (
    CollaborativeMission,
    KingdomTradition,
    LegacyPassing,
    LegacyProject,
    MemberLegacy,
    MentorshipGraduation,
    SeasonalFestival,
    WisdomTeaching,
)
from app.models.memory import LivingMemory, MentorshipRelationship, RealWorldImpact
from app.models.onboarding import Relationship
from app.models.user import User

logger = logging.getLogger("cassie")


class LegacyContinuationSystem:
    """Tracks successors, mentorship ripples, preserved creations, wisdom, and impact reports."""

    def __init__(self, db: Session, user: User):
        self.db = db
        self.user = user

    def get_legacy_continuation_plan(self) -> dict[str, Any]:
        return {
            "current_legacy": self._get_current_legacy(),
            "successors": self._get_successors(),
            "mentorship_generations": self._get_mentorship_generations(),
            "preserved_creations": self._get_preserved_creations(),
            "wisdom_teachings": self._get_wisdom_teachings(),
            "recommendations": self._get_legacy_recommendations(),
        }

    def _get_current_legacy(self) -> dict[str, Any]:
        legacy = self.db.query(MemberLegacy).filter(MemberLegacy.user_id == self.user.id).first()
        if not legacy:
            return {
                "level": "Newcomer",
                "legacy_level": "newcomer",
                "total_impact_score": 0,
                "message": "Your legacy journey is just beginning.",
            }
        return {
            "level": legacy.get_legacy_level_display(),
            "legacy_level": legacy.legacy_level,
            "total_impact_score": legacy.total_impact_score,
            "creations_count": legacy.creations_count,
            "teachings_count": legacy.teachings_count,
            "mentorship_count": legacy.mentorship_count,
            "friendships_formed": legacy.friendships_formed,
            "lives_touched": legacy.lives_touched,
            "active_projects": legacy.active_legacy_projects,
            "completed_projects": legacy.completed_legacy_projects,
            "wisdom_teachings": legacy.wisdom_teachings_count,
            "traditions_established": legacy.traditions_established,
            "legacy_story": legacy.legacy_story or "Your story is still being written...",
            "joined_at": legacy.joined_at.isoformat(),
            "last_legacy_activity": legacy.last_legacy_activity.isoformat() if legacy.last_legacy_activity else None,
        }

    def _get_successors(self) -> list[dict[str, Any]]:
        successors: list[dict[str, Any]] = []
        passings = (
            self.db.query(LegacyPassing)
            .filter(LegacyPassing.from_member_id == self.user.id)
            .order_by(LegacyPassing.passed_at.desc())
            .all()
        )
        for passing in passings:
            successors.append({
                "type": passing.get_passing_type_display(),
                "successor": passing.to_member.username if passing.to_member else None,
                "successor_id": passing.to_member_id,
                "project": passing.legacy_project.title if passing.legacy_project else None,
                "description": passing.description,
                "passed_at": passing.passed_at.isoformat(),
                "legacy_continues": passing.legacy_continues,
            })

        graduations = (
            self.db.query(MentorshipGraduation)
            .filter(MentorshipGraduation.mentor_id == self.user.id, MentorshipGraduation.mentee_became_mentor.is_(True))
            .order_by(MentorshipGraduation.graduated_at.desc())
            .all()
        )
        for graduation in graduations:
            successors.append({
                "type": "Mentorship Legacy",
                "successor": graduation.mentee.username if graduation.mentee else None,
                "successor_id": graduation.mentee_id,
                "description": "Graduated and became a mentor, continuing your legacy",
                "passed_at": graduation.graduated_at.isoformat(),
                "legacy_continues": True,
            })
        return successors

    def _get_mentorship_generations(self) -> dict[str, Any]:
        generations: dict[str, Any] = {
            "generation_1": [],
            "generation_2": [],
            "generation_3": [],
            "total_impact": 0,
            "ripple_effect": "Your guidance continues to ripple through the kingdom.",
        }

        direct_mentees = (
            self.db.query(MentorshipRelationship)
            .filter(MentorshipRelationship.mentor_id == self.user.id, MentorshipRelationship.status == "active")
            .all()
        )
        for rel in direct_mentees:
            generations["generation_1"].append({
                "username": rel.mentee.username if rel.mentee else None,
                "user_id": rel.mentee_id,
                "started_at": rel.started_at.isoformat(),
                "sessions": rel.sessions_completed,
                "goals": rel.goals,
            })

        graduated = (
            self.db.query(MentorshipGraduation)
            .filter(MentorshipGraduation.mentor_id == self.user.id, MentorshipGraduation.mentee_became_mentor.is_(True))
            .all()
        )
        for grad in graduated:
            their_mentees = (
                self.db.query(MentorshipRelationship)
                .filter(MentorshipRelationship.mentor_id == grad.mentee_id, MentorshipRelationship.status == "active")
                .all()
            )
            for rel in their_mentees:
                generations["generation_2"].append({
                    "username": rel.mentee.username if rel.mentee else None,
                    "user_id": rel.mentee_id,
                    "through": grad.mentee.username if grad.mentee else None,
                    "started_at": rel.started_at.isoformat(),
                })

        for mentee_info in generations["generation_2"]:
            their_graduates = (
                self.db.query(MentorshipGraduation)
                .filter(MentorshipGraduation.mentor_id == mentee_info["user_id"], MentorshipGraduation.mentee_became_mentor.is_(True))
                .all()
            )
            for grad in their_graduates:
                their_mentees = (
                    self.db.query(MentorshipRelationship)
                    .filter(MentorshipRelationship.mentor_id == grad.mentee_id, MentorshipRelationship.status == "active")
                    .all()
                )
                for rel in their_mentees:
                    generations["generation_3"].append({
                        "username": rel.mentee.username if rel.mentee else None,
                        "user_id": rel.mentee_id,
                        "through": mentee_info["through"],
                        "generation": 3,
                    })

        generations["total_impact"] = (
            len(generations["generation_1"]) + len(generations["generation_2"]) + len(generations["generation_3"])
        )
        return generations

    def _get_preserved_creations(self) -> list[dict[str, Any]]:
        creations: list[dict[str, Any]] = []
        legacy_projects = (
            self.db.query(LegacyProject)
            .filter(LegacyProject.creator_id == self.user.id, LegacyProject.is_active.is_(True))
            .order_by(LegacyProject.total_impact_score.desc())
            .all()
        )
        for project in legacy_projects:
            creations.append({
                "type": "legacy_project",
                "title": project.title,
                "project_type": project.get_project_type_display(),
                "status": project.get_status_display(),
                "lives_touched": project.lives_touched,
                "times_used": project.times_used,
                "stewards": [u.username for u in (project.stewards or [])],
                "successor": project.successor.username if project.successor else None,
                "created_at": project.created_at.isoformat(),
                "last_updated": project.last_updated.isoformat(),
            })

        teachings = self.db.query(WisdomTeaching).filter(WisdomTeaching.teacher_id == self.user.id).all()
        for teaching in teachings:
            creations.append({
                "type": "wisdom_teaching",
                "title": teaching.title,
                "teaching_type": teaching.get_teaching_type_display(),
                "times_accessed": teaching.times_accessed,
                "is_featured": teaching.is_featured,
                "is_timeless": teaching.is_timeless,
                "taught_at": teaching.taught_at.isoformat(),
            })

        traditions = (
            self.db.query(KingdomTradition)
            .filter(KingdomTradition.origin_story.contains(self.user.username))
            .all()
        )
        for tradition in traditions:
            creations.append({
                "type": "tradition",
                "title": tradition.name,
                "tradition_type": tradition.get_tradition_type_display(),
                "participants_count": tradition.participants_count,
                "generations_practiced": tradition.generations_practiced,
            })
        return creations

    def _get_wisdom_teachings(self) -> list[dict[str, Any]]:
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
                "content": (t.content or "")[:500],
                "examples": t.examples,
                "applications": t.applications,
                "times_accessed": t.times_accessed,
                "students": t.students,
                "transformations": t.transformations,
                "is_featured": t.is_featured,
                "is_timeless": t.is_timeless,
                "taught_at": t.taught_at.isoformat(),
            }
            for t in teachings
        ]

    def _get_legacy_recommendations(self) -> list[dict[str, Any]]:
        recommendations: list[dict[str, Any]] = []
        without_successors = (
            self.db.query(LegacyProject)
            .filter(
                LegacyProject.creator_id == self.user.id,
                LegacyProject.is_active.is_(True),
                LegacyProject.successor_id.is_(None),
            )
            .limit(3)
            .all()
        )
        for project in without_successors:
            recommendations.append({
                "type": "successor",
                "priority": "high",
                "title": f"Find a successor for '{project.title}'",
                "description": f"Your {project.get_project_type_display().lower()} needs someone to carry it forward.",
                "project_id": str(project.id),
                "cassie_note": "Cassie wants your legacy to continue. Find someone worthy to inherit your work.",
            })

        ready_count = (
            self.db.query(MentorshipRelationship)
            .filter(
                MentorshipRelationship.mentor_id == self.user.id,
                MentorshipRelationship.status == "active",
                MentorshipRelationship.sessions_completed >= 5,
            )
            .count()
        )
        if ready_count > 0:
            recommendations.append({
                "type": "graduation",
                "priority": "high",
                "title": "Graduate your mentees",
                "description": f"You have {ready_count} mentee{'s' if ready_count > 1 else ''} ready to become mentors themselves.",
                "cassie_note": "Cassie has watched your mentees grow. It's time to graduate them and let them spread their wings.",
            })

        recommendations.append({
            "type": "time_capsule",
            "priority": "medium",
            "title": "Create a time capsule",
            "description": "Preserve your wisdom, stories, or messages for future generations of the kingdom.",
            "cassie_note": "Cassie will guard your time capsule until the right moment to open it.",
        })
        recommendations.append({
            "type": "tradition",
            "priority": "medium",
            "title": "Establish a tradition",
            "description": "Create a ritual, celebration, or practice that will continue long after you're gone.",
            "cassie_note": "Traditions are the heart of the kingdom. Yours could be practiced for generations.",
        })
        return recommendations

    def get_family_legacy(self) -> dict[str, Any]:
        return {
            "family_members": [],
            "generations": 1,
            "family_traditions": [],
            "family_legacy_score": 0,
            "message": "Your family's legacy in the kingdom is just beginning. Invite your loved ones to join you.",
        }

    def get_kingdom_history_participation(self) -> dict[str, Any]:
        participation: dict[str, Any] = {
            "events_participated": [],
            "missions_completed": [],
            "festivals_attended": [],
            "milestones_achieved": [],
            "total_participation_score": 0,
        }

        events = self.db.query(WorldEvent).filter(WorldEvent.participants.any(User.id == self.user.id)).all()
        for event in events:
            participation["events_participated"].append({
                "title": event.title,
                "type": event.get_event_type_display(),
                "status": event.get_status_display(),
                "occurred_at": event.started_at.isoformat() if event.started_at else None,
            })

        missions = (
            self.db.query(CollaborativeMission)
            .filter(CollaborativeMission.participants.any(User.id == self.user.id))
            .all()
        )
        for mission in missions:
            participation["missions_completed"].append({
                "title": mission.title,
                "type": mission.get_mission_type_display(),
                "status": mission.get_status_display(),
                "completed_at": mission.completed_at.isoformat() if mission.completed_at else None,
            })

        festivals = (
            self.db.query(SeasonalFestival)
            .filter(SeasonalFestival.participants.any(User.id == self.user.id))
            .all()
        )
        for festival in festivals:
            participation["festivals_attended"].append({
                "title": festival.title,
                "year": festival.year,
                "season": festival.season,
                "attendance_count": festival.attendance_count,
            })

        participation["total_participation_score"] = (
            len(participation["events_participated"]) * 10
            + len(participation["missions_completed"]) * 20
            + len(participation["festivals_attended"]) * 5
        )
        return participation

    def create_legacy_handoff(
        self,
        to_user_id: int,
        passing_type: str,
        project_id: str | None = None,
        wisdom_teaching_id: str | None = None,
        description: str = "",
    ) -> dict[str, Any]:
        try:
            to_user = self.db.query(User).filter(User.id == to_user_id).first()
            if not to_user:
                return {"success": False, "error": "Successor not found"}

            legacy_project = None
            if project_id:
                legacy_project = self.db.query(LegacyProject).filter(LegacyProject.id == project_id).first()
                if not legacy_project:
                    return {"success": False, "error": "Legacy project not found"}
                steward_ids = {s.id for s in (legacy_project.stewards or [])}
                if legacy_project.creator_id != self.user.id and self.user.id not in steward_ids:
                    return {"success": False, "error": "Not authorized to pass this legacy project"}

            wisdom_teaching = None
            if wisdom_teaching_id:
                wisdom_teaching = self.db.query(WisdomTeaching).filter(WisdomTeaching.id == wisdom_teaching_id).first()
                if not wisdom_teaching:
                    return {"success": False, "error": "Wisdom teaching not found"}
                if wisdom_teaching.teacher_id != self.user.id:
                    return {"success": False, "error": "Not authorized to pass this wisdom teaching"}

            passing = LegacyPassing(
                from_member_id=self.user.id,
                to_member_id=to_user.id,
                passing_type=passing_type,
                legacy_project_id=legacy_project.id if legacy_project else None,
                description=description,
            )
            self.db.add(passing)
            if wisdom_teaching:
                passing.wisdom_teachings.append(wisdom_teaching)
            if legacy_project and to_user not in (legacy_project.stewards or []):
                legacy_project.stewards.append(to_user)

            memory = LivingMemory(
                user_id=self.user.id,
                memory_type="milestone",
                title=f"Passed legacy to {to_user.username}",
                description=description,
                context_data={
                    "passing_type": passing_type,
                    "successor_id": to_user.id,
                    "successor_name": to_user.username,
                },
                occurred_at=utcnow(),
            )
            self.db.add(memory)
            self.db.commit()
            self.db.refresh(passing)

            return {
                "success": True,
                "passing_id": str(passing.id),
                "message": f"Legacy passed to {to_user.username}. Your impact continues through them.",
                "cassie_note": f"Cassie witnessed this sacred passing. {to_user.username} will carry your legacy forward.",
            }
        except Exception as exc:
            self.db.rollback()
            logger.error("Error creating legacy handoff: %s", exc)
            return {"success": False, "error": "Unable to complete legacy handoff"}

    def get_legacy_impact_report(self) -> dict[str, Any]:
        report: dict[str, Any] = {
            "summary": self._get_current_legacy(),
            "successors": self._get_successors(),
            "mentorship_generations": self._get_mentorship_generations(),
            "preserved_creations": self._get_preserved_creations(),
            "wisdom_teachings": self._get_wisdom_teachings(),
            "kingdom_participation": self.get_kingdom_history_participation(),
            "real_world_impact": self._get_real_world_impact(),
            "relationships_impact": self._get_relationships_impact(),
            "overall_impact_score": 0,
            "legacy_rating": "",
        }
        score = (
            report["summary"].get("total_impact_score", 0)
            + len(report["successors"]) * 50
            + report["mentorship_generations"]["total_impact"] * 20
            + len(report["preserved_creations"]) * 30
        )
        report["overall_impact_score"] = score
        if score >= 1000:
            report["legacy_rating"] = "Immortal - Your legacy will echo through the ages"
        elif score >= 500:
            report["legacy_rating"] = "Legend - Your name will be spoken with reverence"
        elif score >= 200:
            report["legacy_rating"] = "Elder - Your wisdom guides the kingdom"
        elif score >= 100:
            report["legacy_rating"] = "Contributor - Your impact is felt throughout"
        elif score >= 50:
            report["legacy_rating"] = "Member - You are building something meaningful"
        else:
            report["legacy_rating"] = "Newcomer - Your journey has just begun"
        return report

    def _get_real_world_impact(self) -> dict[str, Any]:
        impacts = self.db.query(RealWorldImpact).filter(RealWorldImpact.user_id == self.user.id).all()
        total_score = (
            self.db.query(func.coalesce(func.sum(RealWorldImpact.impact_score), 0))
            .filter(RealWorldImpact.user_id == self.user.id)
            .scalar()
            or 0
        )
        cat_rows = (
            self.db.query(RealWorldImpact.category, func.count(RealWorldImpact.id))
            .filter(RealWorldImpact.user_id == self.user.id)
            .group_by(RealWorldImpact.category)
            .all()
        )
        return {
            "total_impacts": len(impacts),
            "total_score": total_score,
            "lives_touched": sum(len(i.related_users) if i.related_users else 0 for i in impacts),
            "categories": [{"category": cat, "count": cnt} for cat, cnt in cat_rows],
        }

    def _get_relationships_impact(self) -> dict[str, Any]:
        relationships = (
            self.db.query(Relationship)
            .filter(
                or_(Relationship.user_a_id == self.user.id, Relationship.user_b_id == self.user.id),
                Relationship.is_active.is_(True),
            )
            .all()
        )
        close_levels = {"close_friend", "trusted", "bonded", "lifelong"}
        return {
            "total_relationships": len(relationships),
            "close_friends": sum(1 for r in relationships if r.trust_level in close_levels),
            "total_interactions": sum(r.total_interactions for r in relationships),
            "times_helped": sum(r.times_helped_each_other for r in relationships),
            "collaborations": sum(r.collaborations_completed for r in relationships),
        }
