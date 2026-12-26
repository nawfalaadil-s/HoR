/**
 * Sanctuary Gate Location Page
 * Live arrival pavilion showing the active Kingdom season, registered citizen totals,
 * and direct gateways into personal wellbeing and reflections.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Heart,
  Clock,
  Shield,
  Compass,
  ChevronRight,
  Users,
  Calendar,
} from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { getCurrentSeason, getKingdom, type Kingdom, type Season } from "@/services/kingdomApi";
import { supabase, isSupabaseConfigured } from "@/services/supabaseClient";

export default function SanctuaryGate() {
  const navigate = useNavigate();
  const [kingdom, setKingdom] = useState<Kingdom | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [citizenCount, setCitizenCount] = useState<number | null>(null);
  const [postsCount, setPostsCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGateData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kRes, sRes, pCountRes, postsRes] = await Promise.allSettled([
        getKingdom(),
        getCurrentSeason(),
        isSupabaseConfigured
          ? supabase.from("profiles").select("user_id", { count: "exact", head: true })
          : Promise.resolve({ count: null, error: null }),
        isSupabaseConfigured
          ? supabase.from("posts").select("id", { count: "exact", head: true }).eq("is_draft", false)
          : Promise.resolve({ count: null, error: null }),
      ]);

      if (kRes.status === "fulfilled") setKingdom(kRes.value);
      if (sRes.status === "fulfilled") setSeason(sRes.value);
      if (pCountRes.status === "fulfilled") setCitizenCount(pCountRes.value.count ?? null);
      if (postsRes.status === "fulfilled") setPostsCount(postsRes.value.count ?? null);

      if (kRes.status === "rejected" && pCountRes.status === "rejected") {
        setError("Kingdom gateway telemetry is currently unreachable. Core routes remain available below.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load Sanctuary Gate telemetry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGateData();
  }, [loadGateData]);

  const gateways = [
    {
      title: "Wellbeing & Mood Check-In",
      description: "Track your emotional state gently, set daily grounding intentions, and save real reflections.",
      route: "/time-well-spent",
      icon: Heart,
      meta: "Private to your account",
    },
    {
      title: "Mindful Time & Breaks",
      description: "Inspect session rhythm, review recorded breaks, and log healthy boundaries.",
      route: "/time-well-spent",
      icon: Clock,
      meta: "Real usage ledger",
    },
    {
      title: "Living Journey & Quests",
      description: "Progress through verified achievements, active quests, and milestone chapters.",
      route: "/journey",
      icon: Compass,
      meta: "Trackable progression",
    },
    {
      title: "Privacy & Data Vault",
      description: "Control profile visibility, Cassie AI memory consent, JSON exports, and account erasure.",
      route: "/privacy",
      icon: Shield,
      meta: "DPDPA aligned controls",
    },
  ];

  return (
    <RealmLocationShell
      badge="Pavilion I · Threshold"
      title="Sanctuary Gate"
      subtitle="A calm arrival court connecting your current Kingdom season with real wellbeing, pacing, and privacy controls."
      icon={Sparkles}
      loading={loading}
      error={error}
      onRetry={() => void loadGateData()}
    >
      {/* Verified Realm Telemetry */}
      <section aria-label="Sanctuary live status" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Calendar size={14} className="text-primary" aria-hidden="true" />
            <span>Active Season</span>
          </div>
          <p className="font-display text-xl font-semibold text-foreground">
            {season?.title || kingdom?.current_season || (loading ? "Loading..." : "Active Sanctuary Cycle")}
          </p>
          <p className="text-xs text-muted-foreground">
            {season?.season_type_display || (kingdom ? `Year ${kingdom.year_count} · Day ${kingdom.day_count}` : "Live Kingdom schedule")}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Users size={14} className="text-primary" aria-hidden="true" />
            <span>Registered Citizens</span>
          </div>
          <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
            {citizenCount !== null
              ? citizenCount.toLocaleString()
              : kingdom?.total_members !== undefined
                ? kingdom.total_members.toLocaleString()
                : "Unavailable"}
          </p>
          <p className="text-xs text-muted-foreground">Live directory count</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Sparkles size={14} className="text-primary" aria-hidden="true" />
            <span>Published Creations</span>
          </div>
          <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
            {postsCount !== null
              ? postsCount.toLocaleString()
              : kingdom?.total_creations !== undefined
                ? kingdom.total_creations.toLocaleString()
                : "Unavailable"}
          </p>
          <p className="text-xs text-muted-foreground">Public realm works</p>
        </div>
      </section>

      {/* Season Overview if present */}
      {season && (
        <section className="rounded-2xl border border-primary/25 bg-card/90 p-6 space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            Seasonal Chronicle
          </p>
          <h2 className="font-display text-2xl font-semibold text-foreground">{season.title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{season.description}</p>
        </section>
      )}

      {/* Navigation Gateways */}
      <section aria-label="Sanctuary pathways" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {gateways.map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => navigate(item.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-6 transition-colors group cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-secondary/20 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <item.icon size={20} aria-hidden="true" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border border-border text-muted-foreground">
                {item.meta}
              </span>
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-1">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
              <span>Open</span>
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
          </button>
        ))}
      </section>
    </RealmLocationShell>
  );
}
