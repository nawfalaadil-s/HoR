/**
 * Journey Garden Location Page (/kingdom/journey-garden)
 * Displays the authenticated citizen's real personal legacy progression,
 * milestones, reflections, and contributions (no static percentage arrays).
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sprout, Trophy, BookOpen, Heart, Award, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { useAuth } from "@/context/AuthContext";
import { fetchPersonalLegacyOverview, type LegacyOverviewResponse } from "@/services/legacyOverviewApi";

export default function JourneyGarden() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [overview, setOverview] = useState<LegacyOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJourney = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPersonalLegacyOverview();
      setOverview(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to load your journey record right now.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadJourney();
  }, [loadJourney]);

  const progressPct = overview?.progression.progress_percent ?? 0;
  const legacyPoints = overview?.progression.legacy_points ?? profile?.xp ?? 0;

  return (
    <RealmLocationShell
      badge="Pavilion V · Growth"
      title="Journey Garden"
      subtitle="A reflective grove showing your verified rank progression, recorded milestones, reflections, and contributions."
      icon={Sprout}
      loading={loading}
      error={error}
      onRetry={() => void loadJourney()}
    >
      {/* Progression Meter */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4" aria-label="Rank progression">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Current Rank</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-primary mt-0.5">
              {overview?.progression.current_tier.title || "Citizen of the Realm"}
            </h2>
            {overview?.progression.next_tier && (
              <p className="text-xs text-muted-foreground mt-1">
                {overview.progression.points_to_next.toLocaleString()} legacy points to reach {overview.progression.next_tier.title}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
              {legacyPoints.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Verified Legacy Points</p>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={Math.round(progressPct)} aria-valuemin={0} aria-valuemax={100}>
          <div
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
          />
        </div>
      </section>

      {/* Real Metric Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Verified personal counts">
        {[
          {
            label: "Milestones Recorded",
            value: overview?.metrics.milestones_count ?? 0,
            icon: Trophy,
            route: "/journey",
          },
          {
            label: "Daily Reflections",
            value: overview?.metrics.reflections_count ?? 0,
            icon: Heart,
            route: "/time-well-spent",
          },
          {
            label: "Contributions",
            value: overview?.metrics.contributions_count ?? 0,
            icon: Award,
            route: "/contribution-economy",
          },
          {
            label: "Memory Collections",
            value: overview?.metrics.legacy_books_count ?? 0,
            icon: BookOpen,
            route: "/journey",
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => navigate(card.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-5 transition-colors cursor-pointer space-y-2"
          >
            <card.icon size={18} className="text-primary" aria-hidden="true" />
            <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
              {loading ? "—" : card.value.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground flex items-center justify-between gap-1">
              <span>{card.label}</span>
              <ChevronRight size={13} aria-hidden="true" />
            </p>
          </button>
        ))}
      </section>

      {/* Timeline & Milestones */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-foreground">Recent Journey Record</h2>
          <button
            type="button"
            onClick={() => navigate("/journey")}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            Open Full Living Journey →
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading your personal timeline…</p>
        ) : !overview?.timeline?.length ? (
          <p className="text-sm text-muted-foreground py-3">
            No timeline events logged yet. Complete quests, publish creations, or write a daily reflection to grow your record.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {overview.timeline.slice(0, 6).map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{item.description}</p>
                </div>
                <span className="text-[11px] font-mono uppercase text-muted-foreground shrink-0">
                  {item.occurred_at ? new Date(item.occurred_at).toLocaleDateString() : item.type}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </RealmLocationShell>
  );
}
