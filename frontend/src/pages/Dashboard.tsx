/**
 * Dashboard Page
 * @route /dashboard
 * Member feed featuring creations, activity stats, trending topics, and notifications.
 *
 * Premium implementation with purposeful transitions, distinctive visual hierarchy,
 * and robust state handling. Supabase-integrated queries marked where configuration
 * is required for full backend integration.
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import {
  useDashboardActivityStats,
  useFeedCreations,
  useFeedRealtime,
  useLike,
  useNotifications,
  useTrendingTopics,
} from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import type { Post } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { DashboardWidgets } from "@/components/widgets/DashboardWidgets";
import { toast } from "sonner";
import {
  Bell,
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  Compass,
  Crown,
  FileText,
  Gamepad2,
  Heart,
  Home,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Menu,
  Music,
  PlusCircle,
  RefreshCw,
  ScrollText,
  Settings,
  Share2,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { useReduceMotion } from "@/hooks/useReduceMotion";

// ─── Animated counter ─────────────────────────────────────────────────────────
// ─── Stat Pill ─────────────────────────────────────────────────────────────────
// ─── Trending Topic ────────────────────────────────────────────────────────────
function TrendingTopic({ topic, posts, trend, onClick }: { topic: string; posts: string; trend: string; onClick: () => void }) {
  const reduceMotion = useReduceMotion();
  const [isHovered, setIsHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center justify-between p-2 rounded-lg transition-all duration-${reduceMotion ? '0s' : '300'} cursor-pointer"
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2">
        <TrendingUp size={12} className={`transition-all duration-${reduceMotion ? '0s' : '300'} ${isHovered ? 'text-cosmic-gold rotate-12' : 'text-muted-foreground'}`} />
        <div>
          <p className="font-orbitron text-xs font-semibold text-cosmic-text">#{topic}</p>
          <p className="text-muted-foreground text-[11px]">{posts} creations</p>
        </div>
      </div>
      <span className={`text-[11px] font-sans tabular-nums transition-all duration-${reduceMotion ? '0s' : '300'} ${isHovered ? 'text-cosmic-gold' : 'text-muted-foreground'}`}>
        {trend}
      </span>
    </button>
  );
}

// ─── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard({ icon: Icon, label, value, change, color, onClick }: { icon: LucideIcon; label: string; value: string; change: string; color: string; onClick: () => void }) {
  const reduceMotion = useReduceMotion();
  const [isHovered, setIsHovered] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-3 rounded-xl transition-all ${reduceMotion ? 'duration-0' : 'duration-300'} cursor-pointer ${reduceMotion ? '' : 'glass-morphism'}`}
      style={{ borderColor: isHovered ? `rgba(232, 220, 196, 0.3)` : 'rgba(232, 220, 196, 0.08)' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center justify-between mb-2">
        <Icon size={16} className={color} />
        <span className={`text-[11px] font-sans tabular-nums ${change.startsWith('+') ? 'text-green-400' : 'text-cosmic-terracotta'}`}>
          {change}
        </span>
      </div>
      <p className="font-orbitron text-xl font-bold text-cosmic-text">{value}</p>
      <p className="text-muted-foreground text-[11px] font-sans tabular-nums ">{label}</p>
    </button>
  );
}

// ─── Notification Item ─────────────────────────────────────────────────────────
function NotificationItem({ icon: Icon, message, time, isRead, onClick }: { icon: LucideIcon; message: string; time: string; isRead: boolean; onClick?: () => void }) {
  const reduceMotion = useReduceMotion();
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-xl transition-all duration-${reduceMotion ? '0s' : '300'} cursor-pointer ${!isRead ? 'bg-cosmic-gold/5' : ''}`}
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : !isRead ? 'rgba(232, 220, 196, 0.03)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${!isRead ? 'bg-cosmic-gold/20' : 'bg-card'}`}>
        <Icon size={14} className={!isRead ? 'text-cosmic-gold' : 'text-muted-foreground'} />
      </div>
      <div className="flex-1">
        <p className={`text-xs ${!isRead ? 'text-cosmic-text' : 'text-muted-foreground'}`}>{message}</p>
        <p className="text-muted-foreground text-[11px] font-sans tabular-nums mt-1">{time}</p>
      </div>
      {!isRead && <div className="w-2 h-2 rounded-full bg-cosmic-gold " />}
    </div>
  );
}

// ─── Mini Creation ─────────────────────────────────────────────────────────────
function MiniCreation({ creation, index, onAuthorClick }: { creation: Post; index: number; onAuthorClick: (userId: string) => void }) {
  const reduceMotion = useReduceMotion();
  const navigate = useNavigate();
  const { liked, toggle: toggleLike } = useLike(creation.id);
  const shareCreation = useCallback(async () => {
    const url = `${window.location.origin}/post/${creation.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "House of Ravana dispatch", text: creation.content.slice(0, 120), url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
      } else {
        toast.info(url);
      }
    } catch {
      toast.error("Unable to share right now.");
    }
  }, [creation.content, creation.id]);

  return (
    <div
      className="pb-4 mb-4 border-b border-border transition-all duration-${reduceMotion ? '0s' : '300'}"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {index === 0 && (
        <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full glass-morphism mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold " />
          <span className="font-sans tabular-nums text-[11px]  text-cosmic-gold ">Top Dispatch</span>
          <Star size={8} className="text-cosmic-gold" />
        </div>
      )}
      <h3
        onClick={() => navigate(`/post/${creation.id}`)}
        className={`font-orbitron font-bold text-cosmic-text mb-2 cursor-pointer transition-colors ${isHovered ? 'text-cosmic-gold' : ''} ${index === 0 ? 'text-lg' : 'text-base'}`}
      >
        {creation.content.slice(0, 80)}{creation.content.length > 80 ? "…" : ""}
      </h3>
      {index === 0 && creation.content.length > 80 && (
        <p className="text-muted-foreground text-xs italic mb-2">
          {creation.content.slice(80, 180)}{creation.content.length > 180 ? "…" : ""}
        </p>
      )}
      {creation.image_url && (
        <img src={creation.image_url} alt="" loading="lazy" className="mb-3 max-h-56 w-full rounded-xl object-cover border border-border" />
      )}
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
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
        <button onClick={() => navigate(`/post/${creation.id}`)} className="flex items-center gap-1 hover:text-cosmic-gold transition-colors" aria-label="View comments">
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
function NavItem({ icon: Icon, label, active, onClick, badge }: { icon: LucideIcon; label: string; active?: boolean; onClick: () => void; badge?: number }) {
  const reduceMotion = useReduceMotion();
  const [isHovered, setIsHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-${reduceMotion ? '0s' : '300'}
        ${active ? 'glass-card border-border text-cosmic-gold' : 'text-muted-foreground hover:text-cosmic-text'}
        ${isHovered ? 'translate-x-1' : ''}
      `}
    >
      <Icon size={18} className={active ? 'text-cosmic-gold' : ''} />
      <span className="font-sans tabular-nums text-sm tracking-wide">{label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span className="ml-auto text-[11px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
          {badge}
        </span>
      )}
      {isHovered && <ChevronRight size={14} className="ml-auto " />}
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
  const [mobileMenuHover, setMobileMenuHover] = useState(false);
  const reduceMotion = useReduceMotion();

  // Feed state
  const { data: creations, isLoading, isError, refetch, isFetching } = useFeedCreations();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();

  // Real-time subscription management
  const [realtimeSubscribed, setRealTimeSubscribed] = useState(false);

  useEffect(() => {
    // Only subscribe once per session to prevent duplicate channels
    if (!realtimeSubscribed && profile?.user_id) {
      const channel = useFeedRealtime();
      setRealTimeSubscribed(true);
      return () => {
        // Cleanup on unmount or re-subscribe
        setRealTimeSubscribed(false);
      };
    }
  }, [realtimeSubscribed, profile?.user_id]);

  const [greeting, setGreeting] = useState("");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showInitialLoader, setShowInitialLoader] = useState(true);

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

  useEffect(() => {
    if (!isLoading) {
      setShowInitialLoader(false);
      return;
    }

    const timeout = window.setTimeout(() => setShowInitialLoader(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [isLoading]);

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
    { icon: Sparkles, label: "Cassie AI", path: "/cassie-guide", badge: 0 },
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
    { icon: FileText, label: "Create", path: "/create", color: "bg-cosmic-terracotta" },
    { icon: Camera, label: "Upload Photo", path: "/settings/profile", color: "bg-cosmic-gold" },
    { icon: Music, label: "Add Music", path: "/music", color: "bg-cosmic-terracotta/70" },
    { icon: Users, label: "Invite Friends", path: "/invite", color: "bg-cosmic-gold/70" },
  ];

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

  // ─── Empty state illustrations ───────────────────────────────────────────────
  const emptyStateIllustrations = {
    noCreations: {
      title: "No dispatches in the realm yet.",
      description: "Your creative contributions build permanent reputation. Publish your first creation to appear here.",
      action: "Create your first creation",
      secondaryAction: "Explore the creations of others",
    },
    noActivity: {
      title: "No activity yet.",
      description: "Interact with the community and create content to build your reputation.",
      action: "Start engaging",
    },
    noTrending: {
      title: "No hashtags trending yet.",
      description: "Start using #tags in your creations to help them discover.",
      action: "Create with tags",
    },
    noNotifications: {
      title: "No notifications yet.",
      description: "New activity will appear here when you're mentioned, followed, or messaged.",
      action: "Check back later",
    },
  };

  // ─── Render feed items ───────────────────────────────────────────────────────
  const renderFeedItems = () => {
    if (isFetching) {
      return (
        <div className="py-8 text-center">
          <span className="text-[11px] font-sans tabular-nums text-cosmic-gold/60 ">Refreshing…</span>
        </div>
      );
    }

    if (isError) {
      return (
        <div className="text-center py-8">
          <p className="text-cosmic-terracotta text-sm mb-2">Failed to load dispatches</p>
          <button
            onClick={() => refetch()}
            className="text-cosmic-gold text-xs hover:underline"
            aria-label="Refresh feed"
          >
            Try again
          </button>
        </div>
      );
    }

    if (!creations || creations.length === 0) {
      return (
        <div className="text-center py-8">
          <p className="text-muted-foreground text-sm mb-3">No dispatches in the realm yet.</p>
          <GlassButton variant="gradient" onClick={() => goTo("/create")} className="text-xs">
            Create your first creation
          </GlassButton>
        </div>
      );
    }

    return (
      <div className="divide-y divide-cosmic-gold/5">
        {creations.slice(0, 10).map((creation, idx) => (
          <MiniCreation key={creation.id} creation={creation} index={idx} onAuthorClick={onAuthorClick} />
        ))}
      </div>
    );
  };

  // ─── Render activity stats with proper empty handling ─────────────────────────
  const renderActivityStats = () => {
    if (!activityStats || activityStats.length === 0) {
      return (
        <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="text-center py-6">
            <p className="text-muted-foreground text-xs orbitron-text">No activity data available</p>
            <p className="text-cosmic-gold/60 text-xs orbitron-text">Interact with the community to build your stats</p>
          </div>
        </GlassCard>
      );
    }

    return (
      <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
          <TrendingUp size={12} className="text-cosmic-gold" />
          <span className="font-sans text-[11px]  text-cosmic-gold ">Activity Stats</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {activities.map((activity, idx) => (
            <ActivityCard key={idx} {...activity} onClick={() => goTo("/activity")} />
          ))}
        </div>
      </GlassCard>
    );
  };

  // ─── Render trending topics ─────────────────────────────────────────────────
  const renderTrendingTopics = () => {
    if (trendingTopics.length === 0) {
      return (
        <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="py-4 text-center">
            <p className="text-muted-foreground text-xs italic">No hashtags trending yet.</p>
            <p className="text-cosmic-gold/60 text-xs orbitron-text">Start using #tags in your creations</p>
          </div>
        </GlassCard>
      );
    }

    return (
      <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
          <TrendingUp size={12} className="text-cosmic-gold" />
          <span className="font-sans text-[11px]  text-cosmic-gold ">Trending Now</span>
        </div>
        <div className="space-y-1">
          {trendingTopics.slice(0, 4).map((topic, idx) => (
            <TrendingTopic
              key={idx}
              topic={topic.topic}
              posts={topic.posts}
              trend={topic.trend}
              onClick={() => navigate(`/search?q=${encodeURIComponent(topic.topic)}`)}
            />
          ))}
        </div>
      </GlassCard>
    );
  };

  // ─── Render notifications ───────────────────────────────────────────────────
  const renderNotifications = () => (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <Bell size={12} className="text-cosmic-gold" />
          <span className="font-sans text-[11px]  text-cosmic-gold ">Notifications</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta text-[11px] font-sans tabular-nums">
              {unreadCount}
            </span>
          )}
        </div>
        <button
          onClick={markAllRead}
          className="text-muted-foreground text-[11px] font-sans tabular-nums hover:text-cosmic-gold transition-colors"
          aria-label="Mark all read"
        >
          Mark all read
        </button>
      </div>
      <div className="space-y-1 max-h-80 overflow-y-auto custom-scroll">
        {notifications.length === 0 ? (
          <p className="text-muted-foreground text-xs italic py-3">No notifications yet.</p>
        ) : (
          notifications.map((notif, idx) => (
            <NotificationItem
              key={idx}
              {...notif}
              onClick={() => notif.postId ? navigate(`/post/${notif.postId}`) : navigate("/notifications")}
            />
          ))
        )}
      </div>
      <button
        onClick={() => goTo("/notifications")}
        className="w-full mt-3 text-center text-muted-foreground text-[11px] font-sans tabular-nums hover:text-cosmic-gold transition-colors"
      >
        View all notifications →
      </button>
    </GlassCard>
  );

  // ─── Render welcome banner ──────────────────────────────────────────────────
  const renderWelcomeBanner = () => (
    <GlassCard className="p-6" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-orbitron text-2xl font-bold text-cosmic-text mb-2">
            {greeting}, {profile?.display_name || profile?.username}
          </h2>
          <p className="text-muted-foreground text-sm">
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
  );

  // ─── Render getting started ─────────────────────────────────────────────────
  const renderGettingStarted = () => (
    <GlassCard className="p-5" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
        <Target size={14} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs text-cosmic-gold ">Getting Started</span>
      </div>
      <div className="space-y-2">
        {setupItems.map((item) => (
          <div key={item.label} className="flex items-center gap-3">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${item.done ? 'bg-green-500/20 text-green-400' : 'bg-cosmic-gold/10 text-muted-foreground'}`}>
              {item.done ? <CheckCircle2 size={12} /> : <span className="w-2 h-2 rounded-full bg-current" />}
            </div>
            <span className={`text-sm ${item.done ? 'text-muted-foreground line-through' : 'text-cosmic-text'}`}>{item.label}</span>
          </div>
        ))}
      </div>
    </GlassCard>
  );

  // ─── Render featured creation ────────────────────────────────────────────────
  const renderFeaturedCreation = () => {
    if (!featuredCreation) return null;

    return (
      <GlassCard className="p-5" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
          <Star size={12} className="text-cosmic-gold" />
          <span className="font-sans text-[11px]  text-cosmic-gold ">Featured Dispatch</span>
        </div>
        <MiniCreation creation={featuredCreation} index={0} onAuthorClick={onAuthorClick} />
      </GlassCard>
    );
  };

  // ─── Render empty states ────────────────────────────────────────────────────
  const renderEmptyStates = () => {
    if (isLoading && showInitialLoader) {
      return (
        <div className="min-h-screen cosmic-bg flex items-center justify-center">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
              Loading your cosmos...
            </p>
          </div>
        </div>
      );
    }

    // Show appropriate empty state based on current context
    if (isError) {
      return (
        <div className="py-8 text-center">
          <p className="text-cosmic-terracotta text-sm mb-2">Failed to load dispatches</p>
          <button onClick={() => refetch()} className="text-cosmic-gold text-xs hover:underline">
            Try again
          </button>
        </div>
      );
    }

    return null;
  };

  // ─── Render dashboard widgets ───────────────────────────────────────────────
  // The DashboardWidgets component handles its own real-time subscriptions,
  // so we just render it without additional subscriptions here.
  const renderDashboardWidgets = () => <DashboardWidgets />;

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-x-hidden">
        <BackgroundStars />
        <FloatingOrbs />

        {/* ── HEADER ── */}
        <header className="relative z-20 mx-0 mt-6">
          <GlassCard className="px-4 py-3" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
            <div className="flex items-center justify-between flex-wrap gap-4">
              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-muted-foreground hover:text-cosmic-gold hover:bg-card transition-all"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                  <div className="absolute inset-0 rounded-full border border-border " />
                  <div className="relative w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                    <Sparkles size={16} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="hidden sm:inline font-orbitron font-bold text-lg gradient-text">
                    HOUSE OF RAVANA
                  </span>
                  <p className="hidden sm:flex text-[11px] text-muted-foreground font-sans tabular-nums  items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                    PERSONAL EDITION
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-[11px] text-muted-foreground">{greeting}, {profile?.display_name || profile?.username}</p>
                  <p className="text-[11px] text-muted-foreground font-sans tabular-nums">{today}</p>
                </div>
                <div className="relative group">
                  <div className="w-10 h-10 rounded-full glass-morphism overflow-hidden cursor-pointer  transition-transform duration-300">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-cosmic-terracotta/30">
                        <span className="font-orbitron font-bold text-cosmic-gold text-sm">
                          {profile?.username?.[0]?.toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-cosmic-space ${isOnline ? "bg-green-500 " : "bg-gray-500"}`} />
                </div>
              </div>
            </div>
          </GlassCard>
        </header>

        {/* Main Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-0 py-6 pb-28 lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* MOBILE DRAWER */}
            {mobileMenuOpen && (
              <div className="lg:hidden fixed inset-0 z-50">
                <div className="absolute inset-0 bg-cosmic-space/80 " onClick={() => setMobileMenuOpen(false)} />
                <div className="absolute left-0 top-0 bottom-0 w-72 max-w-[80vw] bg-cosmic-space border-r border-border p-4 overflow-y-auto">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                    <span className="font-orbitron text-sm font-bold gradient-text">Menu</span>
                    <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-xl text-muted-foreground hover:text-cosmic-gold transition-colors">
                      <X size={18} />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {navigationItems.map((item) => (
                      <button
                        key={item.label}
                        onClick={() => { goTo(item.path); setMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-${reduceMotion ? '0s' : '300'} min-h-[44px]
                          ${location.pathname === item.path ? 'glass-card border-border text-cosmic-gold' : 'text-muted-foreground hover:text-cosmic-text'}`}
                      >
                        <item.icon size={18} />
                        <span className="font-sans tabular-nums text-sm tracking-wide">{item.label}</span>
                        {typeof item.badge === "number" && item.badge > 0 && (
                          <span className="ml-auto text-[11px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                    <div className="pt-2 mt-2 border-t border-border">
                      <button
                        onClick={() => { goTo("/settings"); setMobileMenuOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-cosmic-text transition-all min-h-[44px]"
                      >
                        <Settings size={18} />
                        <span className="font-sans tabular-nums text-sm tracking-wide">Settings</span>
                      </button>
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-terracotta/80 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all min-h-[44px]"
                      >
                        <LogOut size={18} />
                        <span className="font-sans tabular-nums text-sm tracking-wide">Sign Out</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* LEFT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              {/* Navigation */}
              <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                  <Zap size={12} className="text-cosmic-gold" />
                  <span className="font-sans text-[11px]  text-cosmic-gold ">Navigation</span>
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
              <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                  <TrendingUp size={12} className="text-cosmic-gold" />
                  <span className="font-sans text-[11px]  text-cosmic-gold ">Activity Stats</span>
                </div>
                <renderActivityStats />
              </GlassCard>

              {/* Trending Topics */}
              <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <renderTrendingTopics />
              </GlassCard>
            </aside>

            {/* CENTER COLUMN */}
            <main className="lg:col-span-6 space-y-4">

              {/* Welcome Banner */}
              {renderWelcomeBanner()}

              {/* Getting Started */}
              {showGettingStarted && renderGettingStarted()}

              {/* Featured Creation */}
              {renderFeaturedCreation()}

              {/* Customizable Widgets */}
              {renderDashboardWidgets()}

              {/* Feed */}
              <GlassCard className="p-5" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <ScrollText size={14} className="text-cosmic-gold" />
                    <span className="font-orbitron text-xs text-cosmic-gold ">Recent Dispatches</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isFetching && (
                      <span className="text-[11px] font-sans tabular-nums text-cosmic-gold/60 ">Refreshing…</span>
                    )}
                    <button
                      onClick={() => { qc.invalidateQueries({ queryKey: ["creations", "feed"] }); refetch(); }}
                      className="text-muted-foreground hover:text-cosmic-gold transition-colors"
                      aria-label="Refresh feed"
                    >
                      <RefreshCw size={14} className={`${isFetching ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>
                {renderFeedItems()}
              </GlassCard>
            </main>

            {/* RIGHT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              {/* Quick Actions */}
              <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                  <Sparkles size={12} className="text-cosmic-gold" />
                  <span className="font-sans text-[11px]  text-cosmic-gold ">Quick Actions</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => goTo(action.path)}
                      className={`p-3 rounded-xl ${action.color} bg-opacity-10 border border-border hover:border-border transition-all text-left`}
                    >
                      <action.icon size={18} className="text-cosmic-gold mb-1" />
                      <p className="text-[11px] font-sans tabular-nums text-cosmic-text/70">{action.label}</p>
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Notifications */}
              {renderNotifications()}

              {/* Daily Quote */}
              <GlassCard className="p-4 text-center" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
                <Sparkles size={14} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                <p className="font-sans text-[11px] italic text-muted-foreground leading-relaxed">
                  "A free press is the guardian of a free people."
                </p>
                <p className="font-sans tabular-nums text-[11px] text-cosmic-gold/40 mt-2">
                  — The HOUSE OF RAVANA Credo
                </p>
              </GlassCard>
            </aside>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-border bg-[#0B0C10]/90 ">
            <div className="flex items-center justify-around py-1.5 max-w-lg mx-auto">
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
                  className={`relative flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-xl transition-colors ${location.pathname === item.path ? "text-cosmic-gold" : "text-muted-foreground"}`}
                >
                  {item.accent ? (
                    <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                      <item.icon size={20} className="text-[#0B0C10]" />
                    </div>
                  ) : (
                    <item.icon size={20} />
                  )}
                  <span className="text-[11px] font-sans tabular-nums  leading-none">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="absolute -top-1 right-1 min-w-[14px] h-3.5 flex items-center justify-center rounded-full bg-cosmic-terracotta text-[11px] font-sans tabular-nums text-foreground px-1">{item.badge}</span>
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