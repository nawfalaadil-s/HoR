# Developer: Nawfal Aadil S (Co-Founder)
"""Idempotent starter catalog bootstrap for Living Kingdom, Quests, Skills, Contributions, and Support Resources."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.kingdom import Season
from app.models.memory import ContributionType, Skill
from app.models.quest import QuestTemplate
from app.models.wellbeing import SupportResource
from app.repositories.base import get_or_create_kingdom


def ensure_default_catalog(db: Session) -> dict[str, int]:
    """Ensure baseline starter rows exist in hor_backend without duplicating existing records."""
    created = {
        "seasons": 0,
        "quest_templates": 0,
        "contribution_types": 0,
        "skills": 0,
        "support_resources": 0,
    }

    kingdom = get_or_create_kingdom(db)

    if db.query(Season).filter(Season.is_active.is_(True)).count() == 0:
        existing_season = (
            db.query(Season)
            .filter(
                Season.kingdom_id == kingdom.id,
                Season.year == 2026,
                Season.season_type == "spring",
            )
            .first()
        )
        if existing_season is None:
            db.add(
                Season(
                    kingdom_id=kingdom.id,
                    season_type="spring",
                    year=2026,
                    title="Season of Awakening — Renewal in the Realm",
                    description=(
                        "The first living season of House of Ravana: quiet reflection, honest connection, "
                        "and steady daily growth."
                    ),
                    theme="Grounded Renewal & Authentic Connection",
                    duration_days=90,
                    is_active=True,
                )
            )
            created["seasons"] += 1
        elif not existing_season.is_active:
            existing_season.is_active = True

    if db.query(QuestTemplate).filter(QuestTemplate.is_active.is_(True)).count() == 0:
        starter_quests = [
            {
                "name": "First Candle of Reflection",
                "description_template": "Take five unhurried minutes today to write down one honest thought you want to carry gently.",
                "quest_type": "daily",
                "category": "reflecting",
                "difficulty": "easy",
                "min_level": 1,
                "xp_reward": 35,
                "contribution_points": 10,
                "objectives": [{"title": "Pause for 5 quiet minutes and journal one reflection"}],
                "personality_fit": [],
                "interest_areas": [],
                "mood_suitability": ["calm", "neutral", "tired", "reflective"],
                "tags": ["starter", "reflection", "daily"],
                "is_repeatable": True,
                "repeat_cooldown_days": 1,
            },
            {
                "name": "Quiet Kindness in the Courtyard",
                "description_template": "Send one encouraging note or check-in message to someone who might appreciate hearing from you.",
                "quest_type": "daily",
                "category": "connecting",
                "difficulty": "easy",
                "min_level": 1,
                "xp_reward": 40,
                "contribution_points": 15,
                "objectives": [{"title": "Reach out with one genuine supportive message"}],
                "personality_fit": [],
                "interest_areas": [],
                "mood_suitability": ["happy", "calm", "energetic", "neutral"],
                "tags": ["starter", "kindness", "connection"],
                "is_repeatable": True,
                "repeat_cooldown_days": 1,
            },
            {
                "name": "Artisan's Spark",
                "description_template": "Create something small for yourself—a sketch, a few lines of verse, or a note of clarity.",
                "quest_type": "daily",
                "category": "creating",
                "difficulty": "easy",
                "min_level": 1,
                "xp_reward": 45,
                "contribution_points": 15,
                "objectives": [{"title": "Spend 10 minutes creating without perfectionism"}],
                "personality_fit": [],
                "interest_areas": [],
                "mood_suitability": ["curious", "happy", "calm", "neutral"],
                "tags": ["starter", "creativity"],
                "is_repeatable": True,
                "repeat_cooldown_days": 1,
            },
            {
                "name": "Lend a Steadying Hand",
                "description_template": "Offer practical help or thoughtful encouragement in a guild or circle conversation.",
                "quest_type": "weekly",
                "category": "helping",
                "difficulty": "medium",
                "min_level": 1,
                "xp_reward": 60,
                "contribution_points": 25,
                "objectives": [{"title": "Support one fellow traveler in the community"}],
                "personality_fit": [],
                "interest_areas": [],
                "mood_suitability": ["calm", "happy", "neutral"],
                "tags": ["starter", "community"],
                "is_repeatable": True,
                "repeat_cooldown_days": 7,
            },
        ]
        for q in starter_quests:
            if db.query(QuestTemplate).filter(QuestTemplate.name == q["name"]).first() is None:
                db.add(QuestTemplate(**q))
                created["quest_templates"] += 1

    if db.query(ContributionType).count() == 0:
        starter_contributions = [
            {
                "name": "Encouraging a Traveler",
                "category": "helping",
                "description": "Offered steady support or practical help to another member of the realm.",
                "base_points": 15,
                "icon": "heart-handshake",
            },
            {
                "name": "Sharing a Creative Spark",
                "category": "creating",
                "description": "Contributed a thoughtful story, reflection, or artwork to the realm.",
                "base_points": 20,
                "icon": "sparkles",
            },
            {
                "name": "Guiding a Newcomer",
                "category": "teaching",
                "description": "Helped a newer member navigate guilds, circles, or wellbeing practices.",
                "base_points": 25,
                "icon": "compass",
            },
            {
                "name": "Holding Safe Space",
                "category": "supporting",
                "description": "Listened calmly and helped preserve a respectful, welcoming community.",
                "base_points": 20,
                "icon": "shield",
            },
        ]
        for c in starter_contributions:
            if db.query(ContributionType).filter(ContributionType.name == c["name"]).first() is None:
                db.add(ContributionType(**c))
                created["contribution_types"] += 1

    if db.query(Skill).count() == 0:
        starter_skills = [
            {
                "name": "Compassionate Listening",
                "description": "Listening closely without rushing to judge or fix.",
                "category": "connection",
                "difficulty": "beginner",
            },
            {
                "name": "Emotional Grounding",
                "description": "Returning to steadiness through breath, awareness, and gentle pacing.",
                "category": "wellbeing",
                "difficulty": "beginner",
            },
            {
                "name": "Reflective Writing",
                "description": "Turning scattered thoughts into clear personal insight.",
                "category": "creativity",
                "difficulty": "beginner",
            },
            {
                "name": "Community Stewardship",
                "description": "Co-creating respectful spaces where newcomers feel safe to belong.",
                "category": "leadership",
                "difficulty": "intermediate",
            },
        ]
        for s in starter_skills:
            if db.query(Skill).filter(Skill.name == s["name"]).first() is None:
                db.add(Skill(**s))
                created["skills"] += 1

    if db.query(SupportResource).filter(SupportResource.is_active.is_(True)).count() == 0:
        starter_resources = [
            {
                "title": "4-4-4-4 Box Breathing Reset",
                "description": "A simple 2-minute grounding cadence to slow down acute stress or overwhelm.",
                "resource_type": "breathing",
                "content": "Breathe slowly through your nose and let your shoulders drop as you exhale.",
                "steps": [
                    "Inhale gently for 4 seconds",
                    "Hold softly for 4 seconds",
                    "Exhale slowly for 4 seconds",
                    "Rest empty for 4 seconds and repeat 4 cycles",
                ],
                "estimated_time": 2,
                "for_mood": ["anxious", "stressed", "overwhelmed"],
                "for_situations": ["overwhelm", "restlessness"],
                "for_needs": ["calm", "grounding"],
            },
            {
                "title": "Three Honest Things Check-In",
                "description": "A gentle non-clinical evening prompt for clarity when emotions feel tangled.",
                "resource_type": "reflection",
                "content": "Write briefly without editing: one feeling present right now, one small effort you made today, and one gentle boundary for tonight.",
                "steps": [
                    "Name one feeling without judging it",
                    "Acknowledge one thing you handled today",
                    "Choose one small act of rest for tonight",
                ],
                "estimated_time": 5,
                "for_mood": ["tired", "sad", "neutral"],
                "for_situations": ["fatigue", "burnout"],
                "for_needs": ["clarity", "rest"],
            },
            {
                "title": "India Support Helplines (Tele-MANAS & Kiran)",
                "description": "Free 24/7 confidential mental health & crisis support across India (Cassie is an AI companion, not a clinician or medical service).",
                "resource_type": "crisis",
                "content": (
                    "If you are in distress or need trained human support in India: "
                    "Tele-MANAS (24/7 Govt. of India Helpline): 14416 or 1-800-891-4416 | "
                    "Kiran Mental Health Helpline: 1800-599-0019 | "
                    "Emergency Services: 112."
                ),
                "steps": [
                    "Call Tele-MANAS at 14416 or 1-800-891-4416 (24/7 multilingual support)",
                    "Or call Kiran at 1800-599-0019 for free confidential support",
                    "In immediate physical danger, dial 112",
                ],
                "estimated_time": 1,
                "for_mood": ["sad", "anxious", "overwhelmed", "hopeless"],
                "for_situations": ["crisis", "distress", "isolation"],
                "for_needs": ["human_support", "safety"],
            },
        ]
        for r in starter_resources:
            if db.query(SupportResource).filter(SupportResource.title == r["title"]).first() is None:
                db.add(SupportResource(**r))
                created["support_resources"] += 1

    db.commit()
    return created
