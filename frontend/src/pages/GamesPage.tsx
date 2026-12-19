/**
 * Games & Achievements Page
 * @route /games
 * Hosts interactive mini-games, XP rewards, achievements, and leaderboards.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { Gamepad2, Sparkles, Trophy, Award, Medal, Zap, Brain, Keyboard, Loader2, AlertCircle } from "lucide-react";
import { SnakeGame, SimonSays, DrunkenRunner, CrazyGoat, MischiefGoose, MemeBattle, MemoryMatch, TriviaGame } from "@/games";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("games");
  const [selectedGame, setSelectedGame] = useState<"snake" | "simon" | "runner" | "goat" | "goose" | "meme" | "memory" | "trivia" | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);

  const { data: achievements, isLoading: achievementsLoading, isError: achievementsError } = useQuery({
    queryKey: ["achievements"],
    staleTime: 3_600_000,
    queryFn: async (): Promise<Achievement[]> => {
      const { data, error } = await supabase
        .from("achievements")
        .select("id, name, description, icon, rarity, points, category")
        .order("points", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Achievement[];
    },
  });

  const { data: earnedSet } = useQuery({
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
    queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    setTimeout(() => setLastScore(null), 3000);
  }, [queryClient]);

  const tabIds: Record<Tab, string> = {
    games: "games-tab",
    achievements: "achievements-tab",
    leaderboard: "leaderboard-tab",
  };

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

      {[
        { id: "simon", name: "Simon Says", desc: "Repeat an ever-growing sequence of glowing kingdom colors.", icon: Brain, detail: "Levels · Lives · Speed" },
        { id: "runner", name: "Drunken Runner", desc: "Counter an absurd wobble and reach the finish without tumbling.", icon: Zap, detail: "Keyboard · Touch" },
        { id: "goat", name: "Crazy Goat", desc: "Jump, headbutt props, and build ridiculous destruction combos.", icon: Sparkles, detail: "30 seconds · Combos" },
        { id: "goose", name: "Mischief Goose", desc: "Steal requested objects while sneaking past increasingly alert guards.", icon: Gamepad2, detail: "3 levels · Objectives" },
        { id: "meme", name: "Meme Battle", desc: "Pick the funniest deterministic caption and outscore the kingdom computer.", icon: Trophy, detail: "5 rounds · Timer" },
        { id: "memory", name: "Memory Match", desc: "Flip cards and match all cosmic pairs in as few moves as possible.", icon: Brain, detail: "Moves · Pairs" },
        { id: "trivia", name: "Kingdom Trivia", desc: "Test your knowledge across sanctuary lore, science, and culture.", icon: Sparkles, detail: "Timed · Streaks" },
      ].map(game => {
        const Icon = game.icon;
        return (
        <button
          key={game.id}
          onClick={() => setSelectedGame(game.id as "simon" | "runner" | "goat" | "goose" | "meme" | "memory" | "trivia")}
          className="post-card p-6 text-left hover:border-primary/30 transition-colors group"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-cosmic-gold/10 flex items-center justify-center">
              <Icon size={24} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{game.name}</h3>
              <p className="text-sm text-muted-foreground">{game.detail}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{game.desc}</p>
        </button>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto py-5 md:py-7 space-y-6">
      {lastScore && (
        <div className="fixed top-4 right-4 z-50">
          <div className="bg-primary text-primary-foreground px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 shadow-lg">
            <Trophy size={16} /> +{lastScore} points earned!
          </div>
        </div>
      )}

      <header className="border-b border-border/60 pb-5 space-y-1">
        <p className="text-xs font-medium text-secondary">Arcade & Mastery</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Games & Achievements
        </h1>
        <p className="text-sm text-muted-foreground">
          Play skill games, unlock badges, and climb the sanctuary leaderboard.
        </p>
      </header>

      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-5 w-fit" role="tablist" aria-label="Games sections">
        {(["games", "achievements", "leaderboard"] as const).map(t => (
          <button
            key={t}
            id={tabIds[t]}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`${tabIds[t]}-panel`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => { setTab(t); setSelectedGame(null); }}
            onKeyDown={(event) => {
              const tabs: Tab[] = ["games", "achievements", "leaderboard"];
              const index = tabs.indexOf(t);
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                const next = (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
                setTab(tabs[next]);
                setSelectedGame(null);
                document.getElementById(tabIds[tabs[next]])?.focus();
              }
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
              tab === t ? "bg-card text-foreground " : "text-muted-foreground"
            }`}
          >
            {t === "games" ? "Games" : t === "achievements" ? "Achievements" : "Leaderboard"}
          </button>
        ))}
      </div>

      {tab === "games" && !selectedGame && (
        <div id="games-tab-panel" role="tabpanel" aria-labelledby="games-tab">
          <GameSelector />
        </div>
      )}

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

      {tab === "games" && selectedGame && selectedGame !== "snake" && (
        <div className="post-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold capitalize">
              {{ simon: "Simon Says", runner: "Drunken Runner", goat: "Crazy Goat", goose: "Mischief Goose", meme: "Meme Battle", memory: "Memory Match", trivia: "Kingdom Trivia" }[selectedGame]}
            </h3>
            <button onClick={() => setSelectedGame(null)} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              ← Back to games
            </button>
          </div>
          <ErrorBoundary>
            {selectedGame === "simon" && <SimonSays onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "runner" && <DrunkenRunner onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "goat" && <CrazyGoat onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "goose" && <MischiefGoose onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "meme" && <MemeBattle onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "memory" && <MemoryMatch onScoreUpdate={handleScoreUpdate} />}
            {selectedGame === "trivia" && <TriviaGame onScoreUpdate={handleScoreUpdate} />}
          </ErrorBoundary>
        </div>
      )}

      {tab === "achievements" && (
        <div id="achievements-tab-panel" role="tabpanel" aria-labelledby="achievements-tab">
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
        <div id="leaderboard-tab-panel" role="tabpanel" aria-labelledby="leaderboard-tab">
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
                <button
                  type="button"
                  key={entry.user_id}
                  onClick={() => navigate(`/profile/${entry.user_id}`)}
                  className={`w-full text-left post-card p-3 flex items-center gap-3 hover:border-primary/40 transition-colors ${i === 0 ? "border-yellow-400/30 bg-yellow-400/5" : ""}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i < 3 ? "bg-transparent" : "bg-muted text-muted-foreground"}`}>
                    {i < 3 ? <RankMedal rank={i} /> : i + 1}
                  </div>
                  <AnonymousAvatar username={entry.profiles?.username} avatarUrl={entry.profiles?.avatar_url} size={32} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{entry.profiles?.display_name || entry.profiles?.username}</p>
                    <p className="text-xs text-muted-foreground">@{entry.profiles?.username}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{entry.points}</p>
                    <p className="text-xs text-muted-foreground">pts</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}