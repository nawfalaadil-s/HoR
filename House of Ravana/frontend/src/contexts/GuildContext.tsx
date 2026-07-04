import { createContext, useContext, useState, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import type {
  Guild,
  GuildMember,
  GuildHall,
  GuildProject,
  GuildEvent,
  GuildLibraryItem,
  GuildVoiceRoom,
  GuildGalleryItem,
  GuildWeeklyMission,
  GuildActivity,
} from "@/types/guilds";
import { useAuth } from "@/contexts/AuthContext";

// ─── Mock Data ──────────────────────────────────────────────────────────────────
const MOCK_GUILDS: Guild[] = [
  {
    id: "guild-1",
    name: "Creative Collective",
    slug: "creative-collective",
    description: "Where artists, writers, and creators unite to inspire one another",
    long_description: "A vibrant community of digital artists, writers, musicians, and creators of all kinds. We share our work, provide constructive feedback, and collaborate on projects that push creative boundaries.",
    icon: "🎨",
    banner_url: null,
    color_theme: "from-violet-500 to-purple-600",
    member_count: 247,
    max_members: 500,
    is_public: true,
    join_requirements: "Share one original creation in your application",
    tags: ["art", "writing", "music", "design", "creative"],
    founded_at: "2025-08-15T00:00:00Z",
    created_at: "2025-08-15T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "very_high",
    weekly_active_members: 189,
    total_xp_earned: 45280,
    level: 12,
    reputation: 890,
    leader_id: "user-creative-lead",
    leader: {
      user_id: "user-creative-lead",
      username: "artemis_creates",
      display_name: "Artemis",
      avatar_url: null,
    },
  },
  {
    id: "guild-2",
    name: "Quest Masters",
    slug: "quest-masters",
    description: "Adventurers and strategists tackling challenges together",
    long_description: "For those who love challenges, puzzles, and collaborative problem-solving. We design and complete quests, compete in tournaments, and earn legendary rewards.",
    icon: "⚔️",
    banner_url: null,
    color_theme: "from-amber-500 to-orange-600",
    member_count: 189,
    max_members: 300,
    is_public: true,
    join_requirements: "Complete a trial quest",
    tags: ["adventure", "gaming", "puzzles", "competition"],
    founded_at: "2025-09-01T00:00:00Z",
    created_at: "2025-09-01T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "high",
    weekly_active_members: 134,
    total_xp_earned: 38920,
    level: 10,
    reputation: 765,
    leader_id: "user-quest-lead",
    leader: {
      user_id: "user-quest-lead",
      username: "questweaver",
      display_name: "Questweaver",
      avatar_url: null,
    },
  },
  {
    id: "guild-3",
    name: "Learning Circle",
    slug: "learning-circle",
    description: "Knowledge seekers sharing skills and wisdom",
    long_description: "A guild dedicated to lifelong learning. Members share tutorials, host workshops, and help each other master new skills. From coding to cooking, if you want to learn it, we have someone who can teach it.",
    icon: "📚",
    banner_url: null,
    color_theme: "from-emerald-500 to-teal-600",
    member_count: 312,
    max_members: 600,
    is_public: true,
    join_requirements: "Share a skill you can teach others",
    tags: ["education", "skills", "mentorship", "workshops"],
    founded_at: "2025-07-20T00:00:00Z",
    created_at: "2025-07-20T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "high",
    weekly_active_members: 201,
    total_xp_earned: 56100,
    level: 15,
    reputation: 920,
    leader_id: "user-learn-lead",
    leader: {
      user_id: "user-learn-lead",
      username: "sage_knowledge",
      display_name: "Sage",
      avatar_url: null,
    },
  },
  {
    id: "guild-4",
    name: "Music Makers",
    slug: "music-makers",
    description: "Melody creators and rhythm explorers united",
    long_description: "From bedroom producers to stage performers, Music Makers is where sound comes to life. Share your tracks, collaborate on compositions, and get feedback from fellow musicians.",
    icon: "🎵",
    banner_url: null,
    color_theme: "from-pink-500 to-rose-600",
    member_count: 156,
    max_members: 250,
    is_public: true,
    join_requirements: "Share a sample of your music",
    tags: ["music", "audio", "production", "performance"],
    founded_at: "2025-10-05T00:00:00Z",
    created_at: "2025-10-05T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "medium",
    weekly_active_members: 98,
    total_xp_earned: 28450,
    level: 8,
    reputation: 645,
    leader_id: "user-music-lead",
    leader: {
      user_id: "user-music-lead",
      username: "rhythm_master",
      display_name: "Rhythm Master",
      avatar_url: null,
    },
  },
  {
    id: "guild-5",
    name: "Tech Builders",
    slug: "tech-builders",
    description: "Developers and engineers building the future",
    long_description: "A guild for developers, engineers, and tech enthusiasts. We collaborate on open-source projects, host hackathons, and help each other grow as technologists.",
    icon: "💻",
    banner_url: null,
    color_theme: "from-cyan-500 to-blue-600",
    member_count: 278,
    max_members: 400,
    is_public: true,
    join_requirements: "Share a project you've built",
    tags: ["coding", "tech", "development", "engineering"],
    founded_at: "2025-06-10T00:00:00Z",
    created_at: "2025-06-10T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "very_high",
    weekly_active_members: 215,
    total_xp_earned: 67800,
    level: 18,
    reputation: 980,
    leader_id: "user-tech-lead",
    leader: {
      user_id: "user-tech-lead",
      username: "code_architect",
      display_name: "Code Architect",
      avatar_url: null,
    },
  },
  {
    id: "guild-6",
    name: "Wellness Warriors",
    slug: "wellness-warriors",
    description: "Supporting each other on the journey to wellbeing",
    long_description: "A safe, supportive space focused on mental and physical wellness. We share mindfulness practices, fitness challenges, and provide a caring community for anyone on their wellness journey.",
    icon: "🌿",
    banner_url: null,
    color_theme: "from-green-500 to-emerald-600",
    member_count: 203,
    max_members: 350,
    is_public: true,
    join_requirements: "Introduce yourself and your wellness goals",
    tags: ["wellness", "mental-health", "fitness", "mindfulness"],
    founded_at: "2025-11-01T00:00:00Z",
    created_at: "2025-11-01T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
    activity_level: "medium",
    weekly_active_members: 145,
    total_xp_earned: 32100,
    level: 9,
    reputation: 710,
    leader_id: "user-wellness-lead",
    leader: {
      user_id: "user-wellness-lead",
      username: "healing_light",
      display_name: "Healing Light",
      avatar_url: null,
    },
  },
];

const MOCK_MEMBERS: GuildMember[] = [
  { id: "m1", guild_id: "guild-1", user_id: "user-creative-lead", role: "leader", status: "active", title: "Founder & Visionary", joined_at: "2025-08-15T00:00:00Z", last_active_at: "2026-06-21T10:00:00Z", contributions: 450, xp_earned: 12500, profile: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null, level: 25 } },
  { id: "m2", guild_id: "guild-1", user_id: "user-council-1", role: "council", status: "active", title: "Creative Director", joined_at: "2025-08-20T00:00:00Z", last_active_at: "2026-06-21T09:00:00Z", contributions: 320, xp_earned: 8900, profile: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null, level: 18 } },
  { id: "m3", guild_id: "guild-1", user_id: "user-council-2", role: "council", status: "active", title: "Workshop Organizer", joined_at: "2025-09-01T00:00:00Z", last_active_at: "2026-06-20T14:00:00Z", contributions: 280, xp_earned: 7600, profile: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null, level: 15 } },
  { id: "m4", guild_id: "guild-1", user_id: "user-member-1", role: "elder", status: "active", title: "Mentor", joined_at: "2025-09-10T00:00:00Z", last_active_at: "2026-06-20T20:00:00Z", contributions: 190, xp_earned: 5400, profile: { user_id: "user-member-1", username: "color_mage", display_name: "Color Mage", avatar_url: null, level: 12 } },
  { id: "m5", guild_id: "guild-1", user_id: "user-member-2", role: "member", status: "away", title: null, joined_at: "2025-10-01T00:00:00Z", last_active_at: "2026-06-18T16:00:00Z", contributions: 75, xp_earned: 2100, profile: { user_id: "user-member-2", username: "sketch_novice", display_name: "Sketch Novice", avatar_url: null, level: 6 } },
  { id: "m6", guild_id: "guild-1", user_id: "user-member-3", role: "member", status: "active", title: null, joined_at: "2025-11-15T00:00:00Z", last_active_at: "2026-06-21T08:00:00Z", contributions: 45, xp_earned: 1200, profile: { user_id: "user-member-3", username: "art_lover", display_name: "Art Lover", avatar_url: null, level: 4 } },
  { id: "m7", guild_id: "guild-2", user_id: "user-quest-lead", role: "leader", status: "active", title: "Grandmaster", joined_at: "2025-09-01T00:00:00Z", last_active_at: "2026-06-21T11:00:00Z", contributions: 380, xp_earned: 10200, profile: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null, level: 22 } },
];

