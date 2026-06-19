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
  Home, Compass, MessageCircle, Users, Gamepad2, Bell, 
  Sparkles, Bookmark, Heart, FileText, Settings, LogOut,
  ChevronRight, ChevronUp, Star, Zap, Shield, Globe, Camera, Music,
  TrendingUp, Award, Clock, Calendar, Mail, PlusCircle, Flame, Target, Trophy, Medal,
  UserPlus, Share2, ThumbsUp, MessageSquare, MoreHorizontal, RefreshCw, Menu, X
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

// ─── Trending Topic Component ────────────────────────────────────────────────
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
          <p className="text-cosmic-text/30 text-[9px]">{posts} posts</p>
        </div>
      </div>
      <span className={`text-[9px] font-mono transition-all duration-300 ${isHovered ? 'text-cosmic-gold' : 'text-cosmic-text/30'}`}>
        {trend}
      </span>
    </div>
  );
}

// ─── Activity Card Component ─────────────────────────────────────────────────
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

// ─── Notification Item Component ─────────────────────────────────────────────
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

// ─── Mini Post Component ─────────────────────────────────────────────────────
function MiniPost({ post, index, onAuthorClick }: {
  post: Post;
  index: number;
  onAuthorClick: (userId: string) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();
  const { liked, toggle: toggleLike } = useLike(post.id);
  const sharePost = useCallback(async () => {
    const url = `${window.location.origin}/profile/${post.user_id}`;
    if (navigator.share) {
      await navigator.share({ title: "House of Ravana dispatch", text: post.content.slice(0, 120), url });
    } else {
      await navigator.clipboard?.writeText(url);
    }
  }, [post.content, post.user_id]);
  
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
        {post.content.slice(0, 80)}{post.content.length > 80 ? "…" : ""}
      </h3>
      {index === 0 && post.content.length > 80 && (
        <p className="text-cosmic-text/50 text-xs italic mb-2">
          {post.content.slice(80, 180)}{post.content.length > 180 ? "…" : ""}
        </p>
      )}
      {post.image_url && (
        <img src={post.image_url} alt="" loading="lazy" className="mb-3 max-h-56 w-full rounded-xl object-cover border border-cosmic-gold/10" />
      )}
      <div className="flex items-center gap-3 text-[10px] text-cosmic-text/40">
        {post.profiles?.avatar_url && (
          <img src={post.profiles.avatar_url} alt="" loading="lazy" className="h-5 w-5 rounded-full object-cover" />
        )}
        <span>By <button onClick={() => onAuthorClick(post.user_id)} className="underline hover:text-cosmic-gold transition-colors">
          {post.profiles?.display_name || post.profiles?.username}
        </button></span>
        <span>•</span>
        <span>{formatRelativeTime(post.created_at)}</span>
        <span>•</span>
        <button onClick={() => toggleLike()} className={`flex items-center gap-1 hover:text-cosmic-terracotta transition-colors ${liked ? "text-cosmic-terracotta" : ""}`}>
          <Heart size={10} className={liked ? "fill-current" : ""} /> {post.likes_count}
        </button>
        <button onClick={() => navigate(`/profile/${post.user_id}`)} className="flex items-center gap-1 hover:text-cosmic-gold transition-colors">
          <MessageSquare size={10} /> {post.comments_count}
        </button>
        <button onClick={sharePost} className="hover:text-cosmic-gold transition-colors" aria-label="Share post">
          <Share2 size={10} />
        </button>
      </div>
    </div>
  );
}

// ─── Navigation Item Component ───────────────────────────────────────────────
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

