/**
 * API service for Emotional Safety & Happiness Engine
 * Handles mood tracking, burnout detection, loneliness signals, and support systems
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

export interface MoodCheck {
  id: string;
  mood_level: string;
  mood_level_display: string;
  mood_score: number;
  energy_level: number | null;
  stress_level: number | null;
  context: Record<string, unknown>;
  triggers: string[];
  needs: string[];
  cassie_response: string | null;
  support_offered: unknown[];
  resources_shared: unknown[];
  follow_up_needed: boolean;
  follow_up_completed: boolean;
  checked_at: string;
  created_at: string;
}

export interface BurnoutIndicator {
  id: string;
  sign_type: string;
  sign_type_display: string;
  severity: string;
  severity_display: string;
  evidence: unknown[];
  patterns: Record<string, unknown>;
  cassie_guidance: string | null;
  suggestions: unknown[];
  resources_shared: unknown[];
  is_resolved: boolean;
  resolution_notes: string | null;
  detected_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface LonelinessSignal {
  id: string;
  indicator_type: string;
  indicator_type_display: string;
  confidence: number;
  evidence: unknown[];
  social_metrics: Record<string, unknown>;
  cassie_response: string | null;
  connection_suggestions: unknown[];
  community_suggestions: unknown[];
  support_accepted: boolean | null;
  connections_made: unknown[];
  is_resolved: boolean;
  detected_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface SupportInteraction {
  id: string;
  support_type: string;
  support_type_display: string;
  message: string;
  tone: string;
  tone_display: string;
  triggered_by: string;
  context_data: Record<string, unknown>;
  member_response: string | null;
  member_reaction: string | null;
  interaction_quality: string | null;
  follow_up_scheduled: boolean;
  follow_up_completed: boolean;
  was_pressuring: boolean;
  member_felt_pressure: boolean | null;
  interacted_at: string;
  created_at: string;
}

export interface HappinessMetric {
  id: string;
  indicator: string;
  indicator_display: string;
  score: number;
  notes: string | null;
  measured_via: string;
  context_data: Record<string, unknown>;
  previous_score: number | null;
  trend: string | null;
  measured_at: string;
  created_at: string;
}

export interface WellbeingCheck {
  id: string;
  check_type: string;
  check_type_display: string;
  overall_wellbeing: number;
  belonging_score: number;
  happiness_score: number;
  stress_score: number;
  what_going_well: string | null;
  what_could_improve: string | null;
  support_needed: string | null;
  gratitude: string | null;
  cassie_insights: string | null;
  action_items: unknown[];
  resources_suggested: unknown[];
  follow_up_date: string | null;
  follow_up_completed: boolean;
  checked_at: string;
  created_at: string;
}

export interface OverwhelmSignal {
  id: string;
  trigger_type: string;
  trigger_type_display: string;
  severity: string;
  severity_display: string;
  evidence: unknown[];
  current_load: Record<string, unknown>;
  cassie_guidance: string | null;
  simplifications: unknown[];
  load_reduced: unknown[];
  member_felt_supported: boolean | null;
  load_adjusted: boolean;
  is_resolved: boolean;
  detected_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface SupportResource {
  id: string;
  title: string;
  description: string;
  resource_type: string;
  resource_type_display: string;
  content: string;
  steps: unknown[];
  estimated_time: number | null;
  for_mood: unknown[];
  for_situations: unknown[];
  for_needs: unknown[];
  times_used: number;
  is_active: boolean;
  created_at: string;
}

export interface HappinessJourney {
  id: string;
  current_happiness_score: number;
  current_belonging_score: number;
  current_wellbeing_score: number;
  happiness_trend: string;
  friendships_formed: number;
  meaningful_interactions: number;
  creations_shared: number;
  kindness_given: number;
  kindness_received: number;
  growth_moments: number;
  collaborations: number;
  support_sessions: number;
  burnout_episodes: number;
  loneliness_episodes: number;
  overwhelm_episodes: number;
  joined_at: string;
  last_check_in: string | null;
  total_days_active: number;
  created_at: string;
  updated_at: string;
}

export interface WellbeingDashboard {
  recent_mood_checks: MoodCheck[];
  active_burnout_indicators: BurnoutIndicator[];
  active_loneliness_signals: LonelinessSignal[];
  active_overwhelm_signals: OverwhelmSignal[];
  recent_support_interactions: SupportInteraction[];
  happiness_journey: HappinessJourney;
  recent_happiness_metrics: HappinessMetric[];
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

// ── Mood Check API ────────────────────────────────────────────────────────────

export async function getMoodChecks(userId: number, limit: number = 30, offset: number = 0): Promise<MoodCheck[]> {
  const data = await fetchApi<{ mood_checks: MoodCheck[] }>(
    `mood-checks?user_id=${userId}&limit=${limit}&offset=${offset}`
  );
  return data.mood_checks;
}

export async function createMoodCheck(mood: {
  user_id: number;
  mood_level: string;
  mood_score: number;
  energy_level?: number;
  stress_level?: number;
  context?: Record<string, unknown>;
  triggers?: string[];
  needs?: string[];
}): Promise<MoodCheck> {
  const data = await fetchApi<{ mood_check: MoodCheck }>('mood-checks', {
    method: 'POST',
    body: JSON.stringify(mood),
  });
  return data.mood_check;
}

// ── Burnout Indicator API ─────────────────────────────────────────────────────

export async function getBurnoutIndicators(userId: number, isResolved: boolean = false): Promise<BurnoutIndicator[]> {
  const data = await fetchApi<{ burnout_indicators: BurnoutIndicator[] }>(
    `burnout-indicators?user_id=${userId}&is_resolved=${isResolved}`
  );
  return data.burnout_indicators;
}

export async function createBurnoutIndicator(indicator: {
  user_id: number;
  sign_type: string;
  severity?: string;
  evidence?: unknown[];
  patterns?: Record<string, unknown>;
}): Promise<BurnoutIndicator> {
  const data = await fetchApi<{ burnout_indicator: BurnoutIndicator }>('burnout-indicators', {
    method: 'POST',
    body: JSON.stringify(indicator),
  });
  return data.burnout_indicator;
}

export async function updateBurnoutIndicator(
  indicatorId: string,
  updates: {
    severity?: string;
    cassie_guidance?: string;
    suggestions?: unknown[];
    resources_shared?: unknown[];
    is_resolved?: boolean;
    resolution_notes?: string;
  }
): Promise<BurnoutIndicator> {
  const data = await fetchApi<{ burnout_indicator: BurnoutIndicator }>(
    `burnout-indicators/${indicatorId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return data.burnout_indicator;
}

// ── Loneliness Signal API ─────────────────────────────────────────────────────

export async function getLonelinessSignals(userId: number, isResolved: boolean = false): Promise<LonelinessSignal[]> {
  const data = await fetchApi<{ loneliness_signals: LonelinessSignal[] }>(
    `loneliness-signals?user_id=${userId}&is_resolved=${isResolved}`
  );
  return data.loneliness_signals;
}

export async function createLonelinessSignal(signal: {
  user_id: number;
  indicator_type: string;
  confidence?: number;
  evidence?: unknown[];
  social_metrics?: Record<string, unknown>;
}): Promise<LonelinessSignal> {
  const data = await fetchApi<{ loneliness_signal: LonelinessSignal }>('loneliness-signals', {
    method: 'POST',
    body: JSON.stringify(signal),
  });
  return data.loneliness_signal;
}

export async function updateLonelinessSignal(
  signalId: string,
  updates: {
    cassie_response?: string;
    connection_suggestions?: unknown[];
    community_suggestions?: unknown[];
    support_accepted?: boolean;
    connections_made?: unknown[];
    is_resolved?: boolean;
  }
): Promise<LonelinessSignal> {
  const data = await fetchApi<{ loneliness_signal: LonelinessSignal }>(
    `loneliness-signals/${signalId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return data.loneliness_signal;
}

// ── Support Interaction API ───────────────────────────────────────────────────

export async function getSupportInteractions(
  userId: number,
  supportType?: string,
  limit: number = 30,
  offset: number = 0
): Promise<SupportInteraction[]> {
  const params = new URLSearchParams({
    user_id: userId.toString(),
    limit: limit.toString(),
    offset: offset.toString(),
  });
  if (supportType) {
    params.append('support_type', supportType);
  }

  const data = await fetchApi<{ support_interactions: SupportInteraction[] }>(
    `support-interactions?${params.toString()}`
  );
  return data.support_interactions;
}

export async function createSupportInteraction(interaction: {
  user_id: number;
  support_type: string;
  message: string;
  tone?: string;
  triggered_by: string;
  context_data?: Record<string, unknown>;
}): Promise<SupportInteraction> {
  const data = await fetchApi<{ support_interaction: SupportInteraction }>('support-interactions', {
    method: 'POST',
    body: JSON.stringify(interaction),
  });
  return data.support_interaction;
}

// ── Happiness Metric API ──────────────────────────────────────────────────────

export async function getHappinessMetrics(
  userId: number,
  indicator?: string,
  limit: number = 30,
  offset: number = 0
): Promise<HappinessMetric[]> {
  const params = new URLSearchParams({
    user_id: userId.toString(),
    limit: limit.toString(),
    offset: offset.toString(),
  });
  if (indicator) {
    params.append('indicator', indicator);
  }

  const data = await fetchApi<{ happiness_metrics: HappinessMetric[] }>(
    `happiness-metrics?${params.toString()}`
  );
  return data.happiness_metrics;
}

export async function createHappinessMetric(metric: {
  user_id: number;
  indicator: string;
  score: number;
  notes?: string;
  measured_via: string;
  context_data?: Record<string, unknown>;
}): Promise<HappinessMetric> {
  const data = await fetchApi<{ happiness_metric: HappinessMetric }>('happiness-metrics', {
    method: 'POST',
    body: JSON.stringify(metric),
  });
  return data.happiness_metric;
}

// ── Wellbeing Check API ───────────────────────────────────────────────────────

export async function getWellbeingChecks(
  userId: number,
  checkType?: string,
  limit: number = 30,
  offset: number = 0
): Promise<WellbeingCheck[]> {
  const params = new URLSearchParams({
    user_id: userId.toString(),
    limit: limit.toString(),
    offset: offset.toString(),
  });
  if (checkType) {
    params.append('check_type', checkType);
  }

  const data = await fetchApi<{ wellbeing_checks: WellbeingCheck[] }>(
    `wellbeing-checks?${params.toString()}`
  );
  return data.wellbeing_checks;
}

export async function createWellbeingCheck(check: {
  user_id: number;
  check_type: string;
  overall_wellbeing: number;
  belonging_score: number;
  happiness_score: number;
  stress_score: number;
  what_going_well?: string;
  what_could_improve?: string;
  support_needed?: string;
  gratitude?: string;
}): Promise<WellbeingCheck> {
  const data = await fetchApi<{ wellbeing_check: WellbeingCheck }>('wellbeing-checks', {
    method: 'POST',
    body: JSON.stringify(check),
  });
  return data.wellbeing_check;
}

// ── Overwhelm Signal API ──────────────────────────────────────────────────────

export async function getOverwhelmSignals(userId: number, isResolved: boolean = false): Promise<OverwhelmSignal[]> {
  const data = await fetchApi<{ overwhelm_signals: OverwhelmSignal[] }>(
    `overwhelm-signals?user_id=${userId}&is_resolved=${isResolved}`
  );
  return data.overwhelm_signals;
}

export async function createOverwhelmSignal(signal: {
  user_id: number;
  trigger_type: string;
  severity?: string;
  evidence?: unknown[];
  current_load?: Record<string, unknown>;
}): Promise<OverwhelmSignal> {
  const data = await fetchApi<{ overwhelm_signal: OverwhelmSignal }>('overwhelm-signals', {
    method: 'POST',
    body: JSON.stringify(signal),
  });
  return data.overwhelm_signal;
}

export async function updateOverwhelmSignal(
  signalId: string,
  updates: {
    severity?: string;
    cassie_guidance?: string;
    simplifications?: unknown[];
    load_reduced?: unknown[];
    member_felt_supported?: boolean;
    load_adjusted?: boolean;
    is_resolved?: boolean;
  }
): Promise<OverwhelmSignal> {
  const data = await fetchApi<{ overwhelm_signal: OverwhelmSignal }>(
    `overwhelm-signals/${signalId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return data.overwhelm_signal;
}

// ── Support Resource API ──────────────────────────────────────────────────────

export async function getSupportResources(filters?: {
  resource_type?: string;
  mood?: string;
  situation?: string;
}): Promise<SupportResource[]> {
  const params = new URLSearchParams();
  if (filters?.resource_type) params.append('resource_type', filters.resource_type);
  if (filters?.mood) params.append('mood', filters.mood);
  if (filters?.situation) params.append('situation', filters.situation);

  const data = await fetchApi<{ support_resources: SupportResource[] }>(
    `support-resources?${params.toString()}`
  );
  return data.support_resources;
}

export async function recordSupportResourceUsage(
  resourceId: string,
  helpful: boolean = true
): Promise<SupportResource> {
  const data = await fetchApi<{ support_resource: SupportResource }>(
    `support-resources/${resourceId}/usage`,
    {
      method: 'POST',
      body: JSON.stringify({ helpful }),
    }
  );
  return data.support_resource;
}

// ── Happiness Journey API ─────────────────────────────────────────────────────

export async function getHappinessJourney(userId: number): Promise<HappinessJourney> {
  const data = await fetchApi<{ happiness_journey: HappinessJourney }>(
    `happiness-journey/${userId}`
  );
  return data.happiness_journey;
}

// ── Wellbeing Dashboard API ───────────────────────────────────────────────────

export async function getWellbeingDashboard(userId: number): Promise<WellbeingDashboard> {
  const data = await fetchApi<{ wellbeing_dashboard: WellbeingDashboard }>(
    `wellbeing-dashboard/${userId}`
  );
  return data.wellbeing_dashboard;
}
