/**
 * Living Experience Engine Service
 * API client for quests, dashboard, and kingdom evolution
 */

import { buildApiRequestInit } from '@/lib/apiAuth';
import type {
  UserQuest,
  LivingDashboard,
  GenerateQuestResponse,
  UserQuestsResponse,
  CompleteQuestResponse,
  LivingDashboardResponse,
  EvolveKingdomResponse,
  KingdomStory,
  KingdomStoriesResponse,
  KingdomNPC,
  KingdomNPCsResponse,
  LivingPlace,
  LivingPlacesResponse,
  KingdomHistoryEvent,
  KingdomHistoryResponse,
  CassieConnection,
  CassieConnectionsResponse,
  SerendipityMoment,
  SerendipityMomentsResponse,
  KingdomSurprise,
  KingdomSurprisesResponse,
  PersonalLegend,
  PersonalLegendResponse,
  ContributionLeaderboardEntry,
  ContributionLeaderboardResponse,
  LegacyPassRequest,
  LegacyPassResponse,
  KingdomStatus,
  KingdomStatusResponse,
} from '../types/living-engine';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
const CASSIE_API_BASE = (() => {
  const base = API_BASE.replace(/\/$/, '');
  if (base.endsWith('/api/cassie')) return base;
  if (base.endsWith('/api')) return `${base}/cassie`;
  return `${base}/api/cassie`;
})();

// ── Quest API ─────────────────────────────────────────────────────────────────

/**
 * Generate a personalized quest for a user
 */
export async function generateQuest(userId: string): Promise<GenerateQuestResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/quests/generate/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to generate quest' }));
    throw new Error(error.error || error.message || 'Failed to generate quest');
  }

  return response.json();
}

/**
 * Get all quests for a user
 */
export async function getUserQuests(
  userId: string,
  status?: string
): Promise<UserQuestsResponse> {
  const params = new URLSearchParams();
  if (status) {
    params.set('status', status);
  }

  const queryString = params.toString();
  const response = await fetch(
    `${CASSIE_API_BASE}/quests/user/${userId}${queryString ? `?${queryString}` : ''}`,
    buildApiRequestInit({ method: 'GET' })
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch quests' }));
    throw new Error(error.error || 'Failed to fetch quests');
  }

  return response.json();
}

/**
 * Update quest progress
 */
export async function updateQuestProgress(
  questId: string,
  data: {
    status?: string;
    objectives_progress?: Record<string, any>;
  }
): Promise<{ quest: UserQuest }> {
  const response = await fetch(`${CASSIE_API_BASE}/quests/${questId}/progress`, buildApiRequestInit({ method: 'PATCH', body: JSON.stringify(data) }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update quest' }));
    throw new Error(error.error || 'Failed to update quest');
  }

  return response.json();
}

/**
 * Complete a quest and claim rewards
 */
export async function completeQuest(
  questId: string,
  data?: {
    reflection?: string;
    rating?: number;
  }
): Promise<CompleteQuestResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/quests/${questId}/complete`, buildApiRequestInit({ method: 'POST', body: JSON.stringify(data) }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to complete quest' }));
    throw new Error(error.error || 'Failed to complete quest');
  }

  return response.json();
}

// ── Living Dashboard API ──────────────────────────────────────────────────────

/**
 * Get the living experience dashboard for a user
 * Returns daily purpose, memories, relationships, kingdom changes, and recommendations
 */
export async function getLivingDashboard(userId: string): Promise<LivingDashboardResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/living-dashboard/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch dashboard' }));
    throw new Error(error.error || 'Failed to fetch dashboard');
  }

  return response.json();
}

// ── Evolution API ─────────────────────────────────────────────────────────────

/**
 * Trigger kingdom evolution (offline evolution system)
 * In production, this would be called by scheduled jobs
 */
export async function evolveKingdom(): Promise<EvolveKingdomResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/evolve-kingdom`, buildApiRequestInit({ method: 'POST' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to evolve kingdom' }));
    throw new Error(error.error || 'Failed to evolve kingdom');
  }

  return response.json();
}

/**
 * Get evolution system status
 */
export async function getEvolutionStatus(): Promise<{
  status: string;
  last_evolution: string;
  next_evolution: string;
  evolution_frequency: string;
  features: Record<string, boolean>;
}> {
  const response = await fetch(`${CASSIE_API_BASE}/evolution-status`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch evolution status' }));
    throw new Error(error.error || 'Failed to fetch evolution status');
  }

  return response.json();
}

// ── Helper Functions ──────────────────────────────────────────────────────────

/**
 * Get quest status color for UI
 */
export function getQuestStatusColor(status: string): string {
  const colors: Record<string, string> = {
    available: 'blue',
    active: 'green',
    in_progress: 'yellow',
    completed: 'purple',
    expired: 'red',
    abandoned: 'gray',
  };
  return colors[status] || 'gray';
}

/**
 * Get difficulty color for UI
 */
export function getDifficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    easy: 'green',
    medium: 'blue',
    hard: 'orange',
    epic: 'purple',
    legendary: 'red',
  };
  return colors[difficulty] || 'gray';
}

