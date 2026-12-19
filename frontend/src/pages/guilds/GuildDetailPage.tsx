/**
 * Guild Detail Page
 * @route /guilds/:slug
 * Presents an individual guild's overview, members, quests, and activities.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { toast } from "sonner";
import type { LucideIcon } from "lucide-react";
import {
  Users, Crown, Shield, ChevronLeft, Zap, Activity,
  Share2, TrendingUp, Award, Home
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { useAuth } from "@/context/AuthContext";
import { useGuild } from "@/context/GuildContext";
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
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
        animate={{ opacity: 1, y: reduceMotion ? 0 : 0 }}
        className={`relative rounded-2xl bg-cosmic-gold/10 border border-border p-6 overflow-hidden transition-all ${durationClass}`}
      >
        <div className="absolute inset-0 bg-cosmic-space/50" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <Shield size={28} className="text-cosmic-gold shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-orbitron font-bold text-cosmic-text">Welcome to {guild.name}</h2>
              <p className="text-xs text-muted-foreground">{guild.guild_type_display}</p>
            </div>
          </div>
          <p className="text-sm text-cosmic-text/70 max-w-2xl">{guild.purpose || guild.description}</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Members", value: guild.member_count, sub: `/${guild.max_members}`, icon: Users, color: "text-cosmic-gold" },
          { label: "Guild Level", value: guild.level, sub: `${guild.experience_points.toLocaleString()} XP`, icon: Zap, color: "text-cosmic-gold" },
          { label: "Quests Done", value: guild.guild_quests_completed, sub: "completed", icon: TrendingUp, color: "text-cosmic-terracotta" },
          { label: "Projects", value: guild.guild_projects, sub: "active", icon: Activity, color: "text-cosmic-gold" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className={`rounded-xl bg-cosmic-space/20 border border-border p-4 transition-all ${durationClass}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <stat.icon size={16} className={stat.color} />
              <span className="text-[11px] text-muted-foreground  ">{stat.label}</span>
            </div>
            <div className="text-2xl font-orbitron font-bold text-cosmic-text">{stat.value}</div>
            <div className="text-xs text-muted-foreground">{stat.sub}</div>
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
              <span key={i} className="px-3 py-1 rounded-full bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold">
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
          <div className="rounded-xl bg-cosmic-space/20 border border-border p-4 space-y-3">
            {members.slice(0, 5).map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-green-400" />
                <p className="text-xs text-cosmic-text/70 flex-1">
                  <span className="font-semibold text-cosmic-text">{m.username}</span>
                  {" "}joined as {m.role_display}
                </p>
                <span className="text-[11px] text-muted-foreground">{m.contributions} pts</span>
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
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground mb-2">{guild.member_count} members total</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {members.map((member, i) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
            animate={{ opacity: 1, y: reduceMotion ? 0 : 0 }}
            transition={{ delay: i * 0.03 }}
            className={`flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-border hover:border-border transition-all ${durationClass}`}
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-cosmic-gold/20 flex items-center justify-center text-sm text-cosmic-text">
                {member.username.charAt(0).toUpperCase()}
              </div>
              {member.is_active && (
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-cosmic-space bg-green-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-cosmic-text truncate">{member.username}</h4>
                {(member.role === "leader" || member.role === "founder" || member.username === guild.founder_username) && (
                  <Crown size={12} className="text-cosmic-gold shrink-0" />
                )}
              </div>
              <div className="text-xs text-muted-foreground">{member.role_display}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-orbitron text-cosmic-gold">{member.quests_completed} quests</div>
              <div className="text-[11px] text-muted-foreground">{member.contributions} pts</div>
            </div>
          </motion.div>
        ))}
        {members.length === 0 && (
          <p className="text-xs text-muted-foreground col-span-2 text-center py-8">No member data available.</p>
        )}
      </div>
    </div>
  );
}

// ─── Section: About ────────────────────────────────────────────────────────────
function AboutSection({
  guild,
  isMember,
  isFounder,
  busy,
  onJoin,
  onLeave,
}: {
  guild: Guild;
  isMember: boolean;
  isFounder: boolean;
  busy: boolean;
  onJoin: () => void;
  onLeave: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <div className="space-y-6">
      <div className={`rounded-xl bg-cosmic-space/20 border border-border p-6 transition-all ${durationClass}`}>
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
            <div key={stat.label} className="p-3 rounded-lg bg-cosmic-space/20 border border-border">
              <div className="text-[11px] text-muted-foreground  ">{stat.label}</div>
              <div className="text-sm font-orbitron font-bold text-cosmic-text mt-1">{stat.value}</div>
            </div>
          ))}
        </div>

        {guild.values?.length > 0 && (
          <div>
 <h4 className="text-xs font-orbitron font-bold text-cosmic-text mb-2">Values</h4>
            <div className="flex flex-wrap gap-2">
              {guild.values.map((v: string, i: number) => (
                <span key={i} className="px-2.5 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground">
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className={`rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/30 p-6 text-center transition-all ${durationClass}`}>
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
          {isFounder ? `You lead ${guild.name}` : isMember ? `Member of ${guild.name}` : `Join ${guild.name}`}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {isMember
            ? "You are currently an active member of this guild."
            : guild.member_count < guild.max_members
              ? "This guild is open for members to join."
              : "This guild has reached capacity."}
        </p>
        {!isFounder && (
          isMember ? (
            <button
              type="button"
              disabled={busy}
              onClick={onLeave}
              className={`px-6 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm font-orbitron hover:opacity-90 transition-all disabled:opacity-50`}
            >
              {busy ? "Updating..." : "Leave Guild"}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || guild.member_count >= guild.max_members}
              onClick={onJoin}
              className={`px-6 py-2.5 rounded-xl bg-blue-500 text-foreground text-sm font-orbitron hover:opacity-90 transition-all disabled:opacity-50`}
            >
              {busy ? "Joining..." : "Join Guild"}
            </button>
          )
        )}
      </div>
    </div>
  );
}

// ─── Main Guild Detail Page ─────────────────────────────────────────────────────
export default function GuildDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { joinGuild, leaveGuild } = useGuild();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  const [activeSection, setActiveSection] = useState<Section>("hall");
  const [guild, setGuild] = useState<(Guild & { members: GuildMembership[] }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [membershipBusy, setMembershipBusy] = useState(false);

  const loadGuild = useCallback(() => {
    if (!slug) return;
    setIsLoading(true);
    setError(null);
    getGuild(slug)
      .then(setGuild)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load guild"))
      .finally(() => setIsLoading(false));
  }, [slug]);

  useEffect(() => {
    loadGuild();
  }, [loadGuild]);

  const members = guild?.members ?? [];
  const normalizedUsername = profile?.username?.trim().toLowerCase();
  const isFounder = Boolean(normalizedUsername && guild?.founder_username?.trim().toLowerCase() === normalizedUsername);
  const isMember = Boolean(
    isFounder ||
      (normalizedUsername &&
        members.some((m) => m.username?.trim().toLowerCase() === normalizedUsername && m.is_active))
  );

  const handleJoin = async () => {
    if (!guild || membershipBusy) return;
    setMembershipBusy(true);
    try {
      await joinGuild(guild.id);
      toast.success(`Joined ${guild.name}`);
      loadGuild();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not join guild");
    } finally {
      setMembershipBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!guild || membershipBusy) return;
    setMembershipBusy(true);
    try {
      await leaveGuild(guild.id);
      toast.success(`Left ${guild.name}`);
      loadGuild();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not leave guild");
    } finally {
      setMembershipBusy(false);
    }
  };

  const handleShareGuild = async () => {
    const url = window.location.href;
    if (!navigator.clipboard) {
      toast.error("Clipboard sharing is unavailable in this browser.");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Guild link copied");
    } catch {
      toast.error("Could not copy guild link.");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !guild) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <p className="text-cosmic-terracotta">{error ?? "Guild not found"}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadGuild()}
              className="px-4 py-2 rounded-xl bg-card border border-border text-cosmic-text text-sm hover:border-cosmic-gold transition-colors"
            >
              Retry
            </button>
            <button onClick={() => navigate("/guilds")} className="text-cosmic-gold text-sm hover:underline">
              ← Back to Guilds
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sectionComponents: Record<Section, React.ReactNode> = {
    hall: <GuildHallSection guild={guild} members={members} />,
    council: <CouncilSection guild={guild} members={members} />,
    about: (
      <AboutSection
        guild={guild}
        isMember={isMember}
        isFounder={isFounder}
        busy={membershipBusy}
        onJoin={() => void handleJoin()}
        onLeave={() => void handleLeave()}
      />
    ),
  };

  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-background" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-6">
          <motion.button
            initial={{ opacity: 0, x: reduceMotion ? 0 : -10 }}
            animate={{ opacity: 1, x: reduceMotion ? 0 : 0 }}
            onClick={() => navigate("/guilds")}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-cosmic-gold mb-4 transition-colors"
          >
            <ChevronLeft size={14} /> Back to Guilds
          </motion.button>

          {/* Guild Header */}
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : -20 }}
            animate={{ opacity: 1, y: reduceMotion ? 0 : 0 }}
            className={`relative rounded-2xl overflow-hidden mb-6 transition-all ${durationClass}`}
          >
            <div className="absolute inset-0 bg-cosmic-gold/10" />
            <div className="absolute inset-0 bg-cosmic-space/60" />
            <div className="relative p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-card border border-border flex items-center justify-center">
                    <Shield size={28} className="text-cosmic-gold" aria-hidden="true" />
                  </div>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-orbitron font-bold text-cosmic-text">{guild.name}</h1>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users size={14} /> {guild.member_count} members
                      </span>
                      <span className="flex items-center gap-1 text-xs text-cosmic-gold">
                        <Zap size={14} /> Lv.{guild.level}
                      </span>
                      <span className="text-xs text-muted-foreground">{guild.guild_type_display}</span>
                    </div>
                  </div>
                </div>
                <div className="md:ml-auto flex items-center gap-2">
                  {isFounder ? (
                    <span className="px-3 py-2 rounded-xl bg-cosmic-gold/15 border border-border text-cosmic-gold text-xs font-orbitron inline-flex items-center gap-1.5">
                      <Crown size={13} /> Founder
                    </span>
                  ) : isMember ? (
                    <button
                      type="button"
                      disabled={membershipBusy}
                      onClick={() => void handleLeave()}
                      className="px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-orbitron hover:opacity-90 transition-all disabled:opacity-50"
                    >
                      {membershipBusy ? "Updating..." : "Leave Guild"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={membershipBusy || guild.member_count >= guild.max_members}
                      onClick={() => void handleJoin()}
                      className="px-4 py-2 rounded-xl bg-blue-500 text-foreground text-xs font-orbitron hover:opacity-90 transition-all disabled:opacity-50"
                    >
                      {membershipBusy ? "Joining..." : "Join Guild"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareGuild()}
                    aria-label="Share guild link"
                    className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-cosmic-gold transition-all"
                  >
                    <Share2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <div className="mb-6 overflow-x-auto">
            <div className="flex gap-1 min-w-max p-1 rounded-xl bg-cosmic-space/20 border border-border">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-orbitron whitespace-nowrap transition-all ${
                      isActive
                        ? "bg-cosmic-gold/20 border border-border text-cosmic-gold"
                        : "text-muted-foreground hover:text-cosmic-gold hover:bg-cosmic-space/20"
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
              initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: reduceMotion ? 0 : 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            >
              {sectionComponents[activeSection]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionWrapper>
  );
}
