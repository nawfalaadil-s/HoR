"""
Kingdom Pulse System - Makes the kingdom feel alive
Provides simulated community activity, echo members, and kingdom history
"""

import logging
import random
from datetime import datetime, timedelta
from typing import Dict, List, Any

logger = logging.getLogger("cassie.kingdom_pulse")

class KingdomPulseSystem:
    """Makes the kingdom feel alive even when empty"""
    
    def __init__(self):
        self.echo_members = self._initialize_echo_members()
        self.kingdom_history = self._initialize_kingdom_history()
        self.community_events = self._initialize_community_events()
    
    def _initialize_echo_members(self) -> List[Dict[str, Any]]:
        """Initialize AI-simulated members based on archetypes"""
        return [
            {
                "id": "echo-1",
                "name": "Luna",
                "path": "creator",
                "strengths": ["creative", "builder"],
                "personality": "Dreamer and maker",
                "avatar": "🌙",
                "status": "active",
                "last_seen": datetime.now() - timedelta(minutes=random.randint(5, 60)),
            },
            {
                "id": "echo-2",
                "name": "Atlas",
                "path": "explorer",
                "strengths": ["explorer", "curious"],
                "personality": "Seeker of hidden places",
                "avatar": "🗺️",
                "status": "active",
                "last_seen": datetime.now() - timedelta(minutes=random.randint(5, 60)),
            },
            {
                "id": "echo-3",
                "name": "Sage",
                "path": "connector",
                "strengths": ["teacher", "helper"],
                "personality": "Wise guide and mentor",
                "avatar": "📚",
                "status": "active",
                "last_seen": datetime.now() - timedelta(minutes=random.randint(5, 60)),
            },
            {
                "id": "echo-4",
                "name": "River",
                "path": "connector",
                "strengths": ["connector", "empath"],
                "personality": "Heart of the community",
                "avatar": "💧",
                "status": "active",
                "last_seen": datetime.now() - timedelta(minutes=random.randint(5, 60)),
            },
            {
                "id": "echo-5",
                "name": "Forge",
                "path": "creator",
                "strengths": ["builder", "innovator"],
                "personality": "Builder of lasting things",
                "avatar": "⚒️",
                "status": "active",
                "last_seen": datetime.now() - timedelta(minutes=random.randint(5, 60)),
            },
        ]
    
    def _initialize_kingdom_history(self) -> List[Dict[str, Any]]:
        """Initialize kingdom history to give sense of legacy"""
        return [
            {
                "date": datetime.now() - timedelta(days=365 * 5),
                "event": "The kingdom was founded",
                "description": "A small group of dreamers created a sanctuary where everyone belongs",
                "impact": "foundational",
            },
            {
                "date": datetime.now() - timedelta(days=365 * 3),
                "event": "First legacy project completed",
                "description": "The community garden was planted, still growing today",
                "impact": "legacy",
            },
            {
                "date": datetime.now() - timedelta(days=365 * 2),
                "event": "1,000 members milestone",
                "description": "The kingdom reached its first thousand travelers",
                "impact": "milestone",
            },
            {
                "date": datetime.now() - timedelta(days=365),
                "event": "First annual festival",
                "description": "The Festival of Lights brought the community together",
                "impact": "tradition",
            },
            {
                "date": datetime.now() - timedelta(days=30),
                "event": "New traditions established",
                "description": "Daily gatherings and weekly ceremonies became the rhythm of the kingdom",
                "impact": "tradition",
            },
        ]
    
    def _initialize_community_events(self) -> List[Dict[str, Any]]:
        """Initialize recurring community events"""
        return [
            {
                "name": "Morning Gathering",
                "time": "9:00 AM",
                "frequency": "daily",
                "description": "Share your intention for the day",
                "participants": random.randint(5, 15),
            },
            {
                "name": "Evening Reflection",
                "time": "9:00 PM",
                "frequency": "daily",
                "description": "Reflect on what you created today",
                "participants": random.randint(8, 20),
            },
            {
                "name": "Weekly Ceremony",
                "time": "Sunday 6:00 PM",
                "frequency": "weekly",
                "description": "Celebrate the week's achievements and honor legacies",
                "participants": random.randint(20, 50),
            },
        ]
    
    def get_kingdom_pulse(self, user_id: str) -> Dict[str, Any]:
        """Get current kingdom activity to make it feel alive"""
        try:
            # Simulate realistic activity
            active_now = random.randint(15, 45)
            memories_today = random.randint(5, 20)
            quests_today = random.randint(10, 30)
            friendships_today = random.randint(2, 8)
            contributions_today = random.randint(3, 12)
            
            # Get recent activity
            recent_activity = self._get_recent_activity()
            
            # Get active echo members
            active_echoes = self._get_active_echoes()
            
            # Get community pulse
            community_pulse = self._get_community_pulse()
            
            return {
                "active_now": active_now,
                "memories_today": memories_today,
                "quests_today": quests_today,
                "friendships_today": friendships_today,
                "contributions_today": contributions_today,
                "recent_activity": recent_activity,
                "active_echoes": active_echoes,
                "community_pulse": community_pulse,
                "kingdom_feels_alive": True,
            }
        except Exception as e:
            logger.error(f"Error getting kingdom pulse: {e}")
            return self._get_default_pulse()
    
    def _get_recent_activity(self) -> List[Dict[str, Any]]:
        """Generate recent kingdom activity"""
        activities = [
            {"type": "memory", "user": "Luna", "action": "created a memory", "time": "2 minutes ago"},
            {"type": "quest", "user": "Atlas", "action": "completed a quest", "time": "5 minutes ago"},
            {"type": "friendship", "user": "Sage", "action": "formed a new friendship", "time": "8 minutes ago"},
            {"type": "contribution", "user": "River", "action": "made a contribution", "time": "12 minutes ago"},
            {"type": "legacy", "user": "Forge", "action": "started a legacy project", "time": "15 minutes ago"},
            {"type": "memory", "user": "Luna", "action": "shared a memory", "time": "18 minutes ago"},
            {"type": "quest", "user": "Atlas", "action": "accepted a quest", "time": "22 minutes ago"},
        ]
        
        # Randomly select 3-5 activities
        selected = random.sample(activities, random.randint(3, 5))
        return selected
    
    def _get_active_echoes(self) -> List[Dict[str, Any]]:
        """Get currently active echo members"""
        active = []
        for echo in self.echo_members:
            if echo["status"] == "active":
                active.append({
                    "id": echo["id"],
                    "name": echo["name"],
                    "avatar": echo["avatar"],
                    "path": echo["path"],
                    "status": echo["status"],
                    "last_seen": echo["last_seen"].isoformat(),
                })
        return active
    
    def _get_community_pulse(self) -> Dict[str, Any]:
        """Get community rhythm and events"""
        now = datetime.now()
        current_hour = now.hour
        
        # Determine current community activity
        if 9 <= current_hour < 10:
            activity = "morning_gathering"
            description = "The kingdom is gathering for morning intentions"
        elif 21 <= current_hour < 22:
            activity = "evening_reflection"
            description = "The kingdom is reflecting on the day"
        elif now.weekday() == 6 and 18 <= current_hour < 20:
            activity = "weekly_ceremony"
            description = "The weekly ceremony is beginning"
        else:
            activity = "exploring"
            description = "Members are exploring, creating, and connecting"
        
        return {
            "current_activity": activity,
            "description": description,
            "next_event": self._get_next_event(),
            "community_mood": self._get_community_mood(),
        }
    
    def _get_next_event(self) -> Dict[str, str]:
        """Get next community event"""
        now = datetime.now()
        
        # Morning gathering at 9 AM
        morning = now.replace(hour=9, minute=0, second=0, microsecond=0)
        if now > morning:
            morning += timedelta(days=1)
        
        # Evening reflection at 9 PM
        evening = now.replace(hour=21, minute=0, second=0, microsecond=0)
        if now > evening:
            evening += timedelta(days=1)
        
        # Next event is whichever is sooner
        if (morning - now).total_seconds() < (evening - now).total_seconds():
            return {
                "name": "Morning Gathering",
                "time": "9:00 AM",
                "countdown": f"in {int((morning - now).total_seconds() / 3600)} hours",
            }
        else:
            return {
                "name": "Evening Reflection",
                "time": "9:00 PM",
                "countdown": f"in {int((evening - now).total_seconds() / 3600)} hours",
            }
    
    def _get_community_mood(self) -> str:
        """Get current community mood"""
        moods = [
            "peaceful",
            "inspired",
            "joyful",
            "reflective",
            "celebratory",
            "curious",
        ]
        return random.choice(moods)
    
    def _get_default_pulse(self) -> Dict[str, Any]:
        """Default pulse if error"""
        return {
            "active_now": 20,
            "memories_today": 10,
            "quests_today": 15,
            "friendships_today": 5,
            "contributions_today": 8,
            "recent_activity": [],
            "active_echoes": [],
            "community_pulse": {
                "current_activity": "exploring",
                "description": "Members are exploring the kingdom",
                "next_event": {"name": "Morning Gathering", "time": "9:00 AM", "countdown": "tomorrow"},
                "community_mood": "peaceful",
            },
            "kingdom_feels_alive": True,
        }
    
    def get_kingdom_history(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get kingdom history to give sense of legacy"""
        try:
            # Return kingdom history
            history = []
            for event in self.kingdom_history:
                history.append({
                    "date": event["date"].isoformat(),
                    "event": event["event"],
                    "description": event["description"],
                    "impact": event["impact"],
                    "years_ago": int((datetime.now() - event["date"]).days / 365),
                })
            
            return history[:limit]
        except Exception as e:
            logger.error(f"Error getting kingdom history: {e}")
            return []
    
    def get_community_events(self, user_id: str) -> List[Dict[str, Any]]:
        """Get upcoming community events"""
        try:
            return self.community_events
        except Exception as e:
            logger.error(f"Error getting community events: {e}")
            return []
    
    def get_echo_companion(self, user_id: str, user_strengths: List[str]) -> Dict[str, Any]:
        """Match new user with an echo companion"""
        try:
            # Find compatible echo based on strengths
            best_match = None
            best_score = 0
            
            for echo in self.echo_members:
                # Calculate compatibility score
                shared_strengths = len(set(user_strengths) & set(echo["strengths"]))
                if shared_strengths > best_score:
                    best_score = shared_strengths
                    best_match = echo
            
            if not best_match:
                # Fallback to first echo
                best_match = self.echo_members[0]
            
            return {
                "id": best_match["id"],
                "name": best_match["name"],
                "avatar": best_match["avatar"],
                "path": best_match["path"],
                "strengths": best_match["strengths"],
                "personality": best_match["personality"],
                "shared_strengths": list(set(user_strengths) & set(best_match["strengths"])),
                "is_echo": True,  # Clearly identified as AI-generated
                "message": f"Hey! I'm {best_match['name']}. Cassie said we'd make a great team. Welcome to the kingdom!",
            }
        except Exception as e:
            logger.error(f"Error getting echo companion: {e}")
            return {}

</parameter>
<task_progress>
- [x] Complete comprehensive audit
- [x] Identify critical issues
- [x] Create action plan
- [x] Document human experience requirements
- [x] Create onboarding flow component
- [x] Create kingdom pulse system
- [ ] Integrate onboarding into app
- [ ] Implement empty kingdom solution
- [ ] Implement authentication
- [ ] Remove mock data
- [ ] Implement security
- [ ] Implement testing
- [ ] Implement performance optimization
- [ ] Implement accessibility
- [ ] Run final audits
- [ ] Verify production readiness
</task_progress>
</write_to_file>