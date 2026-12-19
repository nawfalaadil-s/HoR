// Developer: Nawfal Aadil S (Co-Founder)
// ─── Guild Living Community Types ─────────────────────────────────────────────

export type GuildRole = "leader" | "council" | "elder" | "member" | "initiate";

export type GuildMemberStatus = "active" | "away" | "idle" | "on_leave";

export type ProjectStatus = "planning" | "active" | "review" | "completed" | "archived";

export type EventStatus = "upcoming" | "ongoing" | "completed" | "cancelled";

export type MissionDifficulty = "common" | "rare" | "epic" | "legendary";

export type MissionStatus = "active" | "completed" | "failed" | "claimed";

export type VoiceRoomStatus = "open" | "in_session" | "closed";

// ─── Guild (Living Community) ───────────────────────────────────────────────────

export interface Guild {
  id: string;
  name: string;
  slug: string;
  description: string;
  long_description: string | null;
  icon: string | null;
  banner_url: string | null;
  color_theme: string; // primary gradient color
  member_count: number;
  max_members: number;
  is_public: boolean;
  join_requirements: string | null;
  tags: string[];
  founded_at: string;
  created_at: string;
  updated_at: string;
  
  // Living community stats
  activity_level: "low" | "medium" | "high" | "very_high";
  weekly_active_members: number;
  total_xp_earned: number;
  level: number;
  reputation: number;
  
  // Relations
  leader_id: string;
  leader?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
  council_members?: GuildMember[];
}

// ─── Guild Member ───────────────────────────────────────────────────────────────

export interface GuildMember {
  id: string;
  guild_id: string;
  user_id: string;
  role: GuildRole;
  status: GuildMemberStatus;
  title: string | null; // custom title within guild
  joined_at: string;
  last_active_at: string;
  contributions: number;
  xp_earned: number;
  
  profile?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    level: number;
  };
}

// ─── Guild Hall (Home Base) ─────────────────────────────────────────────────────

export interface GuildHall {
  id: string;
  guild_id: string;
  name: string;
  description: string | null;
  theme: string;
  welcome_message: string | null;
  announcements: GuildAnnouncement[];
  member_count: number;
  online_count: number;
  created_at: string;
  updated_at: string;
}

export interface GuildAnnouncement {
  id: string;
  guild_id: string;
  author_id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  author?: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    role: GuildRole;
  };
}

// ─── Shared Projects ────────────────────────────────────────────────────────────

export interface GuildProject {
  id: string;
  guild_id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  lead_id: string;
  contributors_count: number;
  milestones: number;
  milestones_completed: number;
  tags: string[];
  created_at: string;
  updated_at: string;
  
  lead?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
  contributors?: GuildMember[];
}

// ─── Guild Events ───────────────────────────────────────────────────────────────

export interface GuildEvent {
  id: string;
  guild_id: string;
  title: string;
  description: string;
  type: "workshop" | "social" | "competition" | "celebration" | "meeting" | "other";
  status: EventStatus;
  start_date: string;
  end_date: string | null;
  location: string | null; // voice room or external
  max_participants: number;
  current_participants: number;
  reward: string | null;
  created_by: string;
  created_at: string;
  
  organizer?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// ─── Knowledge Library ──────────────────────────────────────────────────────────

export interface GuildLibraryItem {
  id: string;
  guild_id: string;
  title: string;
  content: string;
  category: "guide" | "tutorial" | "resource" | "template" | "faq" | "archive";
  tags: string[];
  author_id: string;
  is_pinned: boolean;
  views: number;
  helpful_count: number;
  created_at: string;
  updated_at: string;
  
  author?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// ─── Voice Rooms ────────────────────────────────────────────────────────────────

export interface GuildVoiceRoom {
  id: string;
  guild_id: string;
  name: string;
  description: string | null;
  status: VoiceRoomStatus;
  max_capacity: number;
  current_listeners: number;
  is_live: boolean;
  topic: string | null;
  host_id: string | null;
  created_at: string;
  
  host?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// ─── Creation Gallery ───────────────────────────────────────────────────────────

export interface GuildGalleryItem {
  id: string;
  guild_id: string;
  creator_id: string;
  title: string;
  description: string | null;
  type: "artwork" | "writing" | "music" | "code" | "design" | "other";
  image_url: string | null;
  content_url: string | null;
  likes_count: number;
  comments_count: number;
  is_featured: boolean;
  created_at: string;
  
  creator?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// ─── Weekly Missions ────────────────────────────────────────────────────────────

export interface GuildWeeklyMission {
  id: string;
  guild_id: string;
  title: string;
  description: string;
  difficulty: MissionDifficulty;
  xp_reward: number;
  requirements: string[];
  progress: number;
  max_progress: number;
  status: MissionStatus;
  week_start: string;
  week_end: string;
  completed_by: string[];
  created_at: string;
}

// ─── Guild Activity Feed ────────────────────────────────────────────────────────

export interface GuildActivity {
  id: string;
  guild_id: string;
  actor_id: string;
  type: "member_joined" | "member_left" | "project_created" | "project_completed" 
      | "event_created" | "mission_completed" | "gallery_added" | "library_added"
      | "announcement" | "achievement" | "milestone";
  description: string;
  metadata: Record<string, string> | null;
  created_at: string;
  
  actor?: {
    user_id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// ─── Guild Invite ───────────────────────────────────────────────────────────────

export interface GuildInvite {
  id: string;
  guild_id: string;
  inviter_id: string;
  invitee_id: string | null;
  code: string | null;
  expires_at: string | null;
  max_uses: number | null;
  use_count: number;
  is_expired: boolean;
  created_at: string;
  
  inviter?: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
  guild?: Pick<Guild, "id" | "name" | "icon" | "member_count">;
}