/**
 * Journey Page - Living Journey Dashboard
 * Shows user's path, strengths, and personal growth
 */

import { useAuth } from "@/contexts/AuthContext";
import { useLivingDashboard, useUserSummary, useDailyPurpose } from "@/hooks/useLivingEngine";
import { useProfile } from "@/hooks";
import {
  Compass,
  Heart,
  Sparkles,
  Trophy,
  Target,
  TrendingUp,
  Users,
  BookOpen,
  Sun,
  Smile,
  Meh,
  Moon,
  Cloud,
  type LucideIcon,
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

// ── Components ────────────────────────────────────────────────────────────────

function JourneyHeader({ summary, profile }: { summary: any; profile: any }) {
  if (!summary) return null;

  return (
    <div className="cosmic-card p-6 mb-6 bg-cosmic-terracotta/10">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-16 h-16 rounded-2xl bg-cosmic-terracotta flex items-center justify-center shrink-0">
          <Compass size={32} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">
            YOUR JOURNEY
          </h1>
          <p className="text-sm text-muted-foreground capitalize">
            {summary.path_type?.replace('_', ' ')} Path
          </p>
        </div>
      </div>

      {summary.strengths && summary.strengths.length > 0 && (
        <div className="mb-4">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-2">YOUR STRENGTHS</div>
          <div className="flex flex-wrap gap-2">
            {summary.strengths.map((strength: string, idx: number) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-full bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold capitalize"
              >
                {strength.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={14} className="text-cosmic-gold" />
            <div className="text-xs text-muted-foreground font-sans tabular-nums">QUESTS</div>
          </div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">
            {summary.completed_quests}/{summary.total_quests}
          </div>
          <div className="text-xs text-muted-foreground">{summary.completion_rate}% completion</div>
        </div>

        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-2 mb-1">
            <Users size={14} className="text-cosmic-gold" />
            <div className="text-xs text-muted-foreground font-sans tabular-nums">FRIENDS</div>
          </div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">
            {summary.relationships}
          </div>
          <div className="text-xs text-muted-foreground">{summary.close_friends} close</div>
        </div>

        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-2 mb-1">
            <BookOpen size={14} className="text-cosmic-gold" />
            <div className="text-xs text-muted-foreground font-sans tabular-nums">GUILDS</div>
          </div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">
            {summary.guilds}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={14} className="text-cosmic-gold" />
            <div className="text-xs text-muted-foreground font-sans tabular-nums">DISCOVERIES</div>
          </div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">
            {summary.discoveries}
          </div>
        </div>
      </div>
    </div>
  );
}

function MoodSection({ currentMood }: { currentMood: string | null }) {
  if (!currentMood) return null;

  const moodIcons: Record<string, LucideIcon> = {
    great: Sparkles,
    good: Smile,
    okay: Meh,
    low: Moon,
    struggling: Cloud,
  };

  const moodColors: Record<string, string> = {
    great: "text-cosmic-gold",
    good: "text-cosmic-gold",
    okay: "text-muted-foreground",
    low: "text-cosmic-terracotta",
    struggling: "text-cosmic-terracotta",
  };

  const MoodIcon = moodIcons[currentMood] ?? Sun;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Heart size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">Current mood</h2>
      </div>

      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <MoodIcon size={36} className={moodColors[currentMood] ?? "text-cosmic-text"} aria-hidden="true" />
        </div>
        <div>
          <div className={`text-lg font-semibold capitalize ${moodColors[currentMood] || "text-cosmic-text"}`}>
            {currentMood.replace('_', ' ')}
          </div>
          <div className="text-xs text-muted-foreground">
            Your emotional state shapes your journey
          </div>
        </div>
      </div>
    </div>
  );
}

function KingdomJourneySection({ kingdomDay, kingdomYear }: { kingdomDay: number; kingdomYear: number }) {
  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">KINGDOM JOURNEY</h2>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground font-sans tabular-nums">CURRENT DAY</span>
            <span className="text-sm text-cosmic-gold font-sans tabular-nums">Day {kingdomDay}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-card overflow-hidden">
            <div 
              className="h-full bg-cosmic-terracotta transition-[width] duration-500"
              style={{ width: `${(kingdomDay % 90) / 90 * 100}%` }}
            />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {90 - (kingdomDay % 90)} days until next season
          </div>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">YEAR</div>
          <div className="text-2xl font-orbitron font-bold text-cosmic-text">{kingdomYear}</div>
          <div className="text-xs text-muted-foreground mt-1">
            Year {kingdomYear} of the Kingdom
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Journey() {
  const { user } = useAuth();
  const { data: dashboard } = useLivingDashboard();
  const { data: profile } = useProfile(user?.id);
  
  const summary = useUserSummary(dashboard?.dashboard);
  const dailyPurpose = useDailyPurpose(dashboard?.dashboard);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center">
              <Compass size={24} className="text-cosmic-space" />
            </div>
            <div>
              <h1 className="text-3xl font-orbitron font-bold    text-cosmic-text ">
                JOURNEY
              </h1>
              <p className="text-xs text-muted-foreground font-sans tabular-nums">
                Your path through the kingdom
              </p>
            </div>
          </div>

          {/* Journey Stats */}
          {summary && <JourneyHeader summary={summary} profile={profile} />}

          {/* Daily Purpose */}
          {dailyPurpose && (
            <div className="cosmic-card p-5 mb-6 bg-cosmic-gold/10 border-border">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-cosmic-gold flex items-center justify-center shrink-0">
                  <Target size={18} className="text-cosmic-space" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-orbitron font-bold text-cosmic-gold mb-1">TODAY'S PURPOSE</h3>
                  <p className="text-sm text-cosmic-text/80 leading-relaxed mb-2">
                    {dailyPurpose.message}
                  </p>
                  <p className="text-xs text-muted-foreground italic">
                    {dailyPurpose.suggested_action}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Mood Section */}
          {summary?.current_mood && (
            <MoodSection currentMood={summary.current_mood} />
          )}

          {/* Kingdom Journey */}
          {summary && (
            <KingdomJourneySection 
              kingdomDay={summary.kingdom_day} 
              kingdomYear={summary.kingdom_year} 
            />
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}