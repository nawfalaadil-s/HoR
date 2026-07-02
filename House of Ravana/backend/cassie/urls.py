from django.urls import path
from .views import chat
from .memory_views import (
    memories,
    memory_detail,
    legacy_books,
    legacy_book_detail,
    impacts,
    impact_metrics,
    anniversaries,
    milestones,
    conversations,
    memory_dashboard,
    # Time Well Spent System
    usage_sessions,
    daily_reflections,
    # Community Council System
    council_members,
    community_events,
    mentorship_relationships,
    # Contribution Economy System
    contributions,
    contribution_metrics,
    contribution_types,
    skills,
    user_skills,
    # Accessibility System
    accessibility_preferences,
    language_preferences,
)

urlpatterns = [
    path("chat", chat, name="cassie-chat"),
    # Living Memory System
    path("memories", memories, name="memories"),
    path("memories/<uuid:memory_id>", memory_detail, name="memory-detail"),
    # Legacy System
    path("legacy-books", legacy_books, name="legacy-books"),
    path("legacy-books/<uuid:book_id>", legacy_book_detail, name="legacy-book-detail"),
    # Real World Impact System
    path("impacts", impacts, name="impacts"),
    path("impacts/metrics/<str:user_id>", impact_metrics, name="impact-metrics"),
    # Anniversaries and Milestones
    path("anniversaries", anniversaries, name="anniversaries"),
    path("milestones", milestones, name="milestones"),
    # Meaningful Conversations
    path("conversations", conversations, name="conversations"),
    # Dashboard
    path("dashboard/memory/<str:user_id>", memory_dashboard, name="memory-dashboard"),
    # Time Well Spent System
    path("usage-sessions", usage_sessions, name="usage-sessions"),
    path("daily-reflections", daily_reflections, name="daily-reflections"),
    # Community Council System
    path("council-members", council_members, name="council-members"),
    path("community-events", community_events, name="community-events"),
    path("mentorship-relationships", mentorship_relationships, name="mentorship-relationships"),
    # Contribution Economy System
    path("contributions", contributions, name="contributions"),
    path("contributions/metrics/<str:user_id>", contribution_metrics, name="contribution-metrics"),
    path("contribution-types", contribution_types, name="contribution-types"),
    path("skills", skills, name="skills"),
    path("user-skills", user_skills, name="user-skills"),
    # Accessibility System
    path("accessibility-preferences", accessibility_preferences, name="accessibility-preferences"),
    path("language-preferences", language_preferences, name="language-preferences"),
]
