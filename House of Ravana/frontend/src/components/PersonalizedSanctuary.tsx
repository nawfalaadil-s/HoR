// ─── Personalized Sanctuary ───────────────────────────────────────────────────
// Each member's home is unique based on:
// - mood
// - goals
// - active quests
// - friendships
// - guild activity
// - milestones
// - world events

import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedExperience } from "@/hooks/useLivingEngine";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, Heart, Target, Users, Compass,
  BookOpen, Trophy, Star, ArrowRight, Home,
  Sun, Waves, Palette, Moon, Zap, type LucideIcon
} from "lucide-react";
import { motion } from "framer-motion";

// ─── Sanctuary Theme Based on Mood ────────────────────────────────────────────

function getSanctuaryTheme(mood: string | undefined, season: string) {
  const moodThemes: Record<string, {
    gradient: string;
    icon: LucideIcon;
    message: string;
    accent: string;
  }> = {
    happy: {
      gradient: "bg-cosmic-gold/20",
      icon: Sun,
      message: "Your sanctuary radiates warmth today",
      accent: "text-cosmic-gold"
    },
    calm: {
      gradient: "bg-cosmic-gold/5",
      icon: Waves,
      message: "Peace fills your sanctuary",
      accent: "text-cosmic-gold"
    },
    creative: {
      gradient: "bg-cosmic-terracotta/20",
      icon: Palette,
      message: "Your creative energy flows freely",
      accent: "text-cosmic-terracotta"
    },
    reflective: {
      gradient: "bg-cosmic-terracotta/10",
      icon: Moon,
      message: "A quiet space for contemplation",
      accent: "text-cosmic-terracotta"
    },
    energetic: {
      gradient: "bg-cosmic-terracotta/20",
      icon: Zap,
      message: "Your sanctuary buzzes with energy",
      accent: "text-cosmic-terracotta"
    },
    neutral: {
      gradient: "bg-cosmic-gold/10",
      icon: Sparkles,
      message: "Welcome to your sanctuary",
      accent: "text-cosmic-gold"
    }
  };

  return moodThemes[mood || "neutral"] || moodThemes.neutral;
}

// ─── Sanctuary Greeting ───────────────────────────────────────────────────────

