/**
 * API service for Living Kingdom System
 * Handles all API calls for kingdom, seasons, world events, guilds, and discoveries
 */

import { buildApiRequestInit } from '@/lib/apiAuth';

function normalizeApiBase(base: string): string {
  const trimmed = (base || '/api/cassie').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '/') return '/api/cassie';
  if (trimmed.endsWith('/api/cassie')) return trimmed;
  if (trimmed.endsWith('/api')) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

const API_BASE = normalizeApiBase((import.meta as any).env?.VITE_API_BASE || (import.meta as any).env?.VITE_API_URL || '/api/cassie');

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Kingdom {
  id: string;
  name: string;
  description: string;
  current_season: string;
  season_progress: number;
  day_count: number;
  year_count: number;
  world_events_active: any[];
  discoveries_made: any[];
  guild_achievements: any[];
  total_members: number;
  total_quests_completed: number;
  total_creations: number;
  total_friendships: number;
  total_impact_score: number;
  world_mood: string;
  world_energy: number;
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: string;
  kingdom_id: string;
  season_type: string;
  season_type_display: string;
  year: number;
  title: string;
  description: string;
  theme: string;
  special_quests: any[];
  hidden_discoveries: any[];
  seasonal_achievements: any[];
  started_at: string;
  ended_at: string | null;
  duration_days: number;
  world_changes: any[];
  member_milestones: any[];
  is_active: boolean;
  created_at: string;
}

export interface WorldEvent {
  id: string;
  kingdom_id: string;
  event_type: string;
  event_type_display: string;
  status: string;
  status_display: string;
  title: string;
  description: string;
  lore: string | null;
  objectives: any[];
  rewards: any[];
  requirements: any[];
  participants_count: number;
  completion_percentage: number;
  community_progress: any;
  world_changes: any[];
  member_impact: any;
  started_at: string | null;
  ended_at: string | null;
  deadline: string | null;
  created_at: string;
}

export interface Guild {
  id: string;
  name: string;
  slug: string;
  guild_type: string;
  guild_type_display: string;
  status: string;
  status_display: string;
  description: string;
  purpose: string;
  values: any[];
  founder_id: number;
  founder_username: string;
  member_count: number;
  max_members: number;
  level: number;
  experience_points: number;
  guild_quests_completed: number;
  guild_projects: number;
  achievements: any[];
  milestones: any[];
  guild_crests: any[];
  meeting_place: string | null;
  last_active: string;
  created_at: string;
}

export interface GuildMembership {
  id: string;
  user_id: number;
  username: string;
  guild_id: string;
  guild_name: string;
  role: string;
  role_display: string;
  joined_at: string;
  contributions: number;
  quests_completed: number;
  is_active: boolean;
  guild_xp_earned: number;
  personal_achievements: any[];
  created_at: string;
  updated_at: string;
}

export interface HiddenDiscovery {
  id: string;
  name: string;
  discovery_type: string;
  discovery_type_display: string;
  rarity: string;
  rarity_display: string;
  description: string;
  lore: string;
  location: string | null;
  required_level: number;
  required_path: string | null;
  required_strengths: any[];
  xp_reward: number;
  special_rewards: any[];
  unlocks: any[];
  times_discovered: number;
  is_hidden: boolean;
  created_at: string;
}

export interface UserDiscovery {
  id: string;
  user_id: number;
  username: string;
  discovery_id: string;
  discovery_name: string;
  discovery_type: string;
  rarity: string;
  discovered_at: string;
  context: any;
  was_first: boolean;
  xp_earned: number;
  created_memory: boolean;
}

