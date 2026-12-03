from django.urls import path
from .views import (
    auth_csrf,
    auth_login,
    auth_logout,
    auth_me,
    auth_refresh,
    auth_register,
    chat,
)
from .admin_views import (
    admin_audit_logs,
    admin_ban_user,
    admin_unban_user,
    admin_update_role,
    admin_users,
)
from .privacy_views import (
    delete_account,
    export_user_data,
    privacy_preferences,
)
from config.health_check import health_check, readiness_check, liveness_check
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

from .onboarding_views import (
    onboarding_journey,
    onboarding_journey_detail,
    strength_discoveries,
    path_choices,
    companion_matches,
    companion_match_detail,
    relationships,
    relationship_detail,
    trust_levels,
    shared_quests,
    relationship_memories,
    relationship_milestones,
)

from .kingdom_views import (
    kingdom,
    kingdom_update,
    seasons,
    current_season,
    world_events,
    world_event_detail,
    guilds,
    guild_detail,
    guild_join,
    discoveries,
    user_discoveries,
    kingdom_achievements,
    kingdom_achievement_detail,
    world_states,
    kingdom_dashboard,
)

from .wellbeing_views import (
    mood_checks,
    burnout_indicators,
    burnout_indicator_detail,
    loneliness_signals,
    loneliness_signal_detail,
    support_interactions,
    happiness_metrics,
    wellbeing_checks,
    overwhelm_signals,
    overwhelm_signal_detail,
    support_resources,
    support_resource_usage,
    happiness_journey,
    wellbeing_dashboard,
)

from .legacy_views import (
    legacy_projects,
    legacy_project_detail,
    wisdom_teachings,
    community_rituals,
    ritual_participations,
    kingdom_traditions,
    mentorship_graduations,
    welcome_ceremonies,
    seasonal_festivals,
    remembrance_events,
    collaborative_missions,
    kingdom_cultures,
    member_legacy,
    legacy_leaderboard,
)

from .living_engine_views import (
    # Living Quest Engine
    generate_quest,
    user_quests,
    update_quest_progress,
    complete_quest,
    # Living Experience Dashboard
    living_dashboard,
    # Offline Evolution
    evolve_kingdom,
    evolution_status,
)

from .kingdom_engine_views import (
    # Emergent Stories
    kingdom_stories,
    # Dynamic NPCs
    kingdom_npcs,
    # Living Places
    living_places,
    # Kingdom History
    kingdom_history,
    # Cassie Connections
    cassie_connections,
    # Serendipity
    serendipity_moments,
    # Proactive Surprises
    kingdom_surprises,
    # Personal Legends
    personal_legend,
    # Contribution Economy
    contribution_leaderboard,
    # Legacy Passing
    pass_legacy,
    # Kingdom Status
    kingdom_status,
)

from .unified_living_experience_views import (
    # Unified Living Experience - The Single Source of Truth
    kingdom_home_unified,
    cassie_moment_unified,
    kingdom_culture_unified,
    legacy_report_unified,
    record_real_world_impact_unified,
)

