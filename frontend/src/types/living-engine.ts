/**
 * Living Experience Engine Types
 * TypeScript interfaces for the dynamic world system
 * @developer Nawfal Aadil S (Co-Founder)
 */

// ── Quest System ──────────────────────────────────────────────────────────────

export interface QuestTemplate {
  id: string;
  name: string;
  description_template: string;
  quest_type: QuestType;
  category: QuestCategory;
  difficulty: DifficultyLevel;
  min_level: number;
  required_skills: string[];
  required_guilds: string[];
  min_friendships: number;
  xp_reward: number;
  contribution_points: number;
  special_rewards: string[];
  objectives: QuestObjective[];
  verification_method: string;
  is_repeatable: boolean;
  repeat_cooldown_days: number;
  personality_fit: string[];
  interest_areas: string[];
  mood_suitability: string[];
  is_active: boolean;
  is_hidden: boolean;
  tags: string[];
  times_completed: number;
  created_at: string;
}

export interface UserQuest {
  id: string;
  user_id: number;
  quest_template_id: string;
  quest_template_name: string;
  quest_type: QuestType;
  quest_type_display: string;
  category: QuestCategory;
  category_display: string;
  difficulty: DifficultyLevel;
  difficulty_display: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  objectives_progress: Record<string, unknown>;
  status: QuestStatus;
  xp_reward: number;
  contribution_points: number;
  special_rewards: string[];
  started_at: string | null;
  completed_at: string | null;
  expires_at: string | null;
  assigned_by: string;
  assignment_reason: string;
  personalization_data: QuestPersonalization;
  created_at: string;
}

export interface QuestObjective {
  id: string;
  description: string;
  type: string;
  target: number;
  current: number;
  completed: boolean;
}

export interface QuestPersonalization {
  user_context_snapshot: {
    path_type: string | null;
    strengths: string[];
    mood: string | null;
    friend_count: number;
  };
  suitability_score: number;
  suitability_reasons: Record<string, unknown>;
  generated_at: string;
}

export interface QuestCompletion {
  id: string;
  user_id: number;
  quest: UserQuest;
  quest_template: QuestTemplate;
  completion_time_minutes: number | null;
  objectives_completed: Record<string, unknown>;
  user_reflection: string | null;
  user_rating: number | null;
  helped_users: string[];
  collaborations_formed: string[];
  creations_inspired: string[];
  xp_awarded: number;
  contribution_points_awarded: number;
  special_rewards_earned: string[];
  completed_at: string;
}

export interface QuestStreak {
  id: string;
  user_id: number;
  streak_type: string;
  current_streak: number;
  longest_streak: number;
  total_completions: number;
  last_completion_date: string | null;
  streak_frozen: boolean;
}

// ── Enums ─────────────────────────────────────────────────────────────────────

export type QuestType =
  | "daily"
  | "weekly"
  | "seasonal"
  | "friendship"
  | "guild"
  | "world_event"
  | "legendary"
  | "surprise"
  | "mystery"
  | "cassie_challenge";

export type QuestCategory =
  | "helping"
  | "creating"
  | "learning"
  | "connecting"
  | "exploring"
  | "teaching"
  | "reflecting"
  | "collaborating";

export type DifficultyLevel = "easy" | "medium" | "hard" | "epic" | "legendary";

export type QuestStatus =
  | "available"
  | "active"
  | "in_progress"
  | "completed"
  | "expired"
  | "abandoned";

// ── Living Dashboard ──────────────────────────────────────────────────────────

export interface LivingDashboard {
  daily_purpose: DailyPurpose;
  cassie_memories: CassieMemory[];
  relationship_updates: RelationshipUpdates;
  kingdom_changes: KingdomChanges;
  recommendations: Recommendation[];
  summary: UserSummary;
  generated_at: string;
}

export interface DailyPurpose {
  message: string;
  suggested_action: string;
  mood_aware: string | null;
  has_active_quests: boolean;
}

export interface CassieMemory {
  id: string;
  type: string;
  type_display: string;
  title: string;
  description: string;
  occurred_at: string;
  celebrated: boolean;
}

export interface RelationshipUpdates {
  relationships: RelationshipInfo[];
  recent_milestones: RelationshipMilestoneInfo[];
  total_relationships: number;
}

export interface RelationshipInfo {
  id: string;
  other_user_id: number;
  other_username: string;
  relationship_type: string;
  trust_level: string;
  trust_score: number;
  last_interaction: string | null;
  total_interactions: number;
}

