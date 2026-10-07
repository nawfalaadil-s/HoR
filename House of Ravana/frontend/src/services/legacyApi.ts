/**
 * API service for Legacy & Community Ritual System
 * Handles legacy projects, wisdom teachings, rituals, traditions, and community culture
 */

import { buildApiRequestInit } from '@/lib/apiAuth';

function normalizeApiBase(base: string): string {
  const trimmed = (base || '/api/cassie').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '/') return '/api/cassie';
  if (trimmed.endsWith('/api/cassie')) return trimmed;
  if (trimmed.endsWith('/api')) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE || import.meta.env.VITE_API_URL || '/api/cassie');

// ── Types ─────────────────────────────────────────────────────────────────────

export interface LegacyProject {
  id: string;
  creator_id: number;
  creator_username: string;
  title: string;
  description: string;
  project_type: string;
  project_type_display: string;
  status: string;
  status_display: string;
  content: Record<string, any>;
  artifacts: any[];
  documentation: string | null;
  beneficiaries: any[];
  lives_touched: number;
  contributions_inspired: number;
  total_impact_score: number;
  times_used: number;
  times_accessed: number;
  ratings: any[];
  testimonials: any[];
  stewards: { id: number; username: string }[];
  successor_id: number | null;
  successor_username: string | null;
  started_at: string;
  established_at: string | null;
  last_updated: string;
  is_active: boolean;
  is_public: boolean;
  created_at: string;
}

export interface WisdomTeaching {
  id: string;
  teacher_id: number;
  teacher_username: string;
  title: string;
  description: string;
  teaching_type: string;
  teaching_type_display: string;
  content: string;
  examples: any[];
  applications: any[];
  related_teachings: string[];
  context: Record<string, any>;
  source_experience: string | null;
  students: any[];
  times_accessed: number;
  transformations: any[];
  is_featured: boolean;
  is_timeless: boolean;
  taught_at: string;
  created_at: string;
}

