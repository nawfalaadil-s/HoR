// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";

export interface LegacyTier {
  id: string;
  title: string;
  min_points: number;
  badge: string;
}

export interface LegacyOverviewResponse {
  identity: {
    public_id: string;
    username: string;
    legacy_title: string;
    avatar_style: string;
    avatar_seed: string;
    avatar_config: Record<string, unknown>;
  };
  progression: {
    legacy_points: number;
    current_tier: LegacyTier;
    next_tier: LegacyTier | null;
    progress_percent: number;
    points_to_next: number;
    all_tiers: LegacyTier[];
  };
  metrics: {
    milestones_count: number;
    legacy_projects_count: number;
    wisdom_teachings_count: number;
    contributions_count: number;
    contribution_points: number;
    reflections_count: number;
    quests_completed: number;
    guilds_joined: number;
    discoveries_count: number;
    memories_count: number;
    legacy_books_count: number;
    rituals_attended: number;
  };
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
    category: string;
  }>;
  milestones: Array<{
    id: string;
    title: string;
    description: string;
    type: string;
    achieved_at: string | null;
  }>;
  collections: Array<{
    id: string;
    title: string;
    description: string;
    book_type: string;
    updated_at: string | null;
  }>;
  timeline: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    occurred_at: string | null;
  }>;
}

export function fetchPersonalLegacyOverview(): Promise<LegacyOverviewResponse> {
  return apiRequest<LegacyOverviewResponse>("/legacy/overview");
}
