/**
 * Impact Page
 * @route /impact
 * Showcases personal legacy impact alongside kingdom-wide community milestones.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  Users,
  Trophy,
  Zap,
  BookOpen,
  Star,
  Award,
  Globe,
  Loader2,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { getKingdomDashboard } from "@/services/kingdomApi";
import { fetchPersonalLegacyOverview, type LegacyOverviewResponse } from "@/services/legacyOverviewApi";
import type { KingdomDashboard } from "@/types";

export default function Impact() {
  const navigate = useNavigate();
  const [personal, setPersonal] = useState<LegacyOverviewResponse | null>(null);
  const [kingdomDash, setKingdomDash] = useState<KingdomDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadImpact = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [legacyRes, kingdomRes] = await Promise.all([
        fetchPersonalLegacyOverview(),
        getKingdomDashboard().catch(() => null),
      ]);
      setPersonal(legacyRes);
      setKingdomDash(kingdomRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load impact overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadImpact();
  }, [loadImpact]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 size={28} className="animate-spin text-cosmic-gold" />
        <p className="text-sm">Calculating personal and kingdom impact...</p>
      </div>
    );
  }

  if (error || !personal) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <GlassCard className="p-8 space-y-4">
          <AlertCircle size={32} className="mx-auto text-cosmic-terracotta" />
          <h2 className="font-orbitron text-lg font-bold text-cosmic-text">Impact Unavailable</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => void loadImpact()}
            className="px-4 py-2 rounded-lg bg-cosmic-terracotta text-cosmic-space text-sm font-medium"
          >
            Retry
          </button>
        </GlassCard>
      </div>
    );
  }

  const m = personal.metrics;

  return (
    <div className="min-h-screen cosmic-bg">
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        <MotionWrapper>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-orbitron font-bold text-cosmic-text">
                Personal & Kingdom Impact
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Verified metrics from your own contributions separated from kingdom-wide totals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/journey")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-xs font-medium text-cosmic-gold hover:bg-cosmic-gold/10"
            >
              View Living Journey <ChevronRight size={14} />
            </button>
          </div>
        </MotionWrapper>

        {/* Personal Impact Section */}
        <section className="space-y-4">
          <h2 className="text-sm font-orbitron uppercase tracking-wider text-cosmic-gold">
            Your Personal Impact ({personal.progression.current_tier.title})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassCard className="p-5">
              <Heart size={20} className="text-cosmic-terracotta mb-2" />
              <p className="text-2xl font-orbitron font-bold text-cosmic-text">{m.contributions_count}</p>
              <p className="text-xs text-muted-foreground mt-1">Contributions Logged ({m.contribution_points} pts)</p>
            </GlassCard>
            <GlassCard className="p-5">
              <Zap size={20} className="text-cosmic-gold mb-2" />
              <p className="text-2xl font-orbitron font-bold text-cosmic-text">{personal.progression.legacy_points}</p>
              <p className="text-xs text-muted-foreground mt-1">Total Personal Legacy Score</p>
            </GlassCard>
            <GlassCard className="p-5">
              <Trophy size={20} className="text-cosmic-gold mb-2" />
              <p className="text-2xl font-orbitron font-bold text-cosmic-text">{m.quests_completed}</p>
              <p className="text-xs text-muted-foreground mt-1">Personal Quests Completed</p>
            </GlassCard>
            <GlassCard className="p-5">
              <BookOpen size={20} className="text-cosmic-terracotta mb-2" />
              <p className="text-2xl font-orbitron font-bold text-cosmic-text">{m.reflections_count}</p>
              <p className="text-xs text-muted-foreground mt-1">Wellbeing Reflections Saved</p>
            </GlassCard>
          </div>
        </section>

        {/* Personal Milestones */}
        <section className="space-y-4">
          <h2 className="text-sm font-orbitron uppercase tracking-wider text-cosmic-gold">
            Your Recorded Milestones
          </h2>
          {personal.milestones.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <Award size={36} className="text-muted-foreground mx-auto mb-3" />
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text">Your impact is growing</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Every meaningful reflection, creation, and contribution records your legacy here.
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-3">
              {personal.milestones.slice(0, 6).map((milestone) => (
                <GlassCard key={milestone.id} className="p-4 flex items-start gap-3">
                  <Star size={18} className="text-cosmic-gold mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-cosmic-text">{milestone.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{milestone.description}</p>
                    {milestone.achieved_at && (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {new Date(milestone.achieved_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </section>

        {/* Kingdom-Wide Collective Section */}
        {kingdomDash?.kingdom && (
          <section className="space-y-4">
            <h2 className="text-sm font-orbitron uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Globe size={14} /> Collective Kingdom Totals ({kingdomDash.kingdom.name})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <GlassCard className="p-5">
                <Users size={18} className="text-cosmic-gold mb-2" />
                <p className="text-xl font-orbitron font-bold text-cosmic-text">
                  {kingdomDash.kingdom.total_members}
                </p>
                <p className="text-xs text-muted-foreground">Total Kingdom Citizens</p>
              </GlassCard>
              <GlassCard className="p-5">
                <Trophy size={18} className="text-cosmic-terracotta mb-2" />
                <p className="text-xl font-orbitron font-bold text-cosmic-text">
                  {kingdomDash.kingdom.total_quests_completed}
                </p>
                <p className="text-xs text-muted-foreground">Collective Quests Completed</p>
              </GlassCard>
              <GlassCard className="p-5">
                <Zap size={18} className="text-cosmic-gold mb-2" />
                <p className="text-xl font-orbitron font-bold text-cosmic-text">
                  {kingdomDash.kingdom.total_impact_score}
                </p>
                <p className="text-xs text-muted-foreground">Kingdom Impact Index</p>
              </GlassCard>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
