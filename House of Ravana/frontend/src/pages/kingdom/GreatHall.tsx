import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Castle, Users, MessageCircle, BookOpen, Trophy,
  ChevronRight, Sparkles, Crown, Star, Zap
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Floating Wisdom Particles ─────────────────────────────────────────────────
function WisdomParticles() {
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
            opacity: [0, 0.6, 0],
          }}
          transition={{
            duration: 5 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 3,
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-purple-400 to-indigo-400 shadow-lg shadow-purple-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Story Circle Card ─────────────────────────────────────────────────────────
function StoryCircle() {
  const navigate = useNavigate();
  const stories = [
    { title: "The Journey of Growth", author: "Community Story", reads: "2.3k" },
    { title: "Building Together", author: "Collaborative Tale", reads: "1.8k" },
    { title: "Lessons from the Kingdom", author: "Wisdom Keeper", reads: "3.1k" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-400/30 relative overflow-hidden">
      <WisdomParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-400 flex items-center justify-center">
            <BookOpen size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Story Circles</h3>
        </div>

        <div className="space-y-3">
          {stories.map((story, i) => (
            <motion.div
              key={story.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-3 rounded-xl bg-cosmic-space/20 border border-purple-400/20 cursor-pointer hover:border-purple-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-purple-300 transition-colors">
                    {story.title}
                  </h4>
                  <p className="text-xs text-cosmic-text/60">{story.author}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-cosmic-text/40">
                  <Users size={12} />
                  {story.reads}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/explore")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-300 text-xs font-orbitron tracking-wider hover:bg-purple-400/20 transition-all duration-300"
        >
          Join Story Circle
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Wisdom Sharing Hall ───────────────────────────────────────────────────────
function WisdomSharing() {
  const navigate = useNavigate();
  const [activeSpeaker, setActiveSpeaker] = useState(0);

  const speakers = [
    { name: "Elder Sage", topic: "The Art of Connection", wisdom: "Every interaction is an opportunity to grow together" },
    { name: "Master Builder", topic: "Creating with Purpose", wisdom: "Build not for yourself, but for the community" },
    { name: "Journey Keeper", topic: "Paths of Discovery", wisdom: "The journey matters more than the destination" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSpeaker((prev) => (prev + 1) % speakers.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-400/30 relative overflow-hidden">
      <WisdomParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center">
            <Sparkles size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Wisdom Sharing</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeSpeaker}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <Crown size={14} className="text-indigo-400" />
              <span className="text-xs font-orbitron text-indigo-300">{speakers[activeSpeaker].name}</span>
            </div>
            <h4 className="text-sm font-semibold text-cosmic-text mb-2">
              {speakers[activeSpeaker].topic}
            </h4>
            <p className="text-xs text-cosmic-text/70 italic leading-relaxed">
              "{speakers[activeSpeaker].wisdom}"
            </p>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={() => navigate("/creations")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-400/10 border border-indigo-400/30 text-indigo-300 text-xs font-orbitron tracking-wider hover:bg-indigo-400/20 transition-all duration-300"
        >
          Share Your Wisdom
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Community Gatherings ──────────────────────────────────────────────────────
function CommunityGatherings() {
  const navigate = useNavigate();
  const gatherings = [
    { title: "Weekly Wisdom Session", time: "Every Sunday", attendees: 45, type: "discussion" },
    { title: "Creative Showcase", time: "Bi-weekly", attendees: 128, type: "showcase" },
    { title: "Community Quest", time: "Monthly", attendees: 89, type: "quest" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-400/30 relative overflow-hidden">
      <WisdomParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-400 flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Community Gatherings</h3>
        </div>

        <div className="space-y-3">
          {gatherings.map((gathering, i) => (
            <motion.div
              key={gathering.title}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-purple-400/20 cursor-pointer hover:border-purple-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="text-sm font-semibold text-cosmic-text group-hover:text-purple-300 transition-colors">
                  {gathering.title}
                </h4>
                <span className="px-2 py-1 rounded-full bg-purple-400/10 text-[10px] font-orbitron text-purple-300">
                  {gathering.type}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-cosmic-text/60">
                <span>{gathering.time}</span>
                <span className="flex items-center gap-1">
                  <Users size={12} />
                  {gathering.attendees} attending
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/groups")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-300 text-xs font-orbitron tracking-wider hover:bg-purple-400/20 transition-all duration-300"
        >
          View All Gatherings
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Great Hall Page ──────────────────────────────────────────────────────
export default function GreatHall() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-cosmic-space to-indigo-900/20" />
        <WisdomParticles />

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
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Crown size={32} className="text-purple-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-purple-300 via-indigo-200 to-purple-400 bg-clip-text text-transparent">
                GREAT HALL
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Crown size={32} className="text-indigo-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              The heart of your kingdom where stories unfold, wisdom is shared, 
              and the community gathers to celebrate collective achievements.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Story Circles */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <StoryCircle />
            </motion.div>

            {/* Wisdom Sharing */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <WisdomSharing />
            </motion.div>

            {/* Community Gatherings */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <CommunityGatherings />
            </motion.div>
          </div>

          {/* Hall Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-purple-400" />
                HALL FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Story Circles", desc: "Share and discover community narratives" },
                  { title: "Wisdom Sharing", desc: "Learn from elders and masters" },
                  { title: "Community Gatherings", desc: "Connect through shared experiences" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-purple-400/5 border border-purple-400/20"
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