export interface KingdomAchievement {
  id: string;
  kingdom_id: string;
  achievement_type: string;
  achievement_type_display: string;
  title: string;
  description: string;
  requirements: any[];
  target_value: number;
  current_progress: number;
  participants_count: number;
  xp_reward: number;
  special_rewards: any[];
  kingdom_rewards: any[];
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorldState {
  id: string;
  kingdom_id: string;
  state_type: string;
  state_type_display: string;
  title: string;
  description: string;
  location: string | null;
  state_data: any;
  affected_members_count: number;
  started_at: string;
  ended_at: string | null;
  is_permanent: boolean;
  triggered_by: any[];
  impact_score: number;
  created_at: string;
}

export interface KingdomDashboard {
  kingdom: Kingdom;
  current_season: Season | null;
  active_events: WorldEvent[];
  top_guilds: Guild[];
  recent_discoveries: HiddenDiscovery[];
  active_achievements: KingdomAchievement[];
  recent_world_states: WorldState[];
}

// ── Helper Functions ──────────────────────────────────────────────────────────

async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}/${endpoint.replace(/^\/+/, '')}`;

  const response = await fetch(url, buildApiRequestInit(options));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ── Kingdom API ───────────────────────────────────────────────────────────────

export async function getKingdom(): Promise<Kingdom> {
  const data = await fetchApi<{ kingdom: Kingdom }>('kingdom');
  return data.kingdom;
}

export async function updateKingdom(updates: Partial<Kingdom>): Promise<Kingdom> {
  const data = await fetchApi<{ kingdom: Kingdom }>('kingdom/update', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return data.kingdom;
}

export async function getKingdomDashboard(): Promise<KingdomDashboard> {
  const data = await fetchApi<{ kingdom: KingdomDashboard }>('kingdom/dashboard');
  return data.kingdom;
}

// ── Season API ────────────────────────────────────────────────────────────────

export async function getSeasons(activeOnly: boolean = false): Promise<Season[]> {
  const params = new URLSearchParams();
  if (activeOnly) {
    params.append('active_only', 'true');
  }

  const data = await fetchApi<{ seasons: Season[] }>(`seasons?${params.toString()}`);
  return data.seasons;
}

export async function getCurrentSeason(): Promise<Season | null> {
  const data = await fetchApi<{ season: Season | null }>('seasons/current');
  return data.season;
}

export async function createSeason(season: {
  season_type: string;
  year: number;
  title: string;
  description: string;
  theme?: string;
  started_at?: string;
  duration_days?: number;
}): Promise<Season> {
  const data = await fetchApi<{ season: Season }>('seasons', {
    method: 'POST',
    body: JSON.stringify(season),
  });
  return data.season;
}

// ── World Event API ───────────────────────────────────────────────────────────

export async function getWorldEvents(filters?: {
  event_type?: string;
  status?: string;
  upcoming?: boolean;
}): Promise<WorldEvent[]> {
  const params = new URLSearchParams();
  if (filters?.event_type) params.append('event_type', filters.event_type);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.upcoming) params.append('upcoming', 'true');

  const data = await fetchApi<{ world_events: WorldEvent[] }>(`world-events?${params.toString()}`);
  return data.world_events;
}

export async function getWorldEvent(eventId: string): Promise<WorldEvent> {
  const data = await fetchApi<{ world_event: WorldEvent }>(`world-events/${eventId}`);
  return data.world_event;
}

export async function createWorldEvent(event: {
  event_type: string;
  title: string;
  description: string;
  lore?: string;
  objectives?: any[];
  rewards?: any[];
  requirements?: any[];
  started_at?: string;
  deadline?: string;
}): Promise<WorldEvent> {
  const data = await fetchApi<{ world_event: WorldEvent }>('world-events', {
    method: 'POST',
    body: JSON.stringify(event),
  });
  return data.world_event;
}

export async function updateWorldEvent(
  eventId: string,
  updates: {
    status?: string;
    completion_percentage?: number;
    community_progress?: any;
    world_changes?: any[];
    member_impact?: any;
  }
): Promise<WorldEvent> {
  const data = await fetchApi<{ world_event: WorldEvent }>(`world-events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return data.world_event;
}

// ── Guild API ─────────────────────────────────────────────────────────────────

export async function getGuilds(filters?: {
  guild_type?: string;
  status?: string;
  search?: string;
}): Promise<Guild[]> {
  const params = new URLSearchParams();
  if (filters?.guild_type) params.append('guild_type', filters.guild_type);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);

  const data = await fetchApi<{ guilds: Guild[] }>(`guilds?${params.toString()}`);
  return data.guilds;
}

export async function getGuild(guildId: string): Promise<Guild & { members: GuildMembership[] }> {
  const data = await fetchApi<{ guild: Guild & { members: GuildMembership[] } }>(`guilds/${guildId}`);
  return data.guild;
}

export async function createGuild(guild: {
  name: string;
  slug: string;
  guild_type: string;
  description: string;
  purpose: string;
  founder_id?: number;
  values?: any[];
}): Promise<Guild> {
  const data = await fetchApi<{ guild: Guild }>('guilds', {
    method: 'POST',
    body: JSON.stringify(guild),
  });
  return data.guild;
}

