/**
 * Living Home - The Heart of the Kingdom
 * A unified experience that answers:
 * - Why am I here?
 * - Who needs me?
 * - Who remembered me?
 * - What changed?
 * - What meaningful memory will I create today?
 * 
 * This uses the SINGLE SOURCE OF TRUTH: useKingdomHome hook
 * which integrates ALL systems into one seamless experience.
 */

import { useAuth } from "@/contexts/AuthContext";
import { useKingdomHome } from "@/hooks/useLivingEngine";
import { Heart, Users, Sparkles, Globe, Calendar, Star, Lightbulb, Home } from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

// ── Section: Why Am I Here? ────────────────────────────────────────────────────

function DailyPurposeSection() {
  const { data, isLoading } = useKingdomHome();
  const dailyPurpose = data?.home?.why_am_i_here;

  if (!dailyPurpose || isLoading) return null;

  return (
    <div className="cosmic-card p-6 mb-6 bg-gradient-to-br from-cosmic-terracotta/10 via-cosmic-gold/10 to-cosmic-terracotta/10 border-cosmic-gold/20">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center shrink-0 animate-pulse-glow">
          <Lightbulb size={28} className="text-cosmic-space" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-orbitron font-bold text-cosmic-gold mb-2 tracking-wider">
            WHY AM I HERE?
          </h2>
          <p className="text-base text-cosmic-text/90 leading-relaxed mb-3 font-light">
            {dailyPurpose.message}
          </p>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
            <Lightbulb size={16} className="text-cosmic-gold shrink-0 mt-0.5" />
            <p className="text-sm text-cosmic-text/70 italic">
              {dailyPurpose.suggested_action}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Section: Who Needs Me? ────────────────────────────────────────────────────

function WhoNeedsMeSection() {
  const { data, isLoading } = useKingdomHome();
  const recommendations = data?.home?.who_needs_me || [];

  if (!recommendations || isLoading || recommendations.length === 0) return null;

  const highPriority = recommendations.filter((r: any) => r.priority === "high");
  const socialNeeds = recommendations.filter((r: any) => ["social", "guild"].includes(r.type));

  if (highPriority.length === 0 && socialNeeds.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Heart size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">WHO NEEDS ME?</h2>
      </div>

      <div className="space-y-3">
        {highPriority.slice(0, 3).map((rec: any, idx: number) => (
          <div 
            key={idx}
            className="flex items-start gap-3 p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300"
          >
            <div className="w-10 h-10 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
              <Users size={20} className="text-cosmic-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">{rec.title}</h3>
              <p className="text-xs text-cosmic-text/60 leading-relaxed">{rec.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section: Who Remembered Me? ───────────────────────────────────────────────

function WhoRememberedMeSection() {
  const { data, isLoading } = useKingdomHome();
  const memories = data?.home?.who_remembered_me || [];

  if (!memories || isLoading || memories.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">WHO REMEMBERED ME?</h2>
      </div>

      <div className="space-y-3">
        {memories.slice(0, 3).map((memory: any, idx: number) => (
          <div 
            key={idx}
            className="flex items-start gap-3 p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10"
          >
            <div className="w-10 h-10 rounded-lg bg-cosmic-terracotta/10 flex items-center justify-center shrink-0">
              <Star size={20} className="text-cosmic-terracotta" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">{memory.title}</h3>
              <p className="text-xs text-cosmic-text/60 mb-2">{memory.description}</p>
              <div className="text-xs text-cosmic-text/40 font-mono">
                {memory.memory_type?.replace('_', ' ')} • {memory.occurred_at ? new Date(memory.occurred_at).toLocaleDateString() : ''}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section: What Changed? ────────────────────────────────────────────────────

function WhatChangedSection() {
  const { data, isLoading } = useKingdomHome();
  const kingdomStatus = data?.home?.what_changed;

  if (!kingdomStatus || isLoading) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Globe size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">WHAT CHANGED?</h2>
      </div>

      <div className="space-y-3">
        {/* Season indicator */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
          <Calendar size={18} className="text-cosmic-gold" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-cosmic-text capitalize">
              {kingdomStatus.season} - Year {kingdomStatus.year}
            </div>
            <div className="text-xs text-cosmic-text/60">
              Day {kingdomStatus.day} • {kingdomStatus.season_progress}% through season
            </div>
          </div>
        </div>

        {/* Kingdom stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10">
            <div className="text-xs text-cosmic-text/60 mb-1">Active Events</div>
            <div className="text-lg font-orbitron font-bold text-cosmic-gold">
              {kingdomStatus.active_world_events || 0}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10">
            <div className="text-xs text-cosmic-text/60 mb-1">Active Guilds</div>
            <div className="text-lg font-orbitron font-bold text-cosmic-gold">
              {kingdomStatus.active_guilds || 0}
            </div>
          </div>
        </div>

        {/* World mood */}
        <div className="flex items-center gap-2 text-xs text-cosmic-text/40">
          <div className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
          <span>Kingdom mood: {kingdomStatus.world_mood || 'peaceful'}</span>
        </div>
      </div>
    </div>
  );
}

// ── Section: What Meaningful Memory Will I Create Today? ──────────────────────

function TodaysOpportunitiesSection() {
  const { data, isLoading } = useKingdomHome();
  const opportunities = data?.home?.what_will_i_create?.opportunities || [];

  if (!opportunities || isLoading || opportunities.length === 0) return null;

  const meaningfulOpportunities = opportunities
    .filter((r: any) => ["quest", "social", "guild", "exploration", "contribution", "legacy"].includes(r.type))
    .slice(0, 3);

  if (meaningfulOpportunities.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Star size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">
          WHAT MEANINGFUL MEMORY WILL I CREATE TODAY?
        </h2>
      </div>

      <div className="space-y-3">
        {meaningfulOpportunities.map((rec: any, idx: number) => (
          <div 
            key={idx}
            className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br from-cosmic-terracotta/5 to-cosmic-gold/5 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300"
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center shrink-0">
              <Sparkles size={20} className="text-cosmic-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-semibold text-cosmic-text">{rec.title}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                  rec.priority === "high" 
                    ? "bg-cosmic-terracotta/10 text-cosmic-terracotta" 
                    : "bg-cosmic-gold/10 text-cosmic-gold"
                }`}>
                  {rec.priority}
                </span>
              </div>
              <p className="text-xs text-cosmic-text/60 leading-relaxed">{rec.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Inspiration */}
      <div className="mt-4 p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
        <p className="text-xs text-cosmic-text/60 italic text-center">
          "Every moment is a chance to create something meaningful. What will yours be?"
        </p>
      </div>
    </div>
  );
}

// ── Quick Stats Bar ───────────────────────────────────────────────────────────

function QuickStatsBar() {
  const { data, isLoading } = useKingdomHome();
  const userContext = data?.home?.user_context;

  if (!userContext || isLoading) return null;

  return (
    <div className="cosmic-card p-4 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center">
          <div className="text-2xl font-orbitron font-bold text-cosmic-gold">
            {userContext.quests?.completed_count || 0}
          </div>
          <div className="text-xs text-cosmic-text/40 font-mono mt-1">QUESTS</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-orbitron font-bold text-cosmic-text">
            {userContext.relationships?.total || 0}
          </div>
          <div className="text-xs text-cosmic-text/40 font-mono mt-1">FRIENDS</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-orbitron font-bold text-cosmic-terracotta">
            {userContext.relationships?.close_friends || 0}
          </div>
          <div className="text-xs text-cosmic-text/40 font-mono mt-1">CLOSE</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-orbitron font-bold text-cosmic-text">
            {userContext.real_world_impact?.total_score || 0}
          </div>
          <div className="text-xs text-cosmic-text/40 font-mono mt-1">IMPACT</div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LivingHome() {
  const { user } = useAuth();
  const { data, isLoading } = useKingdomHome();

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow">
              <Home size={28} className="text-cosmic-space" />
            </div>
            <div>
              <h1 className="text-4xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                YOUR HOME
              </h1>
              <p className="text-xs text-cosmic-text/40 font-mono mt-1">
                {data?.home?.kingdom?.greeting?.message || `Welcome back, ${user?.email?.split('@')[0] || 'Traveler'}`}
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <QuickStatsBar />

          {/* The 5 Questions */}
          <DailyPurposeSection />
          <WhoNeedsMeSection />
          <WhoRememberedMeSection />
          <WhatChangedSection />
          <TodaysOpportunitiesSection />

          {/* Footer */}
          <div className="text-center py-8">
            <p className="text-xs text-cosmic-text/30 font-mono">
              {data?.home?.cassie_presence || "The kingdom grows because of you"}
            </p>
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}

</parameter>
<task_progress>
- [x] Search for TODOs, FIXMEs, and placeholders
- [x] Search for mock data and commented code
- [x] Remove duplicate API functions
- [x] Fix TypeScript errors in LivingHome.tsx
- [ ] Remove mock data from components
- [ ] Audit security issues
- [ ] Audit accessibility issues
- [ ] Optimize React rendering
- [ ] Optimize Django queries
- [ ] Remove unused files
- [ ] Run lint and typecheck
- [ ] Run build
- [ ] Generate final report
</task_progress>
</write_to_file>