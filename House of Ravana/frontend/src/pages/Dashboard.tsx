import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useDashboardActivityStats, useFeedCreations, useFeedRealtime, useLike, useNotifications, useTrendingTopics, useUserAchievements, useAllAchievements, useLeaderboard } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import type { Post } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import {
  ArrowRight, Award, Bell, Bookmark, Calendar, Camera, CheckCircle2,
  ChevronRight, ChevronUp, Clock, Compass, Crown, FileText, Flame,
  Gamepad2, Heart, Home, LogOut, Mail, Medal, MessageCircle,
  MessageSquare, Menu, Music, PlusCircle, RefreshCw, ScrollText,
  Settings, Share2, Shield, Sparkles, Star, Target, Trophy,
  TrendingUp, UserPlus, Users, X, Zap,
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

// ─── Trending Topic ────────────────────────────────────────────────────────────
function TrendingTopic({ topic, posts, trend }: { topic: string; posts: string; trend: string }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      className="flex items-center justify-between p-2 rounded-lg transition-all duration-300 cursor-pointer"
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2">
        <TrendingUp size={12} className={`transition-all duration-300 ${isHovered ? 'text-cosmic-gold rotate-12' : 'text-cosmic-text/30'}`} />
        <div>
          <p className="font-orbitron text-xs font-semibold text-cosmic-text">#{topic}</p>
          <p className="text-cosmic-text/30 text-[9px]">{posts} creations</p>
        </div>
      </div>
      <span className={`text-[9px] font-mono transition-all duration-300 ${isHovered ? 'text-cosmic-gold' : 'text-cosmic-text/30'}`}>
        {trend}
      </span>
    </div>
  );
}

// ─── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard({ icon: Icon, label, value, change, color }: { icon: any; label: string; value: string; change: string; color: string }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      className="p-3 rounded-xl glass-morphism transition-all duration-300 cursor-pointer"
      style={{ borderColor: isHovered ? `rgba(232, 220, 196, 0.3)` : 'rgba(232, 220, 196, 0.08)' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center justify-between mb-2">
        <Icon size={16} className={color} />
        <span className={`text-[9px] font-mono ${change.startsWith('+') ? 'text-green-400' : 'text-cosmic-terracotta'}`}>
          {change}
        </span>
      </div>
      <p className="font-orbitron text-xl font-bold text-cosmic-text">{value}</p>
      <p className="text-cosmic-text/40 text-[9px] font-mono tracking-wider">{label}</p>
    </div>
  );
}

// ─── Notification Item ─────────────────────────────────────────────────────────
function NotificationItem({ icon: Icon, message, time, isRead, onClick }: { icon: any; message: string; time: string; isRead: boolean; onClick?: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-xl transition-all duration-300 cursor-pointer ${!isRead ? 'bg-cosmic-gold/5' : ''}`}
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : !isRead ? 'rgba(232, 220, 196, 0.03)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${!isRead ? 'bg-cosmic-gold/20' : 'bg-white/5'}`}>
        <Icon size={14} className={!isRead ? 'text-cosmic-gold' : 'text-cosmic-text/30'} />
      </div>
      <div className="flex-1">
        <p className={`text-xs ${!isRead ? 'text-cosmic-text' : 'text-cosmic-text/60'}`}>{message}</p>
        <p className="text-cosmic-text/30 text-[9px] font-mono mt-1">{time}</p>
      </div>
      {!isRead && <div className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />}
    </div>
  );
}

