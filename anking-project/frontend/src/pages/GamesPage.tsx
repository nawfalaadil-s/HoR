import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Gamepad2 } from "lucide-react";
import type { Achievement, LeaderboardEntry } from "@/types";

const RARITY_STYLE: Record<Achievement["rarity"], string> = {
  common:    "text-gray-400 bg-gray-400/10",
  rare:      "text-sky-400 bg-sky-400/10",
  epic:      "text-purple-400 bg-purple-400/10",
  legendary: "text-yellow-400 bg-yellow-400/10",
};

const MEDALS = ["🥇", "🥈", "🥉"] as const;

export default function GamesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"achievements" | "leaderboard">("achievements");

  const { data: achievements } = useQuery({
    queryKey: ["achievements"],
    staleTime: 3_600_000,
    queryFn: async (): Promise<Achievement[]> => {
      const { data, error } = await supabase.from("achievements").select("*").order("points", { ascending: false });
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

  const { data: leaderboard } = useQuery({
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

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-2 mb-5">
        <Gamepad2 size={22} className="text-primary" />
        <h1 className="text-xl font-bold">Games & Achievements</h1>
      </div>
      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-5 w-fit">
        {(["achievements", "leaderboard"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
            {t === "achievements" ? "🏆 Achievements" : "🥇 Leaderboard"}
          </button>
        ))}
      </div>

      {tab === "achievements" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
          {achievements?.map(a => (
            <div key={a.id} className={`post-card p-4 flex items-center gap-3 transition-all ${earnedSet?.has(a.id) ? "border-primary/30" : "opacity-50"}`}>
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

      {tab === "leaderboard" && (
        <div className="space-y-2 stagger">
          {leaderboard?.map((entry, i) => (
            <div key={entry.user_id} className={`post-card p-3 flex items-center gap-3 ${i === 0 ? "border-yellow-400/30 bg-yellow-400/5" : ""}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i < 3 ? "bg-transparent" : "bg-muted text-muted-foreground"}`}>
                {i < 3 ? MEDALS[i] : i + 1}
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
  );
}