export interface CommunityRitual {
  id: string;
  title: string;
  description: string;
  ritual_type: string;
  ritual_type_display: string;
  frequency: string;
  frequency_display: string;
  purpose: string;
  meaning: string;
  symbolism: any[];
  activities: any[];
  participants_roles: Record<string, any>;
  requirements: any[];
  duration_minutes: number | null;
  organizer_id: number;
  organizer_username: string;
  co_organizers: { id: number; username: string }[];
  participants_count: number;
  scheduled_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  attendance_count: number;
  memories_created: number;
  community_bond_score: number;
  is_tradition: boolean;
  times_held: number;
  legacy_impact: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface RitualParticipation {
  id: string;
  ritual_id: string;
  ritual_title: string;
  user_id: number;
  username: string;
  role: string;
  role_display: string;
  attended: boolean;
  contribution: string | null;
  reflection: string | null;
  personal_meaning_score: number | null;
  connection_feeling: number | null;
  memory_created: boolean;
  would_recommend: boolean | null;
  feedback: string | null;
  participated_at: string;
  created_at: string;
}

export interface KingdomTradition {
  id: string;
  name: string;
  description: string;
  tradition_type: string;
  tradition_type_display: string;
  origin_story: string | null;
  meaning: string;
  significance: string;
  how_to_practice: string;
  when_to_practice: string;
  where_to_practice: string | null;
  participants_count: number;
  practitioners: { id: number; username: string }[];
  is_active: boolean;
  is_core: boolean;
  generations_practiced: number;
  created_at: string;
  updated_at: string;
}

export interface MentorshipGraduation {
  id: string;
  mentor_id: number;
  mentor_username: string;
  mentee_id: number;
  mentee_username: string;
  mentorship_relationship_id: string;
  duration_days: number;
  skills_learned: any[];
  goals_achieved: any[];
  transformations: any[];
  ceremony_held: boolean;
  ceremony_details: Record<string, any>;
  witnesses: { id: number; username: string }[];
  mentee_became_mentor: boolean;
  legacy_impact: string | null;
  graduated_at: string;
  created_at: string;
}

export interface WelcomeCeremony {
  id: string;
  new_member_id: number;
  new_member_username: string;
  ceremony_name: string;
  description: string;
  activities: any[];
  hosts: { id: number; username: string }[];
  witnesses: { id: number; username: string }[];
  companions_matched: { id: number; username: string }[];
  gifts_given: any[];
  blessings: any[];
  wisdom_shared: { id: string; title: string }[];
  belonging_score: number | null;
  connections_made: number;
  first_friend_id: number | null;
  first_friend_username: string | null;
  memory_created: boolean;
  kingdom_welcomes: number;
  celebrated_at: string;
  created_at: string;
}

export interface SeasonalFestival {
  id: string;
  title: string;
  festival_type: string;
  festival_type_display: string;
  description: string;
  theme: string;
  lore: string | null;
  activities: any[];
  quests: any[];
  rewards: any[];
  organizers: { id: number; username: string }[];
  participants_count: number;
  season: string;
  year: number;
  started_at: string;
  ended_at: string | null;
  attendance_count: number;
  community_bond_score: number;
  memories_created: number;
  traditions_established: number;
  is_annual: boolean;
  times_celebrated: number;
  created_at: string;
  updated_at: string;
}

export interface RemembranceEvent {
  id: string;
  title: string;
  remembrance_type: string;
  remembrance_type_display: string;
  description: string;
  honoree_id: number | null;
  honoree_username: string | null;
  significance: string;
  activities: any[];
  stories_shared: any[];
  memories_shared: any[];
  organizer_id: number;
  organizer_username: string;
  participants_count: number;
  occurred_at: string;
  remembered_at: string;
  emotional_impact: number | null;
  is_annual: boolean;
  times_remembered: number;
  created_at: string;
}

export interface CollaborativeMission {
  id: string;
  title: string;
  description: string;
  mission_type: string;
  mission_type_display: string;
  status: string;
  status_display: string;
  objectives: any[];
  requirements: any[];
  rewards: any[];
  mission_leader_id: number;
  mission_leader_username: string;
  participants_count: number;
  teams: Record<string, any>;
  progress_percentage: number;
  milestones_completed: any[];
  contributions: any[];
  total_contributions: number;
  community_impact_score: number;
  started_at: string | null;
  completed_at: string | null;
  deadline: string | null;
  is_legendary: boolean;
  legacy_impact: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface KingdomCulture {
  id: string;
  name: string;
  aspect_type: string;
  aspect_type_display: string;
  description: string;
  meaning: string;
  origin: string | null;
  how_to_embrace: string;
  examples: any[];
  practitioners: { id: number; username: string }[];
  adoption_count: number;
  is_core: boolean;
  is_evolving: boolean;
  evolution_history: any[];
  established_at: string;
  last_evolved: string;
  created_at: string;
}

export interface MemberLegacy {
  id: string;
  user_id: number;
  username: string;
  creations_count: number;
  teachings_count: number;
  mentorship_count: number;
  friendships_formed: number;
  lives_touched: number;
  active_legacy_projects: number;
  completed_legacy_projects: number;
  legacy_projects_inherited: number;
  wisdom_teachings_count: number;
  wisdom_impact_score: number;
  traditions_established: number;
  traditions_practiced: number;
  total_impact_score: number;
  kingdom_contributions: any[];
  legacy_level: string;
  legacy_level_display: string;
  legacy_story: string | null;
  epitaph: string | null;
  joined_at: string;
  legacy_established_at: string | null;
  last_legacy_activity: string | null;
  created_at: string;
  updated_at: string;
}

export interface LegacyPassing {
  id: string;
  from_member_id: number;
  from_member_username: string;
  to_member_id: number;
  to_member_username: string;
  passing_type: string;
  passing_type_display: string;
  legacy_project_id: string | null;
  legacy_project_title: string | null;
  wisdom_teachings: { id: string; title: string }[];
  traditions: { id: string; name: string }[];
  description: string;
  responsibilities: any[];
  guidance: string | null;
  ceremony_held: boolean;
  witnesses: { id: number; username: string }[];
  successful_transition: boolean | null;
  legacy_continues: boolean;
  passed_at: string;
  created_at: string;
}

// ── Helper Functions ──────────────────────────────────────────────────────────

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}/api/cassie/${endpoint}`;

  const response = await fetch(url, buildApiRequestInit(options));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ── Legacy Project API ────────────────────────────────────────────────────────

export async function getLegacyProjects(filters?: {
  project_type?: string;
  status?: string;
  creator_id?: number;
  search?: string;
}): Promise<{ legacy_projects: LegacyProject[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.project_type) params.append('project_type', filters.project_type);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.creator_id) params.append('creator_id', filters.creator_id.toString());
  if (filters?.search) params.append('search', filters.search);

  const queryString = params.toString();
  return fetchApi<{ legacy_projects: LegacyProject[]; count: number }>(
    `legacy-projects${queryString ? `?${queryString}` : ''}`
  );
}

export async function getLegacyProject(projectId: string): Promise<{ legacy_project: LegacyProject }> {
  return fetchApi<{ legacy_project: LegacyProject }>(`legacy-projects/${projectId}`);
}

export async function createLegacyProject(project: {
  creator_id: number;
  title: string;
  description: string;
  project_type: string;
  content?: Record<string, any>;
  artifacts?: any[];
}): Promise<{ legacy_project: LegacyProject }> {
  return fetchApi<{ legacy_project: LegacyProject }>('legacy-projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

export async function updateLegacyProject(
  projectId: string,
  updates: {
    title?: string;
    description?: string;
    content?: Record<string, any>;
    artifacts?: any[];
    documentation?: string;
    status?: string;
    total_impact_score?: number;
    lives_touched?: number;
  }
): Promise<{ legacy_project: LegacyProject }> {
  return fetchApi<{ legacy_project: LegacyProject }>(`legacy-projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

// ── Wisdom Teaching API ───────────────────────────────────────────────────────

export async function getWisdomTeachings(filters?: {
  teaching_type?: string;
  teacher_id?: number;
  featured?: boolean;
  search?: string;
}): Promise<{ wisdom_teachings: WisdomTeaching[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.teaching_type) params.append('teaching_type', filters.teaching_type);
  if (filters?.teacher_id) params.append('teacher_id', filters.teacher_id.toString());
  if (filters?.featured) params.append('featured', 'true');
  if (filters?.search) params.append('search', filters.search);

  const queryString = params.toString();
  return fetchApi<{ wisdom_teachings: WisdomTeaching[]; count: number }>(
    `wisdom-teachings${queryString ? `?${queryString}` : ''}`
  );
}

export async function createWisdomTeaching(teaching: {
  teacher_id: number;
  title: string;
  description: string;
  teaching_type: string;
  content: string;
  examples?: any[];
  applications?: any[];
}): Promise<{ wisdom_teaching: WisdomTeaching }> {
  return fetchApi<{ wisdom_teaching: WisdomTeaching }>('wisdom-teachings', {
    method: 'POST',
    body: JSON.stringify(teaching),
  });
}

// ── Community Ritual API ──────────────────────────────────────────────────────

export async function getCommunityRituals(filters?: {
  ritual_type?: string;
  frequency?: string;
  organizer_id?: number;
  upcoming?: boolean;
}): Promise<{ community_rituals: CommunityRitual[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.ritual_type) params.append('ritual_type', filters.ritual_type);
  if (filters?.frequency) params.append('frequency', filters.frequency);
  if (filters?.organizer_id) params.append('organizer_id', filters.organizer_id.toString());
  if (filters?.upcoming) params.append('upcoming', 'true');

  const queryString = params.toString();
  return fetchApi<{ community_rituals: CommunityRitual[]; count: number }>(
    `community-rituals${queryString ? `?${queryString}` : ''}`
  );
}

export async function createCommunityRitual(ritual: {
  organizer_id: number;
  title: string;
  description: string;
  ritual_type: string;
  purpose: string;
  meaning: string;
  activities?: any[];
  scheduled_at?: string;
  co_organizers?: number[];
}): Promise<{ community_ritual: CommunityRitual }> {
  return fetchApi<{ community_ritual: CommunityRitual }>('community-rituals', {
    method: 'POST',
    body: JSON.stringify(ritual),
  });
}

export async function getRitualParticipations(filters?: {
  ritual_id?: string;
  user_id?: number;
}): Promise<{ ritual_participations: RitualParticipation[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.ritual_id) params.append('ritual_id', filters.ritual_id);
  if (filters?.user_id) params.append('user_id', filters.user_id.toString());

  const queryString = params.toString();
  return fetchApi<{ ritual_participations: RitualParticipation[]; count: number }>(
    `ritual-participations${queryString ? `?${queryString}` : ''}`
  );
}

export async function createRitualParticipation(participation: {
  ritual_id: string;
  user_id: number;
  role?: string;
  contribution?: string;
  reflection?: string;
}): Promise<{ ritual_participation: RitualParticipation }> {
  return fetchApi<{ ritual_participation: RitualParticipation }>('ritual-participations', {
    method: 'POST',
    body: JSON.stringify(participation),
  });
}

// ── Kingdom Tradition API ─────────────────────────────────────────────────────

export async function getKingdomTraditions(filters?: {
  tradition_type?: string;
  core_only?: boolean;
}): Promise<{ kingdom_traditions: KingdomTradition[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.tradition_type) params.append('tradition_type', filters.tradition_type);
  if (filters?.core_only) params.append('core_only', 'true');

  const queryString = params.toString();
  return fetchApi<{ kingdom_traditions: KingdomTradition[]; count: number }>(
    `kingdom-traditions${queryString ? `?${queryString}` : ''}`
  );
}

export async function createKingdomTradition(tradition: {
  name: string;
  description: string;
  tradition_type: string;
  meaning: string;
  significance: string;
  how_to_practice: string;
  when_to_practice: string;
  where_to_practice?: string;
}): Promise<{ kingdom_tradition: KingdomTradition }> {
  return fetchApi<{ kingdom_tradition: KingdomTradition }>('kingdom-traditions', {
    method: 'POST',
    body: JSON.stringify(tradition),
  });
}

// ── Mentorship Graduation API ─────────────────────────────────────────────────

export async function getMentorshipGraduations(filters?: {
  mentor_id?: number;
  mentee_id?: number;
}): Promise<{ mentorship_graduations: MentorshipGraduation[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.mentor_id) params.append('mentor_id', filters.mentor_id.toString());
  if (filters?.mentee_id) params.append('mentee_id', filters.mentee_id.toString());

  const queryString = params.toString();
  return fetchApi<{ mentorship_graduations: MentorshipGraduation[]; count: number }>(
    `mentorship-graduations${queryString ? `?${queryString}` : ''}`
  );
}

export async function createMentorshipGraduation(graduation: {
  mentor_id: number;
  mentee_id: number;
  mentorship_relationship_id: string;
  duration_days: number;
  skills_learned?: any[];
  goals_achieved?: any[];
  transformations?: any[];
  ceremony_held?: boolean;
  ceremony_details?: Record<string, any>;
  witness_ids?: number[];
}): Promise<{ mentorship_graduation: MentorshipGraduation }> {
  return fetchApi<{ mentorship_graduation: MentorshipGraduation }>('mentorship-graduations', {
    method: 'POST',
    body: JSON.stringify(graduation),
  });
}

// ── Welcome Ceremony API ──────────────────────────────────────────────────────

export async function getWelcomeCeremonies(filters?: {
  new_member_id?: number;
  host_id?: number;
}): Promise<{ welcome_ceremonies: WelcomeCeremony[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.new_member_id) params.append('new_member_id', filters.new_member_id.toString());
  if (filters?.host_id) params.append('host_id', filters.host_id.toString());

  const queryString = params.toString();
  return fetchApi<{ welcome_ceremonies: WelcomeCeremony[]; count: number }>(
    `welcome-ceremonies${queryString ? `?${queryString}` : ''}`
  );
}

export async function createWelcomeCeremony(ceremony: {
  new_member_id: number;
  ceremony_name: string;
  description: string;
  activities?: any[];
  hosts?: number[];
  gifts_given?: any[];
  blessings?: any[];
}): Promise<{ welcome_ceremony: WelcomeCeremony }> {
  return fetchApi<{ welcome_ceremony: WelcomeCeremony }>('welcome-ceremonies', {
    method: 'POST',
    body: JSON.stringify(ceremony),
  });
}

// ── Seasonal Festival API ─────────────────────────────────────────────────────

export async function getSeasonalFestivals(filters?: {
  festival_type?: string;
  season?: string;
  year?: number;
}): Promise<{ seasonal_festivals: SeasonalFestival[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.festival_type) params.append('festival_type', filters.festival_type);
  if (filters?.season) params.append('season', filters.season);
  if (filters?.year) params.append('year', filters.year.toString());

  const queryString = params.toString();
  return fetchApi<{ seasonal_festivals: SeasonalFestival[]; count: number }>(
    `seasonal-festivals${queryString ? `?${queryString}` : ''}`
  );
}

export async function createSeasonalFestival(festival: {
  title: string;
  festival_type: string;
  description: string;
  theme: string;
  season: string;
  year: number;
  activities?: any[];
  started_at?: string;
  organizers?: number[];
}): Promise<{ seasonal_festival: SeasonalFestival }> {
  return fetchApi<{ seasonal_festival: SeasonalFestival }>('seasonal-festivals', {
    method: 'POST',
    body: JSON.stringify(festival),
  });
}

// ── Remembrance Event API ─────────────────────────────────────────────────────

export async function getRemembranceEvents(filters?: {
  remembrance_type?: string;
  organizer_id?: number;
  honoree_id?: number;
}): Promise<{ remembrance_events: RemembranceEvent[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.remembrance_type) params.append('remembrance_type', filters.remembrance_type);
  if (filters?.organizer_id) params.append('organizer_id', filters.organizer_id.toString());
  if (filters?.honoree_id) params.append('honoree_id', filters.honoree_id.toString());

  const queryString = params.toString();
  return fetchApi<{ remembrance_events: RemembranceEvent[]; count: number }>(
    `remembrance-events${queryString ? `?${queryString}` : ''}`
  );
}

export async function createRemembranceEvent(event: {
  organizer_id: number;
  title: string;
  remembrance_type: string;
  description: string;
  significance: string;
  activities?: any[];
  occurred_at: string;
  honoree_id?: number;
}): Promise<{ remembrance_event: RemembranceEvent }> {
  return fetchApi<{ remembrance_event: RemembranceEvent }>('remembrance-events', {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

// ── Collaborative Mission API ─────────────────────────────────────────────────

export async function getCollaborativeMissions(filters?: {
  mission_type?: string;
  status?: string;
  leader_id?: number;
}): Promise<{ collaborative_missions: CollaborativeMission[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.mission_type) params.append('mission_type', filters.mission_type);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.leader_id) params.append('leader_id', filters.leader_id.toString());

  const queryString = params.toString();
  return fetchApi<{ collaborative_missions: CollaborativeMission[]; count: number }>(
    `collaborative-missions${queryString ? `?${queryString}` : ''}`
  );
}

export async function createCollaborativeMission(mission: {
  leader_id: number;
  title: string;
  description: string;
  mission_type: string;
  objectives?: any[];
  requirements?: any[];
  rewards?: any[];
  deadline?: string;
  participants?: number[];
}): Promise<{ collaborative_mission: CollaborativeMission }> {
  return fetchApi<{ collaborative_mission: CollaborativeMission }>('collaborative-missions', {
    method: 'POST',
    body: JSON.stringify(mission),
  });
}

// ── Kingdom Culture API ───────────────────────────────────────────────────────

export async function getKingdomCultures(filters?: {
  aspect_type?: string;
  core_only?: boolean;
}): Promise<{ kingdom_cultures: KingdomCulture[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.aspect_type) params.append('aspect_type', filters.aspect_type);
  if (filters?.core_only) params.append('core_only', 'true');

  const queryString = params.toString();
  return fetchApi<{ kingdom_cultures: KingdomCulture[]; count: number }>(
    `kingdom-cultures${queryString ? `?${queryString}` : ''}`
  );
}

export async function createKingdomCulture(culture: {
  name: string;
  aspect_type: string;
  description: string;
  meaning: string;
  significance: string;
  how_to_embrace: string;
}): Promise<{ kingdom_culture: KingdomCulture }> {
  return fetchApi<{ kingdom_culture: KingdomCulture }>('kingdom-cultures', {
    method: 'POST',
    body: JSON.stringify(culture),
  });
}

// ── Member Legacy API ─────────────────────────────────────────────────────────

export async function getMemberLegacy(userId: number): Promise<{ member_legacy: MemberLegacy }> {
  return fetchApi<{ member_legacy: MemberLegacy }>(`member-legacy/${userId}`);
}

export async function getLegacyLeaderboard(filters?: {
  limit?: number;
  offset?: number;
}): Promise<{ legacy_leaderboard: MemberLegacy[]; count: number }> {
  const params = new URLSearchParams();
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.offset) params.append('offset', filters.offset.toString());

  const queryString = params.toString();
  return fetchApi<{ legacy_leaderboard: MemberLegacy[]; count: number }>(
    `legacy-leaderboard${queryString ? `?${queryString}` : ''}`
  );
}