const MOCK_HALLS: Record<string, GuildHall> = {
  "guild-1": {
    id: "hall-1",
    guild_id: "guild-1",
    name: "The Creative Sanctum",
    description: "A warm, inspiring space where creativity flows freely",
    theme: "artist-studio",
    welcome_message: "Welcome, Creator! This is our home — a place to share, inspire, and grow together. Check the announcements to see what's happening this week!",
    announcements: [
      { id: "a1", guild_id: "guild-1", author_id: "user-creative-lead", title: "🎨 Weekly Theme: \"Dreamscapes\"", content: "This week's creative challenge is all about dreamlike landscapes. Paint, write, compose — interpret the theme however you wish! Submissions due Saturday.", is_pinned: true, created_at: "2026-06-19T00:00:00Z", author: { username: "artemis_creates", display_name: "Artemis", avatar_url: null, role: "leader" } },
      { id: "a2", guild_id: "guild-1", author_id: "user-council-1", title: "Workshop This Friday: Digital Painting Basics", content: "Join us for a hands-on workshop where we'll cover layering, blending modes, and color theory. Bring your tablet or just watch and learn!", is_pinned: true, created_at: "2026-06-18T00:00:00Z", author: { username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null, role: "council" } },
      { id: "a3", guild_id: "guild-1", author_id: "user-creative-lead", title: "New Collaboration Project: Community Mural", content: "We're creating a massive collaborative digital mural. Each member contributes a section. Sign up in the Shared Projects tab!", is_pinned: false, created_at: "2026-06-17T00:00:00Z", author: { username: "artemis_creates", display_name: "Artemis", avatar_url: null, role: "leader" } },
    ],
    member_count: 247,
    online_count: 34,
    created_at: "2025-08-15T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
  },
  "guild-2": {
    id: "hall-2",
    guild_id: "guild-2",
    name: "The Questing Hall",
    description: "Where adventurers gather to plan their next expedition",
    theme: "tavern",
    welcome_message: "Welcome, Adventurer! The Questing Hall is open. Grab a seat, review the mission board, and prepare for glory!",
    announcements: [
      { id: "a4", guild_id: "guild-2", author_id: "user-quest-lead", title: "⚔️ Raid Night: Friday 8PM EST", content: "Our weekly raid is on! We need a full party. Sign up on the events page. Rewards include exclusive gear and XP bonuses.", is_pinned: true, created_at: "2026-06-19T00:00:00Z", author: { username: "questweaver", display_name: "Questweaver", avatar_url: null, role: "leader" } },
    ],
    member_count: 189,
    online_count: 22,
    created_at: "2025-09-01T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
  },
  "guild-3": {
    id: "hall-3",
    guild_id: "guild-3",
    name: "The Knowledge Commons",
    description: "A serene library where minds expand",
    theme: "library",
    welcome_message: "Welcome, Seeker of Knowledge! Every question is welcome here. Browse our library, join a study group, or offer your own wisdom.",
    announcements: [
      { id: "a5", guild_id: "guild-3", author_id: "user-learn-lead", title: "📖 New Course: Introduction to Data Science", content: "Starting next week! A 4-week guided course covering Python, statistics, and machine learning basics. Register now!", is_pinned: true, created_at: "2026-06-18T00:00:00Z", author: { username: "sage_knowledge", display_name: "Sage", avatar_url: null, role: "leader" } },
    ],
    member_count: 312,
    online_count: 41,
    created_at: "2025-07-20T00:00:00Z",
    updated_at: "2026-06-21T00:00:00Z",
  },
};

