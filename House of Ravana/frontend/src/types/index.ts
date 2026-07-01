// ─── Shared domain types ─────────────────────────────────────────────────────

export interface Profile {
  user_id:          string;
  username:         string;
  display_name:     string | null;
  avatar_url:       string | null;
  bio:              string | null;
  website:          string | null;
  language:         string;
  theme:            string;
  is_admin:         boolean;
  is_moderator:     boolean;   // ← Moderator role for admin dashboard access
  is_verified:      boolean;   // ← Only declare ONCE
  is_banned:        boolean;
  ban_reason:       string | null;
  followers_count:  number;
  following_count:  number;
  posts_count:      number;
  xp:               number;    // ← XP system
  level:            number;    // ← Level system
  created_at:       string;
  updated_at:       string;
}

export interface Post {
  id:             string;
  user_id:        string;
  content:        string;
  image_url:      string | null;
  is_draft:       boolean;
  is_archived:    boolean;
  is_removed:     boolean;
  removed_reason: string | null;
  likes_count:    number;
  comments_count: number;
  created_at:     string;
  updated_at:     string;
  profiles?: Pick<Profile, "username" | "display_name" | "avatar_url" | "is_verified">;
}

export interface Notification {
  id:                 string;
  user_id:            string;
  actor_id:           string;
  type:               "like" | "comment" | "friend_request" | "follow" | "mention";
  post_id:            string | null;
  comment_id:         string | null;
  friend_request_id:  string | null;
  read:               boolean;
  created_at:         string;
  actor?: Pick<Profile, "username" | "display_name" | "avatar_url">;
}

export interface FriendRequest {
  id:          string;
  sender_id:   string;
  receiver_id: string;
  status:      "pending" | "accepted" | "rejected";
  created_at:  string;
  updated_at:  string;
  sender?: Pick<Profile, "username" | "display_name" | "avatar_url">;
}

export interface Message {
  id:              string;
  conversation_id: string;
  sender_id:       string;
  content:         string;
  image_url:       string | null;
  is_deleted:      boolean;
  created_at:      string;
  updated_at:      string;
  profiles?: Pick<Profile, "username" | "avatar_url">;
}

export interface Conversation {
  id:         string;
  created_at: string;
  updated_at: string;
}

export interface Achievement {
  id:          string;
  slug:        string;
  name:        string;
  description: string | null;
  icon:        string | null;
  points:      number;
  rarity:      "common" | "rare" | "epic" | "legendary";
  created_at:  string;
}

export interface LeaderboardEntry {
  user_id:    string;
  points:     number;
  rank:       number | null;
  updated_at: string;
  profiles?: Pick<Profile, "username" | "display_name" | "avatar_url">;
}

export interface SearchResult {
  result_type: "post" | "profile";
  id:          string;
  title:       string;
  subtitle:    string;
  avatar_url:  string | null;
  score:       number;
}

export interface Follow {
  follower_id:  string;
  following_id: string;
  created_at:   string;
  follower?:  Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url" | "followers_count">;
  following?: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url" | "followers_count">;
}

// ─── Moderation types ─────────────────────────────────────────────────────────

export type ReportReason =
  | "spam" | "harassment" | "hate_speech"
  | "misinformation" | "adult_content" | "violence" | "other";

export type ReportStatus = "pending" | "reviewing" | "actioned" | "dismissed";

export interface Report {
  id:                  string;
  reporter_id:         string;
  reported_post_id:    string | null;
  reported_user_id:    string | null;
  reported_comment_id: string | null;
  reason:              ReportReason;
  description:         string | null;
  status:              ReportStatus;
  reviewed_by:         string | null;
  reviewed_at:         string | null;
  created_at:          string;
  reporter?:  Pick<Profile, "username" | "avatar_url">;
  post?:      Pick<Post, "content" | "user_id">;
  user?:      Pick<Profile, "username" | "avatar_url" | "is_banned">;
}

export interface UserBan {
  id:           string;
  user_id:      string;
  banned_by:    string;
  reason:       string;
  is_permanent: boolean;
  expires_at:   string | null;
  lifted_at:    string | null;
  lifted_by:    string | null;
  created_at:   string;
}

export interface ModerationLog {
  id:               string;
  moderator_id:     string;
  action:           string;
  target_user_id:   string | null;
  target_post_id:   string | null;
  target_report_id: string | null;
  reason:           string | null;
  created_at:       string;
  moderator?: Pick<Profile, "username" | "avatar_url">;
}

// ─── Sanctuary Types ───────────────────────────────────────────────────────────

export type RelationshipType =
  | "walk_together"      // Casual companionship
  | "mentor"             // Guide and support others
  | "apprentice"         // Learn from a mentor
  | "trusted_ally"       // Deep mutual trust
  | "guild_companion"    // Same community
  | "creative_partner"   // Co-create and inspire
  | "study_partner"      // Learn together
  | "family_circle";     // Deepest bond

export type CreationType =
  | "idea"
  | "story"
  | "art"
  | "music"
  | "lesson"
  | "project"
  | "challenge"
  | "dream"
  | "journal"
  | "collaboration_request";

export type QuestStatus = "active" | "completed" | "abandoned";
export type QuestDifficulty = "easy" | "medium" | "hard" | "epic";

export interface Relationship {
  id:              string;
  user_id:         string;
  related_user_id: string;
  type:            RelationshipType;
  created_at:      string;
  updated_at:      string;
  related_user?: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url" | "xp" | "level">;
}

