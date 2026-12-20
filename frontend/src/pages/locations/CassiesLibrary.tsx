/**
 * Cassie's Library Location Page (/kingdom/cassies-library)
 * Live sanctuary archive backed by Kingdom discoveries, user memories (opt-in),
 * and direct access to Cassie AI + Guide with non-clinical disclosures.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Sparkles, Compass, Shield, HelpCircle, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { useAuth } from "@/context/AuthContext";
import { getDiscoveries, type HiddenDiscovery } from "@/services/kingdomApi";
import { getMemories } from "@/services/memoryApi";

export default function CassiesLibrary() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [discoveries, setDiscoveries] = useState<HiddenDiscovery[]>([]);
  const [memoriesCount, setMemoriesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [discRes, memRes] = await Promise.allSettled([
      getDiscoveries(),
      user?.id ? getMemories(user.id, { limit: 1 }) : Promise.resolve({ memories: [], count: 0 }),
    ]);

    if (discRes.status === "fulfilled") setDiscoveries(discRes.value || []);
    if (memRes.status === "fulfilled") setMemoriesCount(memRes.value.count || 0);

    if (discRes.status === "rejected" && memRes.status === "rejected") {
      setError("Library archive records are currently unreachable.");
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  return (
    <RealmLocationShell
      badge="Pavilion VI · Archive"
      title="Cassie's Library"
      subtitle="Recorded sanctuary lore, hidden discoveries, your opt-in memory archive, and direct access to Cassie AI."
      icon={BookOpen}
      loading={loading}
      error={error}
      onRetry={() => void loadLibrary()}
    >
      {/* Library Telemetry */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-label="Library archive summary">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Catalogued Realm Discoveries
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : discoveries.length.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">Public kingdom lore & discovery nodes</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Your Living Memories
          </span>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : memoriesCount.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">Opt-in milestones & notes saved to your vault</p>
        </div>
      </section>

      {/* Real Library Destinations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            title: "Converse with Cassie AI",
            description: "Ask questions about the Realm, reflect calmly, or plan creative steps. Processed via OpenAI (non-clinical).",
            route: "/cassie",
            icon: Sparkles,
            tag: "Live AI Companion",
          },
          {
            title: "Cassie Interactive Guide",
            description: "Navigate House of Ravana routes, features, and onboarding steps in plain language.",
            route: "/cassie-guide",
            icon: Compass,
            tag: "Platform Guide",
          },
          {
            title: "Privacy & Memory Consent",
            description: "Inspect AI retention days, toggle opt-in memory, or wipe saved Cassie conversations.",
            route: "/privacy",
            icon: Shield,
            tag: "Your Control",
          },
          {
            title: "Help & Support Charter",
            description: "Read clear FAQ disclosures, safety boundaries, and grievance contact details.",
            route: "/help",
            icon: HelpCircle,
            tag: "Documentation",
          },
        ].map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => navigate(item.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-6 transition-colors cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <item.icon size={20} className="text-primary" aria-hidden="true" />
              <span className="text-[11px] font-mono text-muted-foreground">{item.tag}</span>
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">{item.title}</h2>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              Open <ChevronRight size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </section>

      {/* Catalogued Discoveries Preview */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-foreground">Archive Entries</h2>
          <button
            type="button"
            onClick={() => navigate("/living-kingdom")}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            Explore Living World →
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Reading archive index…</p>
        ) : discoveries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-3">
            No public archive discoveries are currently published in this season. Visit Cassie Guide or start a Living Journey.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {discoveries.slice(0, 6).map((d) => (
              <div key={d.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium text-foreground">{d.name}</h3>
                    <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-full border border-border text-muted-foreground">
                      {d.rarity_display || d.rarity}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.description}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-primary shrink-0">
                  +{d.xp_reward} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </RealmLocationShell>
  );
}
