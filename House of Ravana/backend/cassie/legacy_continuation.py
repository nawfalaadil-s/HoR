"""
Legacy Continuation System - Ensures legacy survives beyond one member.
Tracks successors, mentorship generations, family generations, preserved creations,
wisdom archives, time capsules, and kingdom history.
"""

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List
from django.contrib.auth.models import User
from django.db.models import Q, Count, Sum

from .models import (
    LegacyProject,
    LegacyPassing,
    WisdomTeaching,
    MemberLegacy,
    MentorshipGraduation,
    MentorshipRelationship,
    CommunityRitual,
    KingdomTradition,
    CollaborativeMission,
    SeasonalFestival,
    RealWorldImpact,
    Relationship,
    LivingMemory,
    QuestCompletion,
    Contribution,
)

logger = logging.getLogger("cassie")


class LegacyContinuationSystem:
    """
    Ensures legacy continues beyond one member through:
    - Successors who inherit projects
    - Mentorship generations that ripple outward
    - Family generations that build multi-generational communities
    - Preserved creations maintained by stewards
    - Wisdom archives accessible to all
    - Time capsules opened for future generations
    - Kingdom history that remembers everything
    """
    
    def __init__(self, user: User):
        self.user = user
    
    def get_legacy_continuation_plan(self) -> Dict[str, Any]:
        """
        Get a comprehensive plan for continuing the user's legacy.
        """
        plan = {
            "current_legacy": self._get_current_legacy(),
            "successors": self._get_successors(),
            "mentorship_generations": self._get_mentorship_generations(),
            "preserved_creations": self._get_preserved_creations(),
            "wisdom_teachings": self._get_wisdom_teachings(),
            "recommendations": self._get_legacy_recommendations(),
        }
        
        return plan
    
    def _get_current_legacy(self) -> Dict[str, Any]:
        """Get the user's current legacy status."""
        try:
            legacy = MemberLegacy.objects.get(user=self.user)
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
        except MemberLegacy.DoesNotExist:
            return {
                "level": "Newcomer",
                "legacy_level": "newcomer",
                "total_impact_score": 0,
                "message": "Your legacy journey is just beginning.",
            }
    
    def _get_successors(self) -> List[Dict[str, Any]]:
        """Get who has inherited the user's legacy."""
        successors = []
        
        # Legacy passings
        passings = LegacyPassing.objects.filter(from_member=self.user).order_by("-passed_at")
        for passing in passings:
            successors.append({
                "type": passing.get_passing_type_display(),
                "successor": passing.to_member.username,
                "successor_id": passing.to_member.id,
                "project": passing.legacy_project.title if passing.legacy_project else None,
                "description": passing.description,
                "passed_at": passing.passed_at.isoformat(),
                "legacy_continues": passing.legacy_continues,
            })
        
        # Mentees who became mentors
        graduations = MentorshipGraduation.objects.filter(
            mentor=self.user,
            mentee_became_mentor=True
        ).order_by("-graduated_at")
        
        for graduation in graduations:
            successors.append({
                "type": "Mentorship Legacy",
                "successor": graduation.mentee.username,
                "successor_id": graduation.mentee.id,
                "description": f"Graduated and became a mentor, continuing your legacy",
                "passed_at": graduation.graduated_at.isoformat(),
                "legacy_continues": True,
            })
        
        return successors
    
    def _get_mentorship_generations(self) -> Dict[str, Any]:
        """
        Track how mentorship ripples through generations.
        """
        generations = {
            "generation_1": [],  # Direct mentees
            "generation_2": [],  # Mentees of mentees
            "generation_3": [],  # Third generation
            "total_impact": 0,
            "ripple_effect": "Your guidance continues to ripple through the kingdom.",
        }
        
        # Generation 1: Direct mentees
        direct_mentees = MentorshipRelationship.objects.filter(
            mentor=self.user,
            status="active"
        )
        for mentee in direct_mentees:
            generations["generation_1"].append({
                "username": mentee.mentee.username,
                "user_id": mentee.mentee.id,
                "started_at": mentee.started_at.isoformat(),
                "sessions": mentee.sessions_completed,
                "goals": mentee.goals,
            })
        
        # Generation 2: Mentees who became mentors
        graduated = MentorshipGraduation.objects.filter(
            mentor=self.user,
            mentee_became_mentor=True
        )
        for grad in graduated:
            their_mentees = MentorshipRelationship.objects.filter(
                mentor=grad.mentee,
                status="active"
            )
            for mentee in their_mentees:
                generations["generation_2"].append({
                    "username": mentee.mentee.username,
                    "user_id": mentee.mentee.id,
                    "through": grad.mentee.username,
                    "started_at": mentee.started_at.isoformat(),
                })
        
        # Generation 3: Third generation (if any)
        for mentee_info in generations["generation_2"]:
            try:
                mentee_user = User.objects.get(id=mentee_info["user_id"])
                their_graduates = MentorshipGraduation.objects.filter(
                    mentor=mentee_user,
                    mentee_became_mentor=True
                )
                for grad in their_graduates:
                    their_mentees = MentorshipRelationship.objects.filter(
                        mentor=grad.mentee,
                        status="active"
                    )
                    for mentee in their_mentees:
                        generations["generation_3"].append({
                            "username": mentee.mentee.username,
                            "user_id": mentee.mentee.id,
                            "through": mentee_info["through"],
                            "generation": 3,
                        })
            except User.DoesNotExist:
                pass
        
        generations["total_impact"] = (
            len(generations["generation_1"]) +
            len(generations["generation_2"]) +
            len(generations["generation_3"])
        )
        
        return generations
    
    def _get_preserved_creations(self) -> List[Dict[str, Any]]:
        """Get creations that have been preserved for the future."""
        creations = []
        
        # Legacy projects
        legacy_projects = LegacyProject.objects.filter(
            creator=self.user,
            is_active=True
        ).order_by("-total_impact_score")
        
        for project in legacy_projects:
            creations.append({
                "type": "legacy_project",
                "title": project.title,
                "project_type": project.get_project_type_display(),
                "status": project.get_status_display(),
                "lives_touched": project.lives_touched,
                "times_used": project.times_used,
                "stewards": [user.username for user in project.stewards.all()],
                "successor": project.successor.username if project.successor else None,
                "created_at": project.created_at.isoformat(),
                "last_updated": project.last_updated.isoformat(),
            })
        
        # Wisdom teachings
        teachings = WisdomTeaching.objects.filter(teacher=self.user)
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
        
        # Traditions established
        traditions = KingdomTradition.objects.filter(
            origin_story__contains=self.user.username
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
    
    def _get_wisdom_teachings(self) -> List[Dict[str, Any]]:
        """Get the user's wisdom teachings."""
        teachings = WisdomTeaching.objects.filter(teacher=self.user).order_by("-times_accessed")
        
        wisdom = []
        for teaching in teachings:
            wisdom.append({
                "id": str(teaching.id),
                "title": teaching.title,
                "type": teaching.get_teaching_type_display(),
                "description": teaching.description,
                "content": teaching.content[:500],
                "examples": teaching.examples,
                "applications": teaching.applications,
                "times_accessed": teaching.times_accessed,
                "students": teaching.students,
                "transformations": teaching.transformations,
                "is_featured": teaching.is_featured,
                "is_timeless": teaching.is_timeless,
                "taught_at": teaching.taught_at.isoformat(),
            })
        
        return wisdom
    
    def _get_legacy_recommendations(self) -> List[Dict[str, Any]]:
        """Get recommendations for continuing legacy."""
        recommendations = []
        
        # Check if they have legacy projects without successors
        projects_without_successors = LegacyProject.objects.filter(
            creator=self.user,
            is_active=True,
            successor__isnull=True
        )
        
        if projects_without_successors.exists():
            for project in projects_without_successors[:3]:
                recommendations.append({
                    "type": "successor",
                    "priority": "high",
                    "title": f"Find a successor for '{project.title}'",
                    "description": f"Your {project.get_project_type_display().lower()} needs someone to carry it forward.",
                    "project_id": str(project.id),
                    "cassie_note": "Cassie wants your legacy to continue. Find someone worthy to inherit your work.",
                })
        
        # Check if they have mentees ready to graduate
        active_mentees = MentorshipRelationship.objects.filter(
            mentor=self.user,
            status="active",
            sessions_completed__gte=5
        )
        
        if active_mentees.exists():
            recommendations.append({
                "type": "graduation",
                "priority": "high",
                "title": "Graduate your mentees",
                "description": f"You have {active_mentees.count()} mentee{'s' if active_mentees.count() > 1 else ''} ready to become mentors themselves.",
                "cassie_note": "Cassie has watched your mentees grow. It's time to graduate them and let them spread their wings.",
            })
        
        # Check if they should create a time capsule
        recommendations.append({
            "type": "time_capsule",
            "priority": "medium",
            "title": "Create a time capsule",
            "description": "Preserve your wisdom, stories, or messages for future generations of the kingdom.",
            "cassie_note": "Cassie will guard your time capsule until the right moment to open it.",
        })
        
        # Check if they should establish a tradition
        recommendations.append({
            "type": "tradition",
            "priority": "medium",
            "title": "Establish a tradition",
            "description": "Create a ritual, celebration, or practice that will continue long after you're gone.",
            "cassie_note": "Traditions are the heart of the kingdom. Yours could be practiced for generations.",
        })
        
        return recommendations
    
    def get_family_legacy(self) -> Dict[str, Any]:
        """
        Track family legacy in the kingdom.
        Multi-generational communities strengthen the kingdom.
        """
        # This would require family relationship models
        # For now, return a structure showing the concept
        return {
            "family_members": [],
            "generations": 1,
            "family_traditions": [],
            "family_legacy_score": 0,
            "message": "Your family's legacy in the kingdom is just beginning. Invite your loved ones to join you.",
        }
    
    def get_kingdom_history_participation(self) -> Dict[str, Any]:
        """
        Get how the user has participated in kingdom history.
        """
        participation = {
            "events_participated": [],
            "missions_completed": [],
            "festivals_attended": [],
            "milestones_achieved": [],
            "total_participation_score": 0,
        }
        
        # Events participated
        from .models import WorldEvent
        events = WorldEvent.objects.filter(participants=self.user)
        for event in events:
            participation["events_participated"].append({
                "title": event.title,
                "type": event.get_event_type_display(),
                "status": event.get_status_display(),
                "occurred_at": event.started_at.isoformat() if event.started_at else None,
            })
        
        # Missions completed
        missions = CollaborativeMission.objects.filter(participants=self.user)
        for mission in missions:
            participation["missions_completed"].append({
                "title": mission.title,
                "type": mission.get_mission_type_display(),
                "status": mission.get_status_display(),
                "completed_at": mission.completed_at.isoformat() if mission.completed_at else None,
            })
        
        # Festivals attended
        festivals = SeasonalFestival.objects.filter(participants=self.user)
        for festival in festivals:
            participation["festivals_attended"].append({
                "title": festival.title,
                "year": festival.year,
                "season": festival.season,
                "attendance_count": festival.attendance_count,
            })
        
        # Calculate total participation score
        participation["total_participation_score"] = (
            len(participation["events_participated"]) * 10 +
            len(participation["missions_completed"]) * 20 +
            len(participation["festivals_attended"]) * 5
        )
        
        return participation
    
    def create_legacy_handoff(
        self,
        to_user_id: int,
        passing_type: str,
        project_id: str = None,
        wisdom_teaching_id: str = None,
        description: str = ""
    ) -> Dict[str, Any]:
        """
        Create a formal legacy handoff to a successor.
        """
        try:
            to_user = User.objects.get(id=to_user_id)
            
            legacy_project = None
            if project_id:
                try:
                    legacy_project = LegacyProject.objects.get(id=project_id)
                except LegacyProject.DoesNotExist:
                    return {"success": False, "error": "Legacy project not found"}
            
            wisdom_teaching = None
            if wisdom_teaching_id:
                try:
                    wisdom_teaching = WisdomTeaching.objects.get(id=wisdom_teaching_id)
                except WisdomTeaching.DoesNotExist:
                    return {"success": False, "error": "Wisdom teaching not found"}
            
            passing = LegacyPassing.objects.create(
                from_member=self.user,
                to_member=to_user,
                passing_type=passing_type,
                legacy_project=legacy_project,
                description=description,
            )
            
            if wisdom_teaching:
                passing.wisdom_teachings.add(wisdom_teaching)
            
            # Add successor to project stewards if applicable
            if legacy_project:
                legacy_project.stewards.add(to_user)
                legacy_project.save()
            
            # Create a memory of this passing
            LivingMemory.objects.create(
                user=self.user,
                memory_type="milestone",
                title=f"Passed legacy to {to_user.username}",
                description=description,
                context_data={
                    "passing_type": passing_type,
                    "successor_id": to_user.id,
                    "successor_name": to_user.username,
                },
                occurred_at=datetime.now(),
            )
            
            return {
                "success": True,
                "passing_id": str(passing.id),
                "message": f"Legacy passed to {to_user.username}. Your impact continues through them.",
                "cassie_note": f"Cassie witnessed this sacred passing. {to_user.username} will carry your legacy forward.",
            }
        except User.DoesNotExist:
            return {"success": False, "error": "Successor not found"}
        except Exception as e:
            logger.error(f"Error creating legacy handoff: {e}")
            return {"success": False, "error": str(e)}
    
    def get_legacy_impact_report(self) -> Dict[str, Any]:
        """
        Generate a comprehensive report of the user's legacy impact.
        """
        report = {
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
        
        # Calculate overall impact score
        report["overall_impact_score"] = (
            report["summary"].get("total_impact_score", 0) +
            len(report["successors"]) * 50 +
            report["mentorship_generations"]["total_impact"] * 20 +
            len(report["preserved_creations"]) * 30
        )
        
        # Determine legacy rating
        score = report["overall_impact_score"]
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
    
    def _get_real_world_impact(self) -> Dict[str, Any]:
        """Get real-world impact data."""
        impacts = RealWorldImpact.objects.filter(user=self.user)
        
        return {
            "total_impacts": impacts.count(),
            "total_score": impacts.aggregate(Sum("impact_score"))["impact_score__sum"] or 0,
            "lives_touched": sum(len(impact.related_users) if impact.related_users else 0 for impact in impacts),
            "categories": list(impacts.values("category").annotate(count=Count("id"))),
        }
    
    def _get_relationships_impact(self) -> Dict[str, Any]:
        """Get impact on relationships."""
        relationships = Relationship.objects.filter(
            Q(user_a=self.user) | Q(user_b=self.user),
            is_active=True
        )
        
        return {
            "total_relationships": relationships.count(),
            "close_friends": relationships.filter(trust_level__in=["close_friend", "trusted", "bonded", "lifelong"]).count(),
            "total_interactions": sum(rel.total_interactions for rel in relationships),
            "times_helped": sum(rel.times_helped_each_other for rel in relationships),
            "collaborations": sum(rel.collaborations_completed for rel in relationships),
        }