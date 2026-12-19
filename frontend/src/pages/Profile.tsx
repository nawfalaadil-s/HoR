/**
 * Profile Page
 * @route /profile, /profile/:userId
 * Displays the current member's profile, stats, badges, and published creations.
 *
 * Premium implementation with purposeful transitions, distinctive visual hierarchy,
 * and robust state handling. Supabase-integrated queries marked where configuration
 * is required for full backend integration.
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import {
  useDashboardActivityStats,
  useUserCreations,
  useLike,
  useNotifications,
  useReduceMotion,
} from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import type { Post } from "@/types";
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

// ─── Reduce-motion hook ─────────────────────────────────────────────────────
const reduceMotion = useReduceMotion();

// ─── Animated counter ─────────────────────────────────────────────────────────
// ─── Stat Pill ─────────────────────────────────────────────────────────────────
// ─── Trending Topic ────────────────────────────────────────────────────────────
function TrendingTopic({ topic, posts, trend, onClick }: { topic: string; posts: string; trend: string; onClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left flex items-center justify-between p-2 rounded-lg transition-all ${durationClass} cursor-pointer`}
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2">
        <TrendingUp size={12} className={`transition-all ${durationClass} ${isHovered ? 'text-cosmic-gold rotate-12' : 'text-muted-foreground'}`} />
        <div>
          <p className="font-orbitron text-xs font-semibold text-cosmic-text">#{topic}</p>
          <p className="text-muted-foreground text-[11px]">{posts} creations</p>
        </div>
      </div>
      <span className={`text-[11px] font-sans tabular-nums transition-all ${durationClass} ${isHovered ? 'text-cosmic-gold' : 'text-muted-foreground'}`}>
          {trend}
        </span>
    </button>
  );
}

// ─── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard({ icon: Icon, label, value, change, color, onClick }: { icon: LucideIcon; label: string; value: string; change: string; color: string; onClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-3 rounded-xl transition-all ${durationClass} cursor-pointer ${reduceMotion ? '' : 'glass-morphism'}`}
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
  const [isHovered, setIsHovered] = useState(false);
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-xl transition-all ${durationClass} cursor-pointer ${!isRead ? 'bg-cosmic-gold/5' : ''}`}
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
      className="pb-4 mb-4 border-b border-border transition-all duration-0"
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
  const [isHovered, setIsHovered] = useState(false);
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${durationClass}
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

// ─── Profile Follow Button ─────────────────────────────────────────────────────
function ProfileFollowButton({ isFollowing, isLoading, onToggle, targetUserId, currentUserId }: { isFollowing: boolean; isLoading: boolean; onToggle: () => void; targetUserId: string; currentUserId: string }) {
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  return (
    <GlassButton
      variant={isFollowing ? "secondary" : "gradient"}
      onClick={isFollowing || isLoading ? undefined : onToggle}
      disabled={isFollowing || isLoading}
      className={`w-full flex items-center justify-between gap-2 rounded-xl transition-all ${durationClass} text-sm`}
      aria-label={isFollowing ? "Unfollow" : "Follow"}
    >
      <div className="flex items-center gap-2">
        {isFollowing ? (
          <UserCheck size={14} className="text-cosmic-terracotta" />
          <span>Following</span>
        ) : (
          <UserPlus size={14} /> <span>Follow</span>
        )}
      </div>
      {isLoading && (
        <span className="text-[11px] font-sans tabular-nums text-cosmic-gold/60 animate-spin">Following...</span>
      )}
    </GlassButton>
  );
}

// ─── MAIN ──────────────────────────────────────────────────────────────────────
export default function Profile() {
  const { profile: currentProfile } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const reduceMotion = useReduceMotion();

  // Feed state
  const { data: creations, isLoading: creationsLoading, refetch } = useUserCreations(userId || currentProfile?.user_id);
  const { data: activityStats } = useDashboardActivityStats(currentProfile?.user_id);
  const { data: trendingTopics = [] } = useTrendingTopics();
  const { data: notificationRows = [], unreadCount, markAllRead } = useNotifications();

  // Profile state
  const [profileUser, setProfileUser] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoadingFollow, setIsLoadingFollow] = useState(false);

  const targetUserId = userId || currentProfile?.user_id;

  // Fetch profile data
  useEffect(() => {
    const fetchProfile = async () => {
      if (!targetUserId) {
        setProfileLoading(false);
        return;
      }
      setProfileLoading(true);
      setProfileError(false);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select(PUBLIC_PROFILE_COLUMNS)
          .eq("user_id", targetUserId)
          .single();

        if (!error && data) {
          const own = targetUserId === currentProfile?.user_id;
          setProfileUser(own && currentProfile ? { ...data, ...currentProfile } as any : data as any);
          setIsOwnProfile(own);
        } else {
          setProfileUser(null);
          setProfileError(true);
        }
      } catch {
        setProfileUser(null);
        setProfileError(true);
      } finally {
        setProfileLoading(false);
      }
    };

    fetchProfile();
  }, [targetUserId, currentProfile]);

  // Check follow status
  useEffect(() => {
    const checkFollowStatus = async () => {
      if (!currentProfile?.user_id || !targetUserId || isOwnProfile) return;
      
      const { data, error } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", currentProfile.user_id)
        .eq("following_id", targetUserId)
        .maybeSingle();
      
      if (!error && data) {
        setIsFollowing(true);
      }
    };
    
    checkFollowStatus();
  }, [currentProfile?.user_id, targetUserId, isOwnProfile]);

  // Follow/unfollow handler
  const handleFollow = async () => {
    if (!currentProfile?.user_id || !targetUserId) return;
    setIsLoadingFollow(true);
    
    if (isFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", currentProfile.user_id)
        .eq("following_id", targetUserId);
      
      if (!error) {
        setIsFollowing(false);
      }
    } else {
      const { error } = await supabase
        .from("follows")
        .insert({ follower_id: currentProfile.user_id, following_id: targetUserId });
      
      if (!error) {
        setIsFollowing(true);
      }
    }
    
    setIsLoadingFollow(false);
    refetch();
  };

  // ─── Render profile header ──────────────────────────────────────────────────
  const renderProfileHeader = () => {
    if (!profileUser) return null;

    return (
      <header className="relative z-20 mx-6 mt-6">
        <GlassCard className="px-6 py-3" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                <div className="relative w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  {isOwnProfile ? "Your Space" : `${profileUser.username}`}
                </span>
                <p className="text-[11px] text-muted-foreground font-sans tabular-nums  flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                  {isOwnProfile ? "Your Space" : `@${profileUser.username}`}
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                </p>
              </div>
            </div>
            {isOwnProfile && (
              <GlassButton variant="secondary" onClick={() => navigate("/settings/profile")}>
                <Settings size={14} /> Edit Profile
              </GlassButton>
            )}
          </div>
        </GlassCard>
      </header>
    );
  };

  // ─── Render journey stats ───────────────────────────────────────────────────
  const renderJourneyStats = () => {
    if (!profileUser || !activityStats) return null;

    return (
      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 sm:gap-3 mb-6">
        <div onClick={() => navigate(`/followers/${profileUser.user_id}`)} className="cursor-pointer">
          <ActivityCard
            label="FOLLOWERS"
            value={profileUser.followers_count?.toLocaleString() || "0"}
            icon={Users}
            onClick={() => navigate(`/followers/${profileUser.user_id}`)}
          />
        </div>
        <div>
          <ActivityCard
            label="CREATIONS"
            value={profileUser.posts_count?.toLocaleString() || "0"}
            icon={Hammer}
          />
        </div>
        <div onClick={() => navigate(`/following/${profileUser.user_id}`)} className="cursor-pointer">
          <ActivityCard
            label="FOLLOWING"
            value={profileUser.following_count?.toLocaleString() || "0"}
            icon={Heart}
          />
        </div>
      </div>
    );
  };

  // ─── Render profile cards row ──────────────────────────────────────────────
  const renderProfileCards = () => {
    if (!profileUser) return null;

    return (
      <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-4 mb-6">
        <GlassCard className="p-0 overflow-hidden" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} cinematic glow>
          <div className="grid md:grid-cols-[0.9fr_1.1fr]">
            <div className="relative min-h-56">
              <img src={profileMedia.community} alt="Community collaboration" className="absolute inset-0 h-full w-full object-cover hdr-enhanced" />
              <div className="absolute inset-0 bg-cosmic-space/60" />
              <div className="absolute bottom-4 left-4 right-4">
                <p className="font-sans tabular-nums text-[11px]   text-cosmic-gold">Community Highlights</p>
                <p className="font-orbitron text-lg text-cosmic-text mt-1">Trusted presence in high-signal circles</p>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Trophy size={16} className="text-cosmic-gold" />
                <span className="font-orbitron text-sm text-cosmic-gold ">Achievement Vault</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {[{ label: "XP Earned", value: `${(profileUser.xp || 0).toLocaleString()} XP`, icon: Star }, { label: "Level", value: `Level ${profileUser.level || 1}`, icon: Zap }, { label: "Trust Layer", value: profileUser.is_verified ? "Verified" : "Standard", icon: Shield }, { label: "Login Streak", value: `${profileUser.login_streak || 0} days`, icon: Users }].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="rounded-2xl border border-border bg-card p-3 transition-all hover:border-border">
                    <Icon size={15} className="text-cosmic-gold mb-2" />
                    <p className="font-orbitron text-sm text-cosmic-text">{value}</p>
                    <p className="text-[11px] font-sans tabular-nums text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} glow>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-11 w-11 rounded-2xl border border-border bg-cosmic-gold/10 flex items-center justify-center">
              <Sparkles size={20} className="text-cosmic-gold" />
            </div>
            <div>
              <p className="font-orbitron text-base text-cosmic-text">Legacy & Sanctuary Actions</p>
              <p className="text-xs text-muted-foreground">Jump directly to your progression and tools</p>
            </div>
          </div>
          <div className="space-y-3">
            {[{ label: "Open Personal Legacy & Progression", to: "/journey" }, { label: "Customize Anonymous Avatar & Handle", to: "/settings/profile" }, { label: "Open Appearance & Widget Studio", to: "/theme" }].map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 hover:border-cosmic-gold/40 transition-colors text-left"
              >
                <span className="text-xs text-cosmic-text/80">{item.label}</span>
                <ChevronRight size={14} className="text-cosmic-gold shrink-0" />
              </button>
            ))}
          </div>
        </GlassCard>
        </GlassCard>
      </div>
    );
  };

  // ─── Render creations section ────────────────────────────────────────────────
  const renderCreationsSection = () => {
    if (!profileUser) return null;

    return (
      <GlassCard className="p-6" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }} glow>
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <Sparkles size={12} className="text-cosmic-gold" />
            <span className="font-orbitron text-xs text-cosmic-gold">
              {isOwnProfile ? "Your Creations" : `${profileUser.username}'s Creations`}
            </span>
          </div>
          <span className="text-muted-foreground text-[11px] font-sans tabular-nums">
            {creations?.length || 0} creations
          </span>
        </div>
        {creationsLoading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-muted-foreground text-xs italic">Loading creations...</p>
          </div>
        ) : !creations || creations.length === 0 ? (
          <div className="text-center py-12">
            <Sparkles size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
            <p className="font-orbitron text-sm italic text-muted-foreground">
              {isOwnProfile ? "You haven't created anything yet" : `@${profileUser.username} hasn't created anything yet`}
            </p>
            {isOwnProfile && (
              <GlassButton variant="gradient" className="mt-4" onClick={() => navigate("/create")}>
                Create Your First Idea →
              </GlassButton>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {creations?.map((creation, idx) => (
              <MiniCreation key={creation.id} creation={creation} index={idx} onAuthorClick={(userId) => navigate(`/profile/${userId}`)} />
            ))}
          </div>
        )}
      </GlassCard>
    );
  };

  // ─── Render profile empty state ──────────────────────────────────────────────
  const renderEmptyState = () => {
    if (profileLoading) {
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

    if (profileError || !profileUser) {
      return (
        <div className="min-h-screen cosmic-bg flex items-center justify-center px-6">
          <GlassCard className="p-8 text-center max-w-md" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
            <Sparkles className="mx-auto mb-3 text-cosmic-gold" />
            <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Profile Unavailable</h2>
            <p className="text-sm text-muted-foreground mb-5">
              This profile could not be loaded or does not exist.
            </p>
            <GlassButton variant="secondary" onClick={() => navigate("/home")} style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
              Back to Sanctuary
            </GlassButton>
          </GlassCard>
        </div>
      );
    }

    return null;
  };

  // ─── Render contact/connect section (own profile only) ───────────────────────
  const renderContactSection = () => {
    if (!isOwnProfile || !profileUser) return null;

    return (
      <div className="mt-4">
        <GlassCard className="p-4" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
            <Mail size={12} className="text-cosmic-gold" />
            <span className="font-sans text-[11px]  text-cosmic-gold ">Connect</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <GlassButton variant="secondary" onClick={() => navigate("/settings/profile")}>
              <Edit3 size={12} /> Edit Profile
            </GlassButton>
            <GlassButton variant="secondary" onClick={() => navigate("/security")}>
              <Shield size={12} /> Privacy & Security
            </GlassButton>
            <GlassButton variant="secondary" onClick={() => navigate("/theme")}>
              <Globe size={12} /> Theme Settings
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    );
  };

  // ─── Render footer ───────────────────────────────────────────────────────────
  const renderFooter = () => (
    <footer className="relative z-10 border-t border-border py-5 px-6 mt-8" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
      <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
        <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-cosmic-gold " /> Profile · Creations · Connections <span className="w-1 h-1 rounded-full bg-cosmic-gold " /></span>
        <span className="font-sans tabular-nums text-[11px] text-muted-foreground">
          {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>
    </footer>
  );

  // ─── Render page ────────────────────────────────────────────────────────────
  if (profileLoading) {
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

  if (profileError || !profileUser) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center px-6" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
        <GlassCard className="p-8 text-center max-w-md" style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
          <Sparkles className="mx-auto mb-3 text-cosmic-gold" />
          <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Profile Unavailable</h2>
          <p className="text-sm text-muted-foreground mb-5">
            This profile could not be loaded or does not exist.
          </p>
          <GlassButton variant="secondary" onClick={() => navigate("/home")} style={{ borderColor: 'rgba(232, 220, 196, 0.1)' }}>
            Back to Sanctuary
          </GlassButton>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Profile Header */}
      {renderProfileHeader()}

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {/* Journey Stats */}
        {renderJourneyStats()}

        {/* Profile Cards */}
        {renderProfileCards()}

        {/* Creations Section */}
        {renderCreationsSection()}

        {/* Contact / Connect Section (own profile only) */}
        {renderContactSection()}
      </div>

      {/* Glass Footer */}
      {renderFooter()}
    </div>
  );
}