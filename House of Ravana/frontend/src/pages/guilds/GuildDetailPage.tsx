import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Users, Crown, Shield, BookOpen, Calendar, Image, Mic,
  Target, MessageCircle, ChevronLeft, MoreHorizontal,
  Zap, Activity, Clock, Bell, FileText, Play,
  ThumbsUp, MessageSquare, TrendingUp, Award,
  Volume2, Eye, Bookmark, Music, Code, Palette,
  Home, Sparkles, Heart, Plus
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { getGuild } from "@/services/kingdomApi";
import type { Guild, GuildMembership } from "@/services/kingdomApi";

type Section = "hall" | "council" | "about";

const SECTIONS: { id: Section; label: string; icon: LucideIcon }[] = [
  { id: "hall", label: "Guild Hall", icon: Home },
  { id: "council", label: "Council", icon: Crown },
  { id: "about", label: "About", icon: Shield },
];

// ─── Section: Guild Hall ────────────────────────────────────────────────────────
function GuildHallSection({ guild, members }: { guild: Guild; members: GuildMembership[] }) {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-cosmic-gold/20 p-6 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/50 to-transparent" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">🏛️</span>
            <div>
              <h2 className="text-xl font-orbitron font-bold text-cosmic-text">Welcome to {guild.name}</h2>
              <p className="text-xs text-cosmic-text/50">{guild.guild_type_display}</p>
            </div>
          </div>
          <p className="text-sm text-cosmic-text/70 max-w-2xl">{guild.purpose || guild.description}</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Members", value: guild.member_count, sub: `/${guild.max_members}`, icon: Users, color: "text-blue-400" },
          { label: "Guild Level", value: guild.level, sub: `${guild.experience_points.toLocaleString()} XP`, icon: Zap, color: "text-cosmic-gold" },
          { label: "Quests Done", value: guild.guild_quests_completed, sub: "completed", icon: TrendingUp, color: "text-purple-400" },
          { label: "Projects", value: guild.guild_projects, sub: "active", icon: Activity, color: "text-green-400" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <stat.icon size={16} className={stat.color} />
              <span className="text-[10px] text-cosmic-text/50 uppercase tracking-wider">{stat.label}</span>
            </div>
            <div className="text-2xl font-orbitron font-bold text-cosmic-text">{stat.value}</div>
            <div className="text-xs text-cosmic-text/40">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      {guild.achievements?.length > 0 && (
        <div>
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-3 flex items-center gap-2">
            <Award size={14} className="text-cosmic-gold" />
            ACHIEVEMENTS
          </h3>
          <div className="flex flex-wrap gap-2">
            {guild.achievements.map((a: string, i: number) => (
              <span key={i} className="px-3 py-1 rounded-full bg-cosmic-gold/10 border border-cosmic-gold/20 text-xs text-cosmic-gold">
                {a}
              </span>
            ))}
          </div>
        </div>
      )}

      {members.length > 0 && (
        <div>
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-3 flex items-center gap-2">
            <Activity size={14} className="text-green-400" />
            RECENT MEMBERS
          </h3>
          <div className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-4 space-y-3">
            {members.slice(0, 5).map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-green-400" />
                <p className="text-xs text-cosmic-text/70 flex-1">
                  <span className="font-semibold text-cosmic-text">{m.username}</span>
                  {" "}joined as {m.role_display}
                </p>
                <span className="text-[10px] text-cosmic-text/30">{m.contributions} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Section: Council ──────────────────────────────────────────────────────────
function CouncilSection({ guild, members }: { guild: Guild; members: GuildMembership[] }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-cosmic-text/50 mb-2">{guild.member_count} members total</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {members.map((member, i) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all"
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center text-sm text-cosmic-text">
                {member.username.charAt(0).toUpperCase()}
              </div>
              {member.is_active && (
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-cosmic-space bg-green-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-cosmic-text truncate">{member.username}</h4>
                {member.role === "leader" && <Crown size={12} className="text-cosmic-gold shrink-0" />}
              </div>
              <div className="text-xs text-cosmic-text/50">{member.role_display}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-orbitron text-cosmic-gold">{member.quests_completed} quests</div>
              <div className="text-[10px] text-cosmic-text/40">{member.contributions} pts</div>
            </div>
          </motion.div>
        ))}
        {members.length === 0 && (
          <p className="text-xs text-cosmic-text/40 col-span-2 text-center py-8">No member data available.</p>
        )}
      </div>
    </div>
  );
}

// ─── Section: About ────────────────────────────────────────────────────────────
function AboutSection({ guild }: { guild: Guild }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-4">About {guild.name}</h3>
        <p className="text-sm text-cosmic-text/70 leading-relaxed mb-4">{guild.purpose || guild.description}</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {[
            { label: "Founded", value: new Date(guild.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) },
            { label: "Leader", value: guild.founder_username },
            { label: "Member Cap", value: `${guild.member_count}/${guild.max_members}` },
            { label: "Level", value: guild.level.toString() },
            { label: "Type", value: guild.guild_type_display },
            { label: "Status", value: guild.status_display },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10">
              <div className="text-[10px] text-cosmic-text/40 uppercase tracking-wider">{stat.label}</div>
              <div className="text-sm font-orbitron font-bold text-cosmic-text mt-1">{stat.value}</div>
            </div>
          ))}
        </div>

        {guild.values?.length > 0 && (
          <div>
            <h4 className="text-xs font-orbitron font-bold text-cosmic-text mb-2 uppercase tracking-wider">Values</h4>
            <div className="flex flex-wrap gap-2">
              {guild.values.map((v: string, i: number) => (
                <span key={i} className="px-2.5 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/10 text-xs text-cosmic-text/60">
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30 p-6 text-center">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">Join {guild.name}</h3>
        <p className="text-sm text-cosmic-text/60 mb-4">
          {guild.status === "active" ? "This guild is open to new members." : "Membership by invitation only."}
        </p>
        <button className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-orbitron hover:opacity-90 transition-all">
          Request to Join
        </button>
      </div>
    </div>
  );
}

// ─── Main Guild Detail Page ─────────────────────────────────────────────────────
export default function GuildDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>("hall");
  const [guild, setGuild] = useState<(Guild & { members: GuildMembership[] }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    setError(null);
    getGuild(slug)
      .then(setGuild)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load guild"))
      .finally(() => setIsLoading(false));
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !guild) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-cosmic-terracotta mb-4">{error ?? "Guild not found"}</p>
          <button onClick={() => navigate("/guilds")} className="text-cosmic-gold text-sm hover:underline">
            ← Back to Guilds
          </button>
        </div>
      </div>
    );
  }

  const members = guild.members ?? [];

  const sectionComponents: Record<Section, React.ReactNode> = {
    hall: <GuildHallSection guild={guild} members={members} />,
    council: <CouncilSection guild={guild} members={members} />,
    about: <AboutSection guild={guild} />,
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 via-cosmic-space to-purple-900/10" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-6">
          <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => navigate("/guilds")}
            className="flex items-center gap-1.5 text-xs text-cosmic-text/50 hover:text-cosmic-gold mb-4 transition-colors"
          >
            <ChevronLeft size={14} /> Back to Guilds
          </motion.button>

          {/* Guild Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden mb-6"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
            <div className="relative p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center text-3xl md:text-4xl shadow-2xl">
                    🏛️
                  </div>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-orbitron font-bold text-cosmic-text">{guild.name}</h1>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-xs text-cosmic-text/60">
                        <Users size={14} /> {guild.member_count} members
                      </span>
                      <span className="flex items-center gap-1 text-xs text-cosmic-gold">
                        <Zap size={14} /> Lv.{guild.level}
                      </span>
                      <span className="text-xs text-cosmic-text/50">{guild.guild_type_display}</span>
                    </div>
                  </div>
                </div>
                <div className="md:ml-auto flex items-center gap-2">
                  <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs font-orbitron hover:opacity-90 transition-all">
                    Join Guild
                  </button>
                  <button className="p-2 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30 transition-all">
                    <Bell size={16} />
                  </button>
                  <button className="p-2 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30 transition-all">
                    <MoreHorizontal size={16} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <div className="mb-6 overflow-x-auto">
            <div className="flex gap-1 min-w-max p-1 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-orbitron whitespace-nowrap transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 text-cosmic-text"
                        : "text-cosmic-text/50 hover:text-cosmic-text hover:bg-cosmic-space/20"
                    }`}
                  >
                    <Icon size={14} />
                    {section.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {sectionComponents[activeSection]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionWrapper>
  );
}