export async function joinGuild(guildId: string, userId?: number): Promise<GuildMembership> {
  const data = await fetchApi<{ membership: GuildMembership }>(`guilds/${guildId}/join`, {
    method: 'POST',
    body: JSON.stringify(userId !== undefined ? { user_id: userId } : {}),
  });
  return data.membership;
}

export async function leaveGuild(guildId: string): Promise<void> {
  await fetchApi<{ left: boolean }>(`guilds/${guildId}/join`, {
    method: 'DELETE',
  });
}

// ── Discovery API ─────────────────────────────────────────────────────────────

export async function getDiscoveries(filters?: {
  discovery_type?: string;
  rarity?: string;
  discovered?: boolean;
  user_id?: number;
}): Promise<HiddenDiscovery[]> {
  const params = new URLSearchParams();
  if (filters?.discovery_type) params.append('discovery_type', filters.discovery_type);
  if (filters?.rarity) params.append('rarity', filters.rarity);
  if (filters?.discovered) params.append('discovered', 'true');
  if (filters?.user_id) params.append('user_id', filters.user_id.toString());

  const data = await fetchApi<{ discoveries: HiddenDiscovery[] }>(`discoveries?${params.toString()}`);
  return data.discoveries;
}

export async function getUserDiscoveries(userId: number, rarity?: string): Promise<UserDiscovery[]> {
  const params = new URLSearchParams({ user_id: userId.toString() });
  if (rarity) params.append('rarity', rarity);

  const data = await fetchApi<{ user_discoveries: UserDiscovery[] }>(`user-discoveries?${params.toString()}`);
  return data.user_discoveries;
}

export async function discoverHiddenDiscovery(
  userId: number,
  discoveryId: string,
  context?: any
): Promise<UserDiscovery> {
  const data = await fetchApi<{ user_discovery: UserDiscovery }>('user-discoveries', {
    method: 'POST',
    body: JSON.stringify({
      user_id: userId,
      discovery_id: discoveryId,
      context: context || {},
    }),
  });
  return data.user_discovery;
}

// ── Kingdom Achievement API ───────────────────────────────────────────────────

export async function getKingdomAchievements(filters?: {
  achievement_type?: string;
  completed?: boolean;
}): Promise<KingdomAchievement[]> {
  const params = new URLSearchParams();
  if (filters?.achievement_type) params.append('achievement_type', filters.achievement_type);
  if (filters?.completed) params.append('completed', 'true');

  const data = await fetchApi<{ kingdom_achievements: KingdomAchievement[] }>(`kingdom-achievements?${params.toString()}`);
  return data.kingdom_achievements;
}

export async function createKingdomAchievement(achievement: {
  achievement_type: string;
  title: string;
  description: string;
  requirements?: any[];
  target_value: number;
  xp_reward?: number;
  special_rewards?: any[];
  kingdom_rewards?: any[];
}): Promise<KingdomAchievement> {
  const data = await fetchApi<{ kingdom_achievement: KingdomAchievement }>('kingdom-achievements', {
    method: 'POST',
    body: JSON.stringify(achievement),
  });
  return data.kingdom_achievement;
}

export async function updateKingdomAchievement(
  achievementId: string,
  updates: {
    current_progress?: number;
    is_completed?: boolean;
  }
): Promise<KingdomAchievement> {
  const data = await fetchApi<{ kingdom_achievement: KingdomAchievement }>(`kingdom-achievements/${achievementId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return data.kingdom_achievement;
}

// ── World State API ───────────────────────────────────────────────────────────

export async function getWorldStates(filters?: {
  state_type?: string;
  active?: boolean;
}): Promise<WorldState[]> {
  const params = new URLSearchParams();
  if (filters?.state_type) params.append('state_type', filters.state_type);
  if (filters?.active) params.append('active', 'true');

  const data = await fetchApi<{ world_states: WorldState[] }>(`world-states?${params.toString()}`);
  return data.world_states;
}

export async function createWorldState(state: {
  state_type: string;
  title: string;
  description: string;
  location?: string;
  state_data?: any;
  started_at?: string;
  is_permanent?: boolean;
  triggered_by?: any[];
  impact_score?: number;
}): Promise<WorldState> {
  const data = await fetchApi<{ world_state: WorldState }>('world-states', {
    method: 'POST',
    body: JSON.stringify(state),
  });
  return data.world_state;
}