const MOCK_PROJECTS: Record<string, GuildProject[]> = {
  "guild-1": [
    { id: "p1", guild_id: "guild-1", title: "Community Mural Project", description: "A massive collaborative digital mural where each member contributes a unique section. The final piece will be displayed in our guild hall.", status: "active", lead_id: "user-council-1", contributors_count: 23, milestones: 5, milestones_completed: 2, tags: ["art", "collaboration", "mural"], created_at: "2026-06-01T00:00:00Z", updated_at: "2026-06-20T00:00:00Z", lead: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "p2", guild_id: "guild-1", title: "Creative Toolbox", description: "Building a curated collection of free resources, brushes, templates, and tools for digital creators.", status: "planning", lead_id: "user-creative-lead", contributors_count: 8, milestones: 3, milestones_completed: 0, tags: ["resources", "tools"], created_at: "2026-06-15T00:00:00Z", updated_at: "2026-06-18T00:00:00Z", lead: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "p3", guild_id: "guild-1", title: "Monthly Zine", description: "A monthly digital magazine featuring member artwork, stories, and tutorials. Distributed to all guild members.", status: "active", lead_id: "user-council-2", contributors_count: 15, milestones: 4, milestones_completed: 1, tags: ["publication", "zine", "monthly"], created_at: "2026-05-01T00:00:00Z", updated_at: "2026-06-19T00:00:00Z", lead: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null } },
  ],
  "guild-2": [
    { id: "p4", guild_id: "guild-2", title: "Quest Design Toolkit", description: "Creating a framework for members to design and run their own quests for the guild.", status: "active", lead_id: "user-quest-lead", contributors_count: 12, milestones: 6, milestones_completed: 3, tags: ["quests", "design", "tools"], created_at: "2026-05-20T00:00:00Z", updated_at: "2026-06-20T00:00:00Z", lead: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null } },
  ],
};