export interface RelationshipMilestoneInfo {
  id: string;
  relationship_id: string;
  type: string;
  title: string;
  description: string;
  occurred_at: string;
}

export interface KingdomChanges {
  current_season: string;
  season_progress: number;
  world_mood: string;
  world_energy: number;
  active_events: WorldEventInfo[];
  recent_world_states: WorldStateInfo[];
  day_count: number;
  year_count: number;
}

export interface WorldEventInfo {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  completion_percentage: number;
  started_at: string | null;
}

export interface WorldStateInfo {
  id: string;
  type: string;
  title: string;
  description: string;
  location: string | null;
  started_at: string;
  is_permanent: boolean;
}

export interface Recommendation {
  type: string;
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  action: string;
}

export interface UserSummary {
  username: string;
  path_type: string;
  strengths: string[];
  total_quests: number;
  completed_quests: number;
  completion_rate: number;
  relationships: number;
  close_friends: number;
  guilds: number;
  discoveries: number;
  current_mood: string | null;
  kingdom_day: number;
  kingdom_year: number;
}

// ── Evolution System ──────────────────────────────────────────────────────────

export interface EvolutionLog {
  timestamp: string;
  changes: EvolutionChange[];
}

export interface EvolutionChange {
  type: string;
  [key: string]: any;
}

export interface EvolutionStatus {
  status: string;
  last_evolution: string;
  next_evolution: string;
  evolution_frequency: string;
  features: {
    season_evolution: boolean;
    world_event_evolution: boolean;
    guild_evolution: boolean;
    relationship_evolution: boolean;
    discovery_evolution: boolean;
    quest_evolution: boolean;
  };
}

// ── API Request/Response Types ────────────────────────────────────────────────

export interface GenerateQuestResponse {
  quest: UserQuest;
  suitability_score: number;
  suitability_reasons: Record<string, unknown>;
}

export interface UserQuestsResponse {
  quests: UserQuest[];
  count: number;
}

export interface CompleteQuestResponse {
  completion: {
    id: string;
    xp_awarded: number;
    contribution_points_awarded: number;
    special_rewards: string[];
  };
  streak: {
    current_streak: number;
    longest_streak: number;
  };
  quest: UserQuest;
}

export interface LivingDashboardResponse {
  dashboard: LivingDashboard;
}

export interface EvolveKingdomResponse {
  evolution: EvolutionLog;
  changes_count: number;
}

// ── Living Kingdom Engine ───────────────────────────────────────────────────────

export interface KingdomStory {
  type: "friendship" | "quest" | "impact" | "memory";
  title: string;
  description: string;
  milestone_type?: string;
  trust_level?: string;
  occurred_at: string;
  other_user?: string;
  quest_name?: string;
  difficulty?: string;
  impact?: string[];
  memory_type?: string;
  celebrated?: boolean;
  category?: string;
  impact_score?: number;
  lives_touched?: number;
}

export interface KingdomStoriesResponse {
  stories: KingdomStory[];
  total_stories: number;
}

export interface KingdomNPC {
  type: "keeper" | "historian" | "traveler" | "spirit";
  name: string;
  user_id: number;
  role?: string;
  reputation?: string;
  total_contributions?: number;
  recent_work?: Array<{
    title: string;
    category: string;
    description: string;
  }>;
  memory: string;
  teaching_title?: string;
  teaching_type?: string;
  times_accessed?: number;
  students_count?: number;
  discoveries_count?: number;
  recent_discoveries?: Array<{
    name: string;
    rarity: string;
    type: string;
  }>;
  legacy_level?: string;
  lives_touched?: number;
  friendships_formed?: number;
  teachings_shared?: number;
}

export interface KingdomNPCsResponse {
  npcs: KingdomNPC[];
  total_npcs: number;
}

export interface LivingPlace {
  type: "guild_hall" | "discovery" | "ritual_space" | "legacy_site";
  name: string;
  guild_type?: string;
  status?: string;
  member_count?: number;
  level?: number;
  quests_completed?: number;
  total_contributions?: number;
  purpose?: string;
  meeting_place?: string;
  history?: string;
  is_active?: boolean;
  discovery_type?: string;
  rarity?: string;
  description?: string;
  lore?: string;
  location?: string;
  times_discovered?: number;
  first_discovered_by?: string;
  discovered_at?: string;
  ritual_type?: string;
  frequency?: string;
  times_held?: number;
  attendance_count?: number;
  project_type?: string;
  creator?: string;
  lives_touched?: number;
  times_used?: number;
}

