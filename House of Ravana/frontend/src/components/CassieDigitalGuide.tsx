import { useState, useEffect } from "react";

import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Heart, Users, Trophy, Compass, BookOpen,
  Coffee, PartyPopper, ArrowRight, X, Bell, Star,
  Shield, MessageCircle, Zap
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";

// ─── Proactive Guidance Types ─────────────────────────────────────────────────
interface GuidanceMessage {
  id: string;
  type: "welcome" | "check-in" | "recommendation" | "celebration" | "wellness" | "collaboration";
  title: string;
  message: string;
  icon: any;
  color: string;
  action: {
    label: string;
    path: string;
  };
  priority: number;
  expiresAt: Date;
}

// ─── Cassie Guidance Engine ───────────────────────────────────────────────────
function generateGuidance(user: any, activityLevel: number, connections: number): GuidanceMessage[] {
  const guidance: GuidanceMessage[] = [];
  const now = new Date();
  const hour = now.getHours();

  // Welcome message at different times of day
  if (!localStorage.getItem("cassie-welcomed")) {
    const greetings = {
      morning: { title: "Good Morning! ☀️", msg: "A new day in the kingdom awaits. Ready to make it meaningful?" },
      afternoon: { title: "Welcome Back! ✨", msg: "The kingdom has been waiting for you. Let's continue your journey." },
      evening: { title: "Peaceful Evening 🌙", msg: "The stars are out in the kingdom. Perfect time for reflection." },
    };
    const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
    const greeting = greetings[timeOfDay as keyof typeof greetings];
    
    guidance.push({
      id: "welcome",
      type: "welcome",
      title: greeting.title,
      message: greeting.msg,
      icon: Sparkles,
      color: "from-amber-400 to-yellow-300",
      action: { label: "Start Exploring", path: "/explore" },
      priority: 10,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
    });
  }

  // Detect loneliness (no connections, low activity)
  if (connections === 0 && activityLevel < 3) {
    guidance.push({
      id: "connect",
      type: "check-in",
      title: "You're Not Alone 🤝",
      message: "I've noticed you've been exploring on your own. The kingdom is full of wonderful people who'd love to meet you.",
      icon: Heart,
      color: "from-rose-400 to-pink-300",
      action: { label: "Find Friends", path: "/relationships" },
      priority: 9,
      expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
    });
  }

  // Recommend guilds based on interests
  if (connections < 3) {
    guidance.push({
      id: "guild",
      type: "recommendation",
      title: "Join a Guild 🏰",
      message: "Guilds are where magic happens! Find your tribe and create together. I can recommend some perfect for you.",
      icon: Users,
      color: "from-blue-400 to-cyan-300",
      action: { label: "Explore Guilds", path: "/groups" },
      priority: 7,
      expiresAt: new Date(now.getTime() + 120 * 60 * 1000),
    });
  }

  // Suggest quests for growth
  if (activityLevel < 10) {
    guidance.push({
      id: "quest",
      type: "recommendation",
      title: "Adventure Awaits! 🗺️",
      message: "I found some quests that match your interests. They're perfect for your current level and could help you grow quickly.",
      icon: Trophy,
      color: "from-yellow-400 to-amber-300",
action: { label: "View Quests", path: "/kingdom/quest-grounds" },
      priority: 8,
      expiresAt: new Date(now.getTime() + 90 * 60 * 1000),
    });
  }

  // Celebrate milestones
  if (activityLevel > 0 && activityLevel % 5 === 0) {
    guidance.push({
      id: "celebrate",
      type: "celebration",
      title: "Milestone Achieved! 🎉",
      message: "Look at you go! You've been making incredible progress. Take a moment to celebrate your achievements.",
      icon: PartyPopper,
      color: "from-purple-400 to-pink-400",
      action: { label: "View Journey", path: "/journey" },
      priority: 6,
      expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
    });
  }

  // Encourage healthy breaks
  if (activityLevel > 20) {
    guidance.push({
      id: "break",
      type: "wellness",
      title: "Time for a Rest 🌿",
      message: "You've been incredibly productive! Remember, even the mightiest heroes need rest. Your sanctuary will be here when you return.",
      icon: Coffee,
      color: "from-green-400 to-emerald-300",
action: { label: "Take a Break", path: "/kingdom/sanctuary-gate" },
      priority: 10,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
    });
  }

  // Encourage collaboration
  if (activityLevel > 5 && connections > 0) {
    guidance.push({
      id: "collaborate",
      type: "collaboration",
      title: "Create Together 🤝",
      message: "You have great connections! Why not collaborate on a project? Combining talents creates something truly magical.",
      icon: BookOpen,
      color: "from-orange-400 to-red-300",
      action: { label: "Start Collaboration", path: "/create" },
      priority: 5,
      expiresAt: new Date(now.getTime() + 120 * 60 * 1000),
    });
  }

  return guidance.sort((a, b) => b.priority - a.priority);
}