export interface Creation {
  id:             string;
  user_id:        string;
  type:           CreationType;
  title:          string | null;
  content:        string;
  image_url:      string | null;
  status:         string;
  is_public:      boolean;
  likes_count:    number;
  comments_count: number;
  collaborations_count: number;
  created_at:     string;
  updated_at:     string;
  profiles?: Pick<Profile, "username" | "display_name" | "avatar_url" | "is_verified">;
}

export interface Quest {
  id:              string;
  title:           string;
  description:     string;
  difficulty:      QuestDifficulty;
  xp_reward:       number;
  requirements:    string[];
  status:          QuestStatus;
  progress:        number;
  max_progress:    number;
  created_at:      string;
  completed_at:    string | null;
}

export interface Journey {
  user_id:           string;
  milestones:         Milestone[];
  friendships_count:  number;
  collaborations_count: number;
  communities_joined: number;
  skills_learned:     number;
  quests_completed:   number;
  kindness_shown:     number;
  projects_created:   number;
  total_xp:           number;
  level:              number;
}

export interface Milestone {
  id:          string;
  type:        string;
  title:       string;
  description: string;
  achieved_at: string;
  icon:        string | null;
}

export interface DailyBriefing {
  id:              string;
  user_id:         string;
  date:            string;
  friends_need_help: number;
  quests_completed: number;
  invitations:      number;
  achievements:     number;
  celebrations:     number;
  upcoming_events:  number;
  summary:          string;
  read:             boolean;
  created_at:       string;
}

export interface KingdomEvent {
  id:          string;
  title:       string;
  description: string;
  season:      string;
  start_date:  string;
  end_date:    string;
  participants: number;
  max_participants: number;
  rewards:     string[];
  status:      string;
  created_at:  string;
}

export interface Guild {
  id:          string;
  name:        string;
  description: string;
  icon:        string | null;
  member_count: number;
  is_public:   boolean;
  created_at:  string;
}

export interface GuildMembership {
  id:         string;
  guild_id:   string;
  user_id:    string;
  role:       string;
  joined_at:  string;
  guild?: Pick<Guild, "id" | "name" | "description" | "icon" | "member_count">;
}

// ─── Living World Types ─────────────────────────────────────────────────────────

export type Season = "spring" | "summer" | "autumn" | "winter";
export type WorldTime = "dawn" | "morning" | "afternoon" | "evening" | "night" | "midnight";

export interface WorldState {
  current_season: Season;
  current_weather: string;
  world_time: WorldTime;
  active_festival: Festival | null;
  global_events: KingdomEvent[];
  world_mood: "peaceful" | "celebratory" | "mysterious" | "adventurous" | "contemplative";
}

export interface Festival {
  id: string;
  name: string;
  description: string;
  season: Season;
  start_date: string;
  end_date: string;
  activities: FestivalActivity[];
  rewards: string[];
  is_active: boolean;
}

export interface FestivalActivity {
  id: string;
  name: string;
  description: string;
  type: "quest" | "game" | "gathering" | "creation" | "discovery";
  requirements: string[];
  rewards: string[];
  participants: number;
  max_participants: number;
}

export interface WorldQuest {
  id: string;
  title: string;
  description: string;
  type: "world" | "guild" | "personal" | "collaborative";
  difficulty: QuestDifficulty;
  objectives: QuestObjective[];
  rewards: QuestReward[];
  participants: string[];
  max_participants: number;
  deadline: string;
  status: "available" | "active" | "completed" | "expired";
  created_at: string;
}

export interface QuestObjective {
  id: string;
  description: string;
  type: "create" | "explore" | "connect" | "learn" | "help";
  target: number;
  current: number;
}

export interface QuestReward {
  type: "xp" | "badge" | "title" | "item" | "reputation";
  value: string | number;
  description: string;
}

export interface HiddenDiscovery {
  id: string;
  title: string;
  description: string;
  location: string;
  requirements: string[];
  rewards: QuestReward[];
  discovered_by: string[];
  rarity: "common" | "rare" | "epic" | "legendary";
  seasonal: boolean;
}

export interface CollaborativeAdventure {
  id: string;
  title: string;
  description: string;
  participants_needed: number;
  current_participants: string[];
  duration_hours: number;
  phases: AdventurePhase[];
  rewards: QuestReward[];
  status: "recruiting" | "in_progress" | "completed";
}

export interface AdventurePhase {
  id: string;
  name: string;
  description: string;
  tasks: string[];
  completed_by: string[];
}

export interface MemberSanctuary {
  user_id: string;
  personal_season: Season;
  mood_theme: string;
  active_quests: string[];
  friendships: string[];
  guild_affiliations: string[];
  milestones: string[];
  discoveries: string[];
  custom_elements: SanctuaryElement[];
  last_visited: string;
}

export interface SanctuaryElement {
  id: string;
  type: "plant" | "creature" | "structure" | "artifact" | "memory";
  name: string;
  description: string;
  acquired_at: string;
  position: { x: number; y: number };
}

export interface Recommendation {
  id: string;
  type: "person" | "project" | "guild" | "quest" | "learning" | "collaboration";
  title: string;
  description: string;
  reason: string;
  match_score: number;
  action_route: string;
  metadata?: Record<string, any>;
}

export interface UserPreferences {
  user_id: string;
  interests: string[];
  goals: string[];
  preferred_activities: string[];
  social_preference: "solo" | "small_group" | "large_group";
  learning_style: string[];
  availability: string;
  mood_history: { mood: string; timestamp: string }[];
}
