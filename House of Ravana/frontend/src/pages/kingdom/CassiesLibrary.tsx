import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BookOpen, Sparkles, Star, Zap, ChevronRight,
  MessageCircle, Lightbulb, Wand2
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Mystical Particles ────────────────────────────────────────────────────────
function MysticalParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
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
            duration: 5 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 3,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-yellow-400 to-amber-400 shadow-lg shadow-yellow-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Ancient Tomes ─────────────────────────────────────────────────────────────
function AncientTomres() {
  const navigate = useNavigate();
  const tomes = [
    { title: "The Book of Connections", pages: 234, power: "High", color: "from-yellow-400 to-amber-400" },
    { title: "Wisdom of the Ages", pages: 567, power: "Legendary", color: "from-amber-400 to-orange-400" },
    { title: "Path of Growth", pages: 189, power: "Medium", color: "from-yellow-500 to-amber-400" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border-yellow-400/30 relative overflow-hidden">
      <MysticalParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-amber-400 flex items-center justify-center">
            <BookOpen size={20} className="text-cosmic-space" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Ancient Tomes</h3>
        </div>

        <div className="space-y-3">
          {tomes.map((tome, i) => (
            <motion.div
              key={tome.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-yellow-400/20 cursor-pointer hover:border-yellow-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-yellow-300 transition-colors">
                    {tome.title}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-cosmic-text/60">
                    <span>{tome.pages} pages</span>
                    <span className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${tome.color} text-cosmic-space text-[10px] font-orbitron`}>
                      {tome.power}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-yellow-400 group-hover:translate-x-1 transition-all" />
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/cassie-guide")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 text-xs font-orbitron tracking-wider hover:bg-yellow-400/20 transition-all duration-300"
        >
          Browse Library
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Wisdom Oracle ─────────────────────────────────────────────────────────────
function WisdomOracle() {
  const navigate = useNavigate();
  const [oracleMessage, setOracleMessage] = useState(0);

  const messages = [
    { from: "The Oracle", wisdom: "The path forward reveals itself to those who seek with an open heart" },
    { from: "Ancient Sage", wisdom: "Every challenge is an opportunity dressed in the robes of difficulty" },
    { from: "Mystic Guide", wisdom: "Your potential is limited only by the boundaries you imagine" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setOracleMessage((prev) => (prev + 1) % messages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-400/30 relative overflow-hidden">
      <MysticalParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-yellow-400 flex items-center justify-center">
            <Sparkles size={20} className="text-cosmic-space" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Wisdom Oracle</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={oracleMessage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-amber-400/20">
              <div className="flex items-center gap-2 mb-2">
                <Wand2 size={14} className="text-amber-400" />
                <span className="text-xs font-orbitron text-amber-300">{messages[oracleMessage].from}</span>
              </div>
              <p className="text-sm text-cosmic-text/80 italic leading-relaxed">
                "{messages[oracleMessage].wisdom}"
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={() => navigate("/cassie")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-orbitron tracking-wider hover:bg-amber-400/20 transition-all duration-300"
        >
          Seek Wisdom
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Spell Books ───────────────────────────────────────────────────────────────
function SpellBooks() {
  const navigate = useNavigate();
  const spells = [
    { name: "Connection Charm", effect: "Strengthen bonds with friends", level: "Beginner" },
    { name: "Creation Spell", effect: "Manifest your ideas into reality", level: "Intermediate" },
    { name: "Growth Incantation", effect: "Accelerate personal development", level: "Advanced" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border-yellow-400/30 relative overflow-hidden">
      <MysticalParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-amber-400 flex items-center justify-center">
            <Lightbulb size={20} className="text-cosmic-space" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Spell Books</h3>
        </div>

        <div className="space-y-3">
          {spells.map((spell, i) => (
            <motion.div
              key={spell.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-yellow-400/20 cursor-pointer hover:border-yellow-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-yellow-300 transition-colors">
                    {spell.name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60 mb-2">{spell.effect}</p>
                  <span className="px-2 py-1 rounded-full bg-yellow-400/10 text-[10px] font-orbitron text-yellow-300">
                    {spell.level}
                  </span>
                </div>
                <Zap size={16} className="text-cosmic-text/30 group-hover:text-yellow-400 transition-colors" />
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/cassie-guide")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 text-xs font-orbitron tracking-wider hover:bg-yellow-400/20 transition-all duration-300"
        >
          Learn Spells
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Cassie's Library Page ────────────────────────────────────────────────
export default function CassiesLibrary() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-900/20 via-cosmic-space to-amber-900/20" />
        <MysticalParticles />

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
                transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              >
                <BookOpen size={32} className="text-yellow-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                CASSIE'S LIBRARY
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              >
                <BookOpen size={32} className="text-amber-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              Ancient wisdom and magical guidance await. Discover timeless knowledge, 
              seek counsel from the oracle, and learn transformative spells.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Ancient Tomes */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <AncientTomres />
            </motion.div>

            {/* Wisdom Oracle */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <WisdomOracle />
            </motion.div>

            {/* Spell Books */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <SpellBooks />
            </motion.div>
          </div>

          {/* Library Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-yellow-400" />
                LIBRARY FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Ancient Tomes", desc: "Access timeless wisdom and knowledge" },
                  { title: "Wisdom Oracle", desc: "Receive guidance from mystical sources" },
                  { title: "Spell Books", desc: "Learn transformative practices and tools" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-yellow-400/5 border border-yellow-400/20"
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