const MOCK_EVENTS: Record<string, GuildEvent[]> = {
  "guild-1": [
    { id: "e1", guild_id: "guild-1", title: "Digital Painting Workshop", description: "Learn advanced layer techniques and color theory in this hands-on workshop.", type: "workshop", status: "upcoming", start_date: "2026-06-23T18:00:00Z", end_date: "2026-06-23T20:00:00Z", location: "Creative Studio Voice Room", max_participants: 30, current_participants: 18, reward: "Creative Badge", created_by: "user-council-1", created_at: "2026-06-10T00:00:00Z", organizer: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "e2", guild_id: "guild-1", title: "Weekly Critique Circle", description: "Share your work-in-progress and get constructive feedback from fellow creators.", type: "social", status: "ongoing", start_date: "2026-06-21T17:00:00Z", end_date: "2026-06-21T19:00:00Z", location: "The Critique Corner", max_participants: 20, current_participants: 14, reward: null, created_by: "user-creative-lead", created_at: "2026-06-01T00:00:00Z", organizer: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "e3", guild_id: "guild-1", title: "End of Month Exhibition", description: "Showcase your best work from this month. Winners get featured in our guild hall!", type: "competition", status: "upcoming", start_date: "2026-06-30T00:00:00Z", end_date: "2026-06-30T23:59:00Z", location: "Creation Gallery", max_participants: 50, current_participants: 27, reward: "Featured Artist Role", created_by: "user-council-2", created_at: "2026-06-15T00:00:00Z", organizer: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null } },
  ],
  "guild-2": [
    { id: "e4", guild_id: "guild-2", title: "Friday Raid Night", description: "Weekly raid event. Full party required. Bring your best gear!", type: "competition", status: "upcoming", start_date: "2026-06-23T20:00:00Z", end_date: "2026-06-23T22:00:00Z", location: "Raid Voice Room", max_participants: 10, current_participants: 7, reward: "Raid Champion Title", created_by: "user-quest-lead", created_at: "2026-06-01T00:00:00Z", organizer: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null } },
  ],
};

