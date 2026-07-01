// ─── Personalized Sanctuary ───────────────────────────────────────────────────
// Each member's home is unique based on:
// - mood
// - goals
// - active quests
// - friendships
// - guild activity
// - milestones
// - world events

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWorldState, SEASON_THEMES } from "@/lib/worldEngine";
import { recommendationEngine } from "@/lib/recommendationEngine";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, Heart, Target, Users, Calendar, Compass,
  BookOpen, Trophy, Star, ArrowRight, RefreshCw, Home
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type {
  Profile, Quest, Relationship, Creation, Guild,
  Recommendation, KingdomEvent, Milestone
} from "@/types";

// ─── Sanctuary Theme Based on Mood ────────────────────────────────────────────

function getSanctuaryTheme(mood: string | undefined, season: string) {
  const seasonTheme = SEASON_THEMES[season as keyof typeof SEASON_THEMES] || SEASON_THEMES.spring;
  
  const moodThemes: Record<string, {
    gradient: string;
    icon: string;
    message: string;
    accent: string;
  }> = {
    happy: {
      gradient: "from-cosmic-gold/20 to-cosmic-terracotta/20",
      icon: "☀️",
      message: "Your sanctuary radiates warmth today",
      accent: "text-cosmic-gold"
    },
    calm: {
      gradient: "from-blue-500/10 to-cosmic-gold/10",
      icon: "🌊",
      message: "Peace fills your sanctuary",
      accent: "text-blue-400"
    },
    creative: {
      gradient: "from-cosmic-terracotta/20 to-cosmic-gold/20",
      icon: "🎨",
      message: "Your creative energy flows freely",
      accent: "text-cosmic-terracotta"
    },
    reflective: {
      gradient: "from-purple-500/10 to-cosmic-gold/10",
      icon: "🌙",
      message: "A quiet space for contemplation",
      accent: "text-purple-400"
    },
    energetic: {
      gradient: "from-orange-500/20 to-cosmic-gold/20",
      icon: "⚡",
      message: "Your sanctuary buzzes with energy",
      accent: "text-orange-400"
    },
    neutral: {
      gradient: seasonTheme.colors.map(c => `${c}20`).join(" "),
      icon: "✨",
      message: "Welcome to your sanctuary",
      accent: "text-cosmic-gold"
    }
  };

  return moodThemes[mood || "neutral"] || moodThemes.neutral;
}

// ─── Sanctuary Greeting ───────────────────────────────────────────────────────

