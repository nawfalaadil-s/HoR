import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sword, Shield, Trophy, Target, Zap, ChevronRight,
  Star, Flame, Crown, Users
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Adventure Particles ───────────────────────────────────────────────────────
function AdventureParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(18)].map((_, i) => (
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
            opacity: [0, 0.8, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 3,
            delay: Math.random() * 2,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-cosmic-terracotta  " />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Active Quests ─────────────────────────────────────────────────────────────
function ActiveQuests() {
  const navigate = useNavigate();
  const quests = [
    { title: "Dragon's Challenge", difficulty: "Epic", reward: "1000 XP", progress: 45, participants: 12 },
    { title: "Mystery of the Ancient Ruins", difficulty: "Hard", reward: "500 XP", progress: 78, participants: 8 },
    { title: "Guild Defense Mission", difficulty: "Medium", reward: "300 XP", progress: 30, participants: 23 },
  ];

  const difficultyColors = {
    Easy: "bg-green-400",
    Medium: "bg-blue-400",
    Hard: "bg-cosmic-terracotta",
    Epic: "bg-cosmic-terracotta",
  };

  return (
    <GlassCard className="p-6 bg-cosmic-terracotta/10 border-cosmic-terracotta/30 relative overflow-hidden">
      <AdventureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
            <Sword size={20} className="text-foreground" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Active Quests</h3>
        </div>

        <div className="space-y-3">
          {quests.map((quest, i) => (
            <motion.div
              key={quest.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-cosmic-terracotta/30 cursor-pointer hover:border-cosmic-terracotta/30 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-cosmic-terracotta transition-colors">
                    {quest.title}
                  </h4>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-full ${difficultyColors[quest.difficulty as keyof typeof difficultyColors]} text-cosmic-space text-[11px] font-sans`}>
                      {quest.difficulty}
                    </span>
                    <span className="text-xs text-muted-foreground">{quest.participants} adventurers</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground group-hover:text-cosmic-terracotta group-hover:translate-x-1 transition-all" />
              </div>
              <div className="h-1.5 bg-card rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-cosmic-terracotta"
                  initial={{ width: 0 }}
                  animate={{ width: `${quest.progress}%` }}
                  transition={{ duration: 1, delay: i * 0.2 }}
                />
              </div>
            </motion.div>
          ))}
        </div>

<button
          onClick={() => navigate("/kingdom/quest-grounds")}
 className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/30 text-cosmic-terracotta text-xs font-orbitron hover:bg-cosmic-terracotta/20 transition-all duration-300"
        >
View All Quests
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Battle Arenas ─────────────────────────────────────────────────────────────
function BattleArenas() {
  const navigate = useNavigate();
  const [activeArena, setActiveArena] = useState(0);

  const arenas = [
    { name: "Crystal Arena", type: "PvP", players: 24, status: "Open" },
    { name: "Challenge Chamber", type: "Solo", players: 1, status: "Available" },
    { name: "Guild Wars", type: "Group", players: 12, status: "Starting Soon" },
  ];

  return (
    <GlassCard className="p-6 bg-cosmic-terracotta/10 border-cosmic-terracotta/30 relative overflow-hidden">
      <AdventureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
            <Shield size={20} className="text-foreground" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Battle Arenas</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeArena}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-cosmic-terracotta/30">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                    {arenas[activeArena].name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Target size={12} />
                    {arenas[activeArena].type} Mode
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full bg-cosmic-terracotta/10 text-[11px] font-sans text-cosmic-terracotta">
                  {arenas[activeArena].status}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users size={12} />
                  {arenas[activeArena].players} players
                </span>
                <Flame size={12} className="text-cosmic-terracotta" />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-2 mb-4">
          {arenas.map((arena, i) => (
            <button
              key={arena.name}
              onClick={() => setActiveArena(i)}
              className={`flex-1 py-2 rounded-lg text-xs font-orbitron transition-all duration-300 ${
                activeArena === i
                  ? "bg-cosmic-terracotta/20 border border-cosmic-terracotta/30 text-cosmic-terracotta"
                  : "bg-cosmic-space/20 border border-cosmic-terracotta/30 text-muted-foreground hover:border-cosmic-terracotta/30"
              }`}
            >
              {arena.name.split(" ")[0]}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate("/games")}
 className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/30 text-cosmic-terracotta text-xs font-orbitron hover:bg-cosmic-terracotta/20 transition-all duration-300"
        >
          Enter Arena
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Treasure Hunts ────────────────────────────────────────────────────────────
function TreasureHunts() {
  const navigate = useNavigate();
  const hunts = [
    { name: "Golden Compass Hunt", treasures: 15, difficulty: "Medium", timeLeft: "2h 30m" },
    { name: "Mystic Relic Search", treasures: 8, difficulty: "Hard", timeLeft: "5h 15m" },
    { name: "Community Treasure", treasures: 25, difficulty: "Easy", timeLeft: "1d 4h" },
  ];

  return (
    <GlassCard className="p-6 bg-cosmic-terracotta/10 border-cosmic-terracotta/30 relative overflow-hidden">
      <AdventureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
            <Trophy size={20} className="text-foreground" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Treasure Hunts</h3>
        </div>

        <div className="space-y-3">
          {hunts.map((hunt, i) => (
            <motion.div
              key={hunt.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-cosmic-terracotta/30 cursor-pointer hover:border-cosmic-terracotta/30 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-cosmic-terracotta transition-colors">
                    {hunt.name}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Star size={12} className="text-cosmic-terracotta" />
                      {hunt.treasures} treasures
                    </span>
                    <span>{hunt.difficulty}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground mb-1">Time Left</div>
                  <div className="text-xs font-orbitron text-cosmic-terracotta">{hunt.timeLeft}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/explore")}
 className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/30 text-cosmic-terracotta text-xs font-orbitron hover:bg-cosmic-terracotta/20 transition-all duration-300"
        >
          Join Treasure Hunt
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Quest Grounds Page ───────────────────────────────────────────────────
export default function QuestGrounds() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-background" />
        <AdventureParticles />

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
                transition={{ duration: 14, ease: "linear" }}
              >
                <Sword size={32} className="text-cosmic-terracotta" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold     text-cosmic-text ">
                QUEST GROUNDS
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 14, ease: "linear" }}
              >
                <Sword size={32} className="text-cosmic-terracotta" />
              </motion.div>
            </div>
            <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto">
              Challenges and adventures for the brave. Embark on epic quests, 
              battle in arenas, and hunt for legendary treasures.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Quests */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <ActiveQuests />
            </motion.div>

            {/* Battle Arenas */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <BattleArenas />
            </motion.div>

            {/* Treasure Hunts */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <TreasureHunts />
            </motion.div>
          </div>

          {/* Grounds Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-4 flex items-center gap-2">
                <Star size={16} className="text-cosmic-terracotta" />
                GROUNDS FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Active Quests", desc: "Embark on challenging adventures" },
                  { title: "Battle Arenas", desc: "Test your skills in competitive combat" },
                  { title: "Treasure Hunts", desc: "Discover rare and valuable treasures" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/30"
                  >
                    <h4 className="text-sm font-semibold text-cosmic-text mb-2">{feature.title}</h4>
                    <p className="text-xs text-muted-foreground">{feature.desc}</p>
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