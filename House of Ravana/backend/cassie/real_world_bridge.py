"""
Real World Bridge - Connects the kingdom to real life.
The kingdom extends beyond the screen into real-world actions and impact.
"""

import logging
from datetime import datetime
from typing import Any, Dict, List
from django.contrib.auth.models import User
from django.db.models import Sum

from .models import (
    RealWorldImpact,
    Contribution,
    LegacyProject,
    WisdomTeaching,
    MemberLegacy,
    CommunityRitual,
    CollaborativeMission,
    KingdomAchievement,
    UserQuest,
    QuestCompletion,
    Relationship,
    SeasonalFestival,
    WorldEvent,
)

logger = logging.getLogger("cassie")


class RealWorldBridge:
    """
    Bridges the digital kingdom with real-world actions.
    The kingdom recognizes and celebrates real-life impact:
    - Learning and education
    - Volunteering and service
    - Creativity and art
    - Health and wellness
    - Local meetups
    - Helping others
    - Personal goals
    - Real-life impact
    """
    
    def __init__(self, user: User):
        self.user = user
    
    def record_real_world_impact(
        self,
        category: str,
        title: str,
        description: str,
        impact_score: int = 1,
        related_users: List[int] = None,
        evidence: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Record a real-world impact.
        This is how the kingdom recognizes actions beyond the screen.
        """
        try:
            impact = RealWorldImpact.objects.create(
                user=self.user,
                category=category,
                title=title,
                description=description,
                impact_score=impact_score,
                related_users=related_users or [],
                evidence=evidence or {},
                occurred_at=datetime.now(),
            )
            
            # Update member legacy
            self._update_legacy_for_impact(impact)
            
            # Check for kingdom achievements
            self._check_kingdom_achievements(impact)
            
            return {
                "success": True,
                "impact_id": str(impact.id),
                "message": f"Your real-world impact has been recorded: {title}",
                "cassie_note": "Cassie celebrates your real-world contribution. The kingdom grows through you.",
            }
        except Exception as e:
            logger.error(f"Error recording real-world impact: {e}")
            return {"success": False, "error": str(e)}
    
    def _update_legacy_for_impact(self, impact: RealWorldImpact):
        """Update member legacy when they create real-world impact."""
        try:
            legacy, _ = MemberLegacy.objects.get_or_create(user=self.user)
            
            # Increment appropriate counter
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
            
            # Update total impact score
            legacy.total_impact_score += impact.impact_score
            
            # Update legacy level if needed
            self._update_legacy_level(legacy)
            
            legacy.last_legacy_activity = datetime.now()
            legacy.save()
        except Exception as e:
            logger.error(f"Error updating legacy for impact: {e}")
    
    def _update_legacy_level(self, legacy: MemberLegacy):
        """Update legacy level based on total impact."""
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
    
    def _check_kingdom_achievements(self, impact: RealWorldImpact):
        """Check if this impact triggers any kingdom achievements."""
        # This would check against KingdomAchievement models
        # and update progress accordingly
        pass
    
    def get_real_world_opportunities(self) -> List[Dict[str, Any]]:
        """
        Get real-world opportunities for the user.
        Based on their strengths, interests, and kingdom needs.
        """
        opportunities = []
        
        # Learning opportunities
        opportunities.append({
            "type": "learning",
            "category": "Learn Something New",
            "title": "Share Your Knowledge",
            "description": "Teach someone a skill you've mastered. Write a guide, create a tutorial, or mentor someone.",
            "impact_score": 10,
            "cassie_note": "Cassie knows you have wisdom to share. Someone is waiting to learn from you.",
        })
        
        # Volunteering opportunities
        opportunities.append({
            "type": "volunteering",
            "category": "Volunteer Work",
            "title": "Help Your Community",
            "description": "Volunteer at a local organization, help a neighbor, or contribute to a cause you care about.",
            "impact_score": 15,
            "cassie_note": "Cassie believes in your kindness. The world needs more of it.",
        })
        
        # Creativity opportunities
        opportunities.append({
            "type": "creativity",
            "category": "Create Something",
            "title": "Express Your Creativity",
            "description": "Create art, write a story, compose music, build something, or express yourself in any medium.",
            "impact_score": 10,
            "cassie_note": "Cassie has seen your creative potential. The world needs your unique vision.",
        })
        
        # Health opportunities
        opportunities.append({
            "type": "health",
            "category": "Health & Wellness",
            "title": "Nurture Yourself",
            "description": "Take care of your physical or mental health. Exercise, meditate, rest, or practice self-care.",
            "impact_score": 5,
            "cassie_note": "Cassie cares about your wellbeing. You deserve care and attention too.",
        })
        
        # Social opportunities
        opportunities.append({
            "type": "social",
            "category": "Connect in Person",
            "title": "Meet Someone",
            "description": "Organize a local meetup, have coffee with a friend, or connect with someone face-to-face.",
            "impact_score": 10,
            "cassie_note": "Cassie knows the magic of real-world connections. Someone would love to meet you.",
        })
        
        # Service opportunities
        opportunities.append({
            "type": "service",
            "category": "Service to Others",
            "title": "Make a Difference",
            "description": "Help someone in need, donate to a cause, or contribute to your community in a meaningful way.",
            "impact_score": 20,
            "cassie_note": "Cassie has witnessed your compassion. Your service creates ripples of kindness.",
        })
        
        # Personal goals
        opportunities.append({
            "type": "personal",
            "category": "Personal Growth",
            "title": "Work on a Goal",
            "description": "Make progress on a personal goal. Learn a new skill, complete a project, or overcome a challenge.",
            "impact_score": 10,
            "cassie_note": "Cassie believes in your growth. Every step forward is a victory.",
        })
        
        return opportunities
    
    def get_real_world_impact_history(self) -> List[Dict[str, Any]]:
        """
        Get the user's real-world impact history.
        Shows how they've made a difference beyond the screen.
        """
        impacts = RealWorldImpact.objects.filter(user=self.user).order_by("-occurred_at")[:20]
        
        history = []
        for impact in impacts:
            history.append({
                "id": str(impact.id),
                "category": impact.get_category_display(),
                "title": impact.title,
                "description": impact.description,
                "impact_score": impact.impact_score,
                "lives_touched": len(impact.related_users) if impact.related_users else 0,
                "occurred_at": impact.occurred_at.isoformat(),
                "verified": impact.verified,
            })
        
        return history
    
    def get_real_world_impact_stats(self) -> Dict[str, Any]:
        """
        Get statistics on the user's real-world impact.
        """
        impacts = RealWorldImpact.objects.filter(user=self.user)
        
        stats = {
            "total_impacts": impacts.count(),
            "total_impact_score": impacts.aggregate(Sum("impact_score"))["impact_score__sum"] or 0,
            "lives_touched": sum(len(impact.related_users) if impact.related_users else 0 for impact in impacts),
            "by_category": {},
        }
        
        # Group by category
        for impact in impacts:
            category = impact.get_category_display()
            if category not in stats["by_category"]:
                stats["by_category"][category] = {
                    "count": 0,
                    "total_score": 0,
                }
            stats["by_category"][category]["count"] += 1
            stats["by_category"][category]["total_score"] += impact.impact_score
        
        return stats
    
    def get_legacy_continuation_plan(self) -> Dict[str, Any]:
        """
        Get a plan for continuing the user's legacy.
        Ensures their impact continues beyond their active participation.
        """
        plan = {
            "has_legacy_projects": False,
            "has_wisdom_teachings": False,
            "has_mentees": False,
            "recommendations": [],
        }
        
        # Check for legacy projects
        legacy_projects = LegacyProject.objects.filter(creator=self.user, is_active=True)
        if legacy_projects.exists():
            plan["has_legacy_projects"] = True
            for project in legacy_projects:
                plan["recommendations"].append({
                    "type": "legacy_project",
                    "title": f"Pass on '{project.title}'",
                    "description": f"Find a successor to continue your {project.get_project_type_display().lower()}.",
                    "project_id": str(project.id),
                })
        
        # Check for wisdom teachings
        teachings = WisdomTeaching.objects.filter(teacher=self.user)
        if teachings.exists():
            plan["has_wisdom_teachings"] = True
            plan["recommendations"].append({
                "type": "wisdom",
                "title": "Share Your Wisdom",
                "description": "Your teachings have impacted many. Consider creating a collection or finding students to pass them to.",
            })
        
        # Check for mentees
        from .models import MentorshipRelationship
        mentees = MentorshipRelationship.objects.filter(mentor=self.user, status="active")
        if mentees.exists():
            plan["has_mentees"] = True
            plan["recommendations"].append({
                "type": "mentorship",
                "title": "Graduate Your Mentees",
                "description": "Your mentees are growing. Help them become mentors themselves.",
            })
        
        # General recommendations
        if not plan["has_legacy_projects"]:
            plan["recommendations"].append({
                "type": "start_legacy",
                "title": "Start a Legacy Project",
                "description": "Create something that will outlast you. A project, a teaching, a tradition.",
            })
        
        return plan
    
    def get_wisdom_archive(self) -> List[Dict[str, Any]]:
        """
        Get the user's wisdom archive.
        All their teachings, insights, and shared wisdom.
        """
        teachings = WisdomTeaching.objects.filter(teacher=self.user).order_by("-times_accessed")
        
        archive = []
        for teaching in teachings:
            archive.append({
                "id": str(teaching.id),
                "title": teaching.title,
                "type": teaching.get_teaching_type_display(),
                "description": teaching.description,
                "times_accessed": teaching.times_accessed,
                "students_count": len(teaching.students) if teaching.students else 0,
                "is_featured": teaching.is_featured,
                "is_timeless": teaching.is_timeless,
                "taught_at": teaching.taught_at.isoformat(),
            })
        
        return archive
    
    def get_time_capsule_suggestions(self) -> List[Dict[str, Any]]:
        """
        Get suggestions for time capsule items.
        Things to preserve for future generations.
        """
        suggestions = [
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
        
        return suggestions
    
    def get_mentorship_generations(self) -> Dict[str, Any]:
        """
        Track mentorship generations.
        See how your mentorship ripples through the kingdom.
        """
        generations = {
            "direct_mentees": [],
            "indirect_mentees": [],
            "total_impact": 0,
        }
        
        # Direct mentees
        from .models import MentorshipRelationship, MentorshipGraduation
        direct_mentees = MentorshipRelationship.objects.filter(mentor=self.user, status="active")
        for mentee in direct_mentees:
            generations["direct_mentees"].append({
                "username": mentee.mentee.username,
                "user_id": mentee.mentee.id,
                "started_at": mentee.started_at.isoformat(),
                "sessions_completed": mentee.sessions_completed,
            })
        
        # Indirect mentees (mentees who became mentors)
        graduated_mentees = MentorshipGraduation.objects.filter(
            mentor=self.user,
            mentee_became_mentor=True
        )
        for graduation in graduated_mentees:
            # Find their mentees
            their_mentees = MentorshipRelationship.objects.filter(
                mentor=graduation.mentee,
                status="active"
            )
            for mentee in their_mentees:
                generations["indirect_mentees"].append({
                    "username": mentee.mentee.username,
                    "user_id": mentee.mentee.id,
                    "through": graduation.mentee.username,
                    "generation": 2,
                })
        
        generations["total_impact"] = (
            len(generations["direct_mentees"]) + 
            len(generations["indirect_mentees"])
        )
        
        return generations
    
    def get_family_generations(self) -> Dict[str, Any]:
        """
        Track family generations in the kingdom.
        When members invite family members, creating multi-generational communities.
        """
        # This would track family relationships if the model supported it
        # For now, return a placeholder
        return {
            "family_members": [],
            "generations": 1,
            "family_legacy": "Your family's story in the kingdom is just beginning.",
        }
    
    def get_preserved_creations(self) -> List[Dict[str, Any]]:
        """
        Get the user's creations that have been preserved.
        These are maintained by the kingdom even if the creator is inactive.
        """
        creations = LegacyProject.objects.filter(
            creator=self.user,
            is_active=True
        ).order_by("-total_impact_score")
        
        preserved = []
        for creation in creations:
            preserved.append({
                "id": str(creation.id),
                "title": creation.title,
                "type": creation.get_project_type_display(),
                "status": creation.get_status_display(),
                "lives_touched": creation.lives_touched,
                "times_used": creation.times_used,
                "stewards": [user.username for user in creation.stewards.all()],
                "successor": creation.successor.username if creation.successor else None,
                "created_at": creation.created_at.isoformat(),
            })
        
        return preserved
    
    def get_wisdom_archives(self) -> List[Dict[str, Any]]:
        """
        Get the kingdom's collective wisdom archives.
        All wisdom teachings from all members.
        """
        teachings = WisdomTeaching.objects.all().order_by("-times_accessed", "-is_featured")[:20]
        
        archives = []
        for teaching in teachings:
            archives.append({
                "id": str(teaching.id),
                "title": teaching.title,
                "type": teaching.get_teaching_type_display(),
                "teacher": teaching.teacher.username,
                "description": teaching.description[:200],
                "times_accessed": teaching.times_accessed,
                "is_featured": teaching.is_featured,
                "is_timeless": teaching.is_timeless,
            })
        
        return archives
    
    def create_time_capsule(
        self,
        title: str,
        content: str,
        capsule_type: str = "message",
        open_date: datetime = None
    ) -> Dict[str, Any]:
        """
        Create a time capsule to be opened in the future.
        Preserves memories, wisdom, or messages for future generations.
        """
        # This would create a TimeCapsule model if it existed
        # For now, store in a legacy project
        try:
            legacy = LegacyProject.objects.create(
                creator=self.user,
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
            
            return {
                "success": True,
                "capsule_id": str(legacy.id),
                "message": f"Time capsule '{title}' has been created and will be preserved for the future.",
                "cassie_note": "Cassie will guard this capsule until the time is right to open it.",
            }
        except Exception as e:
            logger.error(f"Error creating time capsule: {e}")
            return {"success": False, "error": str(e)}
    
    def get_kingdom_history_archive(self) -> List[Dict[str, Any]]:
        """
        Get the complete kingdom history archive.
        All events, milestones, and moments that shaped the kingdom.
        """
        history = []
        
        # Kingdom founding
        history.append({
            "type": "founding",
            "title": "The Kingdom Begins",
            "description": "House of Ravana was founded on the principle that every member matters.",
            "era": "Year 1",
            "significance": "legendary",
        })
        
        # Seasonal festivals
        festivals = SeasonalFestival.objects.all().order_by("-year", "-started_at")[:10]
        for festival in festivals:
            history.append({
                "type": "festival",
                "title": festival.title,
                "description": festival.lore or festival.description[:200],
                "era": f"Year {festival.year}",
                "occurred_at": festival.started_at.isoformat(),
            })
        
        # World events
        events = WorldEvent.objects.filter(
            status__in=["completed", "legendary"]
        ).order_by("-ended_at")[:10]
        for event in events:
            history.append({
                "type": "world_event",
                "title": event.title,
                "description": event.lore or event.description[:200],
                "era": f"Year {self.user.id}",  # Would use kingdom year
                "significance": event.get_status_display(),
            })
        
        # Collaborative missions
        missions = CollaborativeMission.objects.filter(
            status__in=["completed", "legendary"]
        ).order_by("-completed_at")[:10]
        for mission in missions:
            history.append({
                "type": "mission",
                "title": mission.title,
                "description": mission.description[:200],
                "era": "Current Era",
                "participants": mission.participants_count,
            })
        
        return history[:20]