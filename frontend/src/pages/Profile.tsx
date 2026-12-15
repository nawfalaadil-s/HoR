/**
 * Profile Page
 * @route /profile
 * Displays the current member's profile, stats, badges, and published creations.
 */

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useUserCreations } from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { PUBLIC_PROFILE_COLUMNS } from "@/utils/profileSelect";
import { 
  Edit3, Heart, MessageCircle, Share2, 
  Calendar, Users, UserPlus, UserCheck, MoreHorizontal,
  Sparkles, Mail, ChevronRight, Settings, Trophy,
  Verified, Hammer, Shield, Star, Zap, Globe
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { AnimatedGIF } from "@/components/AnimatedGIF";
import type { Profile as ProfileType } from "@/types";

const profileMedia = {
  cover:
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1800&q=85",
  community:
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=85",
  leadership:
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85",
  innovationGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
};

// ─── Online Status Indicator Component ───────────────────────────────────────
function OnlineStatus({ userId }: { userId: string }) {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const channel = supabase.channel('online-users');
    
    const handlePresenceSync = () => {
      const state = channel.presenceState();
      setOnline(!!state[userId]);
    };

    if (channel.state !== 'joined' && channel.state !== 'joining') {
      channel.on('presence', { event: 'sync' }, handlePresenceSync);
      channel.subscribe();
    } else {
      handlePresenceSync();
    }

    return () => {
      channel.bindings.presence = (channel.bindings.presence || []).filter(
        (binding) => binding.callback !== handlePresenceSync
      );
    };
  }, [userId]);

  return (
    <div className="flex items-center gap-1.5">
      <div className={`relative ${online ? '' : ''}`}>
        <div className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-green-500' : 'bg-gray-500'}`} />
        {online && (
          <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-green-500  opacity-75" />
        )}
      </div>
      <span className="text-[11px] font-sans tabular-nums text-muted-foreground">
        {online ? 'Online' : 'Offline'}
      </span>
    </div>
  );
}