// ─── Proactive Guidance Card ──────────────────────────────────────────────────
function GuidanceCard({ guidance, onDismiss, onAction }: {
  guidance: GuidanceMessage;
  onDismiss: (id: string) => void;
  onAction: (path: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="relative"
    >
      <GlassCard className="p-4 bg-gradient-to-br from-cosmic-space/90 to-cosmic-space/80 border-cosmic-gold/20 backdrop-blur-xl">
        <button
          onClick={() => onDismiss(guidance.id)}
          className="absolute top-2 right-2 p-1 rounded-full hover:bg-cosmic-gold/10 text-cosmic-text/30 hover:text-cosmic-text transition-all"
        >
          <X size={12} />
        </button>

        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${guidance.color} flex items-center justify-center shrink-0`}>
            <guidance.icon size={20} className="text-cosmic-space" />
          </div>
          <div className="flex-1 min-w-0 pr-4">
            <h4 className="text-sm font-semibold text-cosmic-text mb-1">{guidance.title}</h4>
            <p className="text-xs text-cosmic-text/70 leading-relaxed mb-3">
              {guidance.message}
            </p>
            <button
              onClick={() => onAction(guidance.action.path)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-[10px] font-orbitron tracking-wider hover:shadow-lg transition-all duration-300"
            >
              {guidance.action.label}
              <ArrowRight size={10} />
            </button>
          </div>
        </div>

        {/* Priority indicator */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cosmic-space/40 rounded-full overflow-hidden">
          <motion.div
            className={`h-full bg-gradient-to-r ${guidance.color}`}
            initial={{ width: "100%" }}
            animate={{ width: "0%" }}
            transition={{ duration: 30, ease: "linear" }}
          />
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ─── Cassie Avatar Component ──────────────────────────────────────────────────
function CassieAvatar({ isActive, onClick }: { isActive: boolean; onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className="relative group"
    >
      {/* Glow effects */}
      <motion.div
        animate={{ scale: isActive ? [1, 1.2, 1] : 1 }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute inset-0 rounded-full bg-cosmic-gold/20 blur-xl"
      />
      
      <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center border-2 border-cosmic-gold/30 shadow-lg shadow-cosmic-gold/20">
        <Sparkles size={24} className="text-cosmic-space" />
      </div>

      {/* Active indicator */}
      {isActive && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-400 border-2 border-cosmic-space"
        />
      )}

      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[8px] font-mono text-cosmic-text/40 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
        Cassie
      </span>
    </motion.button>
  );
}

// ─── Main Proactive Cassie Component ─────────────────────────────────────────
export default function CassieDigitalGuide() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeGuidance, setActiveGuidance] = useState<GuidanceMessage[]>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [activityCount, setActivityCount] = useState(0);
  const [connectionCount, setConnectionCount] = useState(0);

  // Don't show on certain pages
  const hidden = ["/login", "/", "/about", "/terms", "/privacy-policy", "/help", "/landing"].includes(location.pathname);

  // Track page visits as activity
  useEffect(() => {
    if (!user || hidden) return;

    const stored = parseInt(localStorage.getItem("cassie-activity") || "0");
    const newCount = stored + 1;
    localStorage.setItem("cassie-activity", newCount.toString());
    setActivityCount(newCount);
    
    // Check connections count
    const connections = parseInt(localStorage.getItem("cassie-connections") || "0");
    setConnectionCount(connections);

    // Mark welcomed
    localStorage.setItem("cassie-welcomed", "true");
  }, [hidden, user]);

  // Generate proactive guidance
  useEffect(() => {
    if (!user || hidden) {
      setActiveGuidance([]);
      return;
    }

    const guidance = generateGuidance(user, activityCount, connectionCount)
      .filter(g => !dismissedIds.has(g.id) && new Date(g.expiresAt) > new Date())
      .slice(0, 3);

    setActiveGuidance(guidance);
  }, [activityCount, connectionCount, dismissedIds, hidden, user]);

  // Show guidance with intervals
  useEffect(() => {
    if (!user || hidden) return;

    const interval = setInterval(() => {
      if (activeGuidance.length === 0) {
        const stored = parseInt(localStorage.getItem("cassie-activity") || "0");
        const connections = parseInt(localStorage.getItem("cassie-connections") || "0");
        const fresh = generateGuidance(user, stored, connections)
          .filter(g => !dismissedIds.has(g.id))
          .slice(0, 2);
        setActiveGuidance(fresh);
      }
    }, 60000); // Refresh every minute

    return () => clearInterval(interval);
  }, [activeGuidance, dismissedIds, hidden, user]);


  if (!user || hidden) return null;

  const handleDismiss = (id: string) => {
    setDismissedIds(prev => new Set(prev).add(id));
    setActiveGuidance(prev => prev.filter(g => g.id !== id));
  };

  const handleAction = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleOpenChat = () => {
    setIsOpen(false);
    navigate("/cassie-guide");
  };

  return (
    <div className="fixed bottom-20 right-2 z-50 md:bottom-8 md:right-6 flex flex-col items-end gap-3 max-w-[calc(100vw-16px)]">
      {/* Guidance Cards Stack */}
      <AnimatePresence>
        {isOpen && activeGuidance.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-64 sm:w-72 space-y-3 mb-2"
          >
            {activeGuidance.map((guidance) => (
              <GuidanceCard
                key={guidance.id}
                guidance={guidance}
                onDismiss={handleDismiss}
                onAction={handleAction}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Action Buttons when open */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="space-y-2 mb-2"
          >
            <button
onClick={() => navigate("/kingdom/quest-grounds")}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/80 backdrop-blur border border-cosmic-gold/20 text-xs text-cosmic-text/80 hover:border-cosmic-gold/40 hover:text-cosmic-gold transition-all duration-300 w-full"
            >
              <Trophy size={12} className="text-yellow-400" />
              View Quests
            </button>
            <button
              onClick={() => navigate("/relationships")}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/80 backdrop-blur border border-cosmic-gold/20 text-xs text-cosmic-text/80 hover:border-cosmic-gold/40 hover:text-cosmic-gold transition-all duration-300 w-full"
            >
              <Heart size={12} className="text-rose-400" />
              Check Relationships
            </button>
            <button
              onClick={() => navigate("/create")}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/80 backdrop-blur border border-cosmic-gold/20 text-xs text-cosmic-text/80 hover:border-cosmic-gold/40 hover:text-cosmic-gold transition-all duration-300 w-full"
            >
              <BookOpen size={12} className="text-orange-400" />
              Start Creating
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cassie Avatar - Main Button */}
      <div className="flex items-center gap-3">
        <AnimatePresence>
          {isOpen && (
            <motion.button
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onClick={handleOpenChat}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-cosmic-gold to-cosmic-terracotta text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg transition-all duration-300"
            >
              Chat with Cassie
            </motion.button>
          )}
        </AnimatePresence>
        
        <div onClick={() => setIsOpen(!isOpen)}>
          <CassieAvatar isActive={activeGuidance.length > 0} onClick={() => setIsOpen(!isOpen)} />
        </div>
      </div>

      {/* Notification Badge */}
      <AnimatePresence>
        {activeGuidance.length > 0 && !isOpen && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-cosmic-terracotta flex items-center justify-center"
          >
            <span className="text-[10px] font-bold text-white">
              {activeGuidance.length}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
