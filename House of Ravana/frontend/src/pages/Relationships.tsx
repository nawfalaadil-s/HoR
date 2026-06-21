import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, Heart, BookOpen, Target, Shield, Sparkles,
  MessageCircle, Star, Zap, ChevronRight, Crown,
  Compass, Lightbulb, Network
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import type { Relationship, Profile } from "@/types";

// ─── Relationship Type Configuration ─────────────────────────────────────────
const RELATIONSHIP_CONFIG: Record<string, {
  icon: any;
  label: string;
  description: string;
  abilities: string[];
  evolution: string;
  color: string;
  bgColor: string;
  borderColor: string;
}> = {
  walk_together: {
    icon: Users,
    label: "Walk Together",
    description: "Casual companionship - share daily experiences and grow side by side",
    abilities: ["Share moments", "Collaborate", "Explore together"],
    evolution: "Natural > Trusted Ally > Family Circle",
    color: "text-emerald-400",
    bgColor: "from-emerald-500/10 to-green-500/10",
    borderColor: "border-emerald-400/30",
  },
  mentor: {
    icon: Crown,
    label: "Mentor",
    description: "Guide others on their journey - share wisdom and experience",
    abilities: ["Teach skills", "Grant guidance", "Boost growth"],
    evolution: "Walk Together > Mentor > Trusted Ally",
    color: "text-purple-400",
    bgColor: "from-purple-500/10 to-indigo-500/10",
    borderColor: "border-purple-400/30",
  },
  apprentice: {
    icon: Zap,
    label: "Apprentice",
    description: "Learn from a mentor - absorb knowledge and grow faster",
    abilities: ["Learn faster", "Receive guidance", "Skill sharing"],
    evolution: "Walk Together > Apprentice > Trusted Ally",
    color: "text-blue-400",
    bgColor: "from-blue-500/10 to-cyan-500/10",
    borderColor: "border-blue-400/30",
  },
  trusted_ally: {
    icon: Shield,
    label: "Trusted Ally",
    description: "Deep mutual trust - support each other through challenges",
    abilities: ["Deep collaboration", "Mutual support", "Shared resources"],
    evolution: "Any > Trusted Ally > Family Circle",
    color: "text-cosmic-gold",
    bgColor: "from-cosmic-gold/10 to-cosmic-terracotta/10",
    borderColor: "border-cosmic-gold/30",
  },
  guild_companion: {
    icon: Network,
    label: "Guild Companion",
    description: "Share community purpose - collaborate within guilds",
    abilities: ["Guild collaboration", "Group quests", "Shared projects"],
    evolution: "Meet in guild > Guild Companion > Trusted Ally",
    color: "text-cyan-400",
    bgColor: "from-cyan-500/10 to-teal-500/10",
    borderColor: "border-cyan-400/30",
  },
  creative_partner: {
    icon: Lightbulb,
    label: "Creative Partner",
    description: "Co-create and inspire - bring ideas to life together",
    abilities: ["Co-creation", "Idea sharing", "Project collaboration"],
    evolution: "Walk Together > Creative Partner > Trusted Ally",
    color: "text-orange-400",
    bgColor: "from-orange-500/10 to-red-500/10",
    borderColor: "border-orange-400/30",
  },
  study_partner: {
    icon: BookOpen,
    label: "Study Partner",
    description: "Learn together - share knowledge and grow intellectually",
    abilities: ["Shared learning", "Knowledge exchange", "Skill tracking"],
    evolution: "Walk Together > Study Partner > Trusted Ally",
    color: "text-green-400",
    bgColor: "from-green-500/10 to-emerald-500/10",
    borderColor: "border-green-400/30",
  },
  family_circle: {
    icon: Heart,
    label: "Family Circle",
    description: "Deepest bond - like family, always there for each other",
    abilities: ["Unconditional support", "Legacy building", "Life sharing"],
    evolution: "Trusted Ally > Family Circle (highest bond)",
    color: "text-rose-400",
    bgColor: "from-rose-500/10 to-pink-500/10",
    borderColor: "border-rose-400/30",
  },
};

// ─── Evolution Path Display ────────────────────────────────────────────────────
function EvolutionPath({ evolution }: { evolution: string }) {
  const stages = evolution.split(" > ");
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-mono text-cosmic-text/40">
      {stages.map((stage, i) => (
        <span key={stage} className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold/30" />
          <span>{stage}</span>
          {i < stages.length - 1 && <ChevronRight size={8} />}
        </span>
      ))}
    </div>
  );
}

