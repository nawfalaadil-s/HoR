/**
 * Dashboard Page — "The Living Ledger"
 * @route /dashboard
 * Member feed featuring creations, activity stats, trending topics, and notifications.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useDashboardActivityStats, useFeedCreations, useFeedRealtime, useLike, useNotifications, useTrendingTopics } from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import type { Post } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { BrandLogo } from "@/components/BrandLogo";
import { LivingWorldCanvas } from "@/components/LivingWorldCanvas";
import { DashboardWidgets } from "@/components/widgets/DashboardWidgets";
import "@/styles/dashboard-motion.css";
import { toast } from "sonner";
import {
  Bell, Bookmark, Camera, CheckCircle2,
  ChevronRight, ChevronUp, Compass, FileText,
  Gamepad2, Heart, Home, LayoutDashboard, LogOut, Mail, MessageCircle,
  MessageSquare, Menu, Music, PlusCircle, RefreshCw, ScrollText,
  Settings, Share2, Sparkles, Star, Target,
  TrendingUp, UserPlus, Users, X, Zap,
  type LucideIcon,
} from "lucide-react";

function TrendingTopic({
  topic,
  posts,
  trend,
  onClick,
}: {
  topic: string;
  posts: string;
  trend: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-[#1D121D]/70 transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <TrendingUp size={14} className="shrink-0 text-[#B68A48] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-display text-xs font-semibold text-[#F5F0E6] truncate">#{topic}</p>
          <p className="text-xs text-[#D8CEC0] tabular-nums">{posts} creations</p>
        </div>
      </div>
      <span className="text-xs font-mono tabular-nums text-[#B68A48] shrink-0">
        {trend}
      </span>
    </button>
  );
}

function ActivityCell({
  icon: Icon,
  label,
  value,
  change,
  color,
  onClick,
  borderClass = "",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  change: string;
  color: string;
  onClick: () => void;
  borderClass?: string;
}) {
  const isNegative = change.trim().startsWith("-");
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full text-left p-3.5 hover:bg-[#1D111B]/65 transition-colors cursor-pointer ${borderClass}`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <Icon size={14} className={color} aria-hidden="true" />
        <span className={`text-xs font-mono tabular-nums ${isNegative ? "text-[#F2A3A3]" : "text-emerald-300"}`}>
          {change}
        </span>
      </div>
      <p className="font-editorial text-2xl font-medium tabular-nums text-[#F3EEE2] leading-tight">{value}</p>
      <p className="text-xs text-[#D8CEC0] mt-0.5">{label}</p>
    </button>
  );
}

function NotificationItem({
  icon: Icon,
  message,
  time,
  isRead,
  onClick,
}: {
  icon: LucideIcon;
  message: string;
  time: string;
  isRead: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`user-notification w-full text-left flex items-start gap-3 p-2.5 rounded-xl cursor-pointer ${
        !isRead ? "bg-[#B68A48]/10 border border-[#B68A48]/25" : "border border-transparent hover:bg-[#1D121D]/60"
      }`}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${!isRead ? "bg-[#B68A48]/20" : "bg-[#1D121D]"}`}>
        <Icon size={14} className={!isRead ? "text-[#B68A48]" : "text-[#D8CEC0]"} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs leading-snug ${!isRead ? "text-[#F5F0E6] font-medium" : "text-[#D8CEC0]"}`}>{message}</p>
        <p className="text-xs font-mono text-[#D8CEC0]/80 tabular-nums mt-1">{time}</p>
      </div>
      {!isRead && <span className="w-2 h-2 rounded-full bg-[#B68A48] mt-1.5 shrink-0" aria-label="Unread" />}
    </button>
  );
}

function MiniCreation({
  creation,
  index,
  onAuthorClick,
  editorial = false,
}: {
  creation: Post;
  index: number;
  onAuthorClick: (userId: string) => void;
  editorial?: boolean;
}) {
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

  const titleColor = editorial ? "text-[#181719] hover:text-[#70213C]" : "text-[#F3EEE2] hover:text-[#B58B49]";
  const metaColor = editorial ? "text-[#4A3F4A]" : "text-[#D8CEC0]";
  const dividerClass = editorial ? "" : "pb-4 mb-4 border-b border-border/70 last:border-b-0 last:mb-0 last:pb-0";

  return (
    <article className={`user-feed-item hor-stagger-item ${dividerClass}`}>
      {index === 0 && (
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mb-2.5 text-xs font-mono ${
            editorial
              ? "bg-[#70213C]/10 text-[#70213C] border border-[#70213C]/25"
              : "bg-[#B58B49]/15 text-[#F3EEE2] border border-[#B58B49]/35"
          }`}
        >
          <Star size={11} aria-hidden="true" />
          <span>Featured Dispatch</span>
        </div>
      )}
      <h2 className="mb-1.5">
        <button
          type="button"
          onClick={() => navigate(`/post/${creation.id}`)}
          className={`text-left transition-colors leading-snug ${titleColor} ${
            index === 0 ? "font-editorial text-xl sm:text-2xl font-medium" : "font-display text-base font-semibold"
          }`}
        >
          {index === 0
            ? creation.content.slice(0, 220) + (creation.content.length > 220 ? "…" : "")
            : creation.content.slice(0, 90) + (creation.content.length > 90 ? "…" : "")}
        </button>
      </h2>
      {creation.image_url && (
        <img
          src={creation.image_url}
          alt=""
          loading="lazy"
          className="mb-3 max-h-60 w-full rounded-xl object-cover border border-border"
        />
      )}
      <div className={`flex flex-wrap items-center gap-3 text-xs ${metaColor}`}>
        {creation.profiles?.avatar_url && (
          <img src={creation.profiles.avatar_url} alt="" loading="lazy" className="h-5 w-5 rounded-full object-cover" />
        )}
        <span>
          By{" "}
          <button
            type="button"
            onClick={() => onAuthorClick(creation.user_id)}
            className={`underline font-medium transition-colors ${
              editorial ? "hover:text-[#641E36]" : "hover:text-[#B68A48]"
            }`}
          >
            {creation.profiles?.display_name || creation.profiles?.username}
          </button>
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{formatRelativeTime(creation.created_at)}</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => toggleLike()}
          aria-label={`Like creation (${creation.likes_count})`}
          className={`inline-flex items-center gap-1 font-mono tabular-nums transition-colors ${
            liked
              ? editorial ? "text-[#641E36] font-semibold" : "text-[#F2A3A3] font-semibold"
              : editorial ? "hover:text-[#641E36]" : "hover:text-[#F2A3A3]"
          }`}
        >
          <Heart size={12} className={liked ? "fill-current" : ""} aria-hidden="true" /> {creation.likes_count}
        </button>
        <button
          type="button"
          onClick={() => navigate(`/post/${creation.id}`)}
          className={`inline-flex items-center gap-1 font-mono tabular-nums transition-colors ${
            editorial ? "hover:text-[#641E36]" : "hover:text-[#B68A48]"
          }`}
          aria-label={`View comments (${creation.comments_count})`}
        >
          <MessageSquare size={12} aria-hidden="true" /> {creation.comments_count}
        </button>
        <button
          type="button"
          onClick={shareCreation}
          className={`inline-flex items-center gap-1 transition-colors ${
            editorial ? "hover:text-[#641E36]" : "hover:text-[#B68A48]"
          }`}
          aria-label="Share creation"
        >
          <Share2 size={12} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

function NavItem({
  icon: Icon,
  label,
  active,
  onClick,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`user-nav-item group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left border ${
        active
          ? "bg-[#1D121D] border-[#B68A48]/45 text-[#F5F0E6] font-semibold"
          : "border-transparent text-[#D8CEC0] hover:text-[#F5F0E6] hover:bg-[#1D121D]/60"
      }`}
    >
      <Icon size={17} className={active ? "text-[#B68A48]" : "text-[#D8CEC0] group-hover:text-[#F5F0E6]"} aria-hidden="true" />
      <span className="text-sm tracking-normal">{label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span className="ml-auto text-xs font-mono tabular-nums px-2 py-0.5 rounded-full bg-[#641E36] text-[#F5F0E6]">
          {badge}
        </span>
      )}
      {!badge && <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-70 transition-opacity" aria-hidden="true" />}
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
  const closeDrawerRef = useRef<HTMLButtonElement | null>(null);
  const { data: creations, isLoading, isError, refetch, isFetching } = useFeedCreations();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();
  const [greeting, setGreeting] = useState("");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showInitialLoader, setShowInitialLoader] = useState(true);
  useFeedRealtime();

  useEffect(() => {
    document.title = "Member Dashboard — House of Ravana";
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      "content",
      "Your personal Living Ledger on House of Ravana: creations, activity stats, circles, notifications, and workspace widgets.",
    );
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    closeDrawerRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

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
    { icon: Home, label: "Sanctuary", path: "/home", badge: 0 },
    { icon: Compass, label: "Explore", path: "/explore", badge: 0 },
    { icon: MessageCircle, label: "Messages", path: "/messages", badge: 0 },
    { icon: Users, label: "Community", path: "/friends", badge: 0 },
    { icon: Gamepad2, label: "Games", path: "/games", badge: 0 },
    { icon: Bell, label: "Notifications", path: "/notifications", badge: unreadCount },
    { icon: Sparkles, label: "Cassie AI", path: "/cassie-guide", badge: 0 },
  ];

  const activities = [
    { icon: Heart, label: "Engagement", color: "text-[#F2A3A3]" },
    { icon: Users, label: "New Followers", color: "text-[#B68A48]" },
    { icon: MessageSquare, label: "Comments", color: "text-emerald-300" },
    { icon: Bookmark, label: "Saves", color: "text-sky-300" },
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
    { icon: FileText, label: "Create", path: "/create" },
    { icon: Camera, label: "Upload Photo", path: "/settings/profile" },
    { icon: Music, label: "Add Music", path: "/music" },
    { icon: Users, label: "Invite Friends", path: "/invite" },
  ];

  const isReturning = unreadCount > 0 || (notificationRows.length > 0 && notificationRows.some((n) => !n.read));

  const hasAvatar = !!profile?.avatar_url;
  const hasBio = !!profile?.bio && profile.bio.length > 0;
  const hasPosts = (profile?.posts_count ?? 0) > 0;
  const hasFollowers = (profile?.followers_count ?? 0) > 0;
  const setupItems = [
    { label: "Add a profile photo", done: hasAvatar, path: "/settings/profile" },
    { label: "Write your bio", done: hasBio, path: "/settings/profile" },
    { label: "Create your first post", done: hasPosts, path: "/create" },
    { label: "Get your first follower", done: hasFollowers, path: "/explore" },
  ];
  const setupDone = setupItems.filter((s) => s.done).length;
  const showGettingStarted = setupDone < setupItems.length;

  const featuredCreation = (creations ?? []).reduce<Post | null>((best, creation) => {
    if (!best) return creation;
    return (creation.likes_count ?? 0) > (best.likes_count ?? 0) ? creation : best;
  }, null);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  if (isLoading && showInitialLoader) {
    return (
      <div className="min-h-screen bg-[#080809] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl border border-white/10 bg-[#101012] flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-[#E32636] border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-[#A7A0A0] text-xs font-mono">Entering your sanctuary...</p>
        </div>
      </div>
    );
  }

  return (
    <MotionWrapper>
      <div className="hor-user min-h-screen overflow-x-clip">
        <div className="hor-user-atmosphere" aria-hidden="true" />
        <LivingWorldCanvas mode="dashboard" />
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080809]/90 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#171719] text-[#F5F0E9] hover:border-[#E32636]/60 transition-colors"
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="dashboard-mobile-nav"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <BrandLogo variant="secondary" surface="dark" className="h-9" alt="" />
                <div className="min-w-0">
                  <span className="font-display font-bold text-[15px] sm:text-lg text-[#F5F0E9] whitespace-nowrap block">
                    House of Ravana
                  </span>
                  <p className="hidden sm:flex text-xs font-mono text-[#A7A0A0] items-center gap-2">
                    <span>Personal Sanctuary</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-medium text-[#F5F0E9]">
                  @{profile?.username || "member"}
                </p>
                <p className="text-xs font-mono text-[#A7A0A0] tabular-nums">{today}</p>
              </div>
              <button
                type="button"
                onClick={() => goTo("/journey")}
                aria-label="Open your profile journey"
                className="relative rounded-full focus-visible:outline-none"
              >
                <div className="w-10 h-10 rounded-full border border-[#E32636]/55 overflow-hidden bg-[#650D1B]">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Profile avatar" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="font-display font-bold text-[#F5F0E9] text-sm">
                        {profile?.username?.[0]?.toUpperCase() || "M"}
                      </span>
                    </div>
                  )}
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#080809] ${
                    isOnline ? "bg-emerald-400" : "bg-[#A7A0A0]/50"
                  }`}
                  aria-label={isOnline ? "Online" : "Offline"}
                />
              </button>
            </div>
          </div>
        </header>

        {/* MOBILE DRAWER — outside z-10 main container so z-50 sits above header (z-20) and bottom nav (z-40) */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50" id="dashboard-mobile-nav">
            <button
              type="button"
              aria-label="Close menu overlay"
              className="user-mobile-overlay absolute inset-0 bg-black/80"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              className="user-mobile-drawer absolute left-0 top-0 bottom-0 w-72 max-w-[82vw] bg-[#101012] border-r border-white/10 p-4 overflow-y-auto"
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard navigation"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <span className="font-display text-sm font-bold text-[#F5F0E9]">Sanctuary Menu</span>
                <button
                  ref={closeDrawerRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#A7A0A0] hover:text-[#F5F0E9]"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-1">
                {navigationItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => { goTo(item.path); setMobileMenuOpen(false); }}
                    aria-current={location.pathname === item.path ? "page" : undefined}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl min-h-[44px] text-left transition-colors ${
                      location.pathname === item.path
                        ? "bg-[#171719] border border-[#E32636]/50 text-[#F5F0E9] font-semibold"
                        : "text-[#A7A0A0] hover:text-[#F5F0E9]"
                    }`}
                  >
                    <item.icon size={18} className={location.pathname === item.path ? "text-[#FF5C6A]" : ""} aria-hidden="true" />
                    <span className="text-sm">{item.label}</span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="ml-auto text-xs font-mono px-2 py-0.5 rounded-full bg-[#B5122A] text-[#F5F0E9]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
                <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
                  <button
                    type="button"
                    onClick={() => { goTo("/settings"); setMobileMenuOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#A7A0A0] hover:text-[#F5F0E9] min-h-[44px]"
                  >
                    <Settings size={18} aria-hidden="true" />
                    <span className="text-sm">Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#FF5C6A] hover:bg-[#650D1B]/40 min-h-[44px]"
                  >
                    <LogOut size={18} aria-hidden="true" />
                    <span className="text-sm">Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-28 lg:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

            {/* LEFT COLUMN (Desktop rail first; secondary on mobile) */}
            <aside className="order-2 lg:order-1 lg:col-span-3 space-y-4">
              {/* Navigation (Desktop only — mobile uses drawer + bottom bar) */}
              <GlassCard className="hidden lg:block user-panel p-4">
                <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-border">
                  <Zap size={13} className="text-[#B68A48]" aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#B68A48]">Navigation</span>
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

              {/* Activity Stats — single hairline 2x2 metric grid (reduces nested boxes) */}
              <GlassCard className="user-panel p-0 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                  <TrendingUp size={13} className="text-[#B58B49]" aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#B58B49]">Activity Stats</span>
                </div>
                <div className="grid grid-cols-2">
                  {activities.map((activity, idx) => (
                    <ActivityCell
                      key={idx}
                      {...activity}
                      borderClass={`${idx % 2 === 0 ? "border-r border-border/60" : ""} ${idx < 2 ? "border-b border-border/60" : ""}`}
                      onClick={() => goTo("/activity")}
                    />
                  ))}
                </div>
              </GlassCard>

              {/* Trending Topics */}
              <GlassCard className="user-panel p-4">
                <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-border">
                  <TrendingUp size={13} className="text-[#B68A48]" aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#B68A48]">Trending Now</span>
                </div>
                <div className="space-y-1">
                  {trendingTopics.length === 0 && (
                    <p className="text-[#D8CEC0] text-xs italic py-2">No hashtags trending yet.</p>
                  )}
                  {trendingTopics.map((topic, idx) => (
                    <TrendingTopic key={idx} {...topic} onClick={() => navigate(`/search?q=${encodeURIComponent(topic.topic)}`)} />
                  ))}
                </div>
              </GlassCard>
            </aside>

            {/* CENTER COLUMN — Living Personal World Banner & Gallery (First on mobile) */}
            <main className="order-1 lg:order-2 lg:col-span-6 space-y-4">
              {/* Welcome Sanctuary Realm (Black x Crimson) */}
              <section className="user-welcome-ledger rounded-2xl p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-full">
                    <p className="font-mono text-xs uppercase tracking-wider text-[#FF5C6A] font-medium">
                      Sanctuary Realm · Personal World
                    </p>
                    <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F0E9] mt-1.5">
                      {greeting}, {profile?.display_name || profile?.username}
                    </h1>
                    <p className="text-[#A7A0A0] text-sm mt-2 leading-relaxed max-w-xl">
                      {isReturning
                        ? "Welcome back — your circles, creations, and challenges are active."
                        : "Your sanctuary is ready. Forge a creation, enter a guild circle, or step into the arena."}
                    </p>

                    <div className="mt-4 pt-3 border-t border-white/10">
                      <div className="flex items-center justify-between text-xs font-mono text-[#A7A0A0] mb-1.5">
                        <span>Sanctuary Progression</span>
                        <span className="text-[#F5F0E9] tabular-nums">{setupDone}/{setupItems.length} milestones</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#B5122A] to-[#E32636] transition-all duration-500"
                          style={{ width: `${Math.max(12, (setupDone / Math.max(1, setupItems.length)) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                      {[
                        { label: "Forge", sub: "Create", path: "/create" },
                        { label: "Arena", sub: "Play", path: "/games" },
                        { label: "Guilds", sub: "Gather", path: "/guilds" },
                        { label: "Cassie", sub: "Guide", path: "/cassie" },
                      ].map((dest) => (
                        <button
                          key={dest.label}
                          type="button"
                          onClick={() => goTo(dest.path)}
                          className="text-left rounded-xl border border-white/10 bg-[#171719]/80 px-3 py-2 hover:border-[#E32636]/55 hover:bg-[#650D1B]/30 transition-colors"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF5C6A]">{dest.sub}</p>
                          <p className="font-display text-xs font-semibold text-[#F5F0E9]">{dest.label}</p>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2.5 mt-4">
                      <button
                        type="button"
                        onClick={() => goTo("/create")}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B5122A] px-4 py-2 text-xs font-semibold text-[#F5F0E9] hover:bg-[#940E22] transition-colors"
                      >
                        <FileText size={14} aria-hidden="true" /> Create Dispatch
                      </button>
                      <button
                        type="button"
                        onClick={() => goTo("/explore")}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-[#171719] px-4 py-2 text-xs font-semibold text-[#F5F0E9] hover:border-[#E32636]/55 transition-colors"
                      >
                        <Compass size={14} aria-hidden="true" /> Explore Circles
                      </button>
                    </div>
                  </div>
                  {showBackToTop && (
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-white/10 text-[#F5F0E9] hover:bg-white/20 transition-colors shrink-0"
                      aria-label="Back to top"
                    >
                      <ChevronUp size={18} />
                    </button>
                  )}
                </div>
              </section>

              {/* Getting Started — Interactive checklist */}
              {showGettingStarted && (
                <GlassCard className="user-panel p-5">
                  <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <Target size={15} className="text-[#FF5C6A]" aria-hidden="true" />
                      <span className="font-display text-sm font-bold text-[#F5F0E9]">Getting Started</span>
                    </div>
                    <span className="font-mono text-xs text-[#FF5C6A] tabular-nums">
                      {setupDone}/{setupItems.length} complete
                    </span>
                  </div>
                  <div className="space-y-2">
                    {setupItems.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => goTo(item.path)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-[#171719] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${item.done ? "bg-emerald-500/20 text-emerald-300" : "bg-[#B5122A]/25 text-[#FF5C6A]"}`}>
                            {item.done ? <CheckCircle2 size={13} /> : <span className="w-2 h-2 rounded-full bg-current" />}
                          </div>
                          <span className={`text-sm ${item.done ? "text-[#A7A0A0]/70 line-through" : "text-[#F5F0E9] font-medium"}`}>
                            {item.label}
                          </span>
                        </div>
                        {!item.done && <ChevronRight size={14} className="text-[#FF5C6A]" aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* Featured Creation — Gallery Dispatch Showcase */}
              {featuredCreation && (
                <section className="user-editorial-paper rounded-2xl p-5 sm:p-6">
                  <MiniCreation creation={featuredCreation} index={0} onAuthorClick={onAuthorClick} />
                </section>
              )}
            </main>

            {/* RIGHT COLUMN */}
            <aside className="order-3 lg:col-span-3 space-y-4">
              {/* Quick Actions — clean hairline 2x2 grid */}
              <GlassCard className="user-panel p-0 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                  <Sparkles size={13} className="text-[#B58B49]" aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#B58B49]">Quick Actions</span>
                </div>
                <div className="grid grid-cols-2">
                  {quickActions.map((action, idx) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => goTo(action.path)}
                      className={`p-3.5 text-left transition-colors hover:bg-[#1D111B]/75 ${
                        idx === 0 ? "bg-[#70213C]/20" : ""
                      } ${idx % 2 === 0 ? "border-r border-border/60" : ""} ${
                        idx < 2 ? "border-b border-border/60" : ""
                      }`}
                    >
                      <action.icon size={16} className="text-[#B58B49] mb-1.5" aria-hidden="true" />
                      <p className="text-xs font-medium text-[#F3EEE2]">{action.label}</p>
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Notifications */}
              <GlassCard className="user-panel p-4">
                <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Bell size={13} className="text-[#B68A48]" aria-hidden="true" />
                    <span className="font-mono text-xs uppercase tracking-wider text-[#B68A48]">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#641E36] text-[#F5F0E6] text-xs font-mono tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[#D8CEC0] text-xs hover:text-[#F5F0E6] transition-colors"
                  >
                    Mark read
                  </button>
                </div>
                <div className="space-y-1.5 max-h-80 overflow-y-auto custom-scroll">
                  {notifications.length === 0 ? (
                    <p className="text-[#D8CEC0] text-xs italic py-3">No notifications yet.</p>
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
                  type="button"
                  onClick={() => goTo("/notifications")}
                  className="w-full mt-3 pt-2.5 border-t border-border/70 text-center text-[#D8CEC0] text-xs font-medium hover:text-[#B68A48] transition-colors"
                >
                  View all notifications →
                </button>
              </GlassCard>

              {/* Daily Credo */}
              <GlassCard className="user-panel p-5 text-center">
                <Sparkles size={14} className="text-[#B58B49] mx-auto mb-2" aria-hidden="true" />
                <p className="font-editorial text-sm italic text-[#F3EEE2] leading-relaxed">
                  "What you create, share, and build becomes part of your legacy."
                </p>
                <p className="font-mono text-xs text-[#D8CEC0] mt-2">
                  — House of Ravana Credo
                </p>
              </GlassCard>
            </aside>
          </div>

          {/* Lower Workspace & Dispatches Band — eliminates empty side-rail void */}
          <section aria-label="Workspace widgets and recent dispatches" className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <DashboardWidgets />
            </div>
            <div className="lg:col-span-5">
              <GlassCard className="user-panel p-5">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <ScrollText size={15} className="text-[#B68A48]" aria-hidden="true" />
                    <h2 className="font-display text-sm font-bold text-[#F5F0E6]">Recent Dispatches</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {isFetching && (
                      <span className="text-xs font-mono text-[#B68A48]">Refreshing...</span>
                    )}
                    <button
                      type="button"
                      onClick={() => { qc.invalidateQueries({ queryKey: ["creations", "feed"] }); refetch(); }}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#D8CEC0] hover:text-[#F5F0E6] transition-colors"
                      aria-label="Refresh feed"
                    >
                      <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
                    </button>
                  </div>
                </div>
                {isError ? (
                  <div className="text-center py-8 space-y-2">
                    <p className="text-[#F2A3A3] text-sm">Failed to load dispatches</p>
                    <button type="button" onClick={() => refetch()} className="text-[#B68A48] text-xs font-medium hover:underline">
                      Try again
                    </button>
                  </div>
                ) : !creations || creations.length === 0 ? (
                  <div className="text-center py-8 space-y-3">
                    <p className="text-[#D8CEC0] text-sm">No dispatches yet.</p>
                    <button
                      type="button"
                      onClick={() => goTo("/create")}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#B68A48] px-4 py-2 text-xs font-semibold text-[#181719] hover:bg-[#C69956]"
                    >
                      Create your first post
                    </button>
                  </div>
                ) : (
                  <div className="hor-stagger">
                    {creations.slice(0, 10).map((creation, idx) => (
                      <MiniCreation key={creation.id} creation={creation} index={idx + 1} onAuthorClick={onAuthorClick} />
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>
          </section>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav aria-label="Mobile dashboard navigation" className="lg:hidden fixed inset-x-0 bottom-0 z-40 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-white/10 bg-[#080809]/95 backdrop-blur-md shadow-xl">
            <div className="flex items-center justify-around py-1.5 max-w-lg mx-auto">
              {[
                { icon: LayoutDashboard, label: "Ledger", path: "/dashboard" },
                { icon: Compass, label: "Explore", path: "/explore" },
                { icon: PlusCircle, label: "Create", path: "/create", accent: true },
                { icon: Gamepad2, label: "Games", path: "/games" },
                { icon: Bell, label: "Alerts", path: "/notifications", badge: unreadCount },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => goTo(item.path)}
                  aria-current={location.pathname === item.path ? "page" : undefined}
                  className={`user-mobile-nav-btn relative flex flex-col items-center justify-center gap-0.5 min-w-[52px] min-h-[48px] px-2 rounded-xl ${
                    location.pathname === item.path ? "text-[#FF5C6A] font-semibold" : "text-[#A7A0A0]"
                  }`}
                >
                  {item.accent ? (
                    <div className="w-9 h-9 rounded-full bg-[#B5122A] border border-[#E32636]/60 flex items-center justify-center">
                      <item.icon size={18} className="text-[#F5F0E9]" aria-hidden="true" />
                    </div>
                  ) : (
                    <item.icon size={18} aria-hidden="true" />
                  )}
                  <span className="text-xs leading-none">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="absolute top-0.5 right-1 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-[#B5122A] text-xs font-mono text-[#F5F0E9] px-1">
                      {item.badge}
                    </span>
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
