import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, UserPlus, Shield, MessageCircle, ChevronRight,
  Sparkles, Heart, Star, Zap
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Social Connection Particles ──────────────────────────────────────────────
function SocialParticles() {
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
            x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            opacity: [0, 0.7, 0],
          }}
          transition={{
            duration: 6 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-400 to-cyan-400 shadow-lg shadow-blue-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Guild Halls Section ───────────────────────────────────────────────────────
function GuildHalls() {
  const navigate = useNavigate();
  const guilds = [
    { name: "Creative Collective", members: 234, activity: "High", color: "from-blue-400 to-cyan-400" },
    { name: "Learning Circle", members: 189, activity: "Medium", color: "from-cyan-400 to-teal-400" },
    { name: "Quest Masters", members: 156, activity: "High", color: "from-blue-500 to-indigo-400" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-400/30 relative overflow-hidden">
      <SocialParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Guild Halls</h3>
        </div>

        <div className="space-y-3">
          {guilds.map((guild, i) => (
            <motion.div
              key={guild.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-blue-400/20 cursor-pointer hover:border-blue-400/40 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-blue-300 transition-colors">
                    {guild.name}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-cosmic-text/60">
                    <span className="flex items-center gap-1">
                      <Users size={12} />
                      {guild.members} members
                    </span>
                    <span className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${guild.color} text-cosmic-space text-[10px] font-orbitron`}>
                      {guild.activity}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/guilds")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-400/10 border border-blue-400/30 text-blue-300 text-xs font-orbitron tracking-wider hover:bg-blue-400/20 transition-all duration-300"
        >
          Explore All Guilds
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Friend Networks ───────────────────────────────────────────────────────────
function FriendNetworks() {
  const navigate = useNavigate();
  const [connectionStrength, setConnectionStrength] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setConnectionStrength((prev) => (prev + 1) % 101);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const friends = [
    { name: "Alex Chen", mutual: 12, status: "online" },
    { name: "Jordan Smith", mutual: 8, status: "online" },
    { name: "Sam Rivera", mutual: 15, status: "away" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-400/30 relative overflow-hidden">
      <SocialParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-400 flex items-center justify-center">
            <Heart size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Friend Networks</h3>
        </div>

        {/* Connection Strength Visualization */}
        <div className="mb-4 p-3 rounded-xl bg-cosmic-space/20 border border-cyan-400/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-cosmic-text/70">Network Strength</span>
            <span className="text-xs font-orbitron text-cyan-300">{connectionStrength}%</span>
          </div>
          <div className="h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-400 to-blue-400"
              animate={{ width: `${connectionStrength}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        </div>

        <div className="space-y-2">
          {friends.map((friend, i) => (
            <motion.div
              key={friend.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="p-3 rounded-xl bg-cosmic-space/20 border border-cyan-400/20 cursor-pointer hover:border-cyan-400/40 transition-all duration-300 group"
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400/30 to-blue-400/30 flex items-center justify-center">
                    <Users size={16} className="text-cyan-400" />
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-cosmic-space ${friend.status === 'online' ? 'bg-green-400' : 'bg-yellow-400'}`} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text group-hover:text-cyan-300 transition-colors">
                    {friend.name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60">{friend.mutual} mutual connections</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/friends")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-xs font-orbitron tracking-wider hover:bg-cyan-400/20 transition-all duration-300"
        >
          View All Friends
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Group Quests ──────────────────────────────────────────────────────────────
function GroupQuests() {
  const navigate = useNavigate();
  const quests = [
    { title: "Community Building Challenge", participants: 45, reward: "Guild Badge", progress: 68 },
    { title: "Collaborative Creation", participants: 23, reward: "500 XP", progress: 34 },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-400/30 relative overflow-hidden">
      <SocialParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center">
            <Shield size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Group Quests</h3>
        </div>

        <div className="space-y-3">
          {quests.map((quest, i) => (
            <motion.div
              key={quest.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-blue-400/20"
            >
              <h4 className="text-sm font-semibold text-cosmic-text mb-2">{quest.title}</h4>
              <div className="flex items-center justify-between text-xs text-cosmic-text/60 mb-2">
                <span className="flex items-center gap-1">
                  <Users size={12} />
                  {quest.participants} participants
                </span>
                <span className="text-cyan-300">{quest.reward}</span>
              </div>
              <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-400 to-cyan-400"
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
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-400/10 border border-blue-400/30 text-blue-300 text-xs font-orbitron tracking-wider hover:bg-blue-400/20 transition-all duration-300"
        >
          Join Group Quest
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Main Guild District Page ──────────────────────────────────────────────────
export default function GuildDistrict() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-cosmic-space to-cyan-900/20" />
        <SocialParticles />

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
                transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              >
                <Users size={32} className="text-blue-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-blue-300 via-cyan-200 to-blue-400 bg-clip-text text-transparent">
                GUILD DISTRICT
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              >
                <Users size={32} className="text-cyan-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              Where communities and friendships flourish. Connect with like-minded travelers, 
              join guilds, and embark on group adventures together.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Guild Halls */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GuildHalls />
            </motion.div>

            {/* Friend Networks */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <FriendNetworks />
            </motion.div>

            {/* Group Quests */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <GroupQuests />
            </motion.div>
          </div>

          {/* District Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-blue-400" />
                DISTRICT FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Guild Halls", desc: "Join communities that match your interests" },
                  { title: "Friend Networks", desc: "Build meaningful connections" },
                  { title: "Group Quests", desc: "Collaborate on epic adventures" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-blue-400/5 border border-blue-400/20"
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