import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Shield, Search, Filter, Plus, ChevronRight,
  Sparkles, Zap, Lock, Crown, Palette, BookOpen,
  Sword, Music, Code, Heart
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { useGuild } from "@/contexts/GuildContext";
import type { Guild } from "@/services/kingdomApi";

// ─── Category Filters ───────────────────────────────────────────────────────────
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
function GuildCard({ guild }: { guild: Guild }) {
  const navigate = useNavigate();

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
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-purple-500" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20
              flex items-center justify-center text-2xl shadow-lg">
              {guild.guild_type_display?.[0] ?? "🏛️"}
            </div>
            <div>
              <h3 className="text-base font-orbitron font-bold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                {guild.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-cosmic-text/50">{guild.member_count} members</span>
                <span className="text-cosmic-text/30">·</span>
                <span className="text-xs text-green-400">Lv.{guild.level}</span>
              </div>
            </div>
          </div>
          {guild.status !== "active" && (
            <Lock size={14} className="text-cosmic-text/40 mt-1" />
          )}
        </div>

        <p className="text-xs text-cosmic-text/60 mb-3 line-clamp-2 leading-relaxed">
          {guild.description}
        </p>

        <div className="flex items-center justify-between pt-2 border-t border-cosmic-gold/10">
          <div className="flex items-center gap-2 text-xs text-cosmic-text/50">
            <Crown size={12} className="text-cosmic-gold" />
            <span>{guild.founder_username}</span>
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
function FeaturedGuild({ guild }: { guild: Guild }) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-2xl overflow-hidden cursor-pointer group"
      onClick={() => navigate(`/guilds/${guild.slug}`)}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
      <div className="relative p-8">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} className="text-cosmic-gold" />
          <span className="text-xs font-orbitron text-cosmic-gold tracking-wider">FEATURED GUILD</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/30 to-purple-500/30
            flex items-center justify-center text-3xl shadow-2xl">
            🏛️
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
              <div className="text-lg font-orbitron font-bold text-green-400">{guild.guild_quests_completed}</div>
              <div className="text-[10px] text-cosmic-text/50">Quests</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Guilds Page ───────────────────────────────────────────────────────────
export default function GuildsPage() {
  const { guilds, isLoading, error } = useGuild();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const filteredGuilds = guilds.filter((guild) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      guild.name.toLowerCase().includes(q) ||
      guild.description.toLowerCase().includes(q) ||
      guild.guild_type_display?.toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === "all" ||
      (selectedCategory === "tech" && guild.guild_type === "tech") ||
      guild.guild_type === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const featuredGuild = guilds[0];

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 via-cosmic-space to-purple-900/10" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="flex items-center justify-center gap-3 mb-3">
              <Shield size={28} className="text-blue-400" />
              <h1 className="text-3xl md:text-5xl font-orbitron font-bold bg-gradient-to-r
                from-blue-300 via-purple-200 to-blue-400 bg-clip-text text-transparent">
                LIVING GUILDS
              </h1>
              <Shield size={28} className="text-purple-400" />
            </div>
            <p className="text-cosmic-text/60 text-sm max-w-xl mx-auto">
              Discover thriving communities. Each guild is a living organization with its own culture,
              projects, and traditions.
            </p>
          </motion.div>

          {/* Loading / Error */}
          {isLoading && (
            <div className="text-center py-16">
              <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-cosmic-text/40 text-sm">Loading guilds...</p>
            </div>
          )}

          {error && (
            <div className="text-center py-8 text-cosmic-terracotta text-sm">{error}</div>
          )}

          {!isLoading && !error && (
            <>
              {/* Featured Guild */}
              {featuredGuild && <FeaturedGuild guild={featuredGuild} />}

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
                      placeholder="Search guilds..."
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
                    <div className="text-lg font-orbitron font-bold text-cosmic-gold">{guilds.length}</div>
                    <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Total Guilds</div>
                  </div>
                  <div>
                    <div className="text-lg font-orbitron font-bold text-cosmic-text">
                      {guilds.reduce((a, g) => a + g.member_count, 0)}
                    </div>
                    <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Total Members</div>
                  </div>
                  <div>
                    <div className="text-lg font-orbitron font-bold text-green-400">
                      {guilds.reduce((a, g) => a + g.guild_quests_completed, 0)}
                    </div>
                    <div className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">Quests Done</div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </div>
      </div>
    </MotionWrapper>
  );
}