const MOCK_LIBRARY: Record<string, GuildLibraryItem[]> = {
  "guild-1": [
    { id: "l1", guild_id: "guild-1", title: "Getting Started with Digital Art", content: "A comprehensive guide covering the basics of digital art creation, from choosing software to mastering layers.", category: "guide", tags: ["art", "beginner", "digital"], author_id: "user-creative-lead", is_pinned: true, views: 342, helpful_count: 45, created_at: "2025-09-01T00:00:00Z", updated_at: "2026-03-15T00:00:00Z", author: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "l2", guild_id: "guild-1", title: "Color Theory Cheatsheet", content: "Quick reference guide for color palettes, complementary colors, and mood setting.", category: "resource", tags: ["color", "reference"], author_id: "user-council-1", is_pinned: true, views: 521, helpful_count: 67, created_at: "2025-10-15T00:00:00Z", updated_at: "2026-04-20T00:00:00Z", author: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "l3", guild_id: "guild-1", title: "How to Give Constructive Feedback", content: "Learn the art of providing feedback that helps fellow creators grow, not discourage.", category: "guide", tags: ["feedback", "community"], author_id: "user-council-2", is_pinned: false, views: 198, helpful_count: 32, created_at: "2025-11-01T00:00:00Z", updated_at: "2026-02-10T00:00:00Z", author: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null } },
  ],
  "guild-3": [
    { id: "l4", guild_id: "guild-3", title: "Learning Path: Python Basics", content: "A structured learning path for absolute beginners starting with Python programming.", category: "tutorial", tags: ["python", "programming", "beginner"], author_id: "user-learn-lead", is_pinned: true, views: 678, helpful_count: 89, created_at: "2025-08-01T00:00:00Z", updated_at: "2026-05-01T00:00:00Z", author: { user_id: "user-learn-lead", username: "sage_knowledge", display_name: "Sage", avatar_url: null } },
  ],
};

const MOCK_VOICE_ROOMS: Record<string, GuildVoiceRoom[]> = {
  "guild-1": [
    { id: "v1", guild_id: "guild-1", name: "🎨 Creative Studio", description: "Drop in to create together in real-time. Share your screen, play music, and collaborate.", status: "in_session", max_capacity: 20, current_listeners: 8, is_live: true, topic: "Weekly Digital Painting Session", host_id: "user-council-1", created_at: "2025-08-20T00:00:00Z", host: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "v2", guild_id: "guild-1", name: "☕ The Critique Corner", description: "Get or give feedback on works in progress. Supportive vibes only.", status: "open", max_capacity: 15, current_listeners: 3, is_live: false, topic: null, host_id: null, created_at: "2025-08-20T00:00:00Z" },
    { id: "v3", guild_id: "guild-1", name: "🎵 Music Lounge", description: "Share what you're listening to or creating. Chill and vibe together.", status: "open", max_capacity: 30, current_listeners: 12, is_live: true, topic: "Lo-fi beats & chill creations", host_id: "user-member-1", created_at: "2025-09-01T00:00:00Z", host: { user_id: "user-member-1", username: "color_mage", display_name: "Color Mage", avatar_url: null } },
    { id: "v4", guild_id: "guild-1", name: "🔇 Quiet Study Room", description: "Silent co-working space. No talking, just focused creation.", status: "open", max_capacity: 10, current_listeners: 5, is_live: false, topic: null, host_id: null, created_at: "2025-10-01T00:00:00Z" },
  ],
  "guild-2": [
    { id: "v5", guild_id: "guild-2", name: "⚔️ Raid Command", description: "Main raid coordination channel.", status: "in_session", max_capacity: 10, current_listeners: 6, is_live: true, topic: "Friday Raid Prep", host_id: "user-quest-lead", created_at: "2025-09-01T00:00:00Z", host: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null } },
    { id: "v6", guild_id: "guild-2", name: "🗺️ Strategy Room", description: "Plan quests and discuss tactics.", status: "open", max_capacity: 8, current_listeners: 2, is_live: false, topic: null, host_id: null, created_at: "2025-09-05T00:00:00Z" },
  ],
};

