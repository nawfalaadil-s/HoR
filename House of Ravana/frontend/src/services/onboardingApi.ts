/**
 * API service for First Arrival Onboarding System
 * Handles all API calls for onboarding journey, strength discovery, path choice, and companion matching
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

export interface OnboardingJourney {
  id: string;
  user_id: number;
  username: string;
  current_stage: string;
  stages_completed: string[];
  discovered_strengths: string[];
  personality_insights: Record<string, any>;
  interest_areas: string[];
  chosen_path: string | null;
  path_reasoning: string | null;
  first_quest_assigned_id: string | null;
  first_quest_completed: boolean;
  first_quest_reflection: string | null;
  matched_companions: string[];
  companion_connections: Record<string, any>[];
  started_at: string;
  completed_at: string | null;
  time_to_complete_minutes: number | null;
  cassie_guidance_received: any[];
  breakthrough_moments: any[];
  created_at: string;
  updated_at: string;
}

export interface StrengthDiscovery {
  id: string;
  strength_category: string;
  strength_category_display: string;
  strength_score: number;
  evidence: string;
  cassie_insight: string | null;
  assessment_type: string;
  assessment_data: Record<string, any>;
  discovered_at: string;
}

export interface PathChoice {
  id: string;
  path_type: string;
  path_type_display: string;
  reasoning: string;
  personal_goals: string[];
  path_attributes: Record<string, any>;
  cassie_recommendation: string | null;
  council_approval: boolean;
  original_path: string | null;
  path_changes: any[];
  chosen_at: string;
  updated_at: string;
}

export interface CompanionMatch {
  id: string;
  user_a_id: number;
  user_a_username: string;
  user_b_id: number;
  user_b_username: string;
  compatibility_score: number;
  match_reasons: string[];
  shared_interests: string[];
  complementary_strengths: string[];
  status: string;
  suggested_by: string;
  introduction_message: string | null;
  introduced_at: string | null;
  connection_established: boolean;
  created_at: string;
  updated_at: string;
}

export interface Relationship {
  id: string;
  partner_id: number;
  partner_username: string;
  partner_display_name: string;
  partner_avatar_url: string | null;
  relationship_type: string;
  trust_level: string;
  trust_score: number;
  total_interactions: number;
  times_helped_each_other: number;
  collaborations_completed: number;
  last_interaction: string | null;
  is_mutual: boolean;
  created_at: string;
}

export interface TrustLevel {
  id: string;
  relationship_id: string;
  trust_score: number;
  vulnerability_score: number;
  support_score: number;
  communication_score: number;
  times_vulnerable: number;
  times_supported: number;
  times_conflicted: number;
  times_reconciled: number;
  current_level: string;
  level_achieved_at: string;
  level_history: any[];
}

export interface SharedQuest {
  id: string;
  quest_id: string;
  quest_title: string;
  participants: string[];
  completed_at: string;
  completion_reflection: Record<string, any>;
  trust_gained: number;
  memory_created: boolean;
}

export interface RelationshipMemory {
  id: string;
  memory_type: string;
  memory_type_display: string;
  title: string;
  description: string;
  emotional_impact: string;
  significance_score: number;
  shared_by_both: boolean;
  member_a_reflection: string | null;
  member_b_reflection: string | null;
  occurred_at: string;
  created_at: string;
}

export interface RelationshipMilestone {
  id: string;
  milestone_type: string;
  milestone_type_display: string;
  title: string;
  description: string;
  trust_gained: number;
  memory_strength: number;
  occurred_at: string;
  created_at: string;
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

// ── Onboarding Journey API ────────────────────────────────────────────────────

export async function getOnboardingJourney(userId: number): Promise<OnboardingJourney> {
  const data = await fetchApi<{ onboarding_journey: OnboardingJourney }>(
    `onboarding-journey?user_id=${userId}`
  );
  return data.onboarding_journey;
}

export async function updateOnboardingJourney(
  userId: number,
  updates: Partial<OnboardingJourney>
): Promise<OnboardingJourney> {
  const data = await fetchApi<{ onboarding_journey: OnboardingJourney }>(
    'onboarding-journey',
    {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        ...updates,
      }),
    }
  );
  return data.onboarding_journey;
}

export async function completeOnboarding(userId: number): Promise<OnboardingJourney> {
  return updateOnboardingJourney(userId, {
    current_stage: 'completed',
    stages_completed: [
      'welcome',
      'strength_discovery',
      'path_selection',
      'first_quest',
      'companion_matching',
      'community_integration',
    ],
  });
}

// ── Strength Discovery API ────────────────────────────────────────────────────

export async function getStrengthDiscoveries(userId: number): Promise<StrengthDiscovery[]> {
  const data = await fetchApi<{ strength_discoveries: StrengthDiscovery[] }>(
    `strength-discoveries?user_id=${userId}`
  );
  return data.strength_discoveries;
}

export async function createStrengthDiscovery(
  userId: number,
  strength: {
    strength_category: string;
    strength_score: number;
    evidence: string;
    assessment_type: string;
  }
): Promise<StrengthDiscovery> {
  const data = await fetchApi<{ strength_discovery: StrengthDiscovery }>(
    'strength-discoveries',
    {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        ...strength,
      }),
    }
  );
  return data.strength_discovery;
}

// ── Path Choice API ───────────────────────────────────────────────────────────

export async function getPathChoice(userId: number): Promise<PathChoice | null> {
  const data = await fetchApi<{ path_choice: PathChoice | null }>(
    `path-choices?user_id=${userId}`
  );
  return data.path_choice;
}

export async function createPathChoice(
  userId: number,
  path: {
    path_type: string;
    reasoning: string;
    personal_goals?: string[];
  }
): Promise<PathChoice> {
  const data = await fetchApi<{ path_choice: PathChoice }>(
    'path-choices',
    {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        ...path,
      }),
    }
  );
  return data.path_choice;
}

// ── Companion Matching API ────────────────────────────────────────────────────

export async function getCompanionMatches(userId: number): Promise<CompanionMatch[]> {
  const data = await fetchApi<{ companion_matches: CompanionMatch[] }>(
    `companion-matches?user_id=${userId}`
  );
  return data.companion_matches;
}

export async function createCompanionMatch(
  userAId: number,
  userBId: number,
  match: {
    compatibility_score: number;
    match_reasons: string[];
    shared_interests: string[];
    complementary_strengths: string[];
    introduction_message?: string;
  }
): Promise<CompanionMatch> {
  const data = await fetchApi<{ companion_match: CompanionMatch }>(
    'companion-matches',
    {
      method: 'POST',
      body: JSON.stringify({
        user_a_id: userAId,
        user_b_id: userBId,
        ...match,
      }),
    }
  );
  return data.companion_match;
}

export async function updateCompanionMatch(
  matchId: string,
  updates: {
    status?: string;
    connection_established?: boolean;
  }
): Promise<CompanionMatch> {
  const data = await fetchApi<{ companion_match: CompanionMatch }>(
    `companion-matches/${matchId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return data.companion_match;
}

// ── Relationship API ──────────────────────────────────────────────────────────

export async function getRelationships(userId: number | string): Promise<Relationship[]> {
  const data = await fetchApi<{ relationships: Relationship[] }>(
    `relationships?user_id=${userId}`
  );
  return data.relationships;
}

export async function createRelationship(
  userAId: number,
  userBId: number,
  relationship: {
    relationship_type?: string;
    how_they_met?: string;
    meeting_context?: Record<string, any>;
  }
): Promise<Relationship> {
  const data = await fetchApi<{ relationship: Relationship }>(
    'relationships',
    {
      method: 'POST',
      body: JSON.stringify({
        user_a_id: userAId,
        user_b_id: userBId,
        ...relationship,
      }),
    }
  );
  return data.relationship;
}

export async function updateRelationship(
  relationshipId: string,
  updates: {
    trust_score?: number;
    trust_level?: string;
    total_interactions?: number;
    times_helped_each_other?: number;
    collaborations_completed?: number;
  }
): Promise<{
  id: string;
  trust_score: number;
  trust_level: string;
  total_interactions: number;
  last_interaction: string | null;
}> {
  return fetchApi(`relationships/${relationshipId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

// ── Trust Level API ───────────────────────────────────────────────────────────

export async function getTrustLevel(relationshipId: string): Promise<TrustLevel> {
  const data = await fetchApi<{ trust_level: TrustLevel }>(
    `trust-levels?relationship_id=${relationshipId}`
  );
  return data.trust_level;
}

export async function updateTrustLevel(
  relationshipId: string,
  trustScore: number
): Promise<TrustLevel> {
  const data = await fetchApi<{ trust_level: TrustLevel }>(
    'trust-levels',
    {
      method: 'POST',
      body: JSON.stringify({
        relationship_id: relationshipId,
        trust_score: trustScore,
      }),
    }
  );
  return data.trust_level;
}

// ── Shared Quest API ──────────────────────────────────────────────────────────

export async function getSharedQuests(relationshipId: string): Promise<SharedQuest[]> {
  const data = await fetchApi<{ shared_quests: SharedQuest[] }>(
    `shared-quests?relationship_id=${relationshipId}`
  );
  return data.shared_quests;
}

export async function createSharedQuest(
  relationshipId: string,
  questId: string,
  participants: string[],
  trustGained: number = 0
): Promise<SharedQuest> {
  const data = await fetchApi<{ shared_quest: SharedQuest }>(
    'shared-quests',
    {
      method: 'POST',
      body: JSON.stringify({
        relationship_id: relationshipId,
        quest_id: questId,
        participants,
        trust_gained: trustGained,
      }),
    }
  );
  return data.shared_quest;
}

// ── Memory API ────────────────────────────────────────────────────────────────

export async function getRelationshipMemories(
  relationshipId: string,
  memoryType?: string
): Promise<RelationshipMemory[]> {
  const params = new URLSearchParams({ relationship_id: relationshipId });
  if (memoryType) {
    params.append('memory_type', memoryType);
  }

  const data = await fetchApi<{ memories: RelationshipMemory[] }>(
    `relationship-memories?${params.toString()}`
  );
  return data.memories;
}

export async function createRelationshipMemory(
  relationshipId: string,
  memory: {
    memory_type: string;
    title: string;
    description: string;
    emotional_impact: string;
    significance_score?: number;
  }
): Promise<RelationshipMemory> {
  const data = await fetchApi<{ memory: RelationshipMemory }>(
    'relationship-memories',
    {
      method: 'POST',
      body: JSON.stringify({
        relationship_id: relationshipId,
        ...memory,
      }),
    }
  );
  return data.memory;
}

// ── Milestone API ─────────────────────────────────────────────────────────────

export async function getRelationshipMilestones(
  relationshipId: string,
  milestoneType?: string
): Promise<RelationshipMilestone[]> {
  const params = new URLSearchParams({ relationship_id: relationshipId });
  if (milestoneType) {
    params.append('milestone_type', milestoneType);
  }

  const data = await fetchApi<{ milestones: RelationshipMilestone[] }>(
    `relationship-milestones?${params.toString()}`
  );
  return data.milestones;
}

export async function createRelationshipMilestone(
  relationshipId: string,
  milestone: {
    milestone_type: string;
    title: string;
    description: string;
    trust_gained?: number;
    memory_strength?: number;
  }
): Promise<RelationshipMilestone> {
  const data = await fetchApi<{ milestone: RelationshipMilestone }>(
    'relationship-milestones',
    {
      method: 'POST',
      body: JSON.stringify({
        relationship_id: relationshipId,
        ...milestone,
      }),
    }
  );
  return data.milestone;
}
