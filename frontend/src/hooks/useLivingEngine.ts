/**
 * Living Experience Engine Hooks
 * React hooks for quests, dashboard, and kingdom evolution
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  generateQuest,
  getUserQuests,
  updateQuestProgress,
  completeQuest,
  getLivingDashboard,
  evolveKingdom,
  getEvolutionStatus,
  getQuestStatusColor,
  getDifficultyColor,
  getPriorityColor,
  formatDate,
  getTimeRemaining,
  getKingdomStories,
  getKingdomNPCs,
  getLivingPlaces,
  getKingdomHistory,
  getCassieConnections,
  getSerendipityMoments,
  getKingdomSurprises,
  getPersonalLegend,
  getContributionLeaderboard,
  getKingdomStatus,
  getUnifiedExperience,
  getKingdomHome,
  getKingdomCulture,
  getLegacyReport,
  recordRealWorldImpact,
  getCassieMoment,
} from '@/services/livingEngine';
import type { UserQuest, LivingDashboard, QuestStatus } from '@/types/living-engine';

// ── Quest Hooks ───────────────────────────────────────────────────────────────

/**
 * Hook to generate a new personalized quest
 */
export function useGenerateQuest() {
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return generateQuest(user.id.toString());
    },
  });
}

/**
 * Hook to fetch user's quests
 */
export function useUserQuests(status?: QuestStatus) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['quests', user?.id, status],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getUserQuests(user.id.toString(), status);
    },
    enabled: !!user?.id,
  });
}

/**
 * Hook to update quest progress
 */
export function useUpdateQuestProgress() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ questId, data }: { questId: string; data: { status?: string; objectives_progress?: Record<string, any> } }) =>
      updateQuestProgress(questId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quests'] });
    },
  });
}

/**
 * Hook to complete a quest
 */
export function useCompleteQuest() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ questId, data }: { questId: string; data?: { reflection?: string; rating?: number } }) =>
      completeQuest(questId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quests'] });
      queryClient.invalidateQueries({ queryKey: ['living-dashboard'] });
    },
  });
}

// ── Dashboard Hooks ───────────────────────────────────────────────────────────

/**
 * Hook to fetch the living experience dashboard
 */
export function useLivingDashboard() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['living-dashboard', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getLivingDashboard(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// ── Evolution Hooks ───────────────────────────────────────────────────────────

/**
 * Hook to trigger kingdom evolution
 */
export function useEvolveKingdom() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => evolveKingdom(),
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['kingdom'] });
      queryClient.invalidateQueries({ queryKey: ['living-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['quests'] });
    },
  });
}

/**
 * Hook to fetch evolution system status
 */
export function useEvolutionStatus() {
  return useQuery({
    queryKey: ['evolution-status'],
    queryFn: () => getEvolutionStatus(),
    staleTime: 60 * 1000, // 1 minute
  });
}

// ── Helper Hooks ──────────────────────────────────────────────────────────────

/**
 * Hook to get quest status color
 */
export function useQuestStatusColor(status: QuestStatus) {
  return getQuestStatusColor(status);
}

/**
 * Hook to get difficulty color
 */
export function useDifficultyColor(difficulty: string) {
  return getDifficultyColor(difficulty);
}

/**
 * Hook to get priority color
 */
export function usePriorityColor(priority: string) {
  return getPriorityColor(priority);
}

/**
 * Hook to format date
 */
export function useFormattedDate(dateString: string | null) {
  return formatDate(dateString);
}

/**
 * Hook to get time remaining
 */
export function useTimeRemaining(expiresAt: string | null) {
  return getTimeRemaining(expiresAt);
}

// ── Selectors ─────────────────────────────────────────────────────────────────

/**
 * Get active quests from dashboard
 */
export function useActiveQuests(dashboard: LivingDashboard | undefined): UserQuest[] {
  // This would need to be implemented based on the actual dashboard structure
  // For now, return empty array
  return [];
}

/**
 * Get quest completion rate
 */