const MOCK_GALLERY: Record<string, GuildGalleryItem[]> = {
  "guild-1": [
    { id: "g1", guild_id: "guild-1", creator_id: "user-creative-lead", title: "Cosmic Awakening", description: "A digital painting exploring the birth of stars and consciousness.", type: "artwork", image_url: null, content_url: null, likes_count: 47, comments_count: 12, is_featured: true, created_at: "2026-06-15T00:00:00Z", creator: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "g2", guild_id: "guild-1", creator_id: "user-council-1", title: "Neon Dreams", description: "Cyberpunk-inspired cityscape with vibrant neon aesthetics.", type: "artwork", image_url: null, content_url: null, likes_count: 38, comments_count: 8, is_featured: true, created_at: "2026-06-12T00:00:00Z", creator: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "g3", guild_id: "guild-1", creator_id: "user-council-2", title: "The Last Garden", description: "A short story about the last botanical sanctuary on a terraformed Mars.", type: "writing", image_url: null, content_url: null, likes_count: 29, comments_count: 15, is_featured: false, created_at: "2026-06-10T00:00:00Z", creator: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null } },
    { id: "g4", guild_id: "guild-1", creator_id: "user-member-1", title: "Ambient Soundscape: Forest Dawn", description: "An original ambient composition featuring field recordings from ancient forests.", type: "music", image_url: null, content_url: null, likes_count: 18, comments_count: 4, is_featured: false, created_at: "2026-06-08T00:00:00Z", creator: { user_id: "user-member-1", username: "color_mage", display_name: "Color Mage", avatar_url: null } },
  ],
  "guild-2": [
    { id: "g5", guild_id: "guild-2", creator_id: "user-quest-lead", title: "Custom Quest Map", description: "A hand-drawn map for our upcoming epic quest arc.", type: "artwork", image_url: null, content_url: null, likes_count: 34, comments_count: 9, is_featured: true, created_at: "2026-06-14T00:00:00Z", creator: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null } },
  ],
};

