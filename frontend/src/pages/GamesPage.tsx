import { useState, useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { triggerAchievementHaptic } from "@/services/haptics";
import { Gamepad2, Sparkles, Trophy, Award, Medal, Zap, Brain, Keyboard, Timer, Loader2, AlertCircle } from "lucide-react";
import { SnakeGame, MemoryMatch, TriviaGame } from "@/games";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { Achievement, LeaderboardEntry } from "@/types";

const RARITY_STYLE: Record<Achievement["rarity"], string> = {
  common:    "text-muted-foreground bg-muted",
  rare:      "text-cosmic-text/70 bg-muted",
  epic:      "text-cosmic-terracotta bg-cosmic-terracotta/10",
  legendary: "text-cosmic-gold bg-cosmic-gold/10",
};

const MEDALS = [Trophy, Award, Medal] as const;

function RankMedal({ rank }: { rank: number }) {
  const Icon = MEDALS[rank] ?? Trophy;
  return <Icon size={16} className="text-cosmic-gold" aria-hidden="true" />;
}

type Tab = "games" | "achievements" | "leaderboard";

export default function GamesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { setHideBottomNav } = useMobileChrome();
  const [tab, setTab] = useState<Tab>("games");
  const [selectedGame, setSelectedGame] = useState<"snake" | "memory" | "trivia" | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);

  // Hide mobile bottom navigation during full-screen game play
  useEffect(() => {
    setHideBottomNav(selectedGame !== null);
    return () => setHideBottomNav(false);
  }, [selectedGame, setHideBottomNav]);

  // Allow hardware back button on Android to return from active game to game selector
  useEffect(() => {
    if (!selectedGame) return;
    const onNativeBack = (e: Event) => {
      e.preventDefault();
      setSelectedGame(null);
    };
    window.addEventListener("hor:android-back", onNativeBack);
    return () => window.removeEventListener("hor:android-back", onNativeBack);
  }, [selectedGame]);

  const { data: achievements, isLoading: achievementsLoading, isError: achievementsError } = useQuery({
    queryKey: ["achievements"],
    staleTime: 3_600_000,
    queryFn: async (): Promise<Achievement[]> => {
      const { data, error } = await supabase.from("achievements").select("*").order("points", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Achievement[];
    },
  });

  const { data: earnedSet, isLoading: earnedLoading } = useQuery({
    queryKey: ["user-achievements", user?.id],
    staleTime: 120_000,
    queryFn: async (): Promise<Set<string>> => {
      if (!user?.id) return new Set();
      const { data, error } = await supabase
        .from("user_achievements").select("achievement_id").eq("user_id", user.id);
      if (error) throw error;
      return new Set((data ?? []).map(d => d.achievement_id as string));
    },
    enabled: !!user,
  });

  const { data: leaderboard, isLoading: leaderboardLoading, isError: leaderboardError } = useQuery({
    queryKey: ["leaderboard"],
    staleTime: 120_000,
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const { data, error } = await supabase
        .from("leaderboard_entries")
        .select("*, profiles(username, display_name, avatar_url)")
        .order("points", { ascending: false }).limit(20);
      if (error) throw error;
      return (data ?? []) as LeaderboardEntry[];
    },
  });

  const handleScoreUpdate = useCallback((points: number) => {
    setLastScore(points);
    void triggerAchievementHaptic();
    queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    setTimeout(() => setLastScore(null), 3000);
  }, [queryClient]);

  const GameSelector = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <button
        onClick={() => setSelectedGame("snake")}
        className="post-card p-6 text-left hover:border-primary/30 transition-colors group"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-xl bg-cosmic-gold/10 flex items-center justify-center">
            <Zap size={24} className="text-cosmic-gold" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Snake</h3>
            <p className="text-sm text-muted-foreground">Classic arcade</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Eat food, grow your snake, and beat your high score. Avoid walls and yourself!
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Keyboard size={12} aria-hidden="true" /> Arrow keys / WASD</span>
          <span>·</span>
          <span>Swipe on mobile</span>
        </div>
      </button>

      <button
        onClick={() => setSelectedGame("memory")}
        className="post-card p-6 text-left hover:border-primary/30 transition-colors group"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta/20 flex items-center justify-center">
            <Sparkles size={24} className="text-cosmic-terracotta" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Memory Match</h3>
            <p className="text-sm text-muted-foreground">Find the pairs</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Flip cards and match pairs of emojis. The fewer moves you need, the more points you earn!
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <span>8 pairs to match</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1"><Timer size={12} aria-hidden="true" /> Timer-based scoring</span>
        </div>
      </button>

      <button
        onClick={() => setSelectedGame("trivia")}
        className="post-card p-6 text-left hover:border-primary/30 transition-colors group sm:col-span-2"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-xl bg-cosmic-gold/10 flex items-center justify-center">
            <Brain size={24} className="text-cosmic-gold" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Trivia</h3>
            <p className="text-sm text-muted-foreground">Test your knowledge</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Answer questions across science, geography, tech, and House of Ravana lore. Speed bonuses for quick answers!
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <span>5 random questions</span>
          <span>·</span>
          <span>Speed bonus: up to +5 pts for instant answers, less for slower ones</span>
        </div>
      </button>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {lastScore && (
        <div className="fixed top-16 right-4 z-50 safe-area-pt">
          <div className="bg-primary text-black px-4 py-2 rounded-xl font-bold flex items-center gap-2">
            <Trophy size={16} /> +{lastScore} points earned!
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        <Gamepad2 size={22} className="text-primary" />
        <h1 className="text-xl font-bold">Games & Achievements</h1>
      </div>

      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-5 w-full sm:w-fit overflow-x-auto no-scrollbar">
        {(["games", "achievements", "leaderboard"] as const).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setSelectedGame(null); }}
            className={`min-h-[40px] flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize whitespace-nowrap touch-manipulation ${
              tab === t ? "bg-card text-foreground " : "text-muted-foreground"
            }`}
          >
            {t === "games" ? "Games" : t === "achievements" ? "Achievements" : "Leaderboard"}
          </button>
        ))}
      </div>

      {tab === "games" && !selectedGame && <GameSelector />}

      {tab === "games" && selectedGame === "snake" && (
        <div className="post-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold"> Snake</h3>
            <button
              onClick={() => setSelectedGame(null)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to games
            </button>
          </div>
          <ErrorBoundary>
            <SnakeGame onScoreUpdate={handleScoreUpdate} />
          </ErrorBoundary>
        </div>
      )}

      {tab === "games" && selectedGame === "memory" && (
        <div className="post-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold"> Memory Match</h3>
            <button
              onClick={() => setSelectedGame(null)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to games
            </button>
          </div>
          <ErrorBoundary>
            <MemoryMatch onScoreUpdate={handleScoreUpdate} />
          </ErrorBoundary>
        </div>
      )}

      {tab === "games" && selectedGame === "trivia" && (
        <div className="post-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold"> Trivia</h3>
            <button
              onClick={() => setSelectedGame(null)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to games
            </button>
          </div>
          <ErrorBoundary>
            <TriviaGame onScoreUpdate={handleScoreUpdate} />
          </ErrorBoundary>
        </div>
      )}

      {tab === "achievements" && (
        <div>
          {achievementsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-primary" />
            </div>
          ) : achievementsError ? (
            <div className="text-center py-8">
              <AlertCircle size={40} className="mx-auto text-red-400 mb-3" />
              <p className="text-sm text-muted-foreground">Failed to load achievements.</p>
            </div>
          ) : !achievements || achievements.length === 0 ? (
            <div className="text-center py-8">
              <Trophy size={40} className="mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No achievements available yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
              {achievements.map(a => (
                <div key={a.id} className={`post-card p-4 flex items-center gap-3 transition-colors ${earnedSet?.has(a.id) ? "border-primary/30" : "opacity-50"}`}>
                  <div className={`text-2xl w-10 h-10 rounded-xl flex items-center justify-center ${RARITY_STYLE[a.rarity]}`}>
                    {a.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{a.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{a.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-bold capitalize ${RARITY_STYLE[a.rarity].split(" ")[0]}`}>{a.rarity}</p>
                    <p className="text-xs text-muted-foreground">{a.points}pts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "leaderboard" && (
        <div>
          {leaderboardLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-primary" />
            </div>
          ) : leaderboardError ? (
            <div className="text-center py-8">
              <AlertCircle size={40} className="mx-auto text-red-400 mb-3" />
              <p className="text-sm text-muted-foreground">Failed to load leaderboard.</p>
            </div>
          ) : !leaderboard || leaderboard.length === 0 ? (
            <div className="text-center py-8">
              <Trophy size={40} className="mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No leaderboard entries yet. Play a game to get on the board!</p>
            </div>
          ) : (
            <div className="space-y-2 stagger">
              {leaderboard.map((entry, i) => (
                <div key={entry.user_id} className={`post-card p-3 flex items-center gap-3 ${i === 0 ? "border-yellow-400/30 bg-yellow-400/5" : ""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i < 3 ? "bg-transparent" : "bg-muted text-muted-foreground"}`}>
                    {i < 3 ? <RankMedal rank={i} /> : i + 1}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/20 overflow-hidden shrink-0">
                    {entry.profiles?.avatar_url
                      ? <img src={entry.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
                      : <div className="w-full h-full flex items-center justify-center text-primary text-xs font-bold">{entry.profiles?.username?.[0]?.toUpperCase()}</div>}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{entry.profiles?.display_name || entry.profiles?.username}</p>
                    <p className="text-xs text-muted-foreground">@{entry.profiles?.username}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{entry.points}</p>
                    <p className="text-xs text-muted-foreground">pts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}