import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useDashboardActivityStats, useFeedPosts, useFeedRealtime, useLike, useNotifications, useTrendingTopics, useUserAchievements, useAllAchievements, useLeaderboard } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import type { Post } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import {
  ArrowRight, Award, Bell, Bookmark, Calendar, ChevronRight, Clock,
  Compass, Crown, FileText, Flame, Gamepad2, Heart, LogOut, Mail,
  Medal, MessageCircle, MessageSquare, PlusCircle, RefreshCw, ScrollText,
  Settings, Shield, Sparkles, Star, Target, Trophy, TrendingUp, Users, Zap,
} from "lucide-react";

// ─── Animated counter ─────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1000): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) { setVal(0); return; }
    let current = 0;
    const step = Math.ceil(target / (duration / 16));
    const id = setInterval(() => {
      current = Math.min(current + step, target);
      setVal(current);
      if (current >= target) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [target, duration]);
  return val;
}

// ─── Stat Pill ─────────────────────────────────────────────────────────────────
function StatPill({ icon: Icon, value, label, color }: { icon: any; value: string; label: string; color?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-cosmic-gold/10 bg-white/[0.025] px-3 py-2">
      <Icon size={14} className={color || "text-cosmic-gold"} />
      <div>
        <p className="font-orbitron text-sm font-bold text-cosmic-text">{value}</p>
        <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/40">{label}</p>
      </div>
    </div>
  );
}