const MOCK_MISSIONS: Record<string, GuildWeeklyMission[]> = {
  "guild-1": [
    { id: "w1", guild_id: "guild-1", title: "Dreamscapes: Create & Share", description: "Create an original piece inspired by this week's 'Dreamscapes' theme and share it in the gallery.", difficulty: "common", xp_reward: 150, requirements: ["Create original artwork", "Tag with #Dreamscapes", "Share in gallery"], progress: 18, max_progress: 30, status: "active", week_start: "2026-06-19T00:00:00Z", week_end: "2026-06-26T00:00:00Z", completed_by: ["user-creative-lead", "user-council-1", "user-member-1"], created_at: "2026-06-19T00:00:00Z" },
    { id: "w2", guild_id: "guild-1", title: "Give Three Critiques", description: "Provide constructive feedback on three different gallery submissions this week.", difficulty: "common", xp_reward: 100, requirements: ["Review 3 gallery items", "Leave meaningful comments", "Use feedback guidelines"], progress: 12, max_progress: 20, status: "active", week_start: "2026-06-19T00:00:00Z", week_end: "2026-06-26T00:00:00Z", completed_by: ["user-council-2", "user-member-2"], created_at: "2026-06-19T00:00:00Z" },
    { id: "w3", guild_id: "guild-1", title: "Collaborate on Community Mural", description: "Contribute a section to the ongoing Community Mural Project.", difficulty: "epic", xp_reward: 500, requirements: ["Join the Mural project", "Complete your section", "Coordinate with neighbors"], progress: 8, max_progress: 10, status: "active", week_start: "2026-06-19T00:00:00Z", week_end: "2026-07-03T00:00:00Z", completed_by: ["user-creative-lead"], created_at: "2026-06-19T00:00:00Z" },
  ],
  "guild-2": [
    { id: "w4", guild_id: "guild-2", title: "Complete Daily Quests", description: "Complete at least 5 daily quests this week.", difficulty: "common", xp_reward: 120, requirements: ["Complete 5 daily quests", "Log your progress"], progress: 5, max_progress: 5, status: "completed", week_start: "2026-06-12T00:00:00Z", week_end: "2026-06-19T00:00:00Z", completed_by: ["user-quest-lead", "user-member-5", "user-member-6"], created_at: "2026-06-12T00:00:00Z" },
  ],
};

const MOCK_ACTIVITIES: Record<string, GuildActivity[]> = {
  "guild-1": [
    { id: "act1", guild_id: "guild-1", actor_id: "user-creative-lead", type: "announcement", description: "Posted a new announcement: Weekly Theme \"Dreamscapes\"", metadata: null, created_at: "2026-06-19T10:00:00Z", actor: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "act2", guild_id: "guild-1", actor_id: "user-council-1", type: "project_created", description: "Started a new project: Community Mural Project", metadata: { project_id: "p1" }, created_at: "2026-06-18T14:00:00Z", actor: { user_id: "user-council-1", username: "pixel_wizard", display_name: "Pixel Wizard", avatar_url: null } },
    { id: "act3", guild_id: "guild-1", actor_id: "user-member-3", type: "gallery_added", description: "Added a new artwork to the gallery", metadata: null, created_at: "2026-06-18T12:00:00Z", actor: { user_id: "user-member-3", username: "art_lover", display_name: "Art Lover", avatar_url: null } },
    { id: "act4", guild_id: "guild-1", actor_id: "user-member-2", type: "mission_completed", description: "Completed the mission: Give Three Critiques", metadata: { mission_id: "w2" }, created_at: "2026-06-17T20:00:00Z", actor: { user_id: "user-member-2", username: "sketch_novice", display_name: "Sketch Novice", avatar_url: null } },
    { id: "act5", guild_id: "guild-1", actor_id: "user-member-1", type: "member_joined", description: "A new member joined the guild", metadata: null, created_at: "2026-06-17T15:00:00Z", actor: { user_id: "user-member-1", username: "color_mage", display_name: "Color Mage", avatar_url: null } },
    { id: "act6", guild_id: "guild-1", actor_id: "user-creative-lead", type: "milestone", description: "Guild reached Level 12! 🎉", metadata: null, created_at: "2026-06-16T00:00:00Z", actor: { user_id: "user-creative-lead", username: "artemis_creates", display_name: "Artemis", avatar_url: null } },
    { id: "act7", guild_id: "guild-1", actor_id: "user-council-2", type: "event_created", description: "Created event: End of Month Exhibition", metadata: { event_id: "e3" }, created_at: "2026-06-15T09:00:00Z", actor: { user_id: "user-council-2", username: "ink_stories", display_name: "Ink Stories", avatar_url: null } },
  ],
  "guild-2": [
    { id: "act8", guild_id: "guild-2", actor_id: "user-quest-lead", type: "announcement", description: "Posted a new announcement: Raid Night this Friday!", metadata: null, created_at: "2026-06-19T11:00:00Z", actor: { user_id: "user-quest-lead", username: "questweaver", display_name: "Questweaver", avatar_url: null } },
  ],
};