// ─── Mini Creation ─────────────────────────────────────────────────────────────
function MiniCreation({ creation, index, onAuthorClick }: {
  creation: Post;
  index: number;
  onAuthorClick: (userId: string) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();
  const { liked, toggle: toggleLike } = useLike(creation.id);
  const shareCreation = useCallback(async () => {
    const url = `${window.location.origin}/profile/${creation.user_id}`;
    if (navigator.share) {
      await navigator.share({ title: "House of Ravana dispatch", text: creation.content.slice(0, 120), url });
    } else {
      await navigator.clipboard?.writeText(url);
    }
  }, [creation.content, creation.user_id]);

  return (
    <div
      className="pb-4 mb-4 border-b border-cosmic-gold/10 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {index === 0 && (
        <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full glass-morphism mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold animate-pulse" />
          <span className="font-mono text-[8px] tracking-wider text-cosmic-gold uppercase">Top Dispatch</span>
          <Star size={8} className="text-cosmic-gold" />
        </div>
      )}
      <h3 className={`font-orbitron font-bold text-cosmic-text mb-2 transition-colors ${isHovered ? 'text-cosmic-gold' : ''} ${index === 0 ? 'text-lg' : 'text-base'}`}>
        {creation.content.slice(0, 80)}{creation.content.length > 80 ? "…" : ""}
      </h3>
      {index === 0 && creation.content.length > 80 && (
        <p className="text-cosmic-text/50 text-xs italic mb-2">
          {creation.content.slice(80, 180)}{creation.content.length > 180 ? "…" : ""}
        </p>
      )}
      {creation.image_url && (
        <img src={creation.image_url} alt="" loading="lazy" className="mb-3 max-h-56 w-full rounded-xl object-cover border border-cosmic-gold/10" />
      )}
      <div className="flex items-center gap-3 text-[10px] text-cosmic-text/40">
        {creation.profiles?.avatar_url && (
          <img src={creation.profiles.avatar_url} alt="" loading="lazy" className="h-5 w-5 rounded-full object-cover" />
        )}
        <span>By <button onClick={() => onAuthorClick(creation.user_id)} className="underline hover:text-cosmic-gold transition-colors">
          {creation.profiles?.display_name || creation.profiles?.username}
        </button></span>
        <span>·</span>
        <span>{formatRelativeTime(creation.created_at)}</span>
        <span>·</span>
        <button onClick={() => toggleLike()} className={`flex items-center gap-1 hover:text-cosmic-terracotta transition-colors ${liked ? "text-cosmic-terracotta" : ""}`}>
          <Heart size={10} className={liked ? "fill-current" : ""} /> {creation.likes_count}
        </button>
        <button onClick={() => navigate(`/profile/${creation.user_id}`)} className="flex items-center gap-1 hover:text-cosmic-gold transition-colors">
          <MessageSquare size={10} /> {creation.comments_count}
        </button>
        <button onClick={shareCreation} className="hover:text-cosmic-gold transition-colors" aria-label="Share creation">
          <Share2 size={10} />
        </button>
      </div>
    </div>
  );
}

