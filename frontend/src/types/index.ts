// Developer: Nawfal Aadil S (Co-Founder)
// ─── Re-exports from sub-modules ──────────────────────────────────────────────
export * from "./guilds";
export * from "./living-engine";

// Local type imports needed by interfaces defined in this file
import type { QuestStatus, QuestObjective } from "./living-engine";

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
  is_private?:      boolean;
  allow_messages_from?: "everyone" | "followers" | "friends" | "none";
  cassie_memory_consent?: boolean;
  cassie_retention_days?: number;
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
  sender?: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url">;
  receiver?: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url">;
}

export interface Comment {
  id:         string;
  post_id:    string;
  user_id:    string;
  content:    string;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, "username" | "display_name" | "avatar_url" | "is_verified">;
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
  sender?: Pick<Profile, "username" | "avatar_url" | "display_name">;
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

export const CREATION_TYPES: readonly CreationType[] = [
  "idea", "story", "art", "music", "lesson",
  "project", "challenge", "dream", "journal", "collaboration_request",
];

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
  milestones:         JourneyMilestone[];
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

export interface JourneyMilestone {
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

// ─── Living Memory System Types ───────────────────────────────────────────────

export type MemoryType =
  | "first_friend"
  | "first_guild"
  | "first_quest"
  | "first_project"
  | "first_ignition"
  | "first_response"
  | "anniversary"
  | "meaningful_conversation"
  | "milestone"
  | "achievement";

export interface LivingMemory {
  id: string;
  user_id: string;
  memory_type: MemoryType;
  title: string;
  description: string;
  context_data: Record<string, any>;
  occurred_at: string;
  created_at: string;
  celebrated: boolean;
}

// ─── Legacy System Types ──────────────────────────────────────────────────────

export type BookType = "monthly" | "annual" | "milestone" | "special";

export interface LegacyBook {
  id: string;
  user_id: string;
  book_type: BookType;
  title: string;
  period_start: string;
  period_end: string;
  content: Record<string, any>;
  summary: string;
  highlights: LegacyHighlight[];
  impact_metrics: Record<string, any>;
  generated_at: string;
  viewed: boolean;
}

export interface LegacyHighlight {
  type: "memory" | "impact" | "milestone";
  title: string;
  description?: string;
  category?: string;
  date: string;
}

// ─── Real World Impact System Types ──────────────────────────────────────────

export type ImpactCategory =
  | "friendship_formed"
  | "community_built"
  | "people_helped"
  | "project_completed"
  | "volunteer_work"
  | "learning_shared"
  | "collaboration"
  | "life_improved"
  | "mentorship"
  | "creative_contribution";

export interface RealWorldImpact {
  id: string;
  user_id: string;
  category: ImpactCategory;
  title: string;
  description: string;
  impact_score: number;
  related_users: string[];
  related_guilds: string[];
  related_projects: string[];
  evidence: Record<string, any>;
  verified: boolean;
  occurred_at: string;
  created_at: string;
}

export interface ImpactMetrics {
  friendships_formed: number;
  communities_built: number;
  people_helped: number;
  projects_completed: number;
  volunteer_work: number;
  learning_shared: number;
  collaborations: number;
  lives_improved: number;
  mentorship_given: number;
  creative_contributions: number;
  total_impact_score: number;
  impact_level: "seed" | "sprout" | "tree" | "forest" | "sanctuary";
  last_calculated: string;
}

// ─── Anniversary Types ────────────────────────────────────────────────────────

export type AnniversaryType =
  | "house_anniversary"
  | "guild_anniversary"
  | "friendship_anniversary"
  | "project_anniversary"
  | "streak_anniversary";

export interface Anniversary {
  id: string;
  user_id: string;
  anniversary_type: AnniversaryType;
  title: string;
  description: string;
  original_date: string;
  is_annual: boolean;
  context_data: Record<string, any>;
  created_at: string;
}

// ─── Milestone Types ──────────────────────────────────────────────────────────

export type MilestoneType =
  | "first_creation"
  | "first_guild_join"
  | "first_friend"
  | "first_quest_complete"
  | "first_project"
  | "level_reached"
  | "impact_milestone"
  | "community_milestone"
  | "personal_milestone";

export interface Milestone {
  id: string;
  user_id: string;
  milestone_type: MilestoneType;
  title: string;
  description: string;
  achieved_at: string;
  context_data: Record<string, any>;
  created_at: string;
}

// ─── Meaningful Conversation Types ───────────────────────────────────────────

export interface MeaningfulConversation {
  id: string;
  user_id: string;
  participant_ids: string[];
  summary: string;
  key_insights: string[];
  emotional_impact:
    | "inspiring"
    | "comforting"
    | "thought_provoking"
    | "joyful"
    | "supportive"
    | "transformative";
  occurred_at: string;
  created_at: string;
}

// ─── Memory Dashboard Types ───────────────────────────────────────────────────

export interface MemoryDashboard {
  recent_memories: LivingMemory[];
  upcoming_anniversaries: Anniversary[];
  recent_milestones: Milestone[];
  impact_metrics: ImpactMetrics;
  recent_impacts: RealWorldImpact[];
  legacy_books: LegacyBook[];
}

// ─── Time Well Spent System Types ──────────────────────────────────────────────

export interface UsageSession {
  id: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number;
  break_taken: boolean;
  break_duration_minutes: number;
  activities: string[];
  mood_before: string | null;
  mood_after: string | null;
  reflection: string | null;
  created_at: string;
}

export interface DailyReflection {
  id: string;
  date: string;
  highlights: string[];
  challenges: string[];
  gratitude: string | null;
  lessons_learned: string | null;
  tomorrow_intention: string | null;
  mood_rating: number | null;
  created_at: string;
}

// ─── Community Council System Types ───────────────────────────────────────────

export type CouncilRole = "elder" | "mentor" | "mediator" | "event_coordinator" | "guild_steward" | "wisdom_keeper";

export interface CouncilMember {
  id: string;
  user_id: number;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  role: CouncilRole;
  role_display: string;
  appointed_at: string;
  expires_at: string | null;
  is_active: boolean;
  responsibilities: string[];
  reputation_score: number;
}

export type EventType = "workshop" | "gathering" | "celebration" | "learning" | "service" | "creative";

export interface CommunityEvent {
  id: string;
  title: string;
  description: string;
  event_type: EventType;
  event_type_display: string;
  organizer_id: number;
  organizer_name: string;
  start_date: string;
  end_date: string;
  location: string | null;
  max_participants: number | null;
  participants_count: number;
  requirements: string[];
  rewards: string[];
  is_public: boolean;
  created_at: string;
}

export type MentorshipStatus = "active" | "paused" | "completed";

export interface MentorshipRelationship {
  id: string;
  mentor_id: number;
  mentor_name: string;
  mentee_id: number;
  mentee_name: string;
  status: MentorshipStatus;
  goals: string[];
  started_at: string;
  ended_at: string | null;
  sessions_completed: number;
  notes: string | null;
}

// ─── Contribution Economy System Types ────────────────────────────────────────

export type ContributionCategory = "helping" | "creating" | "teaching" | "organizing" | "supporting" | "innovating";

export interface ContributionType {
  id: string;
  name: string;
  category: ContributionCategory;
  category_display: string;
  description: string;
  base_points: number;
  icon: string | null;
}

export interface Contribution {
  id: string;
  contribution_type: string;
  category: ContributionCategory;
  title: string;
  description: string;
  points_earned: number;
  related_users: string[];
  related_content: Record<string, any>;
  evidence: Record<string, any>;
  verified: boolean;
  occurred_at: string;
  created_at: string;
}

export interface ContributionMetrics {
  helping_count: number;
  creating_count: number;
  teaching_count: number;
  organizing_count: number;
  supporting_count: number;
  innovating_count: number;
  total_contributions: number;
  total_points: number;
  reputation_level: "helper" | "creator" | "teacher" | "leader" | "visionary" | "legend";
}

export type SkillDifficulty = "beginner" | "intermediate" | "advanced" | "expert";

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: SkillDifficulty;
  difficulty_display: string;
}

export type ProficiencyLevel = "learning" | "practicing" | "proficient" | "teaching";

export interface UserSkill {
  id: string;
  skill_id: string;
  skill_name: string;
  category: string;
  difficulty: SkillDifficulty;
  proficiency: ProficiencyLevel;
  proficiency_display: string;
  learned_at: string;
  last_practiced: string;
  teaching_sessions: number;
}

// ─── Accessibility & Inclusion System Types ───────────────────────────────────

export interface AccessibilityPreferences {
  high_contrast: boolean;
  large_text: boolean;
  reduced_motion: boolean;
  screen_reader_optimized: boolean;
  keyboard_navigation: boolean;
  voice_control: boolean;
  simplified_interface: boolean;
  language: string;
  text_size: "small" | "medium" | "large" | "extra_large";
  reading_guide: boolean;
  focus_indicators: boolean;
  content_warnings: boolean;
}

export interface LanguagePreference {
  id: string;
  language_code: string;
  language_name: string;
  is_primary: boolean;
  proficiency: "basic" | "conversational" | "fluent" | "native";
  proficiency_display: string;
}

export interface Album {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlbumItem {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  position: number;
  created_at: string;
}