function SanctuaryGreeting({ profile, worldState }: { profile: Profile | null; worldState: any }) {
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const worldTimeInfo = worldState.getWorldTimeInfo();
  
  const theme = getSanctuaryTheme(undefined, worldState.current_season);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`cosmic-card p-6 bg-gradient-to-br ${theme.gradient} border-cosmic-gold/20 relative overflow-hidden`}
    >
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cosmic-gold/30 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-cosmic-terracotta/30 rounded-full blur-2xl animate-pulse" />
      </div>

      <div className="relative z-10">
        <div className="flex items-start gap-4">
          <div className="text-4xl">{worldTimeInfo.icon}</div>
          <div className="flex-1">
            <h2 className="text-xl font-orbitron font-bold text-cosmic-text mb-2">
              {timeGreeting}, {profile?.display_name || profile?.username || "Traveler"}
            </h2>
            <p className="text-sm text-cosmic-text/70 mb-1">{theme.message}</p>
            <p className="text-xs text-cosmic-text/50 font-mono">
              {worldState.current_season.charAt(0).toUpperCase() + worldState.current_season.slice(1)} • {worldState.current_weather}
            </p>
          </div>
        </div>

        {/* World mood indicator */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex-1 h-1 bg-cosmic-space/40 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
              style={{ width: "75%" }}
            />
          </div>
          <span className="text-[10px] text-cosmic-text/40 font-mono uppercase tracking-wider">
            {worldState.world_mood}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Active Quest Display ──────────────────────────────────────────────────────

function ActiveQuestCard({ quest, onComplete }: { quest: Quest | null; onComplete: () => void }) {
  if (!quest) return null;

  const difficultyColors = {
    easy: "from-green-500/20 to-green-400/20 border-green-400/30",
    medium: "from-blue-500/20 to-blue-400/20 border-blue-400/30",
    hard: "from-purple-500/20 to-purple-400/20 border-purple-400/30",
    epic: "from-cosmic-gold/20 to-cosmic-terracotta/20 border-cosmic-gold/30"
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`cosmic-card p-5 bg-gradient-to-br ${difficultyColors[quest.difficulty]}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/20 flex items-center justify-center shrink-0">
          <Target size={20} className="text-cosmic-gold" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {quest.difficulty} quest
            </span>
            <span className="text-[10px] text-cosmic-text/40">•</span>
            <span className="text-[10px] text-cosmic-text/40 font-mono">+{quest.xp_reward} XP</span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{quest.title}</h4>
          <p className="text-xs text-cosmic-text/60 mb-3">{quest.description}</p>
          
          {/* Progress bar */}
          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
              />
            </div>
            <span className="text-xs text-cosmic-text/40 font-mono">
              {quest.progress}/{quest.max_progress}
            </span>
          </div>

          <button 
            onClick={onComplete}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all"
          >
            Continue Quest
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Friendship Spotlight ──────────────────────────────────────────────────────

function FriendshipSpotlight({ friends }: { friends: Relationship[] }) {
  const navigate = useNavigate();
  const activeFriends = friends.slice(0, 3);

  if (activeFriends.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Heart size={18} className="text-cosmic-terracotta" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          YOUR CIRCLE
        </h3>
      </div>

      <div className="space-y-2">
        {activeFriends.map((friend, i) => (
          <motion.div
            key={friend.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(`/profile/${friend.related_user_id}`)}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/10 cursor-pointer hover:border-cosmic-terracotta/30 transition-all"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0">
              {friend.related_user?.avatar_url ? (
                <img src={friend.related_user.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
              ) : (
                <Users size={16} className="text-cosmic-terracotta" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text">
                {friend.related_user?.display_name || friend.related_user?.username}
              </p>
              <p className="text-[10px] text-cosmic-text/50 capitalize">
                {friend.type.replace(/_/g, " ")}
              </p>
            </div>
            <ArrowRight size={14} className="text-cosmic-text/30" />
          </motion.div>
        ))}
      </div>

      {friends.length > 3 && (
        <button 
          onClick={() => navigate("/relationships")}
          className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-lg text-cosmic-terracotta text-xs font-orbitron tracking-wider hover:bg-cosmic-terracotta/10 transition-all"
        >
          View all {friends.length} connections
          <ArrowRight size={12} />
        </button>
      )}
    </motion.div>
  );
}

// ─── Guild Activity ────────────────────────────────────────────────────────────

function GuildActivity({ guilds }: { guilds: Guild[] }) {
  const navigate = useNavigate();
  const activeGuilds = guilds.slice(0, 2);

  if (activeGuilds.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Home size={18} className="text-cosmic-gold" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          YOUR GUILDS
        </h3>
      </div>

      <div className="space-y-2">
        {activeGuilds.map((guild, i) => (
          <motion.div
            key={guild.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(`/guilds/${guild.id}`)}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10 cursor-pointer hover:border-cosmic-gold/30 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/20 flex items-center justify-center shrink-0">
              <Home size={16} className="text-cosmic-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text">{guild.name}</p>
              <p className="text-[10px] text-cosmic-text/50">
                {guild.member_count} members
              </p>
            </div>
            <ArrowRight size={14} className="text-cosmic-text/30" />
          </motion.div>
        ))}
      </div>

      {guilds.length > 2 && (
        <button 
          onClick={() => navigate("/guilds")}
          className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-lg text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/10 transition-all"
        >
          View all {guilds.length} guilds
          <ArrowRight size={12} />
        </button>
      )}
    </motion.div>
  );
}

// ─── Recommendations Preview ───────────────────────────────────────────────────

function RecommendationsPreview({ recommendations }: { recommendations: Recommendation[] }) {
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
      case "guild": return "text-blue-400";
      case "quest": return "text-purple-400";
      case "learning": return "text-green-400";
      case "collaboration": return "text-orange-400";
      default: return "text-cosmic-gold";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={18} className="text-cosmic-gold" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          SUGGESTED FOR YOU
        </h3>
      </div>

      <div className="space-y-2">
        {topRecs.map((rec, i) => (
          <motion.div
            key={rec.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(rec.action_route)}
            className="flex items-start gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 cursor-pointer hover:border-cosmic-gold/30 transition-all"
          >
            <div className={`w-8 h-8 rounded-lg bg-cosmic-space/30 border border-cosmic-gold/20 flex items-center justify-center shrink-0 ${getTypeColor(rec.type)}`}>
              {getTypeIcon(rec.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text mb-0.5">{rec.title}</p>
              <p className="text-[10px] text-cosmic-text/60 line-clamp-2">{rec.reason}</p>
            </div>
            <div className="text-[10px] text-cosmic-gold font-mono">
              {rec.match_score}%
            </div>
          </motion.div>
        ))}
      </div>

      <button 
        onClick={() => navigate("/explore")}
        className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-lg text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/10 transition-all"
      >
        View all suggestions
        <ArrowRight size={12} />
      </button>
    </motion.div>
  );
}

// ─── Milestone Display ─────────────────────────────────────────────────────────

function MilestoneDisplay({ milestones }: { milestones: Milestone[] }) {
  const recent = milestones.slice(0, 3);

  if (recent.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={18} className="text-cosmic-gold" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          RECENT MILESTONES
        </h3>
      </div>

      <div className="space-y-2">
        {recent.map((milestone, i) => (
          <motion.div
            key={milestone.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10"
          >
            <div className="text-2xl">{milestone.icon || "🏆"}</div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-cosmic-text">{milestone.title}</p>
              <p className="text-[10px] text-cosmic-text/50">
                {new Date(milestone.achieved_at).toLocaleDateString()}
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
  const worldState = useWorldState();
  const navigate = useNavigate();

  // Placeholder data - will be connected to real hooks
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [friends, setFriends] = useState<Relationship[]>([]);
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);

  // TODO: Connect to real data hooks
  useEffect(() => {
    // Placeholder: Load mock data
    // In production, these will be real queries
  }, []);

  // Generate recommendations based on current context
  useEffect(() => {
    if (!profile) return;

    const recs = recommendationEngine.generateAllRecommendations(
      profile.user_id,
      profile,
      {
        users: [], // TODO: Add available users
        creations: [], // TODO: Add available creations
        guilds: guilds,
        quests: [], // TODO: Add available quests
        relationships: friends,
        worldState: worldState
      }
    );

    setRecommendations(recs);
  }, [profile, friends, guilds, worldState]);

  return (
    <div className="space-y-4">
      {/* Personalized Greeting */}
      <SanctuaryGreeting profile={profile} worldState={worldState} />

      {/* Active Quest */}
      <ActiveQuestCard quest={activeQuest} onComplete={() => navigate("/quests")} />

      {/* Recommendations */}
      <RecommendationsPreview recommendations={recommendations} />

      {/* Friendships */}
      <FriendshipSpotlight friends={friends} />

      {/* Guild Activity */}
      <GuildActivity guilds={guilds} />

      {/* Milestones */}
      <MilestoneDisplay milestones={milestones} />
    </div>
  );
}