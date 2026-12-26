/**
 * Great Hall Location Page (/kingdom/great-hall, target of /events redirect)
 * Live civic assembly backed by Community Events, World Events, and Council data.
 * Zero invented participant counts or placeholder stories.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Calendar, Scale, MessageSquare, Globe, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { getKingdomDashboard, getWorldEvents, type KingdomDashboard, type WorldEvent } from "@/services/kingdomApi";
import { getCommunityEvents, getCouncilMembers } from "@/services/memoryApi";
import type { CommunityEvent, CouncilMember } from "@/types";

export default function GreatHall() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<KingdomDashboard | null>(null);
  const [communityEvents, setCommunityEvents] = useState<CommunityEvent[]>([]);
  const [worldEvents, setWorldEvents] = useState<WorldEvent[]>([]);
  const [councilMembers, setCouncilMembers] = useState<CouncilMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHall = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [dashRes, commRes, worldRes, councilRes] = await Promise.allSettled([
      getKingdomDashboard(),
      getCommunityEvents(),
      getWorldEvents(),
      getCouncilMembers({ active_only: true }),
    ]);

    if (dashRes.status === "fulfilled") setDashboard(dashRes.value);
    if (commRes.status === "fulfilled") setCommunityEvents(commRes.value.events || []);
    if (worldRes.status === "fulfilled") setWorldEvents(worldRes.value || []);
    if (councilRes.status === "fulfilled") setCouncilMembers(councilRes.value.council_members || []);

    if (
      dashRes.status === "rejected" &&
      commRes.status === "rejected" &&
      worldRes.status === "rejected"
    ) {
      setError("Great Hall assembly records could not be loaded right now.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHall();
  }, [loadHall]);

  const totalMembers = dashboard?.kingdom?.total_members;

  return (
    <RealmLocationShell
      badge="Pavilion II · Assembly"
      title="The Great Hall"
      subtitle="The civic chamber of House of Ravana for real community events, world gatherings, and Council governance."
      icon={Users}
      loading={loading}
      error={error}
      onRetry={() => void loadHall()}
    >
      {/* Live Assembly Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Great Hall summary">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Community Gatherings
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : communityEvents.length}
          </p>
          <p className="text-xs text-muted-foreground">Scheduled or active sessions</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            World Events
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : worldEvents.length}
          </p>
          <p className="text-xs text-muted-foreground">Realm-wide campaigns</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Active Council Seats
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : councilMembers.length}
          </p>
          <p className="text-xs text-muted-foreground">
            {typeof totalMembers === "number" ? `${totalMembers.toLocaleString()} total citizens` : "Civic governance roster"}
          </p>
        </div>
      </section>

      {/* Civic Pathways */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate("/community-council")}
          className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-5 transition-colors cursor-pointer space-y-3"
        >
          <Scale size={22} className="text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">Community Council</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Review governance members, council proposals, and mentorship pairings.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            Open Council <ChevronRight size={14} aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/creations")}
          className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-5 transition-colors cursor-pointer space-y-3"
        >
          <MessageSquare size={22} className="text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">Public Commons Feed</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Discuss works, share updates, and read community threads.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            Browse Creations <ChevronRight size={14} aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/guilds")}
          className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-5 transition-colors cursor-pointer space-y-3"
        >
          <Globe size={22} className="text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">Guild Directory</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Join dedicated guilds or organize a new House circle.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            Explore Guilds <ChevronRight size={14} aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* Live Community Events Table/List */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Calendar size={18} className="text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-foreground">
              Community & World Events
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate("/community-council")}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            Manage in Council →
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading scheduled events…</p>
        ) : communityEvents.length === 0 && worldEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            No scheduled events are currently active. Visit the Community Council or Creation Commons to start a discussion.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {worldEvents.map((ev) => (
              <div key={`world-${ev.id}`} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono uppercase px-2 py-0.5 rounded-full bg-secondary/25 text-primary border border-primary/25">
                      {ev.event_type_display || "World Event"}
                    </span>
                    <h3 className="font-medium text-foreground">{ev.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ev.description}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                  {ev.participants_count} participants · {ev.status_display || ev.status}
                </span>
              </div>
            ))}

            {communityEvents.map((ev) => (
              <div key={`comm-${ev.id}`} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono uppercase px-2 py-0.5 rounded-full bg-card border border-border text-muted-foreground">
                      {ev.event_type || "Community"}
                    </span>
                    <h3 className="font-medium text-foreground">{ev.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ev.description}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                  {ev.participants?.length ?? 0} participants
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </RealmLocationShell>
  );
}