export interface LivingPlacesResponse {
  places: LivingPlace[];
  total_places: number;
}

export interface KingdomHistoryEvent {
  type: "kingdom_founding" | "festival" | "world_event" | "mission" | "remembrance" | "community_milestone";
  title: string;
  description: string;
  year: number;
  season?: string;
  is_legendary?: boolean;
  festival_type?: string;
  attendance?: number;
  is_annual?: boolean;
  occurred_at?: string;
  event_type?: string;
  status?: string;
  completion_percentage?: number;
  mission_type?: string;
  participants_count?: number;
  remembrance_type?: string;
  stats?: {
    members: number;
    friendships: number;
    quests: number;
    impacts: number;
  };
}

export interface KingdomHistoryResponse {
  history: KingdomHistoryEvent[];
  kingdom_year: number;
  kingdom_season: string;
  total_history: number;
}

export interface CassieConnection {
  type: "memory_person" | "quest_person" | "interest_person" | "opportunity" | "legacy";
  connection: string;
  person?: string;
  user_id?: number;
  strength: "strong" | "medium" | "high";
  quest?: string;
  quest_id?: string;
  shared_interests?: string[];
  matching_strengths?: string[];
  project?: string;
  creator?: string;
  creator_id?: number;
  lives_touched?: number;
}

export interface CassieConnectionsResponse {
  connections: CassieConnection[];
  total_connections: number;
}

export interface SerendipityMoment {
  type: "perfect_timing" | "reconnection" | "synchronicity" | "legacy_ripple";
  title: string;
  description: string;
  person: string;
  user_id: number;
  serendipity_score: number;
  shared_interests?: string[];
  trust_level?: string;
  days_since_interaction?: number;
  impact?: string;
  occurred_at?: string;
}

export interface SerendipityMomentsResponse {
  moments: SerendipityMoment[];
  total_moments: number;
}

export interface KingdomSurprise {
  type: "remembered" | "friendship_grew" | "student_became_mentor" | "legacy_flourished" | "place_reopened" | "festival_begins" | "first_friend_returned";
  title: string;
  description: string;
  occurred_at?: string;
  days_ago?: number;
  milestone_type?: string;
  trust_level?: string;
  trust_score?: number;
  mentee?: string;
  mentee_id?: number;
  project?: string;
  status?: string;
  lives_touched?: number;
  times_used?: number;
  location?: string;
  festival_type?: string;
  activities?: string[];
  person?: string;
  friendship_date?: string;
  days_since_interaction?: number;
}

export interface KingdomSurprisesResponse {
  surprises: KingdomSurprise[];
  total_surprises: number;
}

export interface PersonalLegend {
  legend_level: string;
  legacy_story: string;
  epitaph: string;
  creations: number;
  teachings: number;
  mentorships: number;
  friendships_formed: number;
  lives_touched: number;
  total_impact_score: number;
  kingdom_contributions: any[];
  active_projects: number;
  completed_projects: number;
  inherited_projects: number;
  wisdom_teachings: number;
  wisdom_impact: number;
  traditions_established: number;
  traditions_practiced: number;
  joined_at: string;
  legacy_established_at: string | null;
  last_legacy_activity: string | null;
  recent_achievements: Array<{
    title: string;
    category: string;
    impact_score: number;
    occurred_at: string;
  }>;
}

export interface PersonalLegendResponse {
  legend: PersonalLegend;
}

export interface ContributionLeaderboardEntry {
  user_id: number;
  username: string;
  reputation_level: string;
  total_contributions: number;
  total_points: number;
  helping_count: number;
  creating_count: number;
  teaching_count: number;
  is_current_user: boolean;
}

export interface ContributionLeaderboardResponse {
  leaderboard: ContributionLeaderboardEntry[];
  user_rank: number;
  user_contributions: {
    reputation_level: string;
    total_contributions: number;
    total_points: number;
  };
}

export interface LegacyPassRequest {
  to_user_id: string;
  passing_type: string;
  legacy_project_id?: string;
  description: string;
}

export interface LegacyPassResponse {
  success: boolean;
  passing_id: string;
  message: string;
}

export interface KingdomStatus {
  kingdom_name: string;
  year: number;
  season: string;
  season_progress: number;
  day: number;
  world_mood: string;
  world_energy: number;
  total_members: number;
  active_world_events: number;
  active_guilds: number;
  active_relationships: number;
  memories_created_this_week: number;
  impacts_made_this_week: number;
  is_alive: boolean;
}

export interface KingdomStatusResponse {
  status: KingdomStatus;
}
