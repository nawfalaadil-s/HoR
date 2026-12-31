// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";

export interface ArcadeGameInfo {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: "easy" | "medium" | "hard" | string;
  description: string;
  max_score: number;
  min_duration_seconds: number;
  max_xp_per_session: number;
  personal_best: number;
}

export interface ArcadeSession {
  session_id: string;
  nonce: string;
  game_slug: string;
  started_at: string;
  expires_at: string;
  max_score: number;
}

export interface ArcadeScoreReceipt {
  score_id: string;
  game_slug: string;
  score: number;
  personal_best: number;
  duration_seconds: number;
  created_at: string;
}

export interface LeaderboardUser {
  id: number;
  supabase_user_id?: string | null;
  public_id: string;
  username: string;
  display_name: string;
  avatar_url?: string | null;
  avatar_style?: string;
  avatar_seed?: string | null;
  legacy_title?: string;
  is_online?: boolean;
}

export interface ArcadeLeaderboardEntry {
  rank: number;
  user: LeaderboardUser;
  score: number;
  rounds_played: number;
  last_played_at: string | null;
}

export interface ArcadeLeaderboardResponse {
  game_slug: string;
  scope: "global" | "guild" | "friends";
  period: "daily" | "weekly" | "all";
  total: number;
  limit: number;
  offset: number;
  entries: ArcadeLeaderboardEntry[];
  current_user_rank: {
    rank: number;
    score: number;
    rounds_played: number;
  } | null;
}

export async function listArcadeGames(): Promise<ArcadeGameInfo[]> {
  const res = await apiRequest<{ games: ArcadeGameInfo[] }>("/games");
  return res.games ?? [];
}

export async function startArcadeSession(gameSlug: string): Promise<ArcadeSession> {
  return apiRequest<ArcadeSession>(`/games/${encodeURIComponent(gameSlug)}/sessions`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function submitArcadeScore(
  gameSlug: string,
  payload: {
    session_id: string;
    nonce: string;
    score: number;
    duration_seconds: number;
    metadata?: Record<string, unknown>;
  },
): Promise<ArcadeScoreReceipt> {
  return apiRequest<ArcadeScoreReceipt>(`/games/${encodeURIComponent(gameSlug)}/scores`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchArcadeLeaderboard(params: {
  game_slug?: string;
  scope?: "global" | "guild" | "friends";
  period?: "daily" | "weekly" | "all";
  limit?: number;
  offset?: number;
}): Promise<ArcadeLeaderboardResponse> {
  const sp = new URLSearchParams();
  if (params.game_slug) sp.set("game_slug", params.game_slug);
  if (params.scope) sp.set("scope", params.scope);
  if (params.period) sp.set("period", params.period);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (params.offset !== undefined) sp.set("offset", String(params.offset));
  return apiRequest<ArcadeLeaderboardResponse>(`/games/leaderboards?${sp.toString()}`);
}