// ─── Main Component ──────────────────────────────────────────────────────────
export default function Dashboard() {
  const { profile, signOut, isOnline } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: posts, isLoading, isError, error, refetch, isFetching } = useFeedPosts();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();
  const [greeting, setGreeting] = useState("");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const { data: userAchievements = [] } = useUserAchievements(profile?.user_id);
  const { data: allAchievements = [] } = useAllAchievements();
  const { data: leaderboard } = useLeaderboard(profile?.user_id);
  useFeedRealtime();

  // ─── Daily Login Streak (localStorage) ──────────────────────────────────────
  const [loginStreak, setLoginStreak] = useState(0);
  useEffect(() => {
    if (!profile?.user_id) return;
    const key = `hor_streak_${profile.user_id}`;
    const today = new Date().toDateString();
    const stored = localStorage.getItem(key);
    const data: { count: number; lastLogin: string } = stored ? JSON.parse(stored) : { count: 0, lastLogin: "" };
    const last = data.lastLogin ? new Date(data.lastLogin) : null;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    let count = data.count;
    if (data.lastLogin === today) {
      // Already logged in today — keep streak
    } else if (last && last.toDateString() === yesterday.toDateString()) {
      count = data.count + 1;
    } else if (data.lastLogin !== today) {
      count = 1;
    }
    localStorage.setItem(key, JSON.stringify({ count, lastLogin: today }));
    setLoginStreak(count);
  }, [profile?.user_id]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good Morning");
    else if (hour < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
  }, []);

  // Back-to-top scroll listener
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
        ? "commented on your post"
        : notification.type === "mention"
          ? "mentioned you"
          : notification.type === "friend_request"
            ? "sent a friend request"
            : "liked your post";
    return {
      icon,
      message: `${actor} ${verb}`,
      time: formatRelativeTime(notification.created_at),
      isRead: notification.read,
      postId: notification.post_id,
    };
  });

  const quickActions = [
    { icon: FileText, label: "Write Post", path: "/create", color: "from-cosmic-terracotta to-cosmic-gold" },
    { icon: Camera, label: "Upload Photo", path: "/settings/profile", color: "from-cosmic-gold to-cosmic-terracotta" },
    { icon: Music, label: "Add Music", path: "/music", color: "from-cosmic-terracotta/70 to-cosmic-gold/70" },
    { icon: Users, label: "Invite Friends", path: "/invite", color: "from-cosmic-gold/70 to-cosmic-terracotta/70" },
  ];

  // ─── Gamification derived values ──────────────────────────────────────────────
  const myXp = leaderboard?.myEntry?.points ?? 0;
  const myLevel = myXp > 0 ? Math.floor(myXp / 500) + 1 : 0;
  const xpToNext = myXp > 0 ? 500 - (myXp % 500) : 0;
  const achievementCount = userAchievements.length;
  const totalAchievements = allAchievements.length;
  const achievementPct = totalAchievements > 0 ? Math.round((achievementCount / totalAchievements) * 100) : 0;
  const myRank = leaderboard?.myEntry?.rank ?? null;

  // ─── Welcome back detection ─────────────────────────────────────────────────
  const isReturning = unreadCount > 0 || (notificationRows.length > 0 && notificationRows.some((n) => !n.read));

  // ─── Getting started completeness ───────────────────────────────────────────
  const hasAvatar = !!profile?.avatar_url;
  const hasBio = !!profile?.bio && profile.bio.length > 0;
  const hasPosts = (profile?.posts_count ?? 0) > 0;
  const hasFollowers = (profile?.followers_count ?? 0) > 0;
  const setupItems = [
    { label: "Add a profile photo", done: hasAvatar },
    { label: "Write your bio", done: hasBio },
    { label: "Publish your first post", done: hasPosts },
    { label: "Get your first follower", done: hasFollowers },
  ];
  const setupDone = setupItems.filter((s) => s.done).length;
  const showGettingStarted = setupDone < setupItems.length;

  // ─── Daily featured content ─────────────────────────────────────────────────
  const featuredPost = (posts ?? []).reduce<Post | null>((best, post) => {
    if (!best) return post;
    return (post.likes_count ?? 0) > (best.likes_count ?? 0) ? post : best;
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

        {/* Glass Header */}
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

            {/* LEFT COLUMN - Navigation & Profile */}
            <aside className="hidden lg:block lg:col-span-3 space-y-4">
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
                      badge={item.badge}
                      onClick={() => {
                        goTo(item.path);
                      }}
                    />
                  ))}
                  <div className="pt-2 mt-2 border-t border-cosmic-gold/10">
                    <NavItem
                      icon={Settings}
                      label="Settings"
                      active={false}
                      onClick={() => goTo("/settings")}
                    />
                    <NavItem
                      icon={LogOut}
                      label="Sign Out"
                      active={false}
                      onClick={handleSignOut}
                    />
                  </div>
                </div>
              </GlassCard>

              {/* User Stats Card */}
              <GlassCard className="p-4" glow>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <Award size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Your Stats</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg glass-morphism">
                    <p className="font-orbitron text-xl font-bold text-cosmic-gold">{postsCount.toLocaleString()}</p>
                    <p className="text-cosmic-text/40 text-[8px] font-mono tracking-wider">POSTS</p>
                  </div>
                  <div className="p-2 rounded-lg glass-morphism">
                    <p className="font-orbitron text-xl font-bold text-cosmic-terracotta">{followersCount.toLocaleString()}</p>
                    <p className="text-cosmic-text/40 text-[8px] font-mono tracking-wider">FOLLOWERS</p>
                  </div>
                  <div className="p-2 rounded-lg glass-morphism">
                    <p className="font-orbitron text-xl font-bold text-cosmic-text/60">{followingCount.toLocaleString()}</p>
                    <p className="text-cosmic-text/40 text-[8px] font-mono tracking-wider">FOLLOWING</p>
                  </div>
                </div>
              </GlassCard>

              {/* Quick Actions */}
              <GlassCard className="p-4">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                  <PlusCircle size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Quick Actions</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => goTo(action.path)}
                      className="group relative overflow-hidden rounded-lg p-2 transition-all duration-300 hover:scale-[1.02]"
                      style={{
                        background: 'linear-gradient(135deg, rgba(232, 220, 196, 0.05) 0%, rgba(201, 122, 99, 0.05) 100%)',
                      }}
                    >
                      <div className="relative z-10 flex flex-col items-center gap-1">
                        <action.icon size={14} className="text-cosmic-gold" />
                        <span className="text-[9px] font-mono text-cosmic-text/60">{action.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* ── Daily Login Streak ── */}
              {loginStreak > 0 && (
                <GlassCard className="p-4" glow>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Flame size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Daily Streak</span>
                  </div>
                  <div className="text-center">
                    <p className="font-orbitron text-3xl font-bold gradient-text">{loginStreak}</p>
                    <p className="text-cosmic-text/40 text-[9px] font-mono tracking-wider mt-1">
                      {loginStreak === 1 ? "day in a row" : "days in a row"} 🔥
                    </p>
                  </div>
                </GlassCard>
              )}

              {/* ── XP & Level ── */}
              {myXp > 0 && (
                <GlassCard className="p-4" glow>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Medal size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Level {myLevel}</span>
                  </div>
                  <div className="text-center">
                    <p className="font-orbitron text-2xl font-bold gradient-text">{myXp.toLocaleString()} XP</p>
                    <div className="mt-2 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
                        style={{ width: `${Math.round(((myXp % 500) / 500) * 100)}%` }}
                      />
                    </div>
                    <p className="text-cosmic-text/35 text-[8px] font-mono mt-1">{xpToNext} XP to Level {myLevel + 1}</p>
                  </div>
                </GlassCard>
              )}

              {/* ── Achievement Progress ── */}
              {totalAchievements > 0 && (
                <GlassCard className="p-4">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Trophy size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Achievements</span>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-cosmic-text/60 text-[9px] font-mono">{achievementCount} / {totalAchievements} earned</span>
                    <span className="text-cosmic-gold text-[9px] font-mono">{achievementPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-3">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
                      style={{ width: `${achievementPct}%` }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    {userAchievements.slice(0, 3).map((a) => (
                      <div key={a.id} className="flex items-center gap-2 text-[9px]">
                        <span>{a.icon}</span>
                        <span className="text-cosmic-text/60 truncate">{a.name}</span>
                        <span className="ml-auto text-cosmic-gold font-mono">+{a.points}</span>
                      </div>
                    ))}
                  </div>
                  {totalAchievements > 3 && (
                    <button onClick={() => goTo("/achievements")} className="w-full mt-2 text-center text-cosmic-gold/60 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                      View all achievements →
                    </button>
                  )}
                </GlassCard>
              )}

              {/* ── Leaderboard Position ── */}
              {myRank !== null && myXp > 0 && (
                <GlassCard className="p-4">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <TrendingUp size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Your Rank</span>
                  </div>
                  <div className="text-center">
                    <p className="font-orbitron text-2xl font-bold gradient-text">#{myRank}</p>
                    <p className="text-cosmic-text/40 text-[8px] font-mono mt-1">on the leaderboard</p>
                  </div>
                  {leaderboard?.top && leaderboard.top.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {leaderboard.top.slice(0, 3).map((entry) => (
                        <div key={entry.user_id} className={`flex items-center gap-2 text-[9px] px-2 py-1 rounded-lg ${entry.user_id === profile?.user_id ? "bg-cosmic-gold/5 border border-cosmic-gold/10" : ""}`}>
                          <span className={`w-4 text-center font-mono ${entry.rank === 1 ? "text-yellow-400" : entry.rank === 2 ? "text-gray-300" : "text-amber-600"}`}>
                            {entry.rank}
                          </span>
                          <span className="text-cosmic-text/60 truncate flex-1">{entry.profiles?.display_name || entry.profiles?.username}</span>
                          <span className="text-cosmic-gold font-mono">{entry.points}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <button onClick={() => goTo("/leaderboards")} className="w-full mt-2 text-center text-cosmic-gold/60 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                    View full leaderboard →
                  </button>
                </GlassCard>
              )}

              {/* ── Getting Started (new users only) ── */}
              {showGettingStarted && (
                <GlassCard className="p-4">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Target size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Getting Started</span>
                  </div>
                  <div className="space-y-2">
                    {setupItems.map((item) => (
                      <div key={item.label} className="flex items-center gap-2 text-[9px]">
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${item.done ? "bg-cosmic-gold/20 text-cosmic-gold" : "border border-cosmic-gold/20 text-cosmic-text/30"}`}>
                          {item.done ? "✓" : "○"}
                        </span>
                        <span className={item.done ? "text-cosmic-text/40 line-through" : "text-cosmic-text/60"}>{item.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-center">
                    <span className="text-[8px] font-mono text-cosmic-text/35">{setupDone}/{setupItems.length} completed</span>
                  </div>
                </GlassCard>
              )}

              {/* ── Weekly Challenge ── */}
              {activityStats && activityStats.length > 0 && (
                <GlassCard className="p-4">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Target size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Weekly Goal</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: "Get 10 likes this week", stat: "Engagement", target: 10 },
                      { label: "Gain 3 new followers", stat: "New Followers", target: 3 },
                      { label: "Receive 5 comments", stat: "Comments", target: 5 },
                    ].map((challenge) => {
                      const current = parseInt(activityStats.find((s) => s.label === challenge.stat)?.value ?? "0") || 0;
                      const pct = Math.min(100, Math.round((current / challenge.target) * 100));
                      return (
                        <div key={challenge.label}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] text-cosmic-text/60">{challenge.label}</span>
                            <span className="text-[8px] font-mono text-cosmic-gold">{Math.min(current, challenge.target)}/{challenge.target}</span>
                          </div>
                          <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${pct >= 100 ? "bg-green-400" : "bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              )}

              {/* ── Welcome Back Card ── */}
              {isReturning && (
                <GlassCard className="p-4" glow>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">👋</span>
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Welcome Back</span>
                  </div>
                  <p className="text-cosmic-text/50 text-[9px] leading-relaxed">
                    You have {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "new activity"}. Check what's new.
                  </p>
                  <button onClick={() => goTo("/notifications")} className="w-full mt-2 text-center text-cosmic-gold text-[8px] font-mono hover:tracking-[0.15em] transition-all">
                    View notifications →
                  </button>
                </GlassCard>
              )}

              {/* Cassie Widget */}
              <GlassCard 
                className="p-4 cursor-pointer group overflow-hidden relative" 
                glow
                onClick={() => goTo("/cassie")}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-cosmic-terracotta/5 to-cosmic-gold/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow">
                        <Sparkles size={12} className="text-cosmic-space" />
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border border-cosmic-space" />
                    </div>
                    <div>
                      <p className="font-orbitron text-xs font-bold text-cosmic-text">Cassie AI</p>
                      <p className="text-cosmic-text/30 text-[8px] font-mono">Always online</p>
                    </div>
                    <span className="ml-auto font-mono text-[7px] px-2 py-0.5 rounded-full bg-cosmic-gold/20 text-cosmic-gold tracking-wider animate-pulse">
                      ACTIVE
                    </span>
                  </div>
                  <p className="text-cosmic-text/50 text-[9px] italic leading-relaxed">
                    "Your AI correspondent awaits your enquiries, {profile?.username?.split('_')[0]}."
                  </p>
                  <div className="mt-2 flex gap-1">
                    <div className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                    <div className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" style={{ animationDelay: '0.2s' }} />
                    <div className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              </GlassCard>
            </aside>

            {/* CENTER COLUMN - Feed */}
            <main className="lg:col-span-6 space-y-4">
              {/* Welcome Banner */}
              <GlassCard className="p-4 relative overflow-hidden" glow>
                <div className="absolute top-0 right-0 w-32 h-32 bg-cosmic-gold/5 rounded-full blur-2xl" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">👋</span>
                    <h2 className="font-orbitron text-sm font-bold text-cosmic-text">{greeting}, {profile?.display_name || profile?.username}!</h2>
                  </div>
                  <p className="text-cosmic-text/50 text-xs">
                    Your community is active. {(posts ?? []).filter((post) => new Date(post.created_at).toDateString() === new Date().toDateString()).length} new dispatches today.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <GlassButton variant="gradient" onClick={() => goTo("/create")} className="text-xs py-1.5">
                      <FileText size={12} />
                      Write Dispatch
                    </GlassButton>
                    <GlassButton variant="secondary" onClick={() => goTo("/explore")} className="text-xs py-1.5">
                      <Compass size={12} />
                      Explore
                    </GlassButton>
                  </div>
                </div>
              </GlassCard>

              {/* Feed Posts */}
              <GlassCard className="p-6" glow>
                <div className="flex items-center justify-between border-b border-cosmic-gold/20 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Zap size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Today's Dispatches</span>
                  </div>
                  <button
                    onClick={() => {
                      qc.invalidateQueries({ queryKey: ["posts", "feed"] });
                      refetch();
                    }}
                    className="text-cosmic-text/40 hover:text-cosmic-gold transition-colors group"
                    aria-label="Refresh dispatches"
                  >
                    <RefreshCw size={12} className={`group-hover:rotate-180 transition-transform duration-500 ${isFetching ? "animate-spin" : ""}`} />
                  </button>
                </div>

                {isError ? (
                  <div className="text-center py-12">
                    <p className="text-cosmic-terracotta text-xs mb-3">{error instanceof Error ? error.message : "Unable to load dispatches."}</p>
                    <GlassButton variant="secondary" onClick={() => refetch()}>
                      Try again
                    </GlassButton>
                  </div>
                ) : !posts ? (
                  <div className="text-center py-12">
                    <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-cosmic-text/40 text-xs italic">Loading dispatches...</p>
                  </div>
                ) : posts.length === 0 ? (
                  <div className="text-center py-12">
                    <Sparkles size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
                    <p className="font-orbitron text-sm italic text-cosmic-text/40">No dispatches yet</p>
                    <GlassButton variant="gradient" className="mt-4" onClick={() => goTo("/create")}>
                      Write your first post →
                    </GlassButton>
                  </div>
                ) : (
                  <>
                    {posts.slice(0, 5).map((post, i) => (
                      <MiniPost key={post.id} post={post} index={i} onAuthorClick={onAuthorClick} />
                    ))}
                    {posts.length > 5 && (
                      <div className="text-center mt-4">
                        <button 
                          onClick={() => goTo("/home")}
                          className="text-[10px] font-mono text-cosmic-gold/70 hover:text-cosmic-gold transition-colors inline-flex items-center gap-1 group"
                        >
                          Read more dispatches 
                          <ChevronRight size={10} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Compose CTA */}
                <div className="mt-6 pt-4 border-t border-cosmic-gold/20">
                  <div 
                    onClick={() => goTo("/create")}
                    className="cursor-pointer p-4 rounded-xl glass-morphism text-center transition-all duration-300 hover:scale-[1.02] group"
                  >
                    <p className="font-orbitron text-xs italic text-cosmic-text/50 group-hover:text-cosmic-text/70 transition-colors">
                      "What news do you carry today, Correspondent?"
                    </p>
                    <p className="font-mono text-[9px] tracking-wider text-cosmic-gold mt-2 group-hover:tracking-[0.2em] transition-all">
                      Click to compose →
                    </p>
                  </div>
                </div>
              </GlassCard>
            </main>

            {/* RIGHT COLUMN - Activity & Notifications (desktop) */}
            <aside className="hidden lg:block lg:col-span-3 space-y-4">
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

              {/* Notifications */}
              <GlassCard className="p-4">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Bell size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Notifications</span>
                  </div>
                  <button onClick={markAllRead} className="text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                    Mark all read
                  </button>
                </div>
                <div className="space-y-1 max-h-80 overflow-y-auto custom-scroll">
                  {notifications.length === 0 && (
                    <p className="text-cosmic-text/35 text-xs italic py-3">No notifications yet.</p>
                  )}
                  {notifications.map((notif, idx) => (
                    <NotificationItem key={idx} {...notif} onClick={() => notif.postId ? navigate("/home") : navigate("/notifications")} />
                  ))}
                </div>
                <button onClick={() => navigate("/notifications")} className="w-full mt-3 text-center text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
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
                <div className="mt-2 flex items-center justify-center gap-1">
                  <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
                  <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
                  <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
                </div>
              </GlassCard>

              {/* ── Daily Featured Content ── */}
              {featuredPost && (
                <GlassCard className="p-4 cursor-pointer group" glow onClick={() => goTo("/home")}>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                    <Star size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Top Post Today</span>
                  </div>
                  <p className="text-cosmic-text/70 text-[9px] leading-relaxed group-hover:text-cosmic-text transition-colors">
                    {featuredPost.content.slice(0, 120)}{featuredPost.content.length > 120 ? "…" : ""}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-[8px] text-cosmic-text/35">
                    {featuredPost.profiles?.avatar_url && (
                      <img src={featuredPost.profiles.avatar_url} alt="" loading="lazy" className="h-4 w-4 rounded-full object-cover" />
                    )}
                    <span>{featuredPost.profiles?.display_name || featuredPost.profiles?.username}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Heart size={8} /> {featuredPost.likes_count}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><MessageSquare size={8} /> {featuredPost.comments_count}</span>
                  </div>
                </GlassCard>
              )}
            </aside>
          </div>
        </div>

        {/* RIGHT COLUMN - Activity & Notifications (mobile) */}
        <div className="lg:hidden space-y-4">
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

          {/* Notifications */}
          <GlassCard className="p-4">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
              <div className="flex items-center gap-2">
                <Bell size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Notifications</span>
              </div>
              <button onClick={markAllRead} className="text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
                Mark all read
              </button>
            </div>
            <div className="space-y-1 max-h-80 overflow-y-auto custom-scroll">
              {notifications.length === 0 && (
                <p className="text-cosmic-text/35 text-xs italic py-3">No notifications yet.</p>
              )}
              {notifications.map((notif, idx) => (
                <NotificationItem key={idx} {...notif} onClick={() => notif.postId ? navigate("/home") : navigate("/notifications")} />
              ))}
            </div>
            <button onClick={() => navigate("/notifications")} className="w-full mt-3 text-center text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors">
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
            <div className="mt-2 flex items-center justify-center gap-1">
              <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
              <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
              <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
            </div>
          </GlassCard>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-cosmic-gold/15 bg-[#0B0C10]/90 backdrop-blur-xl">
            <div className="flex items-center justify-around py-2">
              {[
                { icon: Home, label: "Home", path: "/home" },
                { icon: Compass, label: "Explore", path: "/explore" },
                { icon: PlusCircle, label: "Create", path: "/create", accent: true },
                { icon: MessageCircle, label: "Messages", path: "/messages" },
                { icon: Bell, label: "Alerts", path: "/notifications", badge: unreadCount },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => goTo(item.path)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-xl transition-colors ${
                    location.pathname === item.path
                      ? "text-cosmic-gold"
                      : "text-cosmic-text/40 active:text-cosmic-gold"
                  }`}
                >
                  {item.accent ? (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                      <item.icon size={20} className="text-[#0B0C10]" />
                    </div>
                  ) : (
                    <item.icon size={20} />
                  )}
                  <span className="text-[9px] font-mono tracking-wider">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="absolute top-1 right-2 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-cosmic-terracotta text-[8px] font-mono text-white px-1">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Back to Top (mobile) */}
        {showBackToTop && (
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="lg:hidden fixed bottom-28 right-4 z-50 w-11 h-11 rounded-full border border-cosmic-gold/20 bg-[#0B0C10]/80 backdrop-blur-xl flex items-center justify-center text-cosmic-gold shadow-lg active:scale-90 transition-transform"
            aria-label="Back to top"
          >
            <ChevronUp size={20} />
          </button>
        )}

        {/* Glass Footer */}
        <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-4 sm:px-6 mt-8 pb-24 lg:pb-5 safe-area-pb">
          <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                The House of Ravana · Personal Edition · Privacy-First
                <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[8px] text-cosmic-text/30">{today}</span>
              <span className="font-mono text-[8px] text-cosmic-text/20">✦</span>
              <span className="font-mono text-[8px] text-cosmic-text/30">v2.0.0</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionWrapper>
  );
}

