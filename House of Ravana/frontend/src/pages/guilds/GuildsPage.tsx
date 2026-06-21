import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Shield, Search, Filter, Plus, ChevronRight,
  Sparkles, Hash, Activity, Star, Zap, Globe, Lock,
  Crown, TrendingUp, MessageCircle, BookOpen, Music,
  Palette, Sword, Code, Camera, Heart
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";
import type { Guild } from "@/types/guilds";

// ─── Sample Guild Data ─────────────────────────────────────────────────────────
const SAMPLE_GUILDS: (Guild & { color: string })[] = [
  {
    id: "g1", name: "Creative Collective", slug: "creative-collective",
    description: "A sanctuary for artists, writers, and creators to collaborate and inspire",
    long_description: null, icon: "🎨", banner_url: null,
    color_theme: "from-violet-500 to-fuchsia-500",
    member_count: 234, max_members: 500, is_public: true,
    join_requirements: "Share one of your creations",
    tags: ["art", "writing", "design", "music", "collaboration"],
    founded_at: "2025-01-15", created_at: "2025-01-15", updated_at: "2026-06-21",
    activity_level: "very_high", weekly_active_members: 189,
    total_xp_earned: 45200, level: 12, reputation: 980,
    leader_id: "u1",
    leader: { user_id: "u1", username: "alex_chen", display_name: "Alex Chen", avatar_url: null },
    color: "from-violet-500/20 to-fuchsia-500/20"
  },
  {
    id: "g2", name: "Learning Circle", slug: "learning-circle",
    description: "Share knowledge, learn together, and grow as a community of lifelong learners",
    long_description: null, icon: "📚", banner_url: null,
    color_theme: "from-cyan-500 to-teal-500",
    member_count: 189, max_members: 300, is_public: true,
    join_requirements: "Introduce yourself and your learning goals",
    tags: ["education", "mentorship", "skills", "growth"],
    founded_at: "2025-03-01", created_at: "2025-03-01", updated_at: "2026-06-21",
    activity_level: "high", weekly_active_members: 145,
    total_xp_earned: 32100, level: 9, reputation: 850,
    leader_id: "u2",
    leader: { user_id: "u2", username: "jordan_smith", display_name: "Jordan Smith", avatar_url: null },
    color: "from-cyan-500/20 to-teal-500/20"
  },
  {
    id: "g3", name: "Quest Masters", slug: "quest-masters",
    description: "Adventurers united! We tackle challenges, complete quests, and earn epic rewards",
    long_description: null, icon: "⚔️", banner_url: null,
    color_theme: "from-amber-500 to-orange-500",
    member_count: 156, max_members: 250, is_public: true,
    join_requirements: "Complete a trial quest",
    tags: ["adventure", "challenges", "gaming", "competition"],
    founded_at: "2025-02-10", created_at: "2025-02-10", updated_at: "2026-06-21",
    activity_level: "high", weekly_active_members: 120,
    total_xp_earned: 67800, level: 15, reputation: 920,
    leader_id: "u3",
    leader: { user_id: "u3", username: "sam_rivera", display_name: "Sam Rivera", avatar_url: null },
    color: "from-amber-500/20 to-orange-500/20"
  },
  {
    id: "g4", name: "Music Makers", slug: "music-makers",
    description: "Compose, produce, and share music. From beginners to maestros, all welcome",
    long_description: null, icon: "🎵", banner_url: null,
    color_theme: "from-rose-500 to-pink-500",
    member_count: 98, max_members: 200, is_public: true,
    join_requirements: "Share a piece of music you love",
    tags: ["music", "production", "composition", "instruments"],
    founded_at: "2025-04-20", created_at: "2025-04-20", updated_at: "2026-06-21",
    activity_level: "medium", weekly_active_members: 67,
    total_xp_earned: 18900, level: 6, reputation: 720,
    leader_id: "u4",
    leader: { user_id: "u4", username: "maya_j", display_name: "Maya Johnson", avatar_url: null },
    color: "from-rose-500/20 to-pink-500/20"
  },
  {
    id: "g5", name: "Code Forge", slug: "code-forge",
    description: "Build, debug, and ship together. A community for developers of all stacks",
    long_description: null, icon: "💻", banner_url: null,
    color_theme: "from-blue-500 to-indigo-500",
    member_count: 312, max_members: 500, is_public: false,
    join_requirements: "Pass a code review challenge",
    tags: ["programming", "web", "mobile", "devops", "AI"],
    founded_at: "2025-01-01", created_at: "2025-01-01", updated_at: "2026-06-21",
    activity_level: "very_high", weekly_active_members: 256,
    total_xp_earned: 89100, level: 18, reputation: 990,
    leader_id: "u5",
    leader: { user_id: "u5", username: "dev_priya", display_name: "Priya Sharma", avatar_url: null },
    color: "from-blue-500/20 to-indigo-500/20"
  },
  {
    id: "g6", name: "Wellness Warriors", slug: "wellness-warriors",
    description: "Supporting each other on journeys of health, mindfulness, and personal growth",
    long_description: null, icon: "🌿", banner_url: null,
    color_theme: "from-emerald-500 to-green-500",
    member_count: 145, max_members: 300, is_public: true,
    join_requirements: "Share your wellness goal",
    tags: ["wellness", "meditation", "fitness", "mental-health"],
    founded_at: "2025-05-01", created_at: "2025-05-01", updated_at: "2026-06-21",
    activity_level: "medium", weekly_active_members: 89,
    total_xp_earned: 23400, level: 7, reputation: 780,
    leader_id: "u6",
    leader: { user_id: "u6", username: "zen_kai", display_name: "Kai Yamamoto", avatar_url: null },
    color: "from-emerald-500/20 to-green-500/20"
  },
];

