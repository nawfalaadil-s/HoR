/**
 * Quest Grounds Location Page (/kingdom/quest-grounds)
 * Live quest progression, verified citizen leaderboard preview, and game arenas.
 */
import { useNavigate } from "react-router-dom";
import { Sword, Target, Trophy, Gamepad2, Compass, ChevronRight, Star } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { useAuth } from "@/context/AuthContext";
import { useUserQuests } from "@/hooks/useLivingEngine";
import { useLeaderboard } from "@/hooks";

export default function QuestGrounds() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: quests = [], isLoading: questsLoading, error: questsError, refetch } = useUserQuests();
  const { data: leaderboardData, isLoading: leaderboardLoading } = useLeaderboard(user?.id);

  const activeCount = quests.filter((q) => q.status === "in_progress" || q.status === "assigned").length;
  const completedCount = quests.filter((q) => q.status === "completed").length;

  return (
    <RealmLocationShell
      badge="Pavilion VII · Valor"
      title="Quest Grounds"
      subtitle="Personal challenges, ranked mini-games, and verified reputation progression across the Kingdom."
      icon={Sword}
      loading={questsLoading}
      error={questsError instanceof Error ? questsError.message : null}
      onRetry={() => void refetch()}
    >
      {/* Real Quest & Rank Telemetry */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Quest metrics">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Target size={14} className="text-primary" aria-hidden="true" />
            <span>Your Active Quests</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {questsLoading ? "—" : activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Trophy size={14} className="text-primary" aria-hidden="true" />
            <span>Completed Quests</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {questsLoading ? "—" : completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Star size={14} className="text-primary" aria-hidden="true" />
            <span>Current XP</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {(profile?.xp ?? 0).toLocaleString()}
          </p>
        </div>
      </section>

      {/* Action Destinations */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Living Journey & Quests",
            description: "Inspect quest objectives, log real progress, and unlock story milestones.",
            route: "/journey",
            icon: Compass,
            meta: `${quests.length} total quests`,
          },
          {
            title: "Realm Mini-Games",
            description: "Play server-validated skill games with rate-limited daily XP caps.",
            route: "/games",
            icon: Gamepad2,
            meta: "Verified scores",
          },
          {
            title: "Full Leaderboards",
            description: "Compare verified community standings across all-time and seasonal tracks.",
            route: "/leaderboards",
            icon: Trophy,
            meta: `${leaderboardData?.top?.length ?? 0} ranked shown`,
          },
        ].map((card) => (
          <button
            key={card.route}
            type="button"
            onClick={() => navigate(card.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-6 transition-colors cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <card.icon size={20} className="text-primary" aria-hidden="true" />
              <span className="text-[11px] font-mono text-muted-foreground">{card.meta}</span>
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">{card.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{card.description}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              Enter <ChevronRight size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </section>

      {/* Verified Leaderboard Preview */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy size={18} className="text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-foreground">Top Ranked Citizens</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate("/leaderboards")}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            Full Leaderboard →
          </button>
        </div>

        {leaderboardLoading ? (
          <p className="text-sm text-muted-foreground">Loading leaderboard…</p>
        ) : !leaderboardData?.top?.length ? (
          <p className="text-sm text-muted-foreground">
            No ranked citizens yet. Complete quests or creations to earn points.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {leaderboardData.top.slice(0, 5).map((adventurer) => (
              <button
                key={adventurer.user_id}
                type="button"
                onClick={() => navigate(`/profile/${adventurer.user_id}`)}
                className="w-full py-3 flex items-center gap-3 text-left hover:bg-[hsl(var(--surface-2))] px-2 rounded-lg transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-secondary/25 border border-primary/30 text-primary font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  #{adventurer.rank}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {adventurer.profiles?.display_name || adventurer.profiles?.username || `Citizen #${adventurer.rank}`}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-muted-foreground">
                    {adventurer.points.toLocaleString()} points
                  </p>
                </div>
                <ChevronRight size={14} className="text-muted-foreground shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>
    </RealmLocationShell>
  );
}
