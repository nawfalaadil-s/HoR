/**
 * Living Journey Page
 * @route /journey
 * Displays the user's real DB-backed Personal Legacy progression, achievements, collections, and timeline.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  Hammer,
  Trophy,
  Users,
  BookOpen,
  Sparkles,
  Clock,
  Star,
  Target,
  ChevronRight,
  Compass,
  Shield,
  AlertCircle,
  Loader2,
  Award,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { fetchPersonalLegacyOverview, type LegacyOverviewResponse } from "@/services/legacyOverviewApi";

export default function LivingJourney() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<LegacyOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLegacy = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchPersonalLegacyOverview();
      setData(overview);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to load your Personal Legacy.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLegacy();
  }, [loadLegacy]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 size={28} className="animate-spin text-cosmic-gold" />
        <p className="text-sm">Loading your Living Legacy...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <GlassCard className="p-8 space-y-4">
          <AlertCircle size={32} className="mx-auto text-cosmic-terracotta" />
          <h2 className="font-orbitron text-lg font-bold text-cosmic-text">Unable to Load Legacy</h2>
          <p className="text-sm text-muted-foreground">{error || "No legacy record found."}</p>
          <button
            type="button"
            onClick={() => void loadLegacy()}
            className="px-4 py-2 rounded-lg bg-cosmic-terracotta text-cosmic-space text-sm font-medium hover:opacity-90"
          >
            Retry
          </button>
        </GlassCard>
      </div>
    );
  }

  const { progression, metrics, achievements, collections, timeline, identity } = data;
  const currentTier = progression.current_tier;
  const nextTier = progression.next_tier;

  const metricCards = [
    {
      label: "Community Contributions",
      value: metrics.contributions_count,
      sub: `${metrics.contribution_points} contribution pts`,
      icon: Heart,
      to: "/contribution-economy",
    },
    {
      label: "Legacy Projects & Teachings",
      value: metrics.legacy_projects_count + metrics.wisdom_teachings_count,
      sub: `${metrics.legacy_projects_count} projects · ${metrics.wisdom_teachings_count} teachings`,
      icon: Hammer,
      to: "/creations",
    },
    {
      label: "Quests & Discoveries",
      value: metrics.quests_completed + metrics.discoveries_count,
      sub: `${metrics.quests_completed} quests · ${metrics.discoveries_count} discoveries`,
      icon: Compass,
      to: "/explore",
    },
    {
      label: "Guilds & Rituals",
      value: metrics.guilds_joined + metrics.rituals_attended,
      sub: `${metrics.guilds_joined} guilds · ${metrics.rituals_attended} rituals`,
      icon: Users,
      to: "/guilds",
    },
    {
      label: "Daily Reflections",
      value: metrics.reflections_count,
      sub: "Mindful check-ins recorded",
      icon: BookOpen,
      to: "/time-well-spent",
    },
    {
      label: "Milestones Reached",
      value: metrics.milestones_count,
      sub: `${metrics.legacy_books_count} legacy books`,
      icon: Trophy,
      to: "/impact",
    },
  ];

  return (
    <div className="min-h-screen cosmic-bg">
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* ── Personal Legacy Identity & Tier Progression Header ── */}
        <MotionWrapper>
          <GlassCard className="p-6 border border-border">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <AnonymousAvatar
                  username={identity.username}
                  avatarUrl={profile?.avatar_url}
                  size={68}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl md:text-3xl font-orbitron font-bold text-cosmic-text">
                      @{identity.username}
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-full border border-cosmic-gold/30 bg-cosmic-gold/10 px-2.5 py-0.5 text-xs text-cosmic-gold">
                      <Shield size={11} /> {identity.public_id}
                    </span>
                  </div>
                  <p className="text-sm text-cosmic-gold mt-1 font-medium">{identity.legacy_title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Current Rank: <strong className="text-cosmic-text">{currentTier.title}</strong> ({currentTier.badge})
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end gap-2">
                <div className="text-2xl font-orbitron font-bold text-cosmic-gold">
                  {progression.legacy_points.toLocaleString()} Legacy Pts
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/settings/profile")}
                  className="text-xs text-cosmic-terracotta hover:underline"
                >
                  Customize Identity & Title →
                </button>
              </div>
            </div>

            {/* Tier Progress Bar */}
            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{currentTier.title}</span>
                <span>
                  {nextTier
                    ? `${progression.points_to_next} pts to ${nextTier.title}`
                    : "Highest Tier Attained"}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-cosmic-terracotta transition-all duration-500"
                  style={{ width: `${progression.progress_percent}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {progression.all_tiers.map((tier) => {
                  const unlocked = progression.legacy_points >= tier.min_points;
                  return (
                    <span
                      key={tier.id}
                      className={`text-[11px] rounded-full px-2.5 py-0.5 border ${
                        unlocked
                          ? "border-cosmic-gold/40 bg-cosmic-gold/10 text-cosmic-gold"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {tier.title} ({tier.min_points}+)
                    </span>
                  );
                })}
              </div>
            </div>
          </GlassCard>
        </MotionWrapper>

        {/* ── Real Growth Metrics ── */}
        <section>
          <h2 className="font-orbitron text-lg font-bold text-cosmic-text mb-4 flex items-center gap-2">
            <Target size={18} className="text-cosmic-gold" /> Your Evolving Digital World
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {metricCards.map((card) => {
              const Icon = card.icon;
              return (
                <GlassCard
                  key={card.label}
                  className="p-5 cursor-pointer hover:border-cosmic-gold/40 transition-colors"
                  onClick={() => navigate(card.to)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-cosmic-gold/15 flex items-center justify-center">
                      <Icon size={20} className="text-cosmic-gold" />
                    </div>
                    <span className="text-2xl font-orbitron font-bold text-cosmic-text">{card.value}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-cosmic-text">{card.label}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* ── Personal Achievements ── */}
        <section>
          <h2 className="font-orbitron text-lg font-bold text-cosmic-text mb-4 flex items-center gap-2">
            <Award size={18} className="text-cosmic-gold" /> Personal Achievements
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((ach) => (
              <GlassCard
                key={ach.id}
                className={`p-4 border ${
                  ach.unlocked ? "border-cosmic-gold/40 bg-cosmic-gold/5" : "border-border opacity-70"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-cosmic-text">{ach.title}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      ach.unlocked ? "bg-cosmic-gold/20 text-cosmic-gold" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {ach.unlocked ? "Unlocked" : "In Progress"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{ach.description}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* ── Real Timeline & Personal Collections ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-cosmic-gold" />
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Legacy Timeline</h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/explore")}
                className="inline-flex items-center gap-1 text-xs text-cosmic-gold hover:underline"
              >
                Explore Paths <ChevronRight size={14} />
              </button>
            </div>
            {timeline.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                Your legacy timeline will record milestones and creations as you explore the sanctuary.
              </p>
            ) : (
              <div className="space-y-4">
                {timeline.map((item) => (
                  <div key={item.id} className="flex gap-3 border-b border-border/40 pb-3 last:border-0">
                    <div className="w-8 h-8 rounded-full bg-cosmic-gold/15 flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles size={14} className="text-cosmic-gold" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-cosmic-text truncate">{item.title}</p>
                        {item.occurred_at && (
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {new Date(item.occurred_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Star size={18} className="text-cosmic-gold" />
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Personal Collections</h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/albums")}
                className="inline-flex items-center gap-1 text-xs text-cosmic-gold hover:underline"
              >
                Photo Albums <ChevronRight size={14} />
              </button>
            </div>
            {collections.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  No Legacy Books generated yet. Keep sharing creations and reflections to compile your chapters.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/creations")}
                  className="px-4 py-2 rounded-lg border border-border text-xs text-cosmic-gold hover:bg-cosmic-gold/10"
                >
                  Create a Post
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {collections.map((book) => (
                  <div key={book.id} className="rounded-lg border border-border p-3 bg-background/40">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-cosmic-text">{book.title}</h4>
                      <span className="text-[11px] text-cosmic-gold capitalize">{book.book_type}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{book.description}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </main>
    </div>
  );
}