// ─── Category Icons ─────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: "all", label: "All Guilds", icon: Users },
  { id: "creative", label: "Creative", icon: Palette },
  { id: "learning", label: "Learning", icon: BookOpen },
  { id: "adventure", label: "Adventure", icon: Sword },
  { id: "music", label: "Music", icon: Music },
  { id: "tech", label: "Technology", icon: Code },
  { id: "wellness", label: "Wellness", icon: Heart },
];

// ─── Guild Card ─────────────────────────────────────────────────────────────────
function GuildCard({ guild }: { guild: Guild & { color: string } }) {
  const navigate = useNavigate();
  const activityColors = {
    low: "text-gray-400", medium: "text-yellow-400",
    high: "text-green-400", very_high: "text-emerald-400"
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4 }}
      onClick={() => navigate(`/guilds/${guild.slug}`)}
      className="relative rounded-2xl bg-gradient-to-br from-cosmic-space/40 to-cosmic-space/20 
        border border-cosmic-gold/10 hover:border-cosmic-gold/30 cursor-pointer
        transition-all duration-500 overflow-hidden group"
    >
      {/* Color accent bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${guild.color_theme}`} />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${guild.color_theme} 
              flex items-center justify-center text-2xl shadow-lg`}>
              {guild.icon}
            </div>
            <div>
              <h3 className="text-base font-orbitron font-bold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                {guild.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-cosmic-text/50">{guild.member_count} members</span>
                <span className="text-cosmic-text/30">·</span>
                <span className={`text-xs ${activityColors[guild.activity_level]}`}>
                  {guild.activity_level.replace("_", " ")}
                </span>
              </div>
            </div>
          </div>
          {!guild.is_public && (
            <Lock size={14} className="text-cosmic-text/40 mt-1" />
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-cosmic-text/60 mb-3 line-clamp-2 leading-relaxed">
          {guild.description}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {guild.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded-full bg-cosmic-space/30 
              border border-cosmic-gold/10 text-[10px] text-cosmic-text/50">
              #{tag}
            </span>
          ))}
          {guild.tags.length > 3 && (
            <span className="text-[10px] text-cosmic-text/30">+{guild.tags.length - 3}</span>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-cosmic-gold/10">
          <div className="flex items-center gap-2 text-xs text-cosmic-text/50">
            <Crown size={12} className="text-cosmic-gold" />
            <span>{guild.leader?.display_name || guild.leader?.username}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-cosmic-gold">
              <Zap size={12} />
              <span>Lv.{guild.level}</span>
            </div>
            <ChevronRight size={14} className="text-cosmic-text/30 group-hover:text-cosmic-gold 
              group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Featured Guild Banner ──────────────────────────────────────────────────────
function FeaturedGuild({ guild }: { guild: Guild & { color: string } }) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-2xl overflow-hidden cursor-pointer group"
      onClick={() => navigate(`/guilds/${guild.slug}`)}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${guild.color_theme} opacity-20`} />
      <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
      
      <div className="relative p-8">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} className="text-cosmic-gold" />
          <span className="text-xs font-orbitron text-cosmic-gold tracking-wider">FEATURED GUILD</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${guild.color_theme} 
            flex items-center justify-center text-3xl shadow-2xl`}>
            {guild.icon}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">{guild.name}</h2>
            <p className="text-sm text-cosmic-text/60 line-clamp-1">{guild.description}</p>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-cosmic-gold">{guild.level}</div>
              <div className="text-[10px] text-cosmic-text/50">Level</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-cosmic-text">{guild.member_count}</div>
              <div className="text-[10px] text-cosmic-text/50">Members</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-green-400">{guild.weekly_active_members}</div>
              <div className="text-[10px] text-cosmic-text/50">Active</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Guilds Page ───────────────────────────────────────────────────────────
export default function GuildsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const filteredGuilds = SAMPLE_GUILDS.filter((guild) => {
    const matchesSearch = guild.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guild.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guild.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === "all" || 
      (selectedCategory === "creative" && guild.tags.some(t => ["art", "writing", "design", "collaboration"].includes(t))) ||
      (selectedCategory === "learning" && guild.tags.some(t => ["education", "mentorship", "skills", "growth"].includes(t))) ||
      (selectedCategory === "adventure" && guild.tags.some(t => ["adventure", "challenges", "gaming", "competition"].includes(t))) ||
      (selectedCategory === "music" && guild.tags.some(t => ["music", "production", "composition"].includes(t))) ||
      (selectedCategory === "tech" && guild.tags.some(t => ["programming", "web", "mobile", "devops", "AI"].includes(t))) ||
      (selectedCategory === "wellness" && guild.tags.some(t => ["wellness", "meditation", "fitness", "mental-health"].includes(t)));

    return matchesSearch && matchesCategory;
  });

  const featuredGuild = SAMPLE_GUILDS[0];

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 via-cosmic-space to-purple-900/10" />
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-gradient-to-r from-blue-400 to-purple-400"
              initial={{ x: Math.random() * 100 + "%", y: Math.random() * 100 + "%" }}
              animate={{
                opacity: [0, 0.5, 0],
                scale: [0, 1.5, 0],
              }}
              transition={{
                duration: 4 + Math.random() * 3,
                repeat: Infinity,
                delay: Math.random() * 2,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="flex items-center justify-center gap-3 mb-3">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Shield size={28} className="text-blue-400" />
              </motion.div>
              <h1 className="text-3xl md:text-5xl font-orbitron font-bold bg-gradient-to-r 
                from-blue-300 via-purple-200 to-blue-400 bg-clip-text text-transparent">
                LIVING GUILDS
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Shield size={28} className="text-purple-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm max-w-xl mx-auto">
              Discover thriving communities. Each guild is a living organization with its own culture, 
              projects, and traditions.
            </p>
          </motion.div>

          {/* Featured Guild */}
          <FeaturedGuild guild={featuredGuild} />

          {/* Search & Filter Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex-1 relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/40" />
                <input
                  type="text"
                  placeholder="Search guilds by name, description, or tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 
                    text-sm text-cosmic-text placeholder:text-cosmic-text/30
                    focus:outline-none focus:border-cosmic-gold/30 transition-all"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2.5 rounded-xl border transition-all ${
                  showFilters 
                    ? "bg-cosmic-gold/20 border-cosmic-gold/40 text-cosmic-gold" 
                    : "bg-cosmic-space/30 border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
                }`}
              >
                <Filter size={18} />
              </button>
              <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl 
                bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 
                text-blue-300 text-sm font-orbitron hover:from-blue-500/30 hover:to-purple-500/30 
                transition-all">
                <Plus size={16} />
                <span className="hidden sm:inline">Create Guild</span>
              </button>
            </div>

            {/* Category Filters */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 overflow-hidden"
                >
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-orbitron 
                          transition-all ${
                          selectedCategory === cat.id
                            ? "bg-cosmic-gold/20 border border-cosmic-gold/40 text-cosmic-gold"
                            : "bg-cosmic-space/20 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
                        }`}
                      >
                        <cat.icon size={14} />
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Guild Grid */}
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredGuilds.map((guild) => (
                <GuildCard key={guild.id} guild={guild} />
              ))}
            </AnimatePresence>
          </motion.div>

          {/* Empty State */}
          {filteredGuilds.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <div className="w-16 h-16 rounded-2xl bg-cosmic-space/30 border border-cosmic-gold/10 
                flex items-center justify-center mx-auto mb-4">
                <Search size={28} className="text-cosmic-text/30" />
              </div>
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">No guilds found</h3>
              <p className="text-sm text-cosmic-text/50">Try adjusting your search or filters</p>
            </motion.div>
          )}

          {/* Stats Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 p-4 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10"
          >
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-orbitron font-bold text-cosmic-gold">{SAMPLE_GUILDS.length}</div>
                <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Total Guilds</div>
              </div>
              <div>
                <div className="text-lg font-orbitron font-bold text-cosmic-text">
                  {SAMPLE_GUILDS.reduce((a, g) => a + g.member_count, 0)}
                </div>
                <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Total Members</div>
              </div>
              <div>
                <div className="text-lg font-orbitron font-bold text-green-400">
                  {SAMPLE_GUILDS.reduce((a, g) => a + g.weekly_active_members, 0)}
                </div>
                <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Active This Week</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </MotionWrapper>
  );
}