// ─── Relationship Card ────────────────────────────────────────────────────────
function RelationshipCard({ 
  relationship, 
  onManage 
}: { 
  relationship: Relationship; 
  onManage: (relationship: Relationship) => void;
}) {
  const navigate = useNavigate();
  const config = RELATIONSHIP_CONFIG[relationship.type] || RELATIONSHIP_CONFIG.walk_together;
  const Icon = config.icon;
  const [isHovered, setIsHovered] = useState(false);

  // Calculate relationship strength based on time
  const daysSinceCreation = Math.floor(
    (Date.now() - new Date(relationship.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );
  const strength = Math.min(100, daysSinceCreation * 2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <GlassCard className={`p-5 bg-gradient-to-br ${config.bgColor} ${config.borderColor} relative overflow-hidden group`}>
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-cosmic-gold/20"
              initial={{ x: Math.random() * 100 + "%", y: Math.random() * 100 + "%" }}
              animate={{ 
                y: ["0%", "100%"],
                opacity: [0, 0.5, 0],
              }}
              transition={{ duration: 4 + Math.random() * 3, repeat: Infinity, delay: i * 1.5 }}
            />
          ))}
        </div>

        <div className="relative z-10">
          <div className="flex items-start gap-4">
            <div 
              onClick={() => navigate(`/profile/${relationship.related_user_id}`)}
              className="relative"
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-cosmic-gold/50 transition-all duration-300"
              >
                {relationship.related_user?.avatar_url ? (
                  <img src={relationship.related_user.avatar_url} className="w-full h-full object-cover" alt="" />
                ) : (
                  <span className="text-cosmic-gold font-bold font-orbitron text-xl">
                    {relationship.related_user?.username?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              {/* Relationship strength ring */}
              <svg className="absolute -top-1 -left-1 w-[72px] h-[72px] -rotate-90" viewBox="0 0 72 72">
                <circle cx="36" cy="36" r="34" fill="none" stroke="currentColor" className="text-cosmic-space/30" strokeWidth="2" />
                <circle cx="36" cy="36" r="34" fill="none" stroke="currentColor" className="text-cosmic-gold" strokeWidth="2"
                  strokeDasharray={`${strength * 2.13} 213`} strokeLinecap="round" />
              </svg>
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 
                    onClick={() => navigate(`/profile/${relationship.related_user_id}`)}
                    className="text-base font-semibold text-cosmic-text mb-1 cursor-pointer hover:text-cosmic-gold transition-colors"
                  >
                    {relationship.related_user?.display_name || relationship.related_user?.username}
                  </h3>
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r ${config.bgColor} border ${config.borderColor}`}>
                    <Icon size={12} className={config.color} />
                    <span className={`text-[10px] font-orbitron tracking-wider ${config.color} uppercase`}>
                      {config.label}
                    </span>
                  </div>
                </div>
                
                {/* Relationship strength indicator */}
                <div className="flex items-center gap-1 text-[10px] text-cosmic-text/40">
                  <Heart size={10} className={strength > 50 ? "text-rose-400" : "text-cosmic-text/40"} />
                  <span>{strength}%</span>
                </div>
              </div>
              
              <p className="text-xs text-cosmic-text/60 mb-3 leading-relaxed">
                {config.description}
              </p>

              {/* Abilities unlocked */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {config.abilities.map((ability, i) => (
                  <motion.span
                    key={ability}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="px-2 py-0.5 rounded-full bg-cosmic-space/30 border border-cosmic-gold/10 text-[9px] font-orbitron tracking-wider text-cosmic-text/50"
                  >
                    {ability}
                  </motion.span>
                ))}
              </div>

              {/* Evolution path */}
              <EvolutionPath evolution={config.evolution} />
              
              <div className="flex items-center gap-2 mt-3">
                <button 
                  onClick={() => navigate(`/messages?user=${relationship.related_user_id}`)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 text-xs hover:border-cosmic-gold/30 hover:text-cosmic-gold transition-all duration-300"
                >
                  <MessageCircle size={12} />
                  Connect
                </button>
                <button 
                  onClick={() => onManage(relationship)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 text-xs hover:border-cosmic-gold/30 hover:text-cosmic-gold transition-all duration-300"
                >
                  Evolve
                </button>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ─── Relationship Type Selector Modal ──────────────────────────────────────────
function RelationshipTypeSelector({ 
  onSelect, 
  onCancel 
}: { 
  onSelect: (type: string) => void; 
  onCancel: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-cosmic-space/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <GlassCard className="p-6 max-w-lg w-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
            <Network size={20} className="text-cosmic-space" />
          </div>
          <div>
            <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
              Evolve Relationship
            </h3>
            <p className="text-xs text-cosmic-text/60">
              Choose how you'd like to deepen this connection
            </p>
          </div>
        </div>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {Object.entries(RELATIONSHIP_CONFIG).map(([type, config]) => {
            const Icon = config.icon;
            return (
              <motion.button
                key={type}
                whileHover={{ scale: 1.01 }}
                onClick={() => onSelect(type)}
                className={`w-full p-4 rounded-xl bg-gradient-to-r ${config.bgColor} border ${config.borderColor} hover:border-cosmic-gold/50 transition-all duration-300 text-left`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-full bg-cosmic-space/30 flex items-center justify-center shrink-0`}>
                    <Icon size={20} className={config.color} />
                  </div>
                  <div className="flex-1">
                    <h4 className={`text-sm font-semibold ${config.color} mb-1`}>
                      {config.label}
                    </h4>
                    <p className="text-xs text-cosmic-text/60 mb-2">
                      {config.description}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {config.abilities.map((ability) => (
                        <span key={ability} className="px-2 py-0.5 rounded-full bg-cosmic-space/20 text-[8px] font-mono text-cosmic-text/40">
                          {ability}
                        </span>
                      ))}
                    </div>
                    <EvolutionPath evolution={config.evolution} />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
        
        <motion.button 
          whileHover={{ scale: 1.01 }}
          onClick={onCancel}
          className="w-full mt-4 py-2.5 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 text-xs font-orbitron tracking-wider hover:border-cosmic-gold/30 hover:text-cosmic-text transition-all duration-300"
        >
          Cancel
        </motion.button>
      </GlassCard>
    </motion.div>
  );
}

// ─── Bond Strength Visualization ──────────────────────────────────────────────
function BondMeter({ totalRelationships }: { totalRelationships: number }) {
  const bondLevels = [
    { threshold: 0, label: "New Connections", color: "from-gray-400 to-gray-500" },
    { threshold: 3, label: "Growing Bonds", color: "from-green-400 to-emerald-400" },
    { threshold: 7, label: "Strong Network", color: "from-blue-400 to-cyan-400" },
    { threshold: 15, label: "Deep Community", color: "from-purple-400 to-indigo-400" },
    { threshold: 25, label: "Legendary Circle", color: "from-cosmic-gold to-cosmic-terracotta" },
  ];

  const currentLevel = bondLevels.reduce((acc, level) => 
    totalRelationships >= level.threshold ? level : acc
  );

  return (
    <GlassCard className="p-5 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${currentLevel.color} flex items-center justify-center`}>
          <Network size={24} className="text-white" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-cosmic-text mb-1">{currentLevel.label}</h4>
          <p className="text-xs text-cosmic-text/60 mb-2">{totalRelationships} meaningful connections</p>
          <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (totalRelationships / 25) * 100)}%` }}
              transition={{ duration: 1 }}
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Relationships Page ──────────────────────────────────────────────────
export default function Relationships() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [selectedRelationship, setSelectedRelationship] = useState<Relationship | null>(null);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("all");

  const [placeholderRelationships] = useState<Relationship[]>([
    {
      id: "1",
      user_id: "current",
      related_user_id: "user1",
      type: "creative_partner",
      created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
      related_user: {
        user_id: "user1",
        username: "alex_chen",
        display_name: "Alex Chen",
        avatar_url: null,
        xp: 0,
        level: 0,
      }
    },
    {
      id: "2",
      user_id: "current",
      related_user_id: "user2",
      type: "trusted_ally",
      created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
      related_user: {
        user_id: "user2",
        username: "jordan_smith",
        display_name: "Jordan Smith",
        avatar_url: null,
        xp: 0,
        level: 0,
      }
    },
    {
      id: "3",
      user_id: "current",
      related_user_id: "user3",
      type: "walk_together",
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
      related_user: {
        user_id: "user3",
        username: "sam_rivera",
        display_name: "Sam Rivera",
        avatar_url: null,
        xp: 0,
        level: 0,
      }
    },
    {
      id: "4",
      user_id: "current",
      related_user_id: "user4",
      type: "guild_companion",
      created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
      related_user: {
        user_id: "user4",
        username: "maya_kumar",
        display_name: "Maya Kumar",
        avatar_url: null,
        xp: 0,
        level: 0,
      }
    },
  ]);

  // Use placeholder data for now
  useEffect(() => {
    setRelationships(placeholderRelationships);
  }, []);

  const filteredRelationships = activeTab === "all" 
    ? relationships 
    : relationships.filter(r => r.type === activeTab);

  const handleManageRelationship = (relationship: Relationship) => {
    setSelectedRelationship(relationship);
    setShowTypeSelector(true);
  };

  const handleRelationshipTypeChange = (newType: string) => {
    // TODO: Update relationship type in database
    console.log("Evolving relationship to:", newType);
    setShowTypeSelector(false);
    setSelectedRelationship(null);
  };

  const tabs = ["all", ...Object.keys(RELATIONSHIP_CONFIG)];
  const tabCounts: Record<string, number> = { all: relationships.length };
  Object.keys(RELATIONSHIP_CONFIG).forEach(type => {
    tabCounts[type] = relationships.filter(r => r.type === type).length;
  });

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Enhanced Background */}
        <div className="fixed inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-cosmic-space via-cosmic-space to-cosmic-terracotta/5" />
          <div className="stars-container">
            {[...Array(20)].map((_, i) => (
              <div key={i} className="star" style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`,
              }} />
            ))}
          </div>
        </div>
        
        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Heart size={24} className="text-cosmic-terracotta" />
              </motion.div>
              <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                MEANINGFUL RELATIONSHIPS
              </h1>
            </div>
            <p className="text-xs text-cosmic-text/60">
              Every connection has a purpose. Each relationship type unlocks unique abilities and experiences.
              Bonds strengthen naturally over time through shared experiences.
            </p>
          </motion.div>

          {/* Bond Meter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <BondMeter totalRelationships={relationships.length} />
          </motion.div>

          {/* Quick Actions */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => navigate("/explore")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
            >
              <Compass size={14} />
              Discover New Connections
            </button>
          </div>
          
          {/* Relationship Type Tabs */}
          <div className="mb-6 overflow-x-auto">
            <div className="flex gap-2 pb-2">
              {tabs.map((tab) => {
                const count = tab === "all" ? relationships.length : tabCounts[tab] || 0;
                if (count === 0 && tab !== "all") return null;
                const config = tab === "all" ? null : RELATIONSHIP_CONFIG[tab];
                
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2 rounded-xl text-xs font-orbitron tracking-wider whitespace-nowrap transition-all duration-300 ${
                      activeTab === tab
                        ? tab === "all"
                          ? "bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space"
                          : `bg-gradient-to-r ${config?.bgColor} ${config?.borderColor}`
                        : "bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
                    }`}
                  >
                    {config?.label || "All"} ({count})
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Relationships List */}
          <AnimatePresence mode="wait">
            {filteredRelationships.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <GlassCard className="p-12 text-center">
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <Heart size={48} className="text-cosmic-text/20 mx-auto mb-4" />
                  </motion.div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                    {activeTab === "all" ? "No relationships yet" : "No connections of this type"}
                  </h3>
                  <p className="text-sm text-cosmic-text/60 mb-6">
                    {activeTab === "all" 
                      ? "Every journey begins with a single connection. Start building meaningful relationships today."
                      : "Explore different ways to connect with others in the sanctuary."}
                  </p>
                  <button 
                    onClick={() => navigate("/explore")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-sm font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
                  >
                    <Sparkles size={16} />
                    Discover People
                  </button>
                </GlassCard>
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {filteredRelationships.map((relationship) => (
                  <RelationshipCard
                    key={relationship.id}
                    relationship={relationship}
                    onManage={handleManageRelationship}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Relationship Type Selector Modal */}
          <AnimatePresence>
            {showTypeSelector && (
              <RelationshipTypeSelector
                onSelect={handleRelationshipTypeChange}
                onCancel={() => {
                  setShowTypeSelector(false);
                  setSelectedRelationship(null);
                }}
              />
            )}
          </AnimatePresence>

          {/* Relationship Philosophy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8"
          >
            <GlassCard className="p-5 text-center bg-cosmic-space/20 border-cosmic-gold/10">
              <p className="text-xs text-cosmic-text/60 italic max-w-lg mx-auto">
                "Relationships evolve naturally through shared experiences. Every connection 
                has the potential to grow into something deeper. Nurture your bonds, 
                and they will blossom into lasting friendships."
              </p>
            </GlassCard>
          </motion.div>
        </main>
      </div>
    </MotionWrapper>
  );
}