// ─── Creation Card Component ─────────────────────────────────────────────────
function ProfileCreationCard({ creation, onLike, isLiked }: { 
  creation: { created_at: string; content: string; likes_count?: number; comments_count?: number }; 
  onLike: () => void; 
  isLiked: boolean;
}) {
  return (
    <GlassCard 
      className="p-4 transition-all duration-300 group"
      hover
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-[11px] font-sans tabular-nums">
            {formatRelativeTime(creation.created_at)}
          </span>
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal size={14} className="text-muted-foreground hover:text-cosmic-gold" />
        </button>
      </div>
      
      <p className="text-cosmic-text/80 text-sm leading-relaxed mb-3 transition-all duration-300 group-hover:text-cosmic-text">
        {creation.content}
      </p>
      
      <div className="flex items-center gap-4 text-muted-foreground">
        <button 
          onClick={onLike}
          className={`flex items-center gap-1.5 text-xs transition-all duration-300  ${isLiked ? 'text-cosmic-terracotta' : 'hover:text-cosmic-terracotta'}`}
        >
          <Heart size={14} className={isLiked ? 'fill-current' : ''} />
          <span>{(creation.likes_count || 0) + (isLiked ? 1 : 0)}</span>
        </button>
        <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all duration-300 ">
          <MessageCircle size={14} />
          <span>{creation.comments_count || 0}</span>
        </button>
        <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all duration-300 ">
          <Share2 size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Stat Card Component ─────────────────────────────────────────────────────
function StatCard({ label, value, onClick, icon: Icon }: { label: string; value: number; onClick?: () => void; icon?: React.ComponentType<any> }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className={`flex-1 p-3 rounded-xl glass-morphism text-center transition-all duration-300 ${onClick ? 'cursor-pointer' : ''}`}
      style={{ borderColor: isHovered ? 'rgba(232, 220, 196, 0.3)' : 'rgba(232, 220, 196, 0.08)' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      {Icon && <Icon size={14} className="text-cosmic-gold mx-auto mb-1 opacity-60" />}
      <p className="font-orbitron text-xl font-bold text-cosmic-text">{value?.toLocaleString() || 0}</p>
      <p className="text-muted-foreground text-[11px] font-sans tabular-nums ">{label}</p>
    </div>
  );
}

// ─── Badge Component ─────────────────────────────────────────────────────────
function Badge({ icon: Icon, label, color, glow }: { icon: React.ComponentType<any>; label: string; color: string; glow?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${color} ${glow ? '' : ''}`}>
      <Icon size={10} />
      <span className="text-[11px] font-sans tabular-nums ">{label}</span>
    </div>
  );
}

export default function Profile() {
  const { profile: currentProfile } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoadingFollow, setIsLoadingFollow] = useState(false);
  const [profileUser, setProfileUser] = useState<ProfileType | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [likedCreations, setLikedCreations] = useState<Set<string>>(new Set());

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
          setProfileUser(own && currentProfile ? { ...data, ...currentProfile } as ProfileType : (data as ProfileType));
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

  const { data: creations, isLoading: creationsLoading, refetch } = useUserCreations(targetUserId);
  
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

  const handleLike = async (creationId: string) => {
    if (!currentProfile?.user_id || likedCreations.has(creationId)) return;
    
    setLikedCreations(prev => new Set(prev).add(creationId));
    try {
      const { error } = await supabase
        .from("likes")
        .insert({ post_id: creationId, user_id: currentProfile.user_id });
      if (error) throw error;
      refetch();
    } catch (error) {
      setLikedCreations(prev => {
        const next = new Set(prev);
        next.delete(creationId);
        return next;
      });
      console.error('Error liking creation:', error);
    }
  };

  // Show spinner while profile is loading
  if (profileLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (profileError || !profileUser) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center px-6">
        <GlassCard className="p-8 text-center max-w-md">
          <Sparkles className="mx-auto mb-3 text-cosmic-gold" />
          <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Profile Unavailable</h2>
          <p className="text-sm text-muted-foreground mb-5">
            This profile could not be loaded or does not exist.
          </p>
          <GlassButton variant="secondary" onClick={() => navigate("/home")}>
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

      {/* Glass Header */}
      <header className="relative z-20 mx-6 mt-6">
        <GlassCard className="px-6 py-3">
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
                  Profile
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
                <Settings size={14} />
                Edit Profile
              </GlassButton>
            )}
          </div>
        </GlassCard>
      </header>

      {/* Profile Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        
        {/* Cover/Banner Area */}
        <GlassCard className="p-0 overflow-hidden mb-6" glow>
          <div className="h-44 bg-cosmic-terracotta/20 relative overflow-hidden">
            <img src={profileMedia.cover} alt="Earth horizon from space" className="absolute inset-0 h-full w-full object-cover hdr-enhanced" />
            <div className="absolute inset-0 bg-cosmic-space/80" />
            <div className="absolute inset-0 bg-cosmic-space/85" />
            <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-border bg-card  px-3 py-1.5 text-[11px] font-sans tabular-nums   text-cosmic-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold " />
              Reputation Signal
            </div>
          </div>
          
          {/* Avatar - overlapping the cover */}
          <div className="relative px-4 sm:px-6 pb-5 sm:pb-6">
            <div className="flex flex-col md:flex-row gap-4 sm:gap-6 -mt-10 sm:-mt-12">
              <div className="relative w-fit">
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-cosmic-space bg-cosmic-terracotta/30">
                  {profileUser.avatar_url ? (
                    <img src={profileUser.avatar_url} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="font-orbitron text-4xl font-bold text-cosmic-gold">
                        {profileUser.username?.[0]?.toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                {/* Online Status Indicator */}
                <div className="absolute -bottom-1 -right-1">
                  <OnlineStatus userId={profileUser.user_id} />
                </div>
              </div>
              
              <div className="flex-1">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <h1 className="font-orbitron text-2xl md:text-3xl font-bold text-cosmic-text">
                        {profileUser.display_name || profileUser.username}
                      </h1>
                      
                      {/* EDITOR BADGE */}
                      {profileUser.is_admin && (
                        <Badge icon={Shield} label="EDITOR" color="bg-cosmic-terracotta/20 text-cosmic-terracotta" />
                      )}
                      
                      {/* VERIFIED BADGE */}
                      {(profileUser as any).is_verified && (
                        <Badge 
                          icon={Verified} 
                          label="VERIFIED" 
                          color="bg-cosmic-gold/20 text-cosmic-gold border border-border"
                          glow={true}
                        />
                      )}
                    </div>
                    <p className="text-muted-foreground text-sm font-sans tabular-nums">@{profileUser.username}</p>
                    {profileUser.bio && (
                      <p className="text-cosmic-text/70 text-sm mt-2 max-w-md leading-relaxed">
                        {profileUser.bio}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-muted-foreground text-[11px] font-sans tabular-nums flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar size={10} /> Joined {new Date(profileUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  
                  {!isOwnProfile && (
                    <GlassButton 
                      variant={isFollowing ? "secondary" : "gradient"}
                      onClick={handleFollow}
                      disabled={isLoadingFollow}
                    >
                      {isFollowing ? <UserCheck size={14} /> : <UserPlus size={14} />}
                      {isFollowing ? "Following" : "Follow"}
                    </GlassButton>
                  )}
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Journey Stats Row - Live profile counts */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 sm:gap-3 mb-6">
          <div onClick={() => navigate(`/followers/${profileUser.user_id}`)} className="cursor-pointer">
            <StatCard 
              label="FOLLOWERS" 
              value={profileUser.followers_count || 0} 
              icon={Users}
            />
          </div>
          <div>
            <StatCard 
              label="CREATIONS" 
              value={profileUser.posts_count || 0} 
              icon={Hammer}
            />
          </div>
          <div onClick={() => navigate(`/following/${profileUser.user_id}`)} className="cursor-pointer">
            <StatCard 
              label="FOLLOWING" 
              value={profileUser.following_count || 0} 
              icon={Heart}
            />
          </div>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-4 mb-6">
          <GlassCard className="p-0 overflow-hidden" cinematic glow>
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
                  {[
                    { label: "Reputation", value: `${((profileUser.followers_count || 0) * 7 + (profileUser.posts_count || 0) * 18).toLocaleString()} pts`, icon: Star },
                    { label: "Creator Streak", value: "Active", icon: Zap },
                    { label: "Trust Layer", value: profileUser.is_verified ? "Verified" : "Building", icon: Shield },
                    { label: "Network Rank", value: "Rising", icon: Users },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="rounded-2xl border border-border bg-card p-3 transition-all  hover:border-border">
                      <Icon size={15} className="text-cosmic-gold mb-2" />
                      <p className="font-orbitron text-sm text-cosmic-text">{value}</p>
                      <p className="text-[11px] font-sans tabular-nums   text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5" glow>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-11 w-11 rounded-2xl border border-border bg-cosmic-gold/10 flex items-center justify-center">
                <Sparkles size={20} className="text-cosmic-gold" />
              </div>
              <div>
                <p className="font-orbitron text-base text-cosmic-text">Ravana AI Guide</p>
                <p className="text-xs text-muted-foreground">Personalized momentum and recommendations</p>
              </div>
            </div>
            <AnimatedGIF src={profileMedia.innovationGif} alt="Technology interface animation" className="h-28 mb-4 border border-border" cinematic />
            <div className="space-y-3">
              {["Post a leadership prompt for your followers.", "Join Creator Innovation Lab this week.", "Highlight security and trust topics for stronger authority."].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                  <ChevronRight size={14} className="text-cosmic-gold shrink-0" />
                  <span className="text-xs text-cosmic-text/65">{item}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Creations Section */}
        <GlassCard className="p-6" glow>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles size={12} className="text-cosmic-gold" />
 <span className="font-orbitron text-xs text-cosmic-gold ">
                {isOwnProfile ? "Your Creations" : `@${profileUser.username}'s Creations`}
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
              {creations.map((creation) => (
                <ProfileCreationCard 
                  key={creation.id} 
                  creation={creation} 
                  onLike={() => handleLike(creation.id)}
                  isLiked={likedCreations.has(creation.id)}
                />
              ))}
            </div>
          )}
        </GlassCard>

        {/* Contact / Connect Section (only for own profile) */}
        {isOwnProfile && (
          <div className="mt-4">
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                <Mail size={12} className="text-cosmic-gold" />
                <span className="font-sans text-[11px]  text-cosmic-gold ">Connect</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <GlassButton variant="secondary" onClick={() => navigate("/settings/profile")}>
                  <Edit3 size={12} />
                  Edit Profile
                </GlassButton>
                <GlassButton variant="secondary" onClick={() => navigate("/security")}>
                  <Shield size={12} />
                  Privacy & Security
                </GlassButton>
                <GlassButton variant="secondary" onClick={() => navigate("/theme")}>
                  <Globe size={12} />
                  Theme Settings
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        )}
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-border py-5 px-6 mt-8">
        <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
            Profile · Creations · Connections
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
          </span>
          <span className="font-sans tabular-nums text-[11px] text-muted-foreground">
            {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
      </footer>
    </div>
  );
}
