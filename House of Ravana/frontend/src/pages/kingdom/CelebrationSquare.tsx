import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  PartyPopper, Trophy, Star, Gift, Music, ChevronRight,
  Sparkles, Heart, Zap, Crown, Users
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Festive Particles ─────────────────────────────────────────────────────────
function FestiveParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(22)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{
            x: Math.random() * 100 + "%",
            y: Math.random() * 100 + "%",
            opacity: 0,
          }}
          animate={{
            y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            opacity: [0, 0.9, 0],
          }}
          transition={{
            duration: 3 + Math.random() * 3,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 shadow-lg shadow-pink-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Event Plaza ───────────────────────────────────────────────────────────────
function EventPlaza() {
  const navigate = useNavigate();
  const events = [
    { name: "Monthly Celebration", date: "Every 1st Saturday", attendees: 234, type: "Community" },
    { name: "Achievement Showcase", date: "Bi-weekly", attendees: 156, type: "Recognition" },
    { name: "Festival of Lights", date: "Seasonal", attendees: 512, type: "Special" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-pink-500/10 to-purple-500/10 border-pink-400/30 relative overflow-hidden">
      <FestiveParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 flex items-center justify-center">
            <PartyPopper size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Event Plaza</h3>
        </div>

        <div className="space-y-3">
          {events.map((event, i) => (
            <motion.div
              key={event.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-pink-400/20 cursor-pointer hover:border-pink-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-pink-300 transition-colors">
                    {event.name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-cosmic-text/60">
                    <span>{event.date}</span>
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-cosmic-space text-[10px] font-orbitron">
                      {event.type}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-pink-400 group-hover:translate-x-1 transition-all" />
              </div>
              <div className="flex items-center gap-1 text-xs text-cosmic-text/60">
                <Users size={12} />
                {event.attendees} attending
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/events")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-pink-400/10 border border-pink-400/30 text-pink-300 text-xs font-orbitron tracking-wider hover:bg-pink-400/20 transition-all duration-300"
        >
          View All Events
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Achievement Stage ─────────────────────────────────────────────────────────
function AchievementStage() {
  const navigate = useNavigate();
  const [selectedAchievement, setSelectedAchievement] = useState(0);

  const achievements = [
    { name: "Community Builder", description: "Connected 50+ travelers", rarity: "Epic", icon: Crown },
    { name: "Creative Master", description: "Shared 100 creations", rarity: "Legendary", icon: Trophy },
    { name: "Quest Champion", description: "Completed 25 quests", rarity: "Rare", icon: Star },
  ];

  const rarityColors = {
    Common: "from-gray-400 to-gray-500",
    Rare: "from-blue-400 to-cyan-400",
    Epic: "from-purple-400 to-indigo-400",
    Legendary: "from-yellow-400 to-amber-400",
  };

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-400/30 relative overflow-hidden">
      <FestiveParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center">
            <Trophy size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Achievement Stage</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedAchievement}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-purple-400/20">
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${rarityColors[achievements[selectedAchievement].rarity as keyof typeof rarityColors]} flex items-center justify-center shrink-0`}>
                  {(() => { const Icon = achievements[selectedAchievement].icon; return <Icon size={24} className="text-white" />; })()}
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                    {achievements[selectedAchievement].name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60 mb-2">
                    {achievements[selectedAchievement].description}
                  </p>
                  <span className={`px-2 py-1 rounded-full bg-gradient-to-r ${rarityColors[achievements[selectedAchievement].rarity as keyof typeof rarityColors]} text-cosmic-space text-[10px] font-orbitron`}>
                    {achievements[selectedAchievement].rarity}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-2 mb-4">
          {achievements.map((achievement, i) => (
            <button
              key={achievement.name}
              onClick={() => setSelectedAchievement(i)}
              className={`flex-1 py-2 rounded-lg text-xs font-orbitron transition-all duration-300 ${
                selectedAchievement === i
                  ? "bg-purple-400/20 border border-purple-400/40 text-purple-300"
                  : "bg-cosmic-space/20 border border-purple-400/20 text-cosmic-text/60 hover:border-purple-400/30"
              }`}
            >
              {achievement.name.split(" ")[0]}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate("/impact")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-300 text-xs font-orbitron tracking-wider hover:bg-purple-400/20 transition-all duration-300"
        >
          View Achievements
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Festival Grounds ──────────────────────────────────────────────────────────
function FestivalGrounds() {
  const navigate = useNavigate();
  const [activeFestival, setActiveFestival] = useState(0);

  const festivals = [
    { name: "Spring Bloom Festival", activities: 12, mood: "Joyful", duration: "3 days" },
    { name: "Summer Solstice", activities: 8, mood: "Energetic", duration: "1 day" },
    { name: "Autumn Harvest", activities: 15, mood: "Grateful", duration: "5 days" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-pink-500/10 to-purple-500/10 border-pink-400/30 relative overflow-hidden">
      <FestiveParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 flex items-center justify-center">
            <Music size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Festival Grounds</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeFestival}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-pink-400/20">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                    {festivals[activeFestival].name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-cosmic-text/60">
                    <Heart size={12} className="text-pink-400" />
                    {festivals[activeFestival].mood}
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full bg-pink-400/10 text-[10px] font-orbitron text-pink-300">
                  {festivals[activeFestival].duration}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-cosmic-text/60">
                <span>{festivals[activeFestival].activities} activities</span>
                <Sparkles size={12} className="text-purple-400" />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-2 mb-4">
          {festivals.map((festival, i) => (
            <button
              key={festival.name}
              onClick={() => setActiveFestival(i)}
              className={`flex-1 py-2 rounded-lg text-xs font-orbitron transition-all duration-300 ${
                activeFestival === i
                  ? "bg-purple-400/20 border border-purple-400/40 text-purple-300"
                  : "bg-cosmic-space/20 border border-purple-400/20 text-cosmic-text/60 hover:border-purple-400/30"
              }`}
            >
              {festival.name.split(" ")[0]}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate("/impact")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-pink-400/10 border border-pink-400/30 text-pink-300 text-xs font-orbitron tracking-wider hover:bg-pink-400/20 transition-all duration-300"
        >
          Join Celebrations
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Celebration Square Page ─────────────────────────────────────────────
export default function CelebrationSquare() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-pink-900/20 via-cosmic-space to-purple-900/20" />
        <FestiveParticles />

        {/* Main Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 py-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              >
                <PartyPopper size={32} className="text-pink-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-pink-300 via-purple-200 to-pink-400 bg-clip-text text-transparent">
                CELEBRATION SQUARE
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              >
                <PartyPopper size={32} className="text-purple-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              Where joy and achievements are celebrated. Honor milestones, 
              join festive gatherings, and share in the kingdom's triumphs.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Event Plaza */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <EventPlaza />
            </motion.div>

            {/* Achievement Stage */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <AchievementStage />
            </motion.div>

            {/* Festival Grounds */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <FestivalGrounds />
            </motion.div>
          </div>

          {/* Square Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-pink-400" />
                SQUARE FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Event Plaza", desc: "Join community celebrations and gatherings" },
                  { title: "Achievement Stage", desc: "Honor exceptional accomplishments" },
                  { title: "Festival Grounds", desc: "Experience seasonal festivities" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-pink-400/5 border border-pink-400/20"
                  >
                    <h4 className="text-sm font-semibold text-cosmic-text mb-2">{feature.title}</h4>
                    <p className="text-xs text-cosmic-text/60">{feature.desc}</p>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </MotionWrapper>
  );
}