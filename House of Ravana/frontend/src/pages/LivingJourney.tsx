import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, Hammer, Trophy, Users, BookOpen, Sparkles,
  Clock, Star, Zap, Target, ChevronRight, Calendar,
  TreePine, Gift, Shield, Flame, Music, PartyPopper
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Journey Growth Particles ─────────────────────────────────────────────────
function GrowthParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(25)].map((_, i) => (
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
            opacity: [0, 0.7, 0],
          }}
          transition={{
            duration: 6 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 3,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-cosmic-gold to-cosmic-terracotta shadow-lg shadow-cosmic-gold/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Growth Metric Card ────────────────────────────────────────────────────────
function GrowthMetric({ 
  label, 
  value, 
  icon: Icon, 
  color, 
  description,
  progress 
}: { 
  label: string; 
  value: number; 
  icon: any; 
  color: string;
  description: string;
  progress: number;
}) {
  return (
    <GlassCard className={`p-5 bg-gradient-to-br ${color} border-cosmic-gold/20 relative overflow-hidden group`}>
      <GrowthParticles />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
            <Icon size={24} className="text-cosmic-space" />
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-2xl font-orbitron font-bold text-cosmic-text"
          >
            {value}
          </motion.div>
        </div>
        
        <h3 className="text-sm font-semibold text-cosmic-text mb-1">{label}</h3>
        <p className="text-xs text-cosmic-text/60 mb-3">{description}</p>
        
        <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 1.5, delay: 0.5 }}
          />
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Legacy Timeline ───────────────────────────────────────────────────────────
function LegacyTimeline() {
  const navigate = useNavigate();
  const milestones = [
    { date: "2024", title: "Joined the Kingdom", desc: "Began the journey of growth", icon: Sparkles },
    { date: "2024", title: "First Creation", desc: "Shared ideas with the community", icon: Hammer },
    { date: "2024", title: "Built First Friendship", desc: "Connected with fellow travelers", icon: Heart },
    { date: "2025", title: "Completed First Quest", desc: "Overcame initial challenges", icon: Trophy },
    { date: "2025", title: "Joined a Guild", desc: "Found community in shared purpose", icon: Users },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center">
          <Clock size={20} className="text-cosmic-space" />
        </div>
        <div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Legacy Timeline</h3>
          <p className="text-xs text-cosmic-text/60">Your journey through the kingdom</p>
        </div>
      </div>

      <div className="space-y-4">
        {milestones.map((milestone, i) => (
          <motion.div
            key={milestone.title}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex gap-4 relative"
          >
            {/* Timeline line */}
            {i < milestones.length - 1 && (
              <div className="absolute left-5 top-10 w-0.5 h-16 bg-gradient-to-b from-cosmic-gold/50 to-cosmic-terracotta/50" />
            )}
            
            {/* Icon */}
            <div className="relative z-10">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/20 border border-cosmic-gold/30 flex items-center justify-center">
                <milestone.icon size={18} className="text-cosmic-gold" />
              </div>
            </div>
            
            {/* Content */}
            <div className="flex-1 pb-4">
              <div className="flex items-start justify-between mb-1">
                <h4 className="text-sm font-semibold text-cosmic-text">{milestone.title}</h4>
                <span className="text-[10px] font-mono text-cosmic-text/40">{milestone.date}</span>
              </div>
              <p className="text-xs text-cosmic-text/60">{milestone.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <button
        onClick={() => navigate("/journey")}
        className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/30 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
      >
        View Full Journey
        <ChevronRight size={14} />
      </button>
    </GlassCard>
  );
}

// ─── Personal Milestones ───────────────────────────────────────────────────────
function PersonalMilestones() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState(0);

  const categories = [
    {
      name: "Kindness",
      icon: Heart,
      color: "from-rose-400 to-pink-400",
      milestones: [
        { title: "Helper", desc: "Helped 10 community members", unlocked: true },
        { title: "Guide", desc: "Mentored 5 new travelers", unlocked: true },
        { title: "Guardian", desc: "Supported 25 people", unlocked: false },
      ]
    },
    {
      name: "Creativity",
      icon: Hammer,
      color: "from-orange-400 to-red-400",
      milestones: [
        { title: "Creator", desc: "Published 10 creations", unlocked: true },
        { title: "Innovator", desc: "Built 5 collaborative projects", unlocked: true },
        { title: "Master Artisan", desc: "Created 50 works", unlocked: false },
      ]
    },
    {
      name: "Adventure",
      icon: Trophy,
      color: "from-yellow-400 to-amber-400",
      milestones: [
        { title: "Explorer", desc: "Completed 5 quests", unlocked: true },
        { title: "Champion", desc: "Won 3 competitions", unlocked: false },
        { title: "Legend", desc: "Mastered all challenges", unlocked: false },
      ]
    },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-cosmic-terracotta/5 to-cosmic-gold/5 border-cosmic-gold/20">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
          <Star size={20} className="text-cosmic-space" />
        </div>
        <div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Personal Milestones</h3>
          <p className="text-xs text-cosmic-text/60">Achievements that mark your growth</p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 mb-4">
        {categories.map((cat, i) => (
          <button
            key={cat.name}
            onClick={() => setSelectedCategory(i)}
            className={`flex-1 py-2 rounded-lg text-xs font-orbitron transition-all duration-300 ${
              selectedCategory === i
                ? "bg-cosmic-gold/20 border border-cosmic-gold/40 text-cosmic-gold"
                : "bg-cosmic-space/20 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Milestones */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedCategory}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="space-y-3"
        >
          {categories[selectedCategory].milestones.map((milestone, i) => (
            <div
              key={milestone.title}
              className={`p-4 rounded-xl border transition-all duration-300 ${
                milestone.unlocked
                  ? "bg-cosmic-space/20 border-cosmic-gold/30"
                  : "bg-cosmic-space/10 border-cosmic-gold/10 opacity-60"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${categories[selectedCategory].color} flex items-center justify-center shrink-0 ${!milestone.unlocked ? 'grayscale' : ''}`}>
                  {milestone.unlocked ? (
                    <Star size={16} className="text-white" />
                  ) : (
                    <div className="w-3 h-3 rounded-full border-2 border-cosmic-text/30" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">{milestone.title}</h4>
                  <p className="text-xs text-cosmic-text/60">{milestone.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </AnimatePresence>

      <button
        onClick={() => navigate("/impact")}
        className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/30 text-cosmic-terracotta text-xs font-orbitron tracking-wider hover:bg-cosmic-terracotta/20 transition-all duration-300"
      >
        View All Achievements
        <ChevronRight size={14} />
      </button>
    </GlassCard>
  );
}

// ─── Main Living Journey Page ──────────────────────────────────────────────────
export default function LivingJourney() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  // Journey metrics - these would come from real data
  const journeyMetrics = {
    friendships: 47,
    projects: 23,
    quests: 15,
    communities: 8,
    skills: 12,
    kindness: 89,
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-cosmic-gold/5 via-cosmic-space to-cosmic-terracotta/5" />
        <GrowthParticles />

        {/* Main Content */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 py-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              >
                <TreePine size={32} className="text-cosmic-gold" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-cosmic-gold via-cosmic-terracotta to-cosmic-gold bg-clip-text text-transparent">
                YOUR LIVING JOURNEY
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
              >
                <TreePine size={32} className="text-cosmic-terracotta" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              A journey of growth, connection, and discovery. Every step matters, 
              every connection counts, and every creation leaves a mark.
            </p>
          </motion.div>

          {/* Growth Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <GrowthMetric
                label="Friendships Made"
                value={journeyMetrics.friendships}
                icon={Heart}
                color="from-rose-500/10 to-pink-500/10"
                description="Meaningful connections built"
                progress={75}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GrowthMetric
                label="Projects Built"
                value={journeyMetrics.projects}
                icon={Hammer}
                color="from-orange-500/10 to-red-500/10"
                description="Creations brought to life"
                progress={60}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <GrowthMetric
                label="Quests Completed"
                value={journeyMetrics.quests}
                icon={Trophy}
                color="from-yellow-500/10 to-amber-500/10"
                description="Challenges overcome"
                progress={85}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <GrowthMetric
                label="Communities Joined"
                value={journeyMetrics.communities}
                icon={Users}
                color="from-blue-500/10 to-cyan-500/10"
                description="Guilds and groups united"
                progress={70}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <GrowthMetric
                label="Skills Learned"
                value={journeyMetrics.skills}
                icon={BookOpen}
                color="from-green-500/10 to-emerald-500/10"
                description="Knowledge and abilities gained"
                progress={65}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <GrowthMetric
                label="Kindness Shown"
                value={journeyMetrics.kindness}
                icon={Sparkles}
                color="from-purple-500/10 to-indigo-500/10"
                description="Moments of compassion shared"
                progress={90}
              />
            </motion.div>
          </div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Legacy Timeline */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
            >
              <LegacyTimeline />
            </motion.div>

            {/* Personal Milestones */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 }}
            >
              <PersonalMilestones />
            </motion.div>
          </div>

          {/* Journey Philosophy */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="mt-8"
          >
            <GlassCard className="p-6 text-center bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Sparkles size={20} className="text-cosmic-gold" />
                <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">JOURNEY PHILOSOPHY</h3>
              </div>
              <p className="text-cosmic-text/70 text-sm max-w-2xl mx-auto italic leading-relaxed">
                "Growth is more important than popularity. Every friendship nurtured, every project completed, 
                every quest conquered, and every act of kindness shapes who you become. 
                Your legacy is measured not in numbers, but in the lives you touch."
              </p>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </MotionWrapper>
  );
}