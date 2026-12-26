/**
 * Guilds Directory Page
 * @route /guilds
 * Discover, filter, create, and join community guilds.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Users, Shield, Search, Filter, Plus, ChevronRight,
  Sparkles, Zap, Lock, Crown, Palette, BookOpen,
  Compass, Code, Heart, X
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { useGuild } from "@/context/GuildContext";
import type { Guild } from "@/services/kingdomApi";

// ─── Category Filters ───────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: "all", label: "All Guilds", icon: Users },
  { id: "interest", label: "Interest", icon: Sparkles },
  { id: "project", label: "Project", icon: Code },
  { id: "learning", label: "Learning", icon: BookOpen },
  { id: "support", label: "Support", icon: Heart },
  { id: "creative", label: "Creative", icon: Palette },
  { id: "service", label: "Service", icon: Shield },
  { id: "exploration", label: "Exploration", icon: Compass },
  { id: "tradition", label: "Tradition", icon: Crown },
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
      className="relative rounded-2xl bg-card
        border border-border hover:border-border cursor-pointer
        transition-all duration-500 overflow-hidden group"
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-[#641E36] via-[#C6A15B] to-[#641E36]" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-secondary/20 border border-primary/30
              flex items-center justify-center text-lg font-display font-bold text-primary">
              {guild.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-orbitron font-bold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                {guild.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">{guild.member_count} members</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-xs text-green-400">Lv.{guild.level}</span>
              </div>
            </div>
          </div>
          {guild.status !== "active" && (
            <Lock size={14} className="text-muted-foreground mt-1" />
          )}
        </div>

        <p className="text-xs text-muted-foreground mb-3 line-clamp-2 leading-relaxed">
          {guild.description}
        </p>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Crown size={12} className="text-cosmic-gold" />
            <span>{guild.founder_username}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-cosmic-gold">
              <Zap size={12} />
              <span>Lv.{guild.level}</span>
            </div>
            <ChevronRight size={14} className="text-muted-foreground group-hover:text-cosmic-gold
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
      <div className="absolute inset-0 bg-secondary/20" />
      <div className="absolute inset-0 bg-card/85" />
      <div className="relative p-8">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} className="text-cosmic-gold" />
 <span className="text-xs font-orbitron text-cosmic-gold ">FEATURED GUILD</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center">
            <Shield size={26} className="text-cosmic-gold" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">{guild.name}</h2>
            <p className="text-sm text-muted-foreground line-clamp-1">{guild.description}</p>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-cosmic-gold">{guild.level}</div>
              <div className="text-[11px] text-muted-foreground">Level</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-cosmic-text">{guild.member_count}</div>
              <div className="text-[11px] text-muted-foreground">Members</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-orbitron font-bold text-green-400">{guild.guild_quests_completed}</div>
              <div className="text-[11px] text-muted-foreground">Quests</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Guilds Page ───────────────────────────────────────────────────────────
export default function GuildsPage() {
  const navigate = useNavigate();
  const { guilds, isLoading, error, createGuild, refetch } = useGuild();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [guildForm, setGuildForm] = useState({
    name: "",
    guild_type: "creative",
    description: "",
    purpose: "",
  });

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!guildForm.name.trim() || !guildForm.description.trim() || !guildForm.purpose.trim()) {
      toast.error("Please fill in guild name, description, and purpose.");
      return;
    }
    const slug = guildForm.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (!slug) {
      toast.error("Guild name must include alphanumeric characters.");
      return;
    }
    setCreating(true);
    try {
      const created = await createGuild({
        name: guildForm.name.trim(),
        slug,
        guild_type: guildForm.guild_type,
        description: guildForm.description.trim(),
        purpose: guildForm.purpose.trim(),
      });
      toast.success(`Created ${created.name}`);
      setShowCreateModal(false);
      setGuildForm({ name: "", guild_type: "creative", description: "", purpose: "" });
      navigate(`/guilds/${created.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create guild");
    } finally {
      setCreating(false);
    }
  };

  const filteredGuilds = guilds.filter((guild) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      guild.name.toLowerCase().includes(q) ||
      guild.description.toLowerCase().includes(q) ||
      guild.guild_type_display?.toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === "all" ||
      guild.guild_type === selectedCategory ||
      (selectedCategory === "tech" && guild.guild_type === "innovation") ||
      (selectedCategory === "support" && guild.guild_type === "wellness");

    return matchesSearch && matchesCategory;
  });

  const featuredGuild = guilds[0];

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-background" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto py-5 md:py-7 space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-border/60 pb-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-secondary">Kingdom Circles</p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-foreground">
                Living Guilds
              </h1>
              <p className="text-muted-foreground text-sm max-w-xl">
                Discover thriving communities. Each guild is a living organization with its own culture,
                projects, and traditions.
              </p>
            </div>
          </header>

          {/* Loading / Error */}
          {isLoading && (
            <div className="text-center py-16">
              <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">Loading guilds...</p>
            </div>
          )}

          {error && (
            <div className="text-center py-8 space-y-3">
              <p className="text-cosmic-terracotta text-sm">{error}</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="px-4 py-2 rounded-xl border border-border text-xs font-medium hover:border-cosmic-gold"
              >
                Retry
              </button>
            </div>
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
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search guilds..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-card border border-border
                        text-sm text-cosmic-text placeholder:text-muted-foreground
                        focus:outline-none focus:border-border transition-all"
                    />
                  </div>
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    aria-label="Toggle category filters"
                    aria-expanded={showFilters}
                    className={`p-2.5 rounded-xl border transition-all ${
                      showFilters
                        ? "bg-cosmic-gold/20 border-border text-cosmic-gold"
                        : "bg-card border-border text-muted-foreground hover:border-border"
                    }`}
                  >
                    <Filter size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl
                    bg-primary border border-border
                    text-primary-foreground text-sm font-orbitron hover:bg-primary/90
                    transition-colors">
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
                                ? "bg-cosmic-gold/20 border border-border text-cosmic-gold"
                                : "bg-cosmic-space/20 border border-border text-muted-foreground hover:border-border"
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
                  <div className="w-16 h-16 rounded-2xl bg-card border border-border
                    flex items-center justify-center mx-auto mb-4">
                    <Search size={28} className="text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">No guilds found</h3>
                  <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
                </motion.div>
              )}

              {/* Stats Footer */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-8 p-4 rounded-xl bg-cosmic-space/20 border border-border"
              >
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-lg font-orbitron font-bold text-cosmic-gold">{guilds.length}</div>
                    <div className="text-[11px] text-muted-foreground  ">Total Guilds</div>
                  </div>
                  <div>
                    <div className="text-lg font-orbitron font-bold text-cosmic-text">
                      {guilds.reduce((a, g) => a + g.member_count, 0)}
                    </div>
                    <div className="text-[11px] text-muted-foreground  ">Total Members</div>
                  </div>
                  <div>
                    <div className="text-lg font-orbitron font-bold text-green-400">
                      {guilds.reduce((a, g) => a + g.guild_quests_completed, 0)}
                    </div>
                    <div className="text-[11px] text-muted-foreground  ">Quests Done</div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </div>

        {showCreateModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-guild-title"
            className="fixed inset-0 z-50 bg-cosmic-space/80 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 id="create-guild-title" className="font-orbitron text-lg font-bold text-cosmic-text">
                  Create New Guild
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Close create guild dialog"
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={(e) => void handleCreateSubmit(e)} className="space-y-3">
                <div>
                  <label htmlFor="guild-name-input" className="block text-xs text-muted-foreground mb-1">
                    Guild Name
                  </label>
                  <input
                    id="guild-name-input"
                    type="text"
                    required
                    value={guildForm.name}
                    onChange={(e) => setGuildForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Innovators Atelier"
                    className="w-full px-3 py-2 rounded-xl bg-cosmic-space/30 border border-border text-sm text-cosmic-text"
                  />
                </div>
                <div>
                  <label htmlFor="guild-type-select" className="block text-xs text-muted-foreground mb-1">
                    Guild Type
                  </label>
                  <select
                    id="guild-type-select"
                    value={guildForm.guild_type}
                    onChange={(e) => setGuildForm((f) => ({ ...f, guild_type: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-cosmic-space/30 border border-border text-sm text-cosmic-text"
                  >
                    {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                      <option key={c.id} value={c.id}>{c.label} Guild</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="guild-desc-input" className="block text-xs text-muted-foreground mb-1">
                    Description
                  </label>
                  <textarea
                    id="guild-desc-input"
                    required
                    rows={3}
                    value={guildForm.description}
                    onChange={(e) => setGuildForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="What does this guild focus on?"
                    className="w-full px-3 py-2 rounded-xl bg-cosmic-space/30 border border-border text-sm text-cosmic-text"
                  />
                </div>
                <div>
                  <label htmlFor="guild-purpose-input" className="block text-xs text-muted-foreground mb-1">
                    Shared Purpose
                  </label>
                  <input
                    id="guild-purpose-input"
                    type="text"
                    required
                    value={guildForm.purpose}
                    onChange={(e) => setGuildForm((f) => ({ ...f, purpose: e.target.value }))}
                    placeholder="Why does this guild exist?"
                    className="w-full px-3 py-2 rounded-xl bg-cosmic-space/30 border border-border text-sm text-cosmic-text"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-xl border border-border text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-orbitron disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Create Guild"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </MotionWrapper>
  );
}