function SanctuaryGreeting({ profile, unifiedData }: { profile: any; unifiedData: any }) {
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const status = unifiedData?.kingdom_status || {};
  const theme = getSanctuaryTheme(unifiedData?.user_context?.current_mood, status.season || "spring");
  const ThemeIcon = theme.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`cosmic-card p-4 ${theme.gradient} border-border relative overflow-hidden`}
    >
      <div className="relative z-10">
        <div className="flex items-start gap-4">
          <ThemeIcon size={36} className={`${theme.accent} shrink-0`} aria-hidden="true" />
          <div className="flex-1">
            <h2 className="text-xl font-orbitron font-bold text-cosmic-text mb-2">
              {timeGreeting}, {profile?.display_name || profile?.username || "Traveler"}
            </h2>
            <p className="text-sm text-cosmic-text/70 mb-1">{unifiedData?.daily_purpose?.message || theme.message}</p>
            <p className="text-xs text-muted-foreground font-sans tabular-nums capitalize">
              {status.season || "Unknown Season"} • Day {status.day || 1}
            </p>
          </div>
        </div>

        {/* World mood indicator */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex-1 h-1 bg-card rounded-full overflow-hidden">
            <div 
              className="h-full bg-cosmic-terracotta"
              style={{ width: `${status.season_progress || 50}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground font-sans tabular-nums  ">
            {status.world_mood || "neutral"}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Friendship Spotlight ──────────────────────────────────────────────────────

function FriendshipSpotlight({ connections }: { connections: any[] }) {
  const navigate = useNavigate();
  const activeFriends = connections.slice(0, 3);

  if (activeFriends.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <Heart size={18} className="text-cosmic-terracotta" />
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
          YOUR CIRCLE
        </h3>
      </div>

      <div className="space-y-2">
        {activeFriends.map((conn, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => {
              if (conn.user_id) {
                navigate(`/profile/${conn.user_id}`);
              }
            }}
            className={`flex items-center gap-3 p-3 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/10 transition-colors ${conn.user_id ? "cursor-pointer hover:border-cosmic-terracotta/30" : "cursor-not-allowed opacity-70"}`}
          >
            <div className="w-10 h-10 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center shrink-0">
              <Users size={16} className="text-cosmic-terracotta" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text">
                {conn.person || "Someone"}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                {conn.connection || (conn.type ? conn.type.replace(/_/g, " ") : "")}
              </p>
            </div>
            <ArrowRight size={14} className="text-muted-foreground" />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Recommendations Preview ───────────────────────────────────────────────────

function RecommendationsPreview({ recommendations }: { recommendations: any[] }) {
  const navigate = useNavigate();
  const topRecs = recommendations.slice(0, 2);

  if (topRecs.length === 0) return null;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "person": return <Users size={16} />;
      case "project": return <BookOpen size={16} />;
      case "guild": return <Home size={16} />;
      case "quest": return <Target size={16} />;
      case "learning": return <Star size={16} />;
      case "collaboration": return <Users size={16} />;
      default: return <Compass size={16} />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "person": return "text-cosmic-terracotta";
      case "project": return "text-cosmic-gold";
      case "guild": return "text-cosmic-gold";
      case "quest": return "text-cosmic-terracotta";
      case "learning": return "text-cosmic-text/70";
      case "collaboration": return "text-cosmic-terracotta";
      default: return "text-cosmic-gold";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={18} className="text-cosmic-gold" />
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
          Suggested for you
        </h3>
      </div>

      <div className="space-y-2">
        {topRecs.map((rec, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(rec.action || "/")}
            className="flex items-start gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-border cursor-pointer hover:border-border transition-colors"
          >
            <div className={`w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center shrink-0 ${getTypeColor(rec.type || "")}`}>
              {getTypeIcon(rec.type || "")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text mb-0.5">{rec.title || ""}</p>
              <p className="text-xs text-muted-foreground line-clamp-2">{rec.description || ""}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Milestone Display ─────────────────────────────────────────────────────────

function MilestoneDisplay({ milestones }: { milestones: any[] }) {
  const recent = milestones.slice(0, 3);

  if (recent.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={18} className="text-cosmic-gold" />
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
          RECENT MILESTONES
        </h3>
      </div>

      <div className="space-y-2">
        {recent.map((milestone, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-gold/5 border border-border"
          >
            <div className="text-2xl">{milestone.icon || "🏆"}</div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-cosmic-text">{milestone.title || ""}</p>
              <p className="text-xs text-muted-foreground">
                {milestone.achieved_at ? new Date(milestone.achieved_at).toLocaleDateString() : ""}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Main Personalized Sanctuary Component ─────────────────────────────────────

export default function PersonalizedSanctuary() {
  const { profile } = useAuth();
  const { data: unifiedData, isLoading } = useUnifiedExperience();

  const { recommendations, connections, milestones } = useMemo(() => {
    if (!unifiedData) return { recommendations: [], connections: [], milestones: [] };

    return {
      recommendations: unifiedData.recommendations || [],
      connections: unifiedData.connections || [],
      milestones: (unifiedData.surprises || []).map((s: any) => ({
        title: s.title || "",
        achieved_at: s.occurred_at || null,
        icon: s.type === "friendship_grew" ? "🤝" : "⭐"
      }))
    };
  }, [unifiedData]);

  if (isLoading || !unifiedData) {
    return <div className="text-center py-10 text-muted-foreground text-sm">Loading sanctuary...</div>;
  }

  return (
    <div className="space-y-4 overflow-x-hidden">
      {/* Personalized Greeting */}
      <SanctuaryGreeting profile={profile} unifiedData={unifiedData} />

      {/* Recommendations */}
      <RecommendationsPreview recommendations={recommendations} />

      {/* Friendships */}
      <FriendshipSpotlight connections={connections} />

      {/* Milestones */}
      <MilestoneDisplay milestones={milestones} />
    </div>
  );
}