// ─── Navigation Item ───────────────────────────────────────────────────────────
function NavItem({ icon: Icon, label, active, onClick, badge }: { icon: any; label: string; active?: boolean; onClick: () => void; badge?: number }) {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300
        ${active ? 'glass-card border-cosmic-gold/30 text-cosmic-gold' : 'text-cosmic-text/60 hover:text-cosmic-text'}
        ${isHovered ? 'translate-x-1' : ''}
      `}
    >
      <Icon size={18} className={active ? 'text-cosmic-gold' : ''} />
      <span className="font-mono text-sm tracking-wide">{label}</span>
      {badge && badge > 0 && (
        <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
          {badge}
        </span>
      )}
      {isHovered && <ChevronRight size={14} className="ml-auto animate-pulse" />}
    </button>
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
function DispatchMini({ creation, onAuthorClick }: { creation: Post; onAuthorClick: (id: string) => void }) {
  const { liked, toggle: toggleLike } = useLike(creation.id);
  return (
    <div className="flex items-start gap-3 py-3 border-b border-cosmic-gold/5 last:border-0">
      <div className="w-7 h-7 rounded-full shrink-0 overflow-hidden ring-1 ring-cosmic-gold/20 bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
        {creation.profiles?.avatar_url
          ? <img src={creation.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
          : <div className="w-full h-full flex items-center justify-center text-cosmic-gold text-[10px] font-bold">
              {creation.profiles?.username?.[0]?.toUpperCase()}
            </div>
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-cosmic-text/70 leading-relaxed line-clamp-2">{creation.content}</p>
        <div className="flex items-center gap-3 mt-1">
          <button onClick={() => onAuthorClick(creation.user_id)} className="text-[9px] font-mono text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
            @{creation.profiles?.username}
          </button>
          <span className="text-[8px] text-cosmic-text/20">•</span>
          <span className="text-[8px] text-cosmic-text/20">{formatRelativeTime(creation.created_at)}</span>
          <button onClick={() => toggleLike()} className={`flex items-center gap-1 text-[9px] transition-colors ${liked ? "text-cosmic-terracotta" : "text-cosmic-text/20 hover:text-cosmic-terracotta"}`}>
            <Heart size={9} className={liked ? "fill-current" : ""} /> {creation.likes_count}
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: creations, isLoading, isError, error, refetch, isFetching } = useFeedCreations();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();
  const [greeting, setGreeting] = useState("");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const { data: userAchievements = [] } = useUserAchievements(profile?.user_id);
  const { data: allAchievements = [] } = useAllAchievements();
  const { data: leaderboard } = useLeaderboard(profile?.user_id);
  useFeedRealtime();

  const [loginStreak, setLoginStreak] = useState(0);

  // ─── Daily Login Streak (via Supabase RPC) ───────────────────────────────────
  useEffect(() => {
    if (!profile?.user_id) return;
    const updateStreak = async () => {
      try {
        const { data, error } = await supabase.rpc("update_login_streak", { p_user_id: profile.user_id });
        if (!error && data !== null) setLoginStreak(data as number);
      } catch {
        // Silently fail — streak not critical
      }
    };
    updateStreak();
  }, [profile?.user_id]);

  // Back-to-top scroll listener
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
  const handleSignOut = useCallback(async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate("/login");
  }, [signOut, navigate]);

  const navigationItems = [
    { icon: Home, label: "Home", path: "/home", badge: 0 },
    { icon: Compass, label: "Explore", path: "/explore", badge: 0 },
    { icon: MessageCircle, label: "Messages", path: "/messages", badge: 0 },
    { icon: Users, label: "Community", path: "/friends", badge: 0 },
    { icon: Gamepad2, label: "Games", path: "/games", badge: 0 },
    { icon: Bell, label: "Notifications", path: "/notifications", badge: unreadCount },
    { icon: Sparkles, label: "Cassie AI", path: "/cassie", badge: 0 },
  ];

  const activities = [
    { icon: Heart, label: "Engagement", color: "text-cosmic-terracotta" },
    { icon: Users, label: "New Followers", color: "text-cosmic-gold" },
    { icon: MessageSquare, label: "Comments", color: "text-green-400" },
    { icon: Bookmark, label: "Saves", color: "text-blue-400" },
  ].map((item) => ({
    ...item,
    value: activityStats?.find((stat) => stat.label === item.label)?.value ?? "0",
    change: activityStats?.find((stat) => stat.label === item.label)?.change ?? "0%",
  }));

  const notifications = notificationRows.slice(0, 5).map((notification) => {
    const actor = notification.actor?.display_name || notification.actor?.username || "Someone";
    const icon = notification.type === "follow" ? UserPlus : notification.type === "comment" ? MessageCircle : notification.type === "mention" ? Mail : Heart;
    const verb = notification.type === "follow"
      ? "started following you"
      : notification.type === "comment"
        ? "commented on your creation"
        : notification.type === "mention"
          ? "mentioned you"
          : notification.type === "friend_request"
            ? "sent a friend request"
            : "liked your creation";
    return {
      icon,
      message: `${actor} ${verb}`,
      time: formatRelativeTime(notification.created_at),
      isRead: notification.read,
      postId: notification.post_id,
    };
  });

  const quickActions = [
    { icon: FileText, label: "Create", path: "/create", color: "from-cosmic-terracotta to-cosmic-gold" },
    { icon: Camera, label: "Upload Photo", path: "/settings/profile", color: "from-cosmic-gold to-cosmic-terracotta" },
    { icon: Music, label: "Add Music", path: "/music", color: "from-cosmic-terracotta/70 to-cosmic-gold/70" },
    { icon: Users, label: "Invite Friends", path: "/invite", color: "from-cosmic-gold/70 to-cosmic-terracotta/70" },
  ];

  // ─── Gamification derived values ────────────────────────────────────────────
  const myXp = leaderboard?.myEntry?.points ?? 0;
  const myLevel = myXp > 0 ? Math.floor(myXp / 500) + 1 : 0;
  const xpToNext = myXp > 0 ? 500 - (myXp % 500) : 0;
  const xpPct = myXp > 0 ? Math.round(((myXp % 500) / 500) * 100) : 0;
  const achievementCount = userAchievements.length;
  const totalAchievements = allAchievements.length;
  const achievementPct = totalAchievements > 0 ? Math.round((achievementCount / totalAchievements) * 100) : 0;
  const myRank = leaderboard?.myEntry?.rank ?? null;

  // ─── Welcome back detection ──────────────────────────────────────────────────
  const isReturning = unreadCount > 0 || (notificationRows.length > 0 && notificationRows.some((n) => !n.read));

  // ─── Getting started completeness ───────────────────────────────────────────
  const hasAvatar = !!profile?.avatar_url;
  const hasBio = !!profile?.bio && profile.bio.length > 0;
  const hasPosts = (profile?.posts_count ?? 0) > 0;
  const hasFollowers = (profile?.followers_count ?? 0) > 0;
  const setupItems = [
    { label: "Add a profile photo", done: hasAvatar },
    { label: "Write your bio", done: hasBio },
    { label: "Create your first creation", done: hasPosts },
    { label: "Get your first follower", done: hasFollowers },
  ];
  const setupDone = setupItems.filter((s) => s.done).length;
  const showGettingStarted = setupDone < setupItems.length;

  // ─── Daily featured content ──────────────────────────────────────────────────
  const featuredCreation = (creations ?? []).reduce<Post | null>((best, creation) => {
    if (!best) return creation;
    return (creation.likes_count ?? 0) > (best.likes_count ?? 0) ? creation : best;
  }, null);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-cosmic-text/40 text-xs font-mono whitespace-nowrap">
            Loading your cosmos...
          </p>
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
              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-cosmic-text/60 hover:text-cosmic-gold hover:bg-white/[0.03] transition-all"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                  <div className="absolute inset-0 rounded-full border border-cosmic-gold/30 animate-spin-slow" />
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                    <Sparkles size={16} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="font-orbitron font-bold text-lg gradient-text">
                    HOUSE OF RAVANA
                  </span>
                  <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                    PERSONAL EDITION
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
                  <div className="w-10 h-10 rounded-full glass-morphism overflow-hidden cursor-pointer group-hover:scale-105 transition-transform duration-300">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
                        <span className="font-orbitron font-bold text-cosmic-gold text-sm">
                          {profile?.username?.[0]?.toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-cosmic-space ${isOnline ? "bg-green-500 animate-pulse" : "bg-gray-500"}`} />
                </div>
              </div>
            </div>
          </GlassCard>
        </header>

        {/* Main Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* MOBILE DRAWER */}
            {mobileMenuOpen && (
              <div className="lg:hidden fixed inset-0 z-50">
                <div className="absolute inset-0 bg-cosmic-space/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
                <div className="absolute left-0 top-0 bottom-0 w-72 max-w-[80vw] bg-cosmic-space border-r border-cosmic-gold/10 p-4 overflow-y-auto">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
                    <span className="font-orbitron text-sm font-bold gradient-text">Menu</span>
                    <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-xl text-cosmic-text/60 hover:text-cosmic-gold transition-colors">
                      <X size={18} />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {navigationItems.map((item) => (
                      <button
                        key={item.label}
                        onClick={() => { goTo(item.path); setMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 min-h-[44px]
                          ${location.pathname === item.path ? 'glass-card border-cosmic-gold/30 text-cosmic-gold' : 'text-cosmic-text/60 hover:text-cosmic-text'}`}
                      >
                        <item.icon size={18} />
                        <span className="font-mono text-sm tracking-wide">{item.label}</span>
                        {item.badge && item.badge > 0 && (
                          <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                    <div className="pt-2 mt-2 border-t border-cosmic-gold/10">
                      <button
                        onClick={() => { goTo("/settings"); setMobileMenuOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-text/60 hover:text-cosmic-text transition-all min-h-[44px]"
                      >
                        <Settings size={18} />
                        <span className="font-mono text-sm tracking-wide">Settings</span>
                      </button>
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-terracotta/80 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all min-h-[44px]"
                      >
                        <LogOut size={18} />
                        <span className="font-mono text-sm tracking-wide">Sign Out</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* LEFT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              {/* Navigation */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <Zap size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Navigation</span>
                </div>
                <div className="space-y-1">
                  {navigationItems.map((item) => (
                    <NavItem
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      active={location.pathname === item.path}
                      onClick={() => goTo(item.path)}
                      badge={item.badge}
                    />
                  ))}
                </div>
              </GlassCard>

              {/* Activity Stats */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <TrendingUp size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Activity Stats</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activities.map((activity, idx) => (
                    <ActivityCard key={idx} {...activity} />
                  ))}
                </div>
              </GlassCard>

              {/* Trending Topics */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <TrendingUp size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Trending Now</span>
                </div>
                <div className="space-y-1">
                  {trendingTopics.length === 0 && (
                    <p className="text-cosmic-text/35 text-xs italic py-2">No hashtags trending yet.</p>
                  )}
                  {trendingTopics.map((topic, idx) => (
                    <TrendingTopic key={idx} {...topic} />
                  ))}
                </div>
              </GlassCard>
            </aside>

            {/* CENTER COLUMN */}
            <main className="lg:col-span-6 space-y-4">
              {/* Welcome Banner */}
              <GlassCard className="p-6" glow>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-orbitron text-2xl font-bold text-cosmic-text mb-2">
                      {greeting}, {profile?.display_name || profile?.username}
                    </h2>
                    <p className="text-cosmic-text/60 text-sm">
                      {isReturning ? "Welcome back! You have unread activity." : "Your kingdom awaits. Start exploring!"}
                    </p>
                    <div className="flex gap-2 mt-4">
                      <GlassButton variant="gradient" onClick={() => goTo("/create")} className="text-xs py-1.5">
                        <FileText size={12} /> Create
                      </GlassButton>
                      <GlassButton variant="secondary" onClick={() => goTo("/explore")} className="text-xs py-1.5">
                        <Compass size={12} /> Explore
                      </GlassButton>
                    </div>
                  </div>
                  {showBackToTop && (
                    <button
                      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                      className="p-2 rounded-xl bg-cosmic-gold/10 text-cosmic-gold hover:bg-cosmic-gold/20 transition-colors"
                      aria-label="Back to top"
                    >
                      <ChevronUp size={20} />
                    </button>
                  )}
                </div>
              </GlassCard>

              {/* Getting Started */}
              {showGettingStarted && (
                <GlassCard className="p-5" glow>
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                    <Target size={14} className="text-cosmic-gold" />
                    <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Getting Started</span>
                  </div>
                  <div className="space-y-2">
                    {setupItems.map((item) => (
                      <div key={item.label} className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${item.done ? 'bg-green-500/20 text-green-400' : 'bg-cosmic-gold/10 text-cosmic-text/30'}`}>
                          {item.done ? <CheckCircle2 size={12} /> : <span className="w-2 h-2 rounded-full bg-current" />}
                        </div>
                        <span className={`text-sm ${item.done ? 'text-cosmic-text/60 line-through' : 'text-cosmic-text'}`}>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* Featured Creation */}
              {featuredCreation && (
                <GlassCard className="p-5" glow>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Star size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Featured Dispatch</span>
                  </div>
                  <MiniCreation creation={featuredCreation} index={0} onAuthorClick={onAuthorClick} />
                </GlassCard>
              )}

              {/* Feed */}
              <GlassCard className="p-5">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
                    <div className="flex items-center gap-2">
                      <ScrollText size={14} className="text-cosmic-gold" />
                      <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Recent Dispatches</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isFetching && (
                        <span className="text-[9px] font-mono text-cosmic-gold/60 animate-pulse">Refreshing…</span>
                      )}
                      <button
                        onClick={() => { qc.invalidateQueries({ queryKey: ["creations", "feed"] }); refetch(); }}
                        className="text-cosmic-text/30 hover:text-cosmic-gold transition-colors"
                        aria-label="Refresh feed"
                      >
                        <RefreshCw size={14} className={`${isFetching ? "animate-spin" : ""}`} />
                      </button>
                    </div>
                  </div>
                {isError ? (
                  <div className="text-center py-8">
                    <p className="text-cosmic-terracotta text-sm mb-2">Failed to load dispatches</p>
                    <button onClick={() => refetch()} className="text-cosmic-gold text-xs hover:underline">
                      Try again
                    </button>
                  </div>
                ) : !creations || creations.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-cosmic-text/40 text-sm mb-3">No dispatches in the realm yet.</p>
                    <GlassButton variant="gradient" onClick={() => goTo("/create")} className="text-xs">
                      Create your first creation
                    </GlassButton>
                  </div>
                ) : (
                  <div className="divide-y divide-cosmic-gold/5">
                    {creations.slice(0, 10).map((creation, idx) => (
                      <MiniCreation key={creation.id} creation={creation} index={idx} onAuthorClick={onAuthorClick} />
                    ))}
                  </div>
                )}
              </GlassCard>
            </main>

            {/* RIGHT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              {/* Quick Actions */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <Sparkles size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Quick Actions</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => goTo(action.path)}
                      className={`p-3 rounded-xl bg-gradient-to-br ${action.color} bg-opacity-10 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all text-left`}
                    >
                      <action.icon size={18} className="text-cosmic-gold mb-1" />
                      <p className="text-[10px] font-mono text-cosmic-text/70">{action.label}</p>
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Notifications */}
              <GlassCard className="p-4">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Bell size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta text-[7px] font-mono">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  <button onClick={markAllRead} className="text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                    Mark all read
                  </button>
                </div>
                <div className="space-y-1 max-h-80 overflow-y-auto custom-scroll">
                  {notifications.length === 0 ? (
                    <p className="text-cosmic-text/35 text-xs italic py-3">No notifications yet.</p>
                  ) : (
                    notifications.map((notif, idx) => (
                      <NotificationItem key={idx} {...notif} onClick={() => notif.postId ? navigate("/home") : navigate("/notifications")} />
                    ))
                  )}
                </div>
                <button onClick={() => goTo("/notifications")} className="w-full mt-3 text-center text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                  View all notifications →
                </button>
              </GlassCard>

              {/* Daily Quote */}
              <GlassCard className="p-4 text-center">
                <Sparkles size={14} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                <p className="font-orbitron text-[9px] italic text-cosmic-text/60 leading-relaxed">
                  "A free press is the guardian of a free people."
                </p>
                <p className="font-mono text-[7px] tracking-wider text-cosmic-gold/40 mt-2">
                  — The HOUSE OF RAVANA Credo
                </p>
              </GlassCard>
            </aside>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-cosmic-gold/15 bg-[#0B0C10]/90 backdrop-blur-xl">
            <div className="flex items-center justify-around py-2">
              {[
                { icon: Crown, label: "Home", path: "/dashboard" },
                { icon: Compass, label: "Explore", path: "/explore" },
                { icon: PlusCircle, label: "Create", path: "/create", accent: true },
                { icon: Gamepad2, label: "Games", path: "/games" },
                { icon: Bell, label: "Alerts", path: "/notifications", badge: unreadCount },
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
      </div>
    </MotionWrapper>
  );
}