export function useQuestCompletionRate(quests: UserQuest[] | undefined): number {
  if (!quests || quests.length === 0) return 0;
  
  const completed = quests.filter(q => q.status === 'completed').length;
  return Math.round((completed / quests.length) * 100);
}

/**
 * Get recommended actions from dashboard
 */
export function useRecommendations(dashboard: LivingDashboard | undefined) {
  return dashboard?.recommendations || [];
}

/**
 * Get daily purpose from dashboard
 */
export function useDailyPurpose(dashboard: LivingDashboard | undefined) {
  return dashboard?.daily_purpose;
}

/**
 * Get relationship updates from dashboard
 */
export function useRelationshipUpdates(dashboard: LivingDashboard | undefined) {
  return dashboard?.relationship_updates;
}

/**
 * Get kingdom changes from dashboard
 */
export function useKingdomChanges(dashboard: LivingDashboard | undefined) {
  return dashboard?.kingdom_changes;
}

/**
 * Get user summary from dashboard
 */
export function useUserSummary(dashboard: LivingDashboard | undefined) {
  return dashboard?.summary;
}

/**
 * Get Cassie memories from dashboard
 */
export function useCassieMemories(dashboard: LivingDashboard | undefined) {
  return dashboard?.cassie_memories || [];
}

// ── Living Kingdom Engine Hooks ────────────────────────────────────────────────

/**
 * Hook to fetch kingdom stories
 */
export function useKingdomStories() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-stories', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomStories(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to fetch kingdom NPCs
 */
export function useKingdomNPCs() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-npcs', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomNPCs(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
}

/**
 * Hook to fetch living places
 */
export function useLivingPlaces() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['living-places', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getLivingPlaces(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
}

/**
 * Hook to fetch kingdom history
 */
export function useKingdomHistory() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-history', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomHistory(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Hook to fetch Cassie's connections
 */
export function useCassieConnections() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['cassie-connections', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getCassieConnections(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to fetch serendipity moments
 */
export function useSerendipityMoments() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['serendipity-moments', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getSerendipityMoments(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch kingdom surprises
 */
export function useKingdomSurprises() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-surprises', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomSurprises(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch personal legend
 */
export function usePersonalLegend() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['personal-legend', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getPersonalLegend(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
}

/**
 * Hook to fetch contribution leaderboard
 */
export function useContributionLeaderboard() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['contribution-leaderboard', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getContributionLeaderboard(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Hook to fetch kingdom status
 */
export function useKingdomStatus() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-status', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomStatus(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}

// ── Unified Living Experience Hooks ───────────────────────────────────────────

/**
 * Hook to fetch the complete unified living experience
 * This is the single source of truth for the kingdom home page
 */
export function useUnifiedExperience() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['unified-experience', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getUnifiedExperience(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Hook to fetch kingdom home page data
 */
export function useKingdomHome() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-home', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomHome(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Hook to fetch kingdom culture and identity
 */
export function useKingdomCulture() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['kingdom-culture', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getKingdomCulture(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Hook to fetch legacy report
 */
export function useLegacyReport() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['legacy-report', user?.id],
    queryFn: () => {
      if (!user?.id) throw new Error('User not authenticated');
      return getLegacyReport(user.id.toString());
    },
    enabled: !!user?.id,
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
}

/**
 * Hook to record real-world impact
 */
export function useRecordRealWorldImpact() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: {
      user_id: string;
      category: string;
      title: string;
      description: string;
      impact_score?: number;
      related_users?: number[];
      evidence?: Record<string, any>;
    }) => recordRealWorldImpact(data),
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['unified-experience'] });
      queryClient.invalidateQueries({ queryKey: ['kingdom-home'] });
      queryClient.invalidateQueries({ queryKey: ['legacy-report'] });
    },
  });
}

/**
 * Hook to trigger a Cassie moment
 */
export function useCassieMoment() {
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: (momentType: string) => {
      if (!user?.id) throw new Error('User not authenticated');
      return getCassieMoment(user.id.toString(), momentType);
    },
  });
}
