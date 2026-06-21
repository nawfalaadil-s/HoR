import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useHappiness } from "@/contexts/HappinessContext";
import { MOOD_INTENT_MAP, INTENT_DETAILS } from "@/types/happiness";
import {
  Sparkles, Heart, ArrowRight, BookOpen, Users,
  Target, Compass, Sun, Moon, Star, Zap
} from "lucide-react";

// ─── Mood Banner ───────────────────────────────────────────────────────────────
function MoodBanner() {
  const { moodState, moodResponse } = useHappiness();
  const navigate = useNavigate();

  if (!moodState.currentMood || !moodResponse) return null;

  const moodData = MOOD_INTENT_MAP[moodState.currentMood];

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className={`relative rounded-xl bg-gradient-to-br ${moodResponse.adaptiveTheme.gradient} 
        border border-cosmic-gold/20 p-4 overflow-hidden`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/20 
          flex items-center justify-center text-xl shrink-0">
          {moodData.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-cosmic-text">
            {moodResponse.greeting}
          </p>
          <p className="text-xs text-cosmic-text/60 line-clamp-1">
            {moodResponse.suggestion}
          </p>
        </div>
        {moodState.currentIntent && (
          <button
            onClick={() => navigate(INTENT_DETAILS[moodState.currentIntent].route)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 
              border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron 
              hover:bg-cosmic-gold/20 transition-all shrink-0"
          >
            Go
            <ArrowRight size={10} />
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Quick Actions (mood-adaptive) ─────────────────────────────────────────────
function QuickActions() {
  const { moodState, moodResponse } = useHappiness();
  const navigate = useNavigate();

  if (!moodState.currentMood || !moodResponse) return null;

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-orbitron text-cosmic-text/40 tracking-wider uppercase flex items-center gap-1.5">
        <Sparkles size={10} className={moodResponse.adaptiveTheme.accent} />
        Mood-matched suggestions
      </p>
      <div className="grid grid-cols-2 gap-2">
        {moodResponse.recommendedActions.slice(0, 4).map((action, i) => (
          <motion.button
            key={action}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="p-2.5 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10 
              hover:border-cosmic-gold/30 hover:bg-cosmic-space/30 transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <div className={`w-5 h-5 rounded-full bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/20 
                flex items-center justify-center shrink-0`}>
                <ArrowRight size={8} className={moodResponse.adaptiveTheme.accent} />
              </div>
              <span className="text-[11px] text-cosmic-text/70 group-hover:text-cosmic-text transition-colors leading-tight">
                {action}
              </span>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

// ─── Adaptive Navigation Suggestions ───────────────────────────────────────────
function AdaptiveNav() {
  const { moodState, moodResponse } = useHappiness();
  const navigate = useNavigate();

  if (!moodState.currentMood || !moodResponse) return null;

  const socialRoutes = moodResponse.socialPreference === "together"
    ? [
        { label: "Guilds", icon: Users, route: "/guilds", desc: "Connect with communities" },
        { label: "Explore", icon: Compass, route: "/explore", desc: "Discover new people" },
      ]
    : moodResponse.socialPreference === "solo"
    ? [
        { label: "Journey", icon: BookOpen, route: "/journey", desc: "Your personal path" },
        { label: "Creations", icon: Star, route: "/creations", desc: "Your creations" },
      ]
    : [
        { label: "Kingdom", icon: Compass, route: "/kingdom", desc: "Explore the realm" },
        { label: "Guilds", icon: Users, route: "/guilds", desc: "Join communities" },
      ];

  const energyRoutes = moodResponse.energyLevel === "high"
    ? [
        { label: "Quests", icon: Target, route: "/kingdom/quest-grounds", desc: "Take on challenges" },
        { label: "Create", icon: Zap, route: "/creations", desc: "Make something" },
      ]
    : moodResponse.energyLevel === "low"
    ? [
        { label: "Garden", icon: Sun, route: "/kingdom/journey-garden", desc: "Find peace" },
        { label: "Cassie", icon: Heart, route: "/cassie", desc: "Gentle guidance" },
      ]
    : [
        { label: "Library", icon: BookOpen, route: "/kingdom/cassies-library", desc: "Learn something" },
        { label: "Impact", icon: Heart, route: "/impact", desc: "Make a difference" },
      ];

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-orbitron text-cosmic-text/40 tracking-wider uppercase">
        Based on your mood
      </p>
      <div className="grid grid-cols-2 gap-2">
        {[...socialRoutes, ...energyRoutes].slice(0, 4).map((item, i) => (
          <motion.button
            key={item.label}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(item.route)}
            className="flex items-center gap-2.5 p-2.5 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10 
              hover:border-cosmic-gold/30 hover:bg-cosmic-space/30 transition-all text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cosmic-gold/10 to-cosmic-terracotta/10 
              border border-cosmic-gold/20 flex items-center justify-center shrink-0">
              <item.icon size={14} className="text-cosmic-gold" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                {item.label}
              </div>
              <div className="text-[9px] text-cosmic-text/40">{item.desc}</div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

// ─── Main Adaptive Content Component ───────────────────────────────────────────
export default function AdaptiveContent() {
  const { hasActiveMood } = useHappiness();

  if (!hasActiveMood) return null;

  return (
    <AnimatePresence>
      <div className="space-y-4">
        <MoodBanner />
        <QuickActions />
        <AdaptiveNav />
      </div>
    </AnimatePresence>
  );
}