// ─── Achievement Badge ─────────────────────────────────────────────────────────
function BadgeIcon({ rarity, icon }: { rarity: string; icon: string | null }) {
  const ringClass = rarity === "legendary"
    ? "ring-cosmic-gold ring-2"
    : rarity === "epic"
      ? "ring-purple-500/50 ring-2"
      : rarity === "rare"
        ? "ring-blue-400/30 ring-2"
        : "ring-cosmic-gold/10 ring-1";
  return (
    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/10 flex items-center justify-center text-2xl ${ringClass}`}>
      {icon || "🏆"}
    </div>
  );
}

// ─── Quest Card ────────────────────────────────────────────────────────────────
function QuestCard({ label, current, target, icon: Icon, unit }: { label: string; current: number; target: number; icon: any; unit: string }) {
  const pct = Math.min(100, Math.round((current / target) * 100));
  const done = current >= target;
  return (
    <div className={`rounded-xl border p-3 transition-all duration-300 ${done ? "border-green-500/30 bg-green-500/5" : "border-cosmic-gold/10 bg-white/[0.025]"}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={14} className={done ? "text-green-400" : "text-cosmic-gold"} />
          <span className={`text-xs font-medium ${done ? "text-green-400" : "text-cosmic-text/70"}`}>{label}</span>
        </div>
        <span className={`text-[10px] font-mono ${done ? "text-green-400" : "text-cosmic-gold"}`}>
          {done ? "✓" : `${Math.min(current, target)}/${target} ${unit}`}
        </span>
      </div>
      {!done && (
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

// ─── Dispatch Mini ─────────────────────────────────────────────────────────────
function DispatchMini({ post, onAuthorClick }: { post: Post; onAuthorClick: (id: string) => void }) {
  const { liked, toggle: toggleLike } = useLike(post.id);
  return (
    <div className="flex items-start gap-3 py-3 border-b border-cosmic-gold/5 last:border-0">
      <div className="w-7 h-7 rounded-full shrink-0 overflow-hidden ring-1 ring-cosmic-gold/20 bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
        {post.profiles?.avatar_url
          ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
          : <div className="w-full h-full flex items-center justify-center text-cosmic-gold text-[10px] font-bold">
              {post.profiles?.username?.[0]?.toUpperCase()}
            </div>
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-cosmic-text/70 leading-relaxed line-clamp-2">{post.content}</p>
        <div className="flex items-center gap-3 mt-1">
          <button onClick={() => onAuthorClick(post.user_id)} className="text-[9px] font-mono text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
            @{post.profiles?.username}
          </button>
          <span className="text-[8px] text-cosmic-text/20">•</span>
          <span className="text-[8px] text-cosmic-text/20">{formatRelativeTime(post.created_at)}</span>
          <button onClick={() => toggleLike()} className={`flex items-center gap-1 text-[9px] transition-colors ${liked ? "text-cosmic-terracotta" : "text-cosmic-text/20 hover:text-cosmic-terracotta"}`}>
            <Heart size={9} className={liked ? "fill-current" : ""} /> {post.likes_count}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Missive Item ──────────────────────────────────────────────────────────────
function MissiveItem({ icon: Icon, message, time, isRead, onClick }: { icon: any; message: string; time: string; isRead: boolean; onClick?: () => void }) {
  return (
    <div
      className={`flex items-start gap-2 py-2 px-2 rounded-lg cursor-pointer transition-all ${!isRead ? "bg-cosmic-gold/5" : "hover:bg-white/[0.02]"}`}
      onClick={onClick}
    >
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${!isRead ? "bg-cosmic-gold/15" : "bg-white/5"}`}>
        <Icon size={12} className={!isRead ? "text-cosmic-gold" : "text-cosmic-text/30"} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-[10px] leading-snug ${!isRead ? "text-cosmic-text" : "text-cosmic-text/50"}`}>{message}</p>
        <p className="text-[8px] text-cosmic-text/20 font-mono mt-0.5">{time}</p>
      </div>
      {!isRead && <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold mt-1 shrink-0" />}
    </div>
  );
}

// ─── Navigation Item (compact) ─────────────────────────────────────────────────
function NavLink({ icon: Icon, label, active, onClick, badge }: { icon: any; label: string; active?: boolean; onClick: () => void; badge?: number }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-300
        ${active ? "bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold" : "text-cosmic-text/50 hover:text-cosmic-text hover:bg-white/[0.03] border border-transparent"}
      `}
    >
      <Icon size={16} />
      <span className="font-mono text-xs tracking-wide">{label}</span>
      {badge && badge > 0 && (
        <span className="ml-auto text-[8px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta font-mono">{badge}</span>
      )}
    </button>
  );
}

// ─── MAIN ──────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { profile, signOut, isOnline } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const { data: posts, isLoading, isError, refetch, isFetching } = useFeedPosts();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();
  const { data: userAchievements = [] } = useUserAchievements(profile?.user_id);
  const { data: allAchievements = [] } = useAllAchievements();
  const { data: leaderboard } = useLeaderboard(profile?.user_id);
  useFeedRealtime();

  const [greeting, setGreeting] = useState("");
  const [loginStreak, setLoginStreak] = useState(0);

  // ─── Daily Login Streak ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!profile?.user_id) return;
    const key = `hor_streak_${profile.user_id}`;
    const today = new Date().toDateString();
    const stored = localStorage.getItem(key);
    const data: { count: number; lastLogin: string } = stored ? JSON.parse(stored) : { count: 0, lastLogin: "" };
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    let count = data.count;
    if (data.lastLogin === today) { /* keep */ }
    else if (data.lastLogin && new Date(data.lastLogin).toDateString() === yesterday.toDateString()) { count = data.count + 1; }
    else if (data.lastLogin !== today) { count = 1; }
    localStorage.setItem(key, JSON.stringify({ count, lastLogin: today }));
    setLoginStreak(count);
  }, [profile?.user_id]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good Morning");
    else if (hour < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
  }, []);

  const postsCount = useCountUp(profile?.posts_count ?? 0);
  const followersCount = useCountUp(profile?.followers_count ?? 0);
  const followingCount = useCountUp(profile?.following_count ?? 0);

  const goTo = useCallback((path: string) => navigate(path), [navigate]);
  const onAuthorClick = useCallback((userId: string) => navigate(`/profile/${userId}`), [navigate]);

  // ─── Gamification ────────────────────────────────────────────────────────────
  const myXp = leaderboard?.myEntry?.points ?? 0;
  const myLevel = myXp > 0 ? Math.floor(myXp / 500) + 1 : 0;
  const xpToNext = myXp > 0 ? 500 - (myXp % 500) : 0;
  const xpPct = myXp > 0 ? Math.round(((myXp % 500) / 500) * 100) : 0;
  const achievementCount = userAchievements.length;
  const totalAchievements = allAchievements.length;
  const achievementPct = totalAchievements > 0 ? Math.round((achievementCount / totalAchievements) * 100) : 0;
  const myRank = leaderboard?.myEntry?.rank ?? null;

  // Reputation tier
  const reputationTier = myXp >= 5000 ? "Mythic Luminary" : myXp >= 1800 ? "Royal Architect" : myXp >= 650 ? "Trusted Vanguard" : myXp > 0 ? "Rising Voice" : "Newcomer";
  const tierColor = myXp >= 5000 ? "text-cosmic-gold" : myXp >= 1800 ? "text-cosmic-terracotta" : myXp >= 650 ? "text-emerald-300" : "text-cosmic-text/70";
  const reputationScore = (profile?.followers_count || 0) * 7 + (profile?.posts_count || 0) * 18;
  const repPct = Math.min(100, Math.round(reputationScore / 50));

  // ─── Quests ──────────────────────────────────────────────────────────────────
  const currentEngagement = parseInt(activityStats?.find((s) => s.label === "Engagement")?.value ?? "0") || 0;
  const currentFollowers = parseInt(activityStats?.find((s) => s.label === "New Followers")?.value ?? "0") || 0;
  const currentComments = parseInt(activityStats?.find((s) => s.label === "Comments")?.value ?? "0") || 0;

  const quests = [
    { label: "Ignite 10 posts this week", current: currentEngagement, target: 10, icon: Flame, unit: "ignited" },
    { label: "Gain 3 new allies", current: currentFollowers, target: 3, icon: Users, unit: "allies" },
    { label: "Receive 5 responses", current: currentComments, target: 5, icon: MessageSquare, unit: "responses" },
  ];

  // ─── Notifications ───────────────────────────────────────────────────────────
  const missives = notificationRows.slice(0, 4).map((n) => {
    const actor = n.actor?.display_name || n.actor?.username || "Someone";
    let icon = Heart;
    let verb = "ignited your dispatch";
    if (n.type === "follow") { icon = Users; verb = "swore fealty"; }
    else if (n.type === "comment") { icon = MessageCircle; verb = "added marginalia"; }
    else if (n.type === "mention") { icon = Mail; verb = "mentioned you"; }
    return { icon, message: `${actor} ${verb}`, time: formatRelativeTime(n.created_at), isRead: n.read, postId: n.post_id };
  });

  const postCount = posts?.length ?? 0;

  // ─── Recent achievements (last 3 earned) ─────────────────────────────────────
  const recentAchievements = userAchievements.slice(0, 3);

  // ─── Featured post for right column ─────────────────────────────────────────
  const featuredPost = (posts ?? []).reduce<Post | null>((best, p) =>
    !best || (p.likes_count ?? 0) > (best.likes_count ?? 0) ? p : best, null);

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-cosmic-text/40 text-xs font-mono whitespace-nowrap">Summoning the kingdom...</p>
        </div>
      </div>
    );
  }

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-x-hidden">
        <BackgroundStars />
        <FloatingOrbs />

        {/* ── HEADER ── */}
        <header className="relative z-20 mx-6 mt-6">
          <GlassCard className="px-6 py-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                    <Crown size={16} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="font-orbitron font-bold text-lg gradient-text">COMMAND CENTER</span>
                  <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                    KINGDOM EDITION
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] text-cosmic-text/60">{greeting}, {profile?.display_name || profile?.username}</p>
                  <p className="text-[8px] text-cosmic-text/30 font-mono">{today}</p>
                </div>
                <div className="relative group">
                  <div className="w-10 h-10 rounded-full glass-morphism overflow-hidden cursor-pointer">
                    {profile?.avatar_url
                      ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
                      : <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
                          <span className="font-orbitron font-bold text-cosmic-gold text-sm">{profile?.username?.[0]?.toUpperCase()}</span>
                        </div>
                    }
                  </div>
                  <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-cosmic-space ${isOnline ? "bg-green-500 animate-pulse" : "bg-gray-500"}`} />
                </div>
              </div>
            </div>
          </GlassCard>
        </header>

        {/* ── MAIN CONTENT ── */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* ═══ LEFT COLUMN: Navigation + Legacy ═══ */}
            <aside className="flex flex-col gap-4 lg:col-span-3 order-2 lg:order-1">

              {/* ── Navigation ── */}
              <GlassCard className="p-3">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-cosmic-gold/10">
                  <Crown size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Realm</span>
                </div>
                <div className="space-y-0.5">
                  <NavLink icon={Crown} label="Command Center" active={location.pathname === "/dashboard"} onClick={() => goTo("/dashboard")} />
                  <NavLink icon={Compass} label="The Commons" onClick={() => goTo("/explore")} />
                  <NavLink icon={Gamepad2} label="Games" onClick={() => goTo("/games")} />
                  <NavLink icon={Users} label="Guilds" onClick={() => goTo("/friends")} />
                  <NavLink icon={MessageCircle} label="Missives" onClick={() => goTo("/messages")} />
                  <NavLink icon={Bell} label="Herald" onClick={() => goTo("/notifications")} badge={unreadCount} />
                  <NavLink icon={Sparkles} label="Cassie" onClick={() => goTo("/cassie")} />
                </div>
                <div className="mt-2 pt-2 border-t border-cosmic-gold/10 space-y-0.5">
                  <NavLink icon={Settings} label="Chamber" onClick={() => goTo("/settings")} />
                  <NavLink icon={LogOut} label="Depart" onClick={async () => { await signOut(); navigate("/login"); }} />
                </div>
              </GlassCard>

              {/* ── REPUTATION PROGRESS ── */}
              <GlassCard className="p-4" glow>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <Shield size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Reputation Standing</span>
                </div>
                <div className="text-center mb-3">
                  <p className={`font-orbitron text-lg font-bold ${tierColor}`}>{reputationTier}</p>
                  <p className="text-cosmic-text/40 text-[8px] font-mono mt-1">Trust Score: {reputationScore.toLocaleString()}</p>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden mb-2">
                  <div className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold" style={{ width: `${repPct}%` }} />
                </div>
                {myRank && (
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-cosmic-text/40 font-mono">Rank #{myRank}</span>
                    <span className="text-cosmic-gold font-mono">{myXp.toLocaleString()} XP</span>
                  </div>
                )}
              </GlassCard>

              {/* ── LEGACY: ACHIEVEMENT VAULT ── */}
              <GlassCard className="p-4" glow>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Award size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Legacy Vault</span>
                  </div>
                  <span className="text-[8px] font-mono text-cosmic-text/30">{achievementCount}/{totalAchievements}</span>
                </div>

                {/* XP Level Card */}
                {myXp > 0 && (
                  <div className="rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-orbitron text-cosmic-text">Level {myLevel}</span>
                      <span className="text-[9px] font-mono text-cosmic-gold">{xpToNext} XP to next</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold" style={{ width: `${xpPct}%` }} />
                    </div>
                  </div>
                )}

                {/* Recent achievements */}
                {recentAchievements.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/30">Recently Earned</p>
                    <div className="grid grid-cols-3 gap-2">
                      {recentAchievements.map((a) => (
                        <div key={a.id} className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/[0.02] border border-cosmic-gold/5">
                          <BadgeIcon rarity={a.rarity} icon={a.icon} />
                          <span className="text-[7px] font-mono text-cosmic-text/50 text-center leading-tight">{a.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-cosmic-text/30 text-[9px] italic text-center py-4">No legacies earned yet. Begin your journey.</p>
                )}

                <button onClick={() => goTo("/achievements")} className="w-full mt-3 text-center text-[8px] font-mono text-cosmic-gold/60 hover:text-cosmic-gold transition-colors">
                  View full vault →
                </button>
              </GlassCard>

              {/* ── STATS PILLS ── */}
              <GlassCard className="p-3">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-cosmic-gold/10">
                  <TrendingUp size={10} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Kingdom Stats</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <StatPill icon={ScrollText} value={postsCount.toLocaleString()} label="Decrees" />
                  <StatPill icon={Users} value={followersCount.toLocaleString()} label="Retinue" />
                  <StatPill icon={Star} value={followingCount.toLocaleString()} label="Oathbound" />
                </div>
              </GlassCard>
            </aside>

            {/* ═══ CENTER COLUMN: Reputation + Quests + Guilds ═══ */}
            <main className="flex flex-col gap-4 lg:col-span-6 order-1 lg:order-2">

              {/* Welcome Banner */}
              <GlassCard className="p-5 relative overflow-hidden" glow>
                <div className="absolute top-0 right-0 w-40 h-40 bg-cosmic-gold/5 rounded-full blur-3xl" />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl">👑</span>
                      <h2 className="font-orbitron text-lg font-bold text-cosmic-text">{greeting}, {profile?.display_name || profile?.username}</h2>
                      {loginStreak > 0 && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-cosmic-gold/10 border border-cosmic-gold/20 text-[8px] font-mono text-cosmic-gold">
                          <Flame size={10} /> {loginStreak}-day streak
                        </span>
                      )}
                    </div>
                    <p className="text-cosmic-text/50 text-xs">Your kingdom awaits. {postCount > 0 ? `${postCount} new dispatches today.` : "No new dispatches yet."}</p>
                    <div className="flex gap-2 mt-3">
                      <GlassButton variant="gradient" onClick={() => goTo("/create")} className="text-xs py-1.5">
                        <FileText size={12} /> Pen Decree
                      </GlassButton>
                      <GlassButton variant="secondary" onClick={() => goTo("/games")} className="text-xs py-1.5">
                        <Gamepad2 size={12} /> Play
                      </GlassButton>
                    </div>
                  </div>
                  <div className="hidden sm:flex flex-col items-center gap-1">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center border border-cosmic-gold/20">
                      <span className="font-orbitron text-2xl font-bold gradient-text">{myLevel || "—"}</span>
                    </div>
                    <span className="text-[7px] font-mono text-cosmic-text/30 uppercase tracking-wider">Level</span>
                  </div>
                </div>
              </GlassCard>

              {/* ── REPUTATION DASHBOARD ── */}
              <GlassCard className="p-5" glow>
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                  <Shield size={14} className="text-cosmic-gold" />
                  <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Reputation At A Glance</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 text-center hover:border-cosmic-gold/30 transition-all">
                    <Crown size={18} className="text-cosmic-gold mx-auto mb-1" />
                    <p className="font-orbitron text-lg font-bold text-cosmic-text">{myXp.toLocaleString()}</p>
                    <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/40">Total XP</p>
                  </div>
                  <div className="rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 text-center hover:border-cosmic-gold/30 transition-all">
                    <Trophy size={18} className="text-cosmic-terracotta mx-auto mb-1" />
                    <p className="font-orbitron text-lg font-bold text-cosmic-text">#{myRank || "—"}</p>
                    <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/40">Global Rank</p>
                  </div>
                  <div className="rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 text-center hover:border-cosmic-gold/30 transition-all">
                    <Award size={18} className="text-cosmic-gold mx-auto mb-1" />
                    <p className="font-orbitron text-lg font-bold text-cosmic-text">{achievementCount}</p>
                    <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/40">Badges</p>
                  </div>
                  <div className="rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 text-center hover:border-cosmic-gold/30 transition-all">
                    <Flame size={18} className="text-orange-400 mx-auto mb-1" />
                    <p className="font-orbitron text-lg font-bold text-cosmic-text">{loginStreak}</p>
                    <p className="text-[8px] font-mono uppercase tracking-wider text-cosmic-text/40">Day Streak</p>
                  </div>
                </div>
                {/* XP progress bar */}
                {myXp > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] font-mono text-cosmic-text/40">Level {myLevel}</span>
                      <span className="text-[9px] font-mono text-cosmic-gold">{xpToNext} XP to Level {myLevel + 1}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold" style={{ width: `${xpPct}%` }} />
                    </div>
                  </div>
                )}
              </GlassCard>

              {/* ── QUESTS ── */}
              <GlassCard className="p-5" glow>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Target size={14} className="text-cosmic-gold" />
                    <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Weekly Quests</span>
                  </div>
                  <span className="text-[8px] font-mono text-cosmic-text/30">
                    {quests.filter((q) => q.current >= q.target).length}/{quests.length} complete
                  </span>
                </div>
                <div className="space-y-2">
                  {quests.map((q) => (
                    <QuestCard key={q.label} {...q} />
                  ))}
                </div>
              </GlassCard>

              {/* ── GUILDS ── */}
              <GlassCard className="p-5" glow>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Users size={14} className="text-cosmic-gold" />
                    <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Your Guilds</span>
                  </div>
                  <GlassButton variant="secondary" onClick={() => goTo("/friends")} className="text-[8px] py-1 px-2">
                    Manage
                  </GlassButton>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { name: "Innovators' Atelier", members: 24, icon: Compass },
                    { name: "Bards' Circle", members: 18, icon: MessageCircle },
                    { name: "Strategists' Keep", members: 12, icon: Shield },
                    { name: "Wayfarers' Lodge", members: 31, icon: Users },
                  ].map((g) => (
                    <div key={g.name} className="flex items-center gap-3 rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3 hover:border-cosmic-gold/30 transition-all cursor-pointer" onClick={() => goTo("/friends")}>
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                        <g.icon size={16} className="text-cosmic-gold" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-cosmic-text">{g.name}</p>
                        <p className="text-[8px] font-mono text-cosmic-text/30">{g.members} members</p>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* ── RECENT ALLIES ── */}
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                  <Users size={14} className="text-cosmic-gold" />
                  <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Leaderboard — Top Allies</span>
                </div>
                {leaderboard?.top && leaderboard.top.length > 0 ? (
                  <div className="space-y-1">
                    {leaderboard.top.slice(0, 5).map((entry) => (
                      <div key={entry.user_id} className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-colors hover:bg-white/[0.03] cursor-pointer ${entry.user_id === profile?.user_id ? "bg-cosmic-gold/5 border border-cosmic-gold/10" : ""}`} onClick={() => goTo(`/profile/${entry.user_id}`)}>
                        <span className={`w-6 text-center font-orbitron text-sm ${entry.rank === 1 ? "text-yellow-400" : entry.rank === 2 ? "text-slate-300" : entry.rank === 3 ? "text-amber-600" : "text-cosmic-text/30"}`}>
                          {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : entry.rank}
                        </span>
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center text-[10px] font-bold text-cosmic-gold overflow-hidden">
                          {entry.profiles?.avatar_url
                            ? <img src={entry.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
                            : entry.profiles?.username?.[0]?.toUpperCase()
                          }
                        </div>
                        <span className="flex-1 text-xs text-cosmic-text truncate">{entry.profiles?.display_name || entry.profiles?.username}</span>
                        <span className="font-orbitron text-xs text-cosmic-gold">{entry.points}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-cosmic-text/30 text-[9px] italic text-center py-4">No allies on the leaderboard yet.</p>
                )}
                <button onClick={() => goTo("/leaderboards")} className="w-full mt-3 text-center text-[8px] font-mono text-cosmic-gold/60 hover:text-cosmic-gold transition-colors">
                  Full leaderboard →
                </button>
              </GlassCard>
            </main>

            {/* ═══ RIGHT COLUMN: Community (compact feed + missives) ═══ */}
            <aside className="flex flex-col gap-4 lg:col-span-3 order-3">
              {/* ── CASSIE QUICK ACCESS ── */}
              <GlassCard className="p-4 cursor-pointer group relative overflow-hidden" glow onClick={() => goTo("/cassie")}>
                <div className="absolute inset-0 bg-gradient-to-r from-cosmic-terracotta/5 to-cosmic-gold/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow">
                      <Sparkles size={12} className="text-cosmic-space" />
                    </div>
                    <div>
                      <p className="font-orbitron text-xs font-bold text-cosmic-text">Cassie — Court Chronicler</p>
                      <p className="text-cosmic-text/30 text-[7px] font-mono">Always present</p>
                    </div>
                  </div>
                  <p className="text-cosmic-text/50 text-[9px] italic leading-relaxed">
                    "Your kingdom flourishes, {profile?.username?.split('_')[0] || "Correspondent"}. Shall I read the latest missives?"
                  </p>
                </div>
              </GlassCard>

              {/* ── MISSIVES (NOTIFICATIONS) ── */}
              <GlassCard className="p-4">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Bell size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Missives</span>
                    {unreadCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta text-[7px] font-mono">{unreadCount}</span>}
                  </div>
                  <button onClick={markAllRead} className="text-[7px] font-mono text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
                    Declare all seen
                  </button>
                </div>
                <div className="space-y-0.5 max-h-56 overflow-y-auto custom-scroll">
                  {missives.length === 0 ? (
                    <p className="text-cosmic-text/30 text-[9px] italic text-center py-4">No missives. The realm is quiet.</p>
                  ) : (
                    missives.map((m, i) => (
                      <MissiveItem key={i} {...m} onClick={() => m.postId ? goTo("/home") : goTo("/notifications")} />
                    ))
                  )}
                </div>
                <button onClick={() => goTo("/notifications")} className="w-full mt-2 text-center text-[7px] font-mono text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
                  All missives →
                </button>
              </GlassCard>

              {/* ── RECENT DISPATCHES (compact feed) ── */}
              <GlassCard className="p-4">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <ScrollText size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Recent Dispatches</span>
                  </div>
                  <button
                    onClick={() => { qc.invalidateQueries({ queryKey: ["posts"] }); refetch(); }}
                    className="text-cosmic-text/30 hover:text-cosmic-gold transition-colors"
                  >
                    <RefreshCw size={10} className={`${isFetching ? "animate-spin" : ""}`} />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto custom-scroll -mx-1 px-1">
                  {isError ? (
                    <p className="text-cosmic-terracotta text-[9px] italic text-center py-4">Failed to load dispatches.</p>
                  ) : !posts || posts.length === 0 ? (
                    <p className="text-cosmic-text/30 text-[9px] italic text-center py-4">No dispatches in the realm yet.</p>
                  ) : (
                    posts.slice(0, 6).map((post) => (
                      <DispatchMini key={post.id} post={post} onAuthorClick={onAuthorClick} />
                    ))
                  )}
                </div>
                {posts && posts.length > 5 && (
                  <button onClick={() => goTo("/home")} className="w-full mt-2 text-center text-[7px] font-mono text-cosmic-gold/60 hover:text-cosmic-gold transition-colors">
                    View the full scroll →
                  </button>
                )}
              </GlassCard>

              {/* ── DAILY CREED ── */}
              <GlassCard className="p-4 text-center">
                <Crown size={14} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                <p className="font-orbitron text-[9px] italic text-cosmic-text/60 leading-relaxed">
                  "Every deed echoes through the halls. Your legacy is written in what you build."
                </p>
                <p className="font-mono text-[7px] tracking-wider text-cosmic-gold/40 mt-2">— The House Creed</p>
              </GlassCard>

              {/* ── TRENDING ECHOES ── */}
              {trendingTopics.length > 0 && (
                <GlassCard className="p-4">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <TrendingUp size={10} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[8px] tracking-wider text-cosmic-gold uppercase">Echoing Topics</span>
                  </div>
                  <div className="space-y-1">
                    {trendingTopics.slice(0, 4).map((t, i) => (
                      <div key={i} className="flex items-center justify-between py-1.5">
                        <span className="text-[10px] text-cosmic-text/60 font-mono">#{t.topic}</span>
                        <span className="text-[8px] text-cosmic-text/30">{t.posts} posts</span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}
            </aside>
          </div>
        </div>

        {/* ── Mobile Bottom Nav ── */}
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-cosmic-gold/15 bg-[#0B0C10]/90 backdrop-blur-xl">
            <div className="flex items-center justify-around py-2">
              {[
                { icon: Crown, label: "Command", path: "/dashboard" },
                { icon: Compass, label: "Explore", path: "/explore" },
                { icon: PlusCircle, label: "Decree", path: "/create", accent: true },
                { icon: Gamepad2, label: "Games", path: "/games" },
                { icon: Bell, label: "Herald", path: "/notifications", badge: unreadCount },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => goTo(item.path)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-xl transition-colors ${location.pathname === item.path ? "text-cosmic-gold" : "text-cosmic-text/40"}`}
                >
                  {item.accent ? (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                      <item.icon size={20} className="text-[#0B0C10]" />
                    </div>
                  ) : (
                    <item.icon size={20} />
                  )}
                  <span className="text-[8px] font-mono tracking-wider">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="absolute -top-1 right-1 min-w-[14px] h-3.5 flex items-center justify-center rounded-full bg-cosmic-terracotta text-[7px] font-mono text-white px-1">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* ── Footer ── */}
        <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-4 sm:px-6 mt-8 pb-24 lg:pb-5 safe-area-pb">
          <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
            <span className="font-mono text-[7px] tracking-wider text-cosmic-text/25 uppercase flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
              House of Ravana · Command Center · Legacy Over Vanity
              <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            </span>
            <span className="font-mono text-[7px] text-cosmic-text/25">{today}</span>
          </div>
        </footer>
      </div>
    </MotionWrapper>
  );
}