/**
 * Creation Forge Location Page (/kingdom/creation-forge)
 * Backed by live public creations counts from Supabase posts and Kingdom telemetry.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Hammer, Palette, Code, Music, Image, Layers, Sparkles, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { getKingdomDashboard, type KingdomDashboard } from "@/services/kingdomApi";
import { supabase, isSupabaseConfigured } from "@/services/supabaseClient";

export default function CreationForge() {
  const navigate = useNavigate();
  const [totalCreations, setTotalCreations] = useState<number | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [dashboard, setDashboard] = useState<KingdomDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForge = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [postsRes, dashRes] = await Promise.allSettled([
      isSupabaseConfigured
        ? supabase.from("posts").select("category").eq("is_draft", false).limit(500)
        : Promise.resolve({ data: [], error: null }),
      getKingdomDashboard(),
    ]);

    if (postsRes.status === "fulfilled" && !postsRes.value.error) {
      const rows = (postsRes.value.data || []) as Array<{ category?: string | null }>;
      setTotalCreations(rows.length);
      const grouped: Record<string, number> = {};
      for (const row of rows) {
        const key = (row.category || "general").toLowerCase();
        grouped[key] = (grouped[key] || 0) + 1;
      }
      setCategoryCounts(grouped);
    }

    if (dashRes.status === "fulfilled") {
      setDashboard(dashRes.value);
    }

    if (postsRes.status === "rejected" && dashRes.status === "rejected") {
      setError("Creation Forge metrics could not be reached right now.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadForge();
  }, [loadForge]);

  const studios = [
    {
      icon: Palette,
      title: "Publish a Creation",
      description: "Compose artwork, writing, essays, or reflection dispatches directly to the Realm.",
      route: "/create",
      countLabel: "Composer",
    },
    {
      icon: Sparkles,
      title: "Creations Commons",
      description: "Browse published community posts, comment threads, bookmarks, and reactions.",
      route: "/creations",
      countLabel: totalCreations !== null ? `${totalCreations} public posts` : "Live feed",
    },
    {
      icon: Image,
      title: "Photo Albums",
      description: "Curate personal or shared visual collections in the sanctuary vault.",
      route: "/albums",
      countLabel: `${categoryCounts.photo || categoryCounts.art || 0} tagged art/photo`,
    },
    {
      icon: Music,
      title: "Sanctuary Radio & Sound",
      description: "Listen to ambient acoustic channels and timed focus sessions while creating.",
      route: "/music",
      countLabel: `${categoryCounts.music || 0} sound posts`,
    },
    {
      icon: Layers,
      title: "Personal Drafts & Archive",
      description: "Review your saved drafts, published items, and editorial ledger.",
      route: "/my-posts",
      countLabel: "Your workspace",
    },
    {
      icon: Code,
      title: "Contribution Ledger",
      description: "Inspect verified contributions, skills, and community impact scores.",
      route: "/contribution-economy",
      countLabel: dashboard?.kingdom
        ? `${dashboard.kingdom.total_creations.toLocaleString()} kingdom creations`
        : "Economy ledger",
    },
  ];

  return (
    <RealmLocationShell
      badge="Pavilion IV · Craft"
      title="Creation Forge"
      subtitle="The workshop district of House of Ravana—real drafting tools, public commons, albums, and focus soundscapes."
      icon={Hammer}
      loading={loading}
      error={error}
      onRetry={() => void loadForge()}
    >
      {/* Verified Creation Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-label="Creation counts">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Public Creations Indexed
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : totalCreations !== null ? totalCreations.toLocaleString() : "Unavailable"}
          </p>
          <p className="text-xs text-muted-foreground">Live published posts (up to 500 sampled)</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Kingdom Total Recorded
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading
              ? "—"
              : dashboard?.kingdom
                ? dashboard.kingdom.total_creations.toLocaleString()
                : "Unavailable"}
          </p>
          <p className="text-xs text-muted-foreground">From active realm ledger</p>
        </div>
      </section>

      {/* Real Studios & Destinations */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Creation studios">
        {studios.map((studio) => (
          <button
            key={studio.route + studio.title}
            type="button"
            onClick={() => navigate(studio.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-6 transition-colors cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-secondary/20 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <studio.icon size={20} aria-hidden="true" />
              </div>
              <span className="text-[11px] font-mono text-muted-foreground px-2.5 py-1 rounded-full border border-border">
                {studio.countLabel}
              </span>
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground mb-1">{studio.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{studio.description}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              Enter Workshop <ChevronRight size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </section>
    </RealmLocationShell>
  );
}
