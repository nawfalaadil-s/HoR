/**
 * Arcade Hub
 * @route /games
 * Features 8 playable games with server-issued session nonces, personal bests,
 * a live Leaderboard Drawer (Global/Guild/Friends × Daily/Weekly/All-Time),
 * and Achievements tracking.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Award,
  Bomb,
  Brain,
  Blocks,
  Gamepad2,
  Grid,
  Loader2,
  Medal,
  PanelRightOpen,
  Sparkles,
  Trophy,
  Type,
  X,
  Zap,
} from "lucide-react";
import type { GameProps, GameScorePayload } from "@/games/types";

const MemoryMatch = lazy(() => import("@/games/MemoryMatch"));
const SnakeGame = lazy(() => import("@/games/SnakeGame"));
const TriviaGame = lazy(() => import("@/games/TriviaGame"));
const BrickBreaker = lazy(() => import("@/games/BrickBreaker"));
const TetrisStack = lazy(() => import("@/games/TetrisStack"));
const ReactionReflex = lazy(() => import("@/games/ReactionReflex"));
const WordForge = lazy(() => import("@/games/WordForge"));
const MinesweeperGrid = lazy(() => import("@/games/MinesweeperGrid"));
import {
  fetchArcadeLeaderboard,
  listArcadeGames,
  startArcadeSession,
  submitArcadeScore,
  type ArcadeSession,
} from "@/services/gamesApi";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { Achievement, LeaderboardEntry } from "@/types";

type GameSlug =
  | "memory-match"
  | "snake"
  | "trivia"
  | "brick-breaker"
  | "tetris-stack"
  | "reaction-reflex"
  | "word-forge"
  | "minesweeper-grid";

interface GameCatalogMeta {
  slug: GameSlug;
  title: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  Component: ComponentType<GameProps>;
}

const ARCADE_CATALOG: GameCatalogMeta[] = [
  {
    slug: "memory-match",
    title: "Memory Match",
    category: "Puzzle",
    difficulty: "easy",
    description: "Match paired sanctuary emblems in minimal moves.",
    icon: Sparkles,
    Component: MemoryMatch,
  },
  {
    slug: "snake",
    title: "Snake",
    category: "Arcade",
    difficulty: "easy",
    description: "Navigate the grid, grow your ember chain, avoid obstacles.",
    icon: Zap,
    Component: SnakeGame,
  },
  {
    slug: "trivia",
    title: "Trivia",
    category: "Knowledge",
    difficulty: "easy",
    description: "Rapid 5-question rounds across science, tech, and culture.",
    icon: Brain,
    Component: TriviaGame,
  },
  {
    slug: "brick-breaker",
    title: "Brick Breaker",
    category: "Arcade",
    difficulty: "medium",
    description: "Deflect orbs across layered bricks with paddle physics.",
    icon: Grid,
    Component: BrickBreaker,
  },
  {
    slug: "tetris-stack",
    title: "Tetris Stack",
    category: "Puzzle",
    difficulty: "hard",
    description: "Rotate & hard-drop falling blocks to clear citadel lines.",
    icon: Blocks,
    Component: TetrisStack,
  },
  {
    slug: "reaction-reflex",
    title: "Reaction Reflex",
    category: "Reflex",
    difficulty: "easy",
    description: "Strike on gold signal across 5 millisecond-timed rounds.",
    icon: Zap,
    Component: ReactionReflex,
  },
  {
    slug: "word-forge",
    title: "Word Forge",
    category: "Word",
    difficulty: "medium",
    description: "Unscramble sanctuary words before the 45-second timer expires.",
    icon: Type,
    Component: WordForge,
  },
  {
    slug: "minesweeper-grid",
    title: "Minesweeper Grid",
    category: "Strategy",
    difficulty: "hard",
    description: "Clear hidden hazards on an 8×8 grid with flag marking.",
    icon: Bomb,
    Component: MinesweeperGrid,
  },
];

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  medium: "bg-cosmic-gold/15 text-cosmic-gold border-cosmic-gold/30",
  hard: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const RARITY_STYLE: Record<Achievement["rarity"], string> = {
  common: "text-muted-foreground bg-muted",
  rare: "text-cosmic-text/70 bg-muted",
  epic: "text-cosmic-terracotta bg-cosmic-terracotta/10",
  legendary: "text-cosmic-gold bg-cosmic-gold/10",
};

export default function GamesHub() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<"games" | "achievements" | "leaderboard">("games");
  const [activeSlug, setActiveSlug] = useState<GameSlug | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scope, setScope] = useState<"global" | "guild" | "friends">("global");
  const [period, setPeriod] = useState<"daily" | "weekly" | "all">("all");
  const [lbGameFilter, setLbGameFilter] = useState<string>("all");
  const [lastReceipt, setLastReceipt] = useState<string | null>(null);

  const activeSessionRef = useRef<ArcadeSession | null>(null);

  const { data: backendGames = [] } = useQuery({
    queryKey: ["arcade-games", user?.id],
    queryFn: listArcadeGames,
    enabled: !!user,
    retry: false,
  });

  const personalBestMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of backendGames) m.set(g.slug, g.personal_best ?? 0);
    return m;
  }, [backendGames]);

  const { data: arcadeLb, isLoading: lbLoading } = useQuery({
    queryKey: ["arcade-leaderboard", lbGameFilter, scope, period, user?.id],
    queryFn: () => fetchArcadeLeaderboard({ game_slug: lbGameFilter, scope, period, limit: 25 }),
    enabled: !!user && (drawerOpen || tab === "leaderboard"),
    retry: false,
  });

  // Fallback / E2E compatibility leaderboard + achievements from Supabase
  const { data: legacyLeaderboard = [] } = useQuery({
    queryKey: ["leaderboard"],
    staleTime: 120_000,
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const { data, error } = await supabase
        .from("leaderboard_entries")
        .select("*, profiles(username, display_name, avatar_url)")
        .order("points", { ascending: false })
        .limit(20);
      if (error) return [];
      return (data ?? []) as LeaderboardEntry[];
    },
  });

  const { data: achievements = [], isLoading: achievementsLoading } = useQuery({
    queryKey: ["achievements"],
    staleTime: 3_600_000,
    queryFn: async (): Promise<Achievement[]> => {
      const { data, error } = await supabase
        .from("achievements")
        .select("id, name, description, icon, rarity, points, category")
        .order("points", { ascending: false });
      if (error) return [];
      return (data ?? []) as Achievement[];
    },
  });

  const { data: earnedSet } = useQuery({
    queryKey: ["user-achievements", user?.id],
    queryFn: async (): Promise<Set<string>> => {
      if (!user?.id) return new Set();
      const { data, error } = await supabase
        .from("user_achievements")
        .select("achievement_id")
        .eq("user_id", user.id);
      if (error) return new Set();
      return new Set((data ?? []).map((d) => d.achievement_id as string));
    },
    enabled: !!user,
  });

  // Live leaderboard updates via Supabase Realtime broadcast
  useEffect(() => {
    if (!userId || typeof supabase.channel !== "function") return;
    const ch = supabase
      .channel("arcade:leaderboards")
      .on("broadcast", { event: "new_score" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["arcade-leaderboard"] });
        void queryClient.invalidateQueries({ queryKey: ["arcade-games"] });
      })
      .subscribe();
    return () => {
      if (typeof supabase.removeChannel === "function") {
        void supabase.removeChannel(ch);
      }
    };
  }, [userId, queryClient]);

  const handleStartSession = useCallback(async (slug: GameSlug) => {
    if (!userId) return;
    try {
      activeSessionRef.current = await startArcadeSession(slug);
    } catch {
      activeSessionRef.current = null;
    }
  }, [userId]);

  const handleScoreSubmit = useCallback(
    async (slug: GameSlug, payload: GameScorePayload) => {
      if (!userId) return;
      try {
        const sess = activeSessionRef.current;
        if (!sess || sess.game_slug !== slug) return;
        activeSessionRef.current = null;
        const receipt = await submitArcadeScore(slug, {
          session_id: sess.session_id,
          nonce: sess.nonce,
          score: Math.max(0, Math.round(payload.score)),
          duration_seconds: Math.max(1, Math.round(payload.durationSeconds)),
          metadata: payload.metadata ?? {},
        });
        setLastReceipt(`Recorded ${receipt.score} pts on ${slug} (Personal Best: ${receipt.personal_best})`);
        toast.success(`Score saved: ${receipt.score} pts`);
        void queryClient.invalidateQueries({ queryKey: ["arcade-games"] });
        void queryClient.invalidateQueries({ queryKey: ["arcade-leaderboard"] });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Could not record score";
        toast.error(msg);
      }
    },
    [userId, queryClient],
  );

  const activeMeta = ARCADE_CATALOG.find((g) => g.slug === activeSlug) ?? null;

  const renderLeaderboardBody = () => {
    const entries = arcadeLb?.entries ?? [];
    const showLegacyFallback = entries.length === 0 && legacyLeaderboard.length > 0 && lbGameFilter === "all" && scope === "global";

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter leaderboard by game"
            value={lbGameFilter}
            onChange={(e) => setLbGameFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs"
          >
            <option value="all">All Games</option>
            {ARCADE_CATALOG.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.title}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs">
            {(["global", "guild", "friends"] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScope(sc)}
                className={`px-2.5 py-1 rounded-md capitalize ${scope === sc ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground"}`}
              >
                {sc}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs">
            {(["daily", "weekly", "all"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1 rounded-md capitalize ${period === p ? "bg-cosmic-gold text-[#160d18] font-semibold" : "text-muted-foreground"}`}
              >
                {p === "all" ? "All-Time" : p}
              </button>
            ))}
          </div>
        </div>

        {arcadeLb?.current_user_rank && (
          <div className="p-3 rounded-xl border border-cosmic-gold/30 bg-cosmic-gold/10 flex items-center justify-between text-xs">
            <span className="font-semibold text-cosmic-gold">Your Rank: #{arcadeLb.current_user_rank.rank}</span>
            <span className="text-foreground font-bold">{arcadeLb.current_user_rank.score.toLocaleString()} pts</span>
          </div>
        )}

        {lbLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-primary" size={22} />
          </div>
        ) : entries.length > 0 ? (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={`${entry.user.id}-${entry.rank}`}
                className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card"
              >
                <span className="w-7 text-center font-orbitron text-xs font-bold text-cosmic-gold">
                  #{entry.rank}
                </span>
                <AnonymousAvatar username={entry.user.username} avatarUrl={entry.user.avatar_url} size={34} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{entry.user.display_name || entry.user.username}</p>
                  <p className="text-[11px] text-muted-foreground">@{entry.user.username} · {entry.rounds_played} runs</p>
                </div>
                <span className="font-orbitron text-sm font-bold text-primary">
                  {entry.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : showLegacyFallback ? (
          <div className="space-y-2">
            {legacyLeaderboard.map((entry, idx) => (
              <div
                key={entry.user_id || idx}
                className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card"
              >
                <span className="w-7 text-center font-orbitron text-xs font-bold text-cosmic-gold">#{idx + 1}</span>
                <AnonymousAvatar
                  username={entry.profiles?.username}
                  avatarUrl={entry.profiles?.avatar_url}
                  size={34}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {entry.profiles?.display_name || entry.profiles?.username || "Traveler"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Level {entry.level}</p>
                </div>
                <span className="font-orbitron text-sm font-bold text-primary">{entry.points}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground py-8">No scores recorded for this filter yet.</p>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-orbitron text-2xl font-bold flex items-center gap-2">
            <Gamepad2 className="text-cosmic-gold" size={24} /> Arcade Hub
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            8 playable games · server-verified scores · live Global, Guild &amp; Friends leaderboards
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="px-4 py-2 rounded-xl border border-cosmic-gold/40 bg-cosmic-gold/10 text-cosmic-gold text-xs font-semibold inline-flex items-center gap-2 hover:bg-cosmic-gold/20"
        >
          <PanelRightOpen size={15} /> Leaderboard Drawer
        </button>
      </div>

      {lastReceipt && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200 flex items-center justify-between">
          <span>{lastReceipt}</span>
          <button type="button" onClick={() => setLastReceipt(null)} aria-label="Dismiss receipt">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex gap-2 border-b border-border/60 pb-2" role="tablist">
        {(
          [
            { id: "games", label: "Games" },
            { id: "achievements", label: "Achievements" },
            { id: "leaderboard", label: "Leaderboard" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "games" && (
        <>
          {activeMeta ? (
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <div className="flex items-center gap-2.5">
                  <activeMeta.icon size={20} className="text-cosmic-gold" />
                  <div>
                    <h2 className="font-orbitron font-bold text-base">{activeMeta.title}</h2>
                    <p className="text-[11px] text-muted-foreground">
                      {activeMeta.category} · Best: {(personalBestMap.get(activeMeta.slug) ?? 0).toLocaleString()} pts
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSlug(null)}
                  className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1"
                >
                  <X size={14} /> All Games
                </button>
              </div>
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 size={22} className="animate-spin text-cosmic-gold" />
                      <span>Loading {activeMeta.title}...</span>
                    </div>
                  }
                >
                  <activeMeta.Component
                    onStartSession={() => handleStartSession(activeMeta.slug)}
                    onScoreSubmit={(payload) => handleScoreSubmit(activeMeta.slug, payload)}
                    onScoreUpdate={() => {
                      void queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
                    }}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ARCADE_CATALOG.map((g) => {
                const Icon = g.icon;
                const best = personalBestMap.get(g.slug) ?? 0;
                return (
                  <button
                    key={g.slug}
                    type="button"
                    onClick={() => setActiveSlug(g.slug)}
                    className="p-5 rounded-2xl border border-border bg-card hover:border-cosmic-gold/50 transition-all text-left flex flex-col justify-between gap-4 group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                          <Icon size={20} />
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                            DIFFICULTY_BADGE[g.difficulty]
                          }`}
                        >
                          {g.difficulty}
                        </span>
                      </div>
                      <h3 className="font-orbitron font-bold text-sm text-foreground group-hover:text-cosmic-gold transition-colors">
                        {g.title}
                      </h3>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{g.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
                      <span className="text-muted-foreground">{g.category}</span>
                      <span className="font-semibold text-cosmic-gold">Best: {best.toLocaleString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "achievements" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {achievementsLoading ? (
            <Loader2 className="animate-spin text-primary" />
          ) : achievements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No achievements available yet.</p>
          ) : (
            achievements.map((a) => {
              const unlocked = earnedSet?.has(a.id);
              return (
                <div
                  key={a.id}
                  className={`p-4 rounded-xl border ${unlocked ? "border-cosmic-gold/50 bg-cosmic-gold/5" : "border-border bg-card"} flex items-center gap-3`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${RARITY_STYLE[a.rarity]}`}>
                    {unlocked ? <Trophy size={18} /> : <Award size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  </div>
                  <span className="text-xs font-bold text-cosmic-gold">+{a.points}</span>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "leaderboard" && (
        <div className="p-5 rounded-2xl border border-border bg-card">{renderLeaderboardBody()}</div>
      )}

      {!user && (
        <div className="p-4 rounded-xl border border-border bg-card text-center text-xs text-muted-foreground">
          <button type="button" onClick={() => navigate("/login")} className="underline text-primary">
            Sign in
          </button>{" "}
          to save verified scores.
        </div>
      )}

      {/* Slide-over Leaderboard Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" role="dialog" aria-label="Leaderboard Drawer">
          <div className="w-full max-w-md h-full bg-background border-l border-border p-5 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Medal className="text-cosmic-gold" size={20} />
                <h2 className="font-orbitron font-bold text-base">Live Leaderboards</h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-muted"
                aria-label="Close leaderboard drawer"
              >
                <X size={18} />
              </button>
            </div>
            {renderLeaderboardBody()}
          </div>
        </div>
      )}
    </div>
  );
}
