import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Sun, Heart, ArrowRight, ChevronRight,
  Shield, Star, Zap, BookOpen, Users
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Floating Light Particles ──────────────────────────────────────────────────
function FloatingLights() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{
            x: Math.random() * 100 + "%",
            y: Math.random() * 100 + "%",
            opacity: 0,
            scale: 0.5,
          }}
          animate={{
            y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            opacity: [0, 0.8, 0],
            scale: [0.5, 1, 0.5],
          }}
          transition={{
            duration: 4 + Math.random() * 3,
            repeat: Infinity,
            delay: Math.random() * 2,
            ease: "easeInOut",
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 shadow-lg shadow-amber-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Daily Blessing Card ───────────────────────────────────────────────────────
function DailyBlessing() {
  const blessings = [
    { text: "May your day be filled with meaningful connections", icon: Heart },
    { text: "New opportunities await those who seek them", icon: Star },
    { text: "Your creativity inspires everyone around you", icon: Sparkles },
    { text: "Today is perfect for learning something new", icon: BookOpen },
    { text: "Your kindness creates ripples of positivity", icon: Heart },
  ];

  const [blessing, setBlessing] = useState(blessings[0]);
  const [isRevealing, setIsRevealing] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    setBlessing(blessings[hour % blessings.length]);
  }, []);

  const revealNewBlessing = () => {
    setIsRevealing(true);
    setTimeout(() => {
      const random = blessings[Math.floor(Math.random() * blessings.length)];
      setBlessing(random);
      setIsRevealing(false);
    }, 500);
  };

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-400/30 relative overflow-hidden">
      <FloatingLights />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-yellow-300 flex items-center justify-center">
            <Sun size={20} className="text-cosmic-space" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Daily Blessing</h3>
        </div>
        
        <AnimatePresence mode="wait">
          <motion.div
            key={blessing.text}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4"
          >
            <p className="text-cosmic-text/80 italic text-sm leading-relaxed">
              "{blessing.text}"
            </p>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={revealNewBlessing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-orbitron tracking-wider hover:bg-amber-400/20 transition-all duration-300"
        >
          <Zap size={14} />
          Reveal Another Blessing
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Welcome Portal ────────────────────────────────────────────────────────────
function WelcomePortal() {
  const navigate = useNavigate();
  const [timeOfDay, setTimeOfDay] = useState("");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setTimeOfDay("morning");
    else if (hour < 17) setTimeOfDay("afternoon");
    else setTimeOfDay("evening");
  }, []);

  const greetings = {
    morning: "A new dawn breaks over the kingdom",
    afternoon: "The sun shines bright upon your journey",
    evening: "Twilight brings peace to the realm",
  };

  return (
    <GlassCard className="p-8 bg-gradient-to-br from-amber-500/20 to-orange-500/20 border-amber-400/40 relative overflow-hidden">
      <FloatingLights />
      <div className="relative z-10 text-center">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", duration: 0.8 }}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-yellow-300 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-amber-400/50"
        >
          <Shield size={40} className="text-cosmic-space" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-orbitron font-bold text-cosmic-text mb-3"
        >
          Welcome to Your Sanctuary
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-cosmic-text/70 mb-6"
        >
          {greetings[timeOfDay as keyof typeof greetings]}, traveler. 
          You have entered a space designed for growth, connection, and discovery.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-wrap gap-3 justify-center"
        >
          <button
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-cosmic-space font-orbitron text-sm tracking-wider hover:shadow-lg hover:shadow-amber-400/50 transition-all duration-300"
          >
            Enter Sanctuary
            <ArrowRight size={16} />
          </button>
          <button
            onClick={() => navigate("/kingdom")}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-cosmic-space/30 border border-amber-400/30 text-amber-300 font-orbitron text-sm tracking-wider hover:bg-cosmic-space/50 transition-all duration-300"
          >
            Explore Kingdom
            <ChevronRight size={16} />
          </button>
        </motion.div>
      </div>
    </GlassCard>
  );
}

// ─── Entry Rituals ─────────────────────────────────────────────────────────────
function EntryRituals() {
  const rituals = [
    { title: "Morning Reflection", desc: "Set your intentions for the day", icon: Sun, path: "/journey" },
    { title: "Connect with Friends", desc: "Strengthen your bonds", icon: Users, path: "/friends" },
    { title: "Share Your Wisdom", desc: "Create something meaningful", icon: BookOpen, path: "/create" },
  ];

  const navigate = useNavigate();

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
        <Sparkles size={16} className="text-amber-400" />
        ENTRY RITUALS
      </h3>
      {rituals.map((ritual, i) => (
        <motion.div
          key={ritual.title}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1 }}
        >
          <GlassCard
            onClick={() => navigate(ritual.path)}
            className="p-4 cursor-pointer hover:border-amber-400/40 transition-all duration-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/20 to-yellow-400/20 border border-amber-400/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <ritual.icon size={24} className="text-amber-400" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-amber-300 transition-colors">
                  {ritual.title}
                </h4>
                <p className="text-xs text-cosmic-text/60">{ritual.desc}</p>
              </div>
              <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main Sanctuary Gate Page ──────────────────────────────────────────────────
export default function SanctuaryGate() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-900/20 via-cosmic-space to-orange-900/20" />
        <FloatingLights />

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
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles size={28} className="text-amber-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                SANCTUARY GATE
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles size={28} className="text-amber-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              The grand entrance to your digital sanctuary. Here, warmth and welcome 
              greet every traveler who seeks a place to belong.
            </p>
          </motion.div>

          {/* Welcome Portal */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <WelcomePortal />
          </motion.div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Blessing */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <DailyBlessing />
            </motion.div>

            {/* Entry Rituals */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
            >
              <EntryRituals />
            </motion.div>
          </div>

          {/* Location Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-amber-400" />
                GATE FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Welcome Portal", desc: "Your personalized entry point with daily greetings" },
                  { title: "Daily Blessings", desc: "Inspiring messages to start your day" },
                  { title: "Entry Rituals", desc: "Meaningful actions to begin your journey" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-amber-400/5 border border-amber-400/20"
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