import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Flower, TreePine, Leaf, ChevronRight, Sparkles,
  Star, Zap, Target, Heart
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Nature Particles ──────────────────────────────────────────────────────────
function NatureParticles() {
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
            opacity: [0, 0.7, 0],
          }}
          transition={{
            duration: 7 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 3,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-green-400 to-emerald-400 shadow-lg shadow-green-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Growth Paths ──────────────────────────────────────────────────────────────
function GrowthPaths() {
  const navigate = useNavigate();
  const paths = [
    { name: "Learning Path", progress: 65, milestones: 12, color: "from-green-400 to-emerald-400" },
    { name: "Creative Journey", progress: 40, milestones: 8, color: "from-emerald-400 to-teal-400" },
    { name: "Connection Trail", progress: 80, milestones: 15, color: "from-green-500 to-emerald-400" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-400/30 relative overflow-hidden">
      <NatureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-400 flex items-center justify-center">
            <TreePine size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Growth Paths</h3>
        </div>

        <div className="space-y-4">
          {paths.map((path, i) => (
            <motion.div
              key={path.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-green-400/20"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-cosmic-text">{path.name}</h4>
                <span className="text-xs text-cosmic-text/60">{path.milestones} milestones</span>
              </div>
              <div className="h-2 bg-cosmic-space/40 rounded-full overflow-hidden mb-2">
                <motion.div
                  className={`h-full bg-gradient-to-r ${path.color}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${path.progress}%` }}
                  transition={{ duration: 1, delay: i * 0.2 }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-cosmic-text/60">
                <span>{path.progress}% complete</span>
                <Star size={12} className="text-green-400" />
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/journey")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-400/10 border border-green-400/30 text-green-300 text-xs font-orbitron tracking-wider hover:bg-green-400/20 transition-all duration-300"
        >
          View Your Journey
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Milestone Trees ───────────────────────────────────────────────────────────
function MilestoneTrees() {
  const navigate = useNavigate();
  const [selectedTree, setSelectedTree] = useState(0);

  const trees = [
    { name: "Wisdom Oak", height: "Tall", fruits: 23, description: "Branches of knowledge spread wide" },
    { name: "Friendship Willow", height: "Medium", fruits: 45, description: "Graceful branches connecting hearts" },
    { name: "Creativity Maple", height: "Tall", fruits: 18, description: "Vibrant leaves of endless ideas" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-400/30 relative overflow-hidden">
      <NatureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-green-400 flex items-center justify-center">
            <Leaf size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Milestone Trees</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedTree}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-emerald-400/20">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400/30 to-green-400/30 flex items-center justify-center shrink-0">
                  <TreePine size={24} className="text-emerald-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                    {trees[selectedTree].name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60 mb-2">
                    {trees[selectedTree].description}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-cosmic-text/60">
                    <span className="flex items-center gap-1">
                      <Sparkles size={12} className="text-emerald-400" />
                      {trees[selectedTree].fruits} fruits
                    </span>
                    <span>{trees[selectedTree].height}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-2 mb-4">
          {trees.map((tree, i) => (
            <button
              key={tree.name}
              onClick={() => setSelectedTree(i)}
              className={`flex-1 py-2 rounded-lg text-xs font-orbitron transition-all duration-300 ${
                selectedTree === i
                  ? "bg-emerald-400/20 border border-emerald-400/40 text-emerald-300"
                  : "bg-cosmic-space/20 border border-emerald-400/20 text-cosmic-text/60 hover:border-emerald-400/30"
              }`}
            >
              {tree.name.split(" ")[0]}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate("/journey")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 text-xs font-orbitron tracking-wider hover:bg-emerald-400/20 transition-all duration-300"
        >
          Explore Your Garden
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Reflection Ponds ──────────────────────────────────────────────────────────
function ReflectionPonds() {
  const navigate = useNavigate();
  const [reflection, setReflection] = useState(0);

  const reflections = [
    { question: "What brought you joy today?", answer: "Small moments of connection" },
    { question: "What did you learn recently?", answer: "Every interaction teaches us something" },
    { question: "Who inspired you this week?", answer: "The community's kindness" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setReflection((prev) => (prev + 1) % reflections.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-400/30 relative overflow-hidden">
      <NatureParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-400 flex items-center justify-center">
            <Heart size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Reflection Ponds</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={reflection}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mb-4 p-4 rounded-xl bg-cosmic-space/20 border border-green-400/20"
          >
            <h4 className="text-sm font-semibold text-cosmic-text mb-2">
              {reflections[reflection].question}
            </h4>
            <p className="text-xs text-cosmic-text/70 italic leading-relaxed">
              "{reflections[reflection].answer}"
            </p>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={() => navigate("/journey")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-400/10 border border-green-400/30 text-green-300 text-xs font-orbitron tracking-wider hover:bg-green-400/20 transition-all duration-300"
        >
          Reflect More
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Journey Garden Page ──────────────────────────────────────────────────
export default function JourneyGarden() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 via-cosmic-space to-emerald-900/20" />
        <NatureParticles />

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
                transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
              >
                <Flower size={32} className="text-green-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-green-300 via-emerald-200 to-green-400 bg-clip-text text-transparent">
                JOURNEY GARDEN
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
              >
                <Flower size={32} className="text-emerald-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              Your personal path of growth and discovery. Nurture your journey, 
              celebrate milestones, and reflect on your transformation.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Growth Paths */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GrowthPaths />
            </motion.div>

            {/* Milestone Trees */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <MilestoneTrees />
            </motion.div>

            {/* Reflection Ponds */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <ReflectionPonds />
            </motion.div>
          </div>

          {/* Garden Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-green-400" />
                GARDEN FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Growth Paths", desc: "Track your personal development journey" },
                  { title: "Milestone Trees", desc: "Celebrate achievements and growth" },
                  { title: "Reflection Ponds", desc: "Pause and contemplate your experiences" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-green-400/5 border border-green-400/20"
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