/**
 * Get priority color for recommendations
 */
export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    high: 'red',
    medium: 'yellow',
    low: 'blue',
  };
  return colors[priority] || 'gray';
}

/**
 * Format date for display
 */
export function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Calculate time remaining until quest expires
 */
export function getTimeRemaining(expiresAt: string | null): string {
  if (!expiresAt) return 'No expiration';
  
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = expiry.getTime() - now.getTime();
  
  if (diff < 0) return 'Expired';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} remaining`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} remaining`;
  
  const minutes = Math.floor((diff % (1000 * 60)) / 1000);
  return `${minutes} minute${minutes > 1 ? 's' : ''} remaining`;
}

// ── Living Kingdom Engine API ──────────────────────────────────────────────────

/**
 * Get emergent stories from real member actions
 */
export async function getKingdomStories(userId: string): Promise<KingdomStoriesResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/kingdom-stories/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch stories' }));
    throw new Error(error.error || 'Failed to fetch stories');
  }

  return response.json();
}

/**
 * Get dynamic NPCs in the kingdom
 */
export async function getKingdomNPCs(userId: string): Promise<KingdomNPCsResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/kingdom-npcs/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch NPCs' }));
    throw new Error(error.error || 'Failed to fetch NPCs');
  }

  return response.json();
}

/**
 * Get living places in the kingdom
 */
export async function getLivingPlaces(userId: string): Promise<LivingPlacesResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/living-places/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch places' }));
    throw new Error(error.error || 'Failed to fetch places');
  }

  return response.json();
}

/**
 * Get shared kingdom history
 */
export async function getKingdomHistory(userId: string): Promise<KingdomHistoryResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/kingdom-history/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch history' }));
    throw new Error(error.error || 'Failed to fetch history');
  }

  return response.json();
}

/**
 * Get Cassie's invisible connections
 */
export async function getCassieConnections(userId: string): Promise<CassieConnectionsResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/cassie-connections/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch connections' }));
    throw new Error(error.error || 'Failed to fetch connections');
  }

  return response.json();
}

/**
 * Get serendipity moments
 */
export async function getSerendipityMoments(userId: string): Promise<SerendipityMomentsResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/serendipity-moments/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch serendipity' }));
    throw new Error(error.error || 'Failed to fetch serendipity');
  }

  return response.json();
}

/**
 * Get proactive surprises
 */
export async function getKingdomSurprises(userId: string): Promise<KingdomSurprisesResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/kingdom-surprises/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch surprises' }));
    throw new Error(error.error || 'Failed to fetch surprises');
  }

  return response.json();
}

/**
 * Get personal legend
 */
export async function getPersonalLegend(userId: string): Promise<PersonalLegendResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/personal-legend/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch legend' }));
    throw new Error(error.error || 'Failed to fetch legend');
  }

  return response.json();
}

/**
 * Get contribution leaderboard
 */
export async function getContributionLeaderboard(userId: string): Promise<ContributionLeaderboardResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/contributions/leaderboard/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch leaderboard' }));
    throw new Error(error.error || 'Failed to fetch leaderboard');
  }

  return response.json();
}

