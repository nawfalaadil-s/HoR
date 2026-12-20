/**
 * Celebration Square Location Page (/kingdom/celebration-square)
 * Live display of Kingdom milestones, active achievements, and world events.
 * Zero random particle confetti or invented celebration counts.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PartyPopper, Trophy, Sparkles, Heart, Award, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import {
  getKingdomDashboard,
  getWorldEvents,
  getKingdomAchievements,
  type KingdomDashboard,
  type WorldEvent,
  type KingdomAchievement,
} from "@/services/kingdomApi";

export default function CelebrationSquare() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<KingdomDashboard | null>(null);
  const [worldEvents, setWorldEvents] = useState<WorldEvent[]>([]);
  const [achievements, setAchievements] = useState<KingdomAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCelebration = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [dashRes, evRes, achRes] = await Promise.allSettled([
      getKingdomDashboard(),
      getWorldEvents(),
      getKingdomAchievements(),
    ]);

    if (dashRes.status === "fulfilled") setDashboard(dashRes.value);
    if (evRes.status === "fulfilled") setWorldEvents(evRes.value || []);
    if (achRes.status === "fulfilled") setAchievements(achRes.value || []);

    if (dashRes.status === "rejected" && evRes.status === "rejected" && achRes.status === "rejected") {
      setError("Celebration Square telemetry could not be loaded right now.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCelebration();
  }, [loadCelebration]);

  const worldEnergy = dashboard?.kingdom?.world_energy ?? 0;
  const totalCompleted = dashboard?.kingdom?.total_quests_completed ?? 0;

  return (
    <RealmLocationShell
      badge="Pavilion VIII · Honors"
      title="Celebration Square"
      subtitle="Shared realm achievements, collective milestones, and active world celebrations measured directly from the ledger."
      icon={PartyPopper}
      loading={loading}
      error={error}
      onRetry={() => void loadCelebration()}
    >
      {/* Kingdom World Energy & Milestone Totals */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4" aria-label="Kingdom momentum">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Kingdom World Energy
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-foreground mt-0.5">
              {totalCompleted.toLocaleString()} Completed Milestones
            </h2>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-semibold tabular-nums text-primary">
              {loading ? "—" : `${Math.round(worldEnergy)}%`}
            </p>
            <p className="text-xs text-muted-foreground">Verified World Momentum</p>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, worldEnergy))}%` }}
          />
        </div>
      </section>

      {/* Square Pathways */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Personal Achievements",
            description: "Inspect unlocked badges, rarities, and verified achievement criteria.",
            route: "/achievements",
            icon: Trophy,
            meta: `${achievements.length} realm goals`,
          },
          {
            title: "Real-World Impact",
            description: "Record meaningful actions outside the screen and track collective impact.",
            route: "/impact",
            icon: Heart,
            meta: "Verified ledger",
          },
          {
            title: "Kingdom Overview",
            description: "Return to the realm hub to explore all eight districts and active world states.",
            route: "/kingdom",
            icon: Sparkles,
            meta: `${worldEvents.length} world events`,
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
              Open <ChevronRight size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </section>

      {/* Realm Achievements & Active Events */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Award size={18} className="text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-foreground">Kingdom Achievements</h2>
          </div>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading kingdom achievements…</p>
          ) : achievements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No collective achievements configured yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {achievements.slice(0, 5).map((ach) => (
                <div key={ach.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{ach.title}</p>
                    <span className="text-xs font-mono tabular-nums text-primary">
                      {ach.current_progress}/{ach.target_value}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{ach.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <PartyPopper size={18} className="text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-foreground">World Events</h2>
          </div>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading world events…</p>
          ) : worldEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No active world events right now. Visit Community Council or Great Hall for gatherings.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {worldEvents.map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{ev.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {ev.event_type_display || ev.status_display}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                    {ev.participants_count} joined
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </RealmLocationShell>
  );
}