// ─── Context Types ───────────────────────────────────────────────────────────────
interface GuildContextType {
  guilds: Guild[];
  getGuild: (id: string) => Guild | undefined;
  getMembers: (guildId: string) => GuildMember[];
  getHall: (guildId: string) => GuildHall | undefined;
  getProjects: (guildId: string) => GuildProject[];
  getEvents: (guildId: string) => GuildEvent[];
  getLibrary: (guildId: string) => GuildLibraryItem[];
  getVoiceRooms: (guildId: string) => GuildVoiceRoom[];
  getGallery: (guildId: string) => GuildGalleryItem[];
  getMissions: (guildId: string) => GuildWeeklyMission[];
  getActivities: (guildId: string) => GuildActivity[];
  getLeader: (guildId: string) => GuildMember | undefined;
  getCouncil: (guildId: string) => GuildMember[];
  joinGuild: (guildId: string) => void;
  leaveGuild: (guildId: string) => void;
  userGuilds: string[];
  isLoading: boolean;
}

const GuildContext = createContext<GuildContextType | null>(null);

export function GuildProvider({ children }: { children: ReactNode }) {
  useAuth();
  const [userGuilds, setUserGuilds] = useState<string[]>(["guild-1", "guild-2"]);
  const [isLoading] = useState(false);

  const getGuild = useCallback((id: string) => MOCK_GUILDS.find(g => g.id === id), []);

  const getMembers = useCallback((guildId: string) =>
    MOCK_MEMBERS.filter(m => m.guild_id === guildId), []);

  const getHall = useCallback((guildId: string) => MOCK_HALLS[guildId], []);

  const getProjects = useCallback((guildId: string) =>
    MOCK_PROJECTS[guildId] || [], []);

  const getEvents = useCallback((guildId: string) =>
    MOCK_EVENTS[guildId] || [], []);

  const getLibrary = useCallback((guildId: string) =>
    MOCK_LIBRARY[guildId] || [], []);

  const getVoiceRooms = useCallback((guildId: string) =>
    MOCK_VOICE_ROOMS[guildId] || [], []);

  const getGallery = useCallback((guildId: string) =>
    MOCK_GALLERY[guildId] || [], []);

  const getMissions = useCallback((guildId: string) =>
    MOCK_MISSIONS[guildId] || [], []);

  const getActivities = useCallback((guildId: string) =>
    MOCK_ACTIVITIES[guildId] || [], []);

  const getLeader = useCallback((guildId: string) =>
    MOCK_MEMBERS.find(m => m.guild_id === guildId && m.role === "leader"), []);

  const getCouncil = useCallback((guildId: string) =>
    MOCK_MEMBERS.filter(m => m.guild_id === guildId && m.role === "council"), []);

  const joinGuild = useCallback((guildId: string) => {
    setUserGuilds(prev => prev.includes(guildId) ? prev : [...prev, guildId]);
  }, []);

  const leaveGuild = useCallback((guildId: string) => {
    setUserGuilds(prev => prev.filter(id => id !== guildId));
  }, []);

  const value = useMemo(() => ({
    guilds: MOCK_GUILDS,
    getGuild,
    getMembers,
    getHall,
    getProjects,
    getEvents,
    getLibrary,
    getVoiceRooms,
    getGallery,
    getMissions,
    getActivities,
    getLeader,
    getCouncil,
    joinGuild,
    leaveGuild,
    userGuilds,
    isLoading,
  }), [getGuild, getMembers, getHall, getProjects, getEvents, getLibrary, getVoiceRooms, getGallery, getMissions, getActivities, getLeader, getCouncil, joinGuild, leaveGuild, userGuilds, isLoading]);

  return <GuildContext.Provider value={value}>{children}</GuildContext.Provider>;
}

export function useGuild() {
  const ctx = useContext(GuildContext);
  if (!ctx) throw new Error("useGuild must be used within GuildProvider");
  return ctx;
}