/**
 * Pass legacy to a successor
 */
export async function passLegacy(userId: string, data: LegacyPassRequest): Promise<LegacyPassResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/legacy/pass`, buildApiRequestInit({ method: 'POST', body: JSON.stringify(data) }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to pass legacy' }));
    throw new Error(error.error || 'Failed to pass legacy');
  }

  return response.json();
}

/**
 * Get kingdom status
 */
export async function getKingdomStatus(userId: string): Promise<KingdomStatusResponse> {
  const response = await fetch(`${CASSIE_API_BASE}/kingdom-status/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch kingdom status' }));
    throw new Error(error.error || 'Failed to fetch kingdom status');
  }

  return response.json();
}

// ── Unified Living Experience API ─────────────────────────────────────────────

/**
 * Get kingdom home page data - The Single Source of Truth
 * This is the unified experience that answers the 5 questions every visit
 * Integrates ALL systems: Cassie, Kingdom, Quests, Relationships, Journey, Legacy, Memories, Wellbeing, Guilds, Rituals, Discoveries, Community, Governance
 */
export async function getKingdomHome(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/home/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch home' }));
    throw new Error(error.error || 'Failed to fetch home');
  }

  return response.json();
}

/**
 * Get the complete unified living experience
 * This is the single endpoint that provides everything a member needs
 * Integrates ALL systems into one seamless experience
 */
export async function getUnifiedExperience(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/home/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch experience' }));
    throw new Error(error.error || 'Failed to fetch experience');
  }

  return response.json();
}

/**
 * Get kingdom culture and identity
 */
export async function getKingdomCulture(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/culture/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch culture' }));
    throw new Error(error.error || 'Failed to fetch culture');
  }

  return response.json();
}

/**
 * Get legacy report
 */
export async function getLegacyReport(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/legacy-report/${userId}`, buildApiRequestInit({ method: 'GET' }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch legacy report' }));
    throw new Error(error.error || 'Failed to fetch legacy report');
  }

  return response.json();
}

/**
 * Record real-world impact
 */
export async function recordRealWorldImpact(data: {
  user_id: string;
  category: string;
  title: string;
  description: string;
  impact_score?: number;
  related_users?: number[];
  evidence?: Record<string, any>;
}): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/real-world-impact`, buildApiRequestInit({ method: 'POST', body: JSON.stringify(data) }));

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to record impact' }));
    throw new Error(error.error || 'Failed to record impact');
  }

  return response.json();
}

/**
 * Trigger a Cassie moment
 */
export async function getCassieMoment(userId: string, momentType: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/cassie-moment/${userId}/${momentType}`, buildApiRequestInit({ method: 'GET' }));
/**
 * Get the complete unified living experience
 * This is the single endpoint that provides everything a member needs
 * Integrates ALL systems into one seamless experience
 */
export async function getUnifiedExperience(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/home/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch experience' }));
    throw new Error(error.error || 'Failed to fetch experience');
  }

  return response.json();
}

/**
 * Get kingdom culture and identity
 */
export async function getKingdomCulture(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/culture/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch culture' }));
    throw new Error(error.error || 'Failed to fetch culture');
  }

  return response.json();
}

/**
 * Get legacy report
 */
export async function getLegacyReport(userId: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/legacy-report/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch legacy report' }));
    throw new Error(error.error || 'Failed to fetch legacy report');
  }

  return response.json();
}

/**
 * Record real-world impact
 */
export async function recordRealWorldImpact(data: {
  user_id: string;
  category: string;
  title: string;
  description: string;
  impact_score?: number;
  related_users?: number[];
  evidence?: Record<string, any>;
}): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/real-world-impact`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to record impact' }));
    throw new Error(error.error || 'Failed to record impact');
  }

  return response.json();
}

/**
 * Trigger a Cassie moment
 */
export async function getCassieMoment(userId: string, momentType: string): Promise<any> {
  const response = await fetch(`${CASSIE_API_BASE}/cassie-moment/${userId}/${momentType}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to fetch moment' }));
    throw new Error(error.error || 'Failed to fetch moment');
  }

  return response.json();
}