urlpatterns = [
    # Health Checks
    path("health", health_check, name="health-check"),
    path("health/ready", readiness_check, name="health-ready"),
    path("health/alive", liveness_check, name="health-alive"),
    # Authentication
    path("auth/register", auth_register, name="auth-register"),
    path("auth/login", auth_login, name="auth-login"),
    path("auth/refresh", auth_refresh, name="auth-refresh"),
    path("auth/logout", auth_logout, name="auth-logout"),
    path("auth/me", auth_me, name="auth-me"),
    path("auth/csrf", auth_csrf, name="auth-csrf"),
    # Cassie Chat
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
    # First Arrival Onboarding System
    path("onboarding-journey", onboarding_journey, name="onboarding-journey"),
    path("onboarding-journey/<uuid:journey_id>", onboarding_journey_detail, name="onboarding-journey-detail"),
    path("strength-discoveries", strength_discoveries, name="strength-discoveries"),
    path("path-choices", path_choices, name="path-choices"),
    path("companion-matches", companion_matches, name="companion-matches"),
    path("companion-matches/<uuid:match_id>", companion_match_detail, name="companion-match-detail"),
    # Living Relationship System
    path("relationships", relationships, name="relationships"),
    path("relationships/<uuid:relationship_id>", relationship_detail, name="relationship-detail"),
    path("trust-levels", trust_levels, name="trust-levels"),
    path("shared-quests", shared_quests, name="shared-quests"),
    path("relationship-memories", relationship_memories, name="relationship-memories"),
    path("relationship-milestones", relationship_milestones, name="relationship-milestones"),
    # Living Kingdom System
    path("kingdom", kingdom, name="kingdom"),
    path("kingdom/update", kingdom_update, name="kingdom-update"),
    path("kingdom/dashboard", kingdom_dashboard, name="kingdom-dashboard"),
    path("seasons", seasons, name="seasons"),
    path("seasons/current", current_season, name="current-season"),
    path("world-events", world_events, name="world-events"),
    path("world-events/<uuid:event_id>", world_event_detail, name="world-event-detail"),
    path("guilds", guilds, name="guilds"),
    path("guilds/<str:guild_id>", guild_detail, name="guild-detail"),
    path("guilds/<str:guild_id>/join", guild_join, name="guild-join"),
    path("discoveries", discoveries, name="discoveries"),
    path("user-discoveries", user_discoveries, name="user-discoveries"),
    path("kingdom-achievements", kingdom_achievements, name="kingdom-achievements"),
    path("kingdom-achievements/<uuid:achievement_id>", kingdom_achievement_detail, name="kingdom-achievement-detail"),
    path("world-states", world_states, name="world-states"),
    # Emotional Safety & Happiness Engine
    path("mood-checks", mood_checks, name="mood-checks"),
    path("burnout-indicators", burnout_indicators, name="burnout-indicators"),
    path("burnout-indicators/<uuid:indicator_id>", burnout_indicator_detail, name="burnout-indicator-detail"),
    path("loneliness-signals", loneliness_signals, name="loneliness-signals"),
    path("loneliness-signals/<uuid:signal_id>", loneliness_signal_detail, name="loneliness-signal-detail"),
    path("support-interactions", support_interactions, name="support-interactions"),
    path("happiness-metrics", happiness_metrics, name="happiness-metrics"),
    path("wellbeing-checks", wellbeing_checks, name="wellbeing-checks"),
    path("overwhelm-signals", overwhelm_signals, name="overwhelm-signals"),
    path("overwhelm-signals/<uuid:signal_id>", overwhelm_signal_detail, name="overwhelm-signal-detail"),
    path("support-resources", support_resources, name="support-resources"),
    path("support-resources/<uuid:resource_id>/usage", support_resource_usage, name="support-resource-usage"),
    path("happiness-journey/<str:user_id>", happiness_journey, name="happiness-journey"),
    path("wellbeing-dashboard/<str:user_id>", wellbeing_dashboard, name="wellbeing-dashboard"),
    # Legacy & Community Ritual System
    path("legacy-projects", legacy_projects, name="legacy-projects"),
    path("legacy-projects/<uuid:project_id>", legacy_project_detail, name="legacy-project-detail"),
    path("wisdom-teachings", wisdom_teachings, name="wisdom-teachings"),
    path("community-rituals", community_rituals, name="community-rituals"),
    path("ritual-participations", ritual_participations, name="ritual-participations"),
    path("kingdom-traditions", kingdom_traditions, name="kingdom-traditions"),
    path("mentorship-graduations", mentorship_graduations, name="mentorship-graduations"),
    path("welcome-ceremonies", welcome_ceremonies, name="welcome-ceremonies"),
    path("seasonal-festivals", seasonal_festivals, name="seasonal-festivals"),
    path("remembrance-events", remembrance_events, name="remembrance-events"),
    path("collaborative-missions", collaborative_missions, name="collaborative-missions"),
    path("kingdom-cultures", kingdom_cultures, name="kingdom-cultures"),
    path("member-legacy/<str:user_id>", member_legacy, name="member-legacy"),
    path("legacy-leaderboard", legacy_leaderboard, name="legacy-leaderboard"),
    # Living Quest Engine
    path("quests/generate/<str:user_id>", generate_quest, name="generate-quest"),
    path("quests/user/<str:user_id>", user_quests, name="user-quests"),
    path("quests/<uuid:quest_id>/progress", update_quest_progress, name="update-quest-progress"),
    path("quests/<uuid:quest_id>/complete", complete_quest, name="complete-quest"),
    # Living Experience Dashboard
    path("living-dashboard/<str:user_id>", living_dashboard, name="living-dashboard"),
    # Offline Evolution
    path("evolve-kingdom", evolve_kingdom, name="evolve-kingdom"),
    path("evolution-status", evolution_status, name="evolution-status"),
    # Living Kingdom Engine
    path("kingdom-stories/<str:user_id>", kingdom_stories, name="kingdom-stories"),
    path("kingdom-npcs/<str:user_id>", kingdom_npcs, name="kingdom-npcs"),
    path("living-places/<str:user_id>", living_places, name="living-places"),
    path("kingdom-history/<str:user_id>", kingdom_history, name="kingdom-history"),
    path("cassie-connections/<str:user_id>", cassie_connections, name="cassie-connections"),
    path("serendipity-moments/<str:user_id>", serendipity_moments, name="serendipity-moments"),
    path("kingdom-surprises/<str:user_id>", kingdom_surprises, name="kingdom-surprises"),
    path("personal-legend/<str:user_id>", personal_legend, name="personal-legend"),
    path("contributions/leaderboard/<str:user_id>", contribution_leaderboard, name="contribution-leaderboard"),
    path("legacy/pass/<str:user_id>", pass_legacy, name="pass-legacy"),
    path("kingdom-status/<str:user_id>", kingdom_status, name="kingdom-status"),
    # Unified Living Experience - The Single Source of Truth
    path("home/<str:user_id>", kingdom_home_unified, name="kingdom-home-unified"),
    path("cassie-moment/<str:user_id>/<str:moment_type>", cassie_moment_unified, name="cassie-moment-unified"),
    path("culture/<str:user_id>", kingdom_culture_unified, name="kingdom-culture-unified"),
    path("legacy-report/<str:user_id>", legacy_report_unified, name="legacy-report-unified"),
    path("real-world-impact/<str:user_id>", record_real_world_impact_unified, name="record-real-world-impact-unified"),
    # Server-side Admin & Moderation
    path("admin/users", admin_users, name="admin-users"),
    path("admin/users/<str:user_id>/ban", admin_ban_user, name="admin-ban-user"),
    path("admin/users/<str:user_id>/unban", admin_unban_user, name="admin-unban-user"),
    path("admin/users/<str:user_id>/role", admin_update_role, name="admin-update-role"),
    path("admin/audit-logs", admin_audit_logs, name="admin-audit-logs"),
    # Privacy, Data Export & Account Deletion
    path("privacy/preferences", privacy_preferences, name="privacy-preferences"),
    path("account/export", export_user_data, name="account-export"),
    path("account/delete", delete_account, name="account-delete"),
    path("account", delete_account, name="account-delete-root"),
]
