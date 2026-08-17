import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserCreations } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { 
  Edit3, Heart, MessageCircle, Share2, 
  Calendar, Users, UserPlus, UserCheck, MoreHorizontal,
  Sparkles, Mail, Link2, CheckCircle, Clock, 
  Shield, Star, Zap, Globe, ChevronRight, Settings, Trophy,
  Verified, Hammer, BookOpen, Target, Award
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import type { Profile as ProfileType } from "@/types";

const profileMedia = {
  cover:
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1800&q=85",
  community:
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=85",
  leadership:
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85",
};

// ─── Online Status Indicator ─────────────────────────────────────────────────
function OnlineStatus({ userId }: { userId: string }) {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const channel = supabase.channel('online-users');
    
    const handlePresenceSync = () => {
      const state = channel.presenceState();
      setOnline(!!state[userId]);
    };

    channel.on('presence', { event: 'sync' }, handlePresenceSync);
    channel.subscribe();

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return (
    <div className="flex items-center gap-1.5">
      <div className={`relative ${online ? 'animate-pulse' : ''}`}>
        <div className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-green-500' : 'bg-gray-500'}`} />
        {online && (
          <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-green-500 animate-ping opacity-75" />
        )}
      </div>
      <span className="text-[10px] font-mono text-cosmic-text/40">
        {online ? 'Online' : 'Offline'}
      </span>
    </div>
  );
}

// ─── Creation Card ────────────────────────────────────────────────────────────
function JourneyCreationCard({ creation, onLike, isLiked }: { 
  creation: any; 
  onLike: () => void; 
  isLiked: boolean;
}) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <GlassCard 
      className="p-4 transition-all duration-300 group"
      hover
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-cosmic-text/30 text-[10px] font-mono">
            {formatRelativeTime(creation.created_at)}
          </span>
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal size={14} className="text-cosmic-text/30 hover:text-cosmic-gold" />
        </button>
      </div>
      
      <p className={`text-cosmic-text/80 text-sm leading-relaxed mb-3 transition-all duration-300 ${isHovered ? 'text-cosmic-text' : ''}`}>
        {creation.content}
      </p>
      
      <div className="flex items-center gap-4 text-cosmic-text/40">
        <button 
          onClick={onLike}
          className={`flex items-center gap-1.5 text-xs transition-all duration-300 hover:scale-110 ${isLiked ? 'text-cosmic-terracotta' : 'hover:text-cosmic-terracotta'}`}
        >
          <Heart size={14} className={isLiked ? 'fill-current' : ''} />
          <span>{(creation.likes_count || 0) + (isLiked ? 1 : 0)}</span>
        </button>
        <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all duration-300 hover:scale-110">
          <MessageCircle size={14} />
          <span>{creation.comments_count || 0}</span>
        </button>
        <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all duration-300 hover:scale-110">
          <Share2 size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Milestone Card ───────────────────────────────────────────────────────────
function MilestoneCard({ icon: Icon, label, value, description }: { 
  icon: any; 
  label: string; 
  value: string | number;
  description?: string;
}) {
  return (
    <div className="p-4 rounded-xl bg-white/[0.025] border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300">
      <Icon size={20} className="text-cosmic-gold mb-2" />
      <p className="font-orbitron text-2xl font-bold text-cosmic-text mb-1">{value}</p>
      <p className="text-[9px] font-mono uppercase tracking-wider text-cosmic-text/40 mb-1">{label}</p>
      {description && <p className="text-[10px] text-cosmic-text/60">{description}</p>}
    </div>
  );
}

// ─── Achievement Badge ────────────────────────────────────────────────────────
function AchievementBadge({ icon: Icon, label, description, unlocked }: { 
  icon: any; 
  label: string; 
  description: string;
  unlocked: boolean;
}) {
  return (
    <div className={`p-4 rounded-xl border transition-all duration-300 ${
      unlocked 
        ? 'bg-gradient-to-br from-cosmic-gold/10 to-cosmic-terracotta/10 border-cosmic-gold/30' 
        : 'bg-white/[0.02] border-cosmic-gold/10 opacity-50'
    }`}>
      <div className="flex items-start gap-3">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          unlocked ? 'bg-cosmic-gold/20' : 'bg-white/5'
        }`}>
          <Icon size={24} className={unlocked ? 'text-cosmic-gold' : 'text-cosmic-text/30'} />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-cosmic-text mb-1">{label}</h4>
          <p className="text-[10px] text-cosmic-text/60 leading-relaxed">{description}</p>
          {unlocked && (
            <div className="flex items-center gap-1 mt-2">
              <CheckCircle size={10} className="text-green-400" />
              <span className="text-[9px] text-green-400 font-mono">Unlocked</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Legacy Creation Card ─────────────────────────────────────────────────────
function LegacyCreationCard({ creation, onLike, isLiked }: { 
  creation: any; 
  onLike: () => void; 
  isLiked: boolean;
}) {
  return (
    <GlassCard className="p-5" hover>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen size={14} className="text-cosmic-gold" />
            <span className="text-[9px] font-mono text-cosmic-text/40">
              {formatRelativeTime(creation.created_at)}
            </span>
          </div>
          <p className="text-sm text-cosmic-text/80 leading-relaxed mb-3">
            {creation.content}
          </p>
          <div className="flex items-center gap-4 text-cosmic-text/40">
            <button 
              onClick={onLike}
              className={`flex items-center gap-1.5 text-xs transition-all ${isLiked ? 'text-cosmic-terracotta' : 'hover:text-cosmic-terracotta'}`}
            >
              <Heart size={14} className={isLiked ? 'fill-current' : ''} />
              <span>{(creation.likes_count || 0) + (isLiked ? 1 : 0)}</span>
            </button>
            <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all">
              <MessageCircle size={14} />
              <span>{creation.comments_count || 0}</span>
            </button>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Journey Page ────────────────────────────────────────────────────────
export default function JourneyPage() {
  const { profile: currentProfile } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoadingFollow, setIsLoadingFollow] = useState(false);
  const [profileUser, setProfileUser] = useState<ProfileType | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [likedCreations, setLikedCreations] = useState<Set<string>>(new Set());

  const targetUserId = userId || currentProfile?.user_id;

  useEffect(() => {
    const fetchProfile = async () => {
      if (!targetUserId) return;
      
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", targetUserId)
        .single();
      
      if (!error && data) {
        setProfileUser(data as ProfileType);
        setIsOwnProfile(targetUserId === currentProfile?.user_id);
      }
    };
    
    fetchProfile();
  }, [targetUserId, currentProfile?.user_id]);

  useEffect(() => {
    const checkFollowStatus = async () => {
      if (!currentProfile?.user_id || !targetUserId || isOwnProfile) return;
      
      const { data, error } = await supabase
        .from("follows")
        .select("id")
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

  if (!profileUser && !creationsLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Header */}
      <header className="relative z-20 mx-6 mt-6">
        <GlassCard className="px-6 py-3">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  Journey
                </span>
                <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  {isOwnProfile ? "Your Path" : `@${profileUser.username}'s Journey`}
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                </p>
              </div>
            </div>
            {isOwnProfile && (
              <GlassButton variant="secondary" onClick={() => navigate("/settings/profile")}>
                <Settings size={14} />
                Edit Journey
              </GlassButton>
            )}
          </div>
        </GlassCard>
      </header>

      {/* Journey Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 py-8">
        
        {/* Cover/Banner Area */}
        <GlassCard className="p-0 overflow-hidden mb-6" glow>
          <div className="h-44 bg-gradient-to-r from-cosmic-terracotta/20 via-cosmic-gold/20 to-cosmic-terracotta/20 relative overflow-hidden">
            <img src={profileMedia.cover} alt="Earth horizon from space" className="absolute inset-0 h-full w-full object-cover hdr-enhanced" />
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-space/80 via-cosmic-space/35 to-cosmic-space/10" />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/85 via-transparent to-transparent" />
            <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-space/45 backdrop-blur-xl px-3 py-1.5 text-[9px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
              Legacy in Progress
            </div>
          </div>
          
          {/* Avatar - overlapping the cover */}
          <div className="relative px-6 pb-6">
            <div className="flex flex-col md:flex-row gap-6 -mt-12">
              <div className="relative">
                <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-cosmic-space bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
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
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-cosmic-terracotta/20 text-cosmic-terracotta text-[9px] font-mono">
                          <Shield size={10} />
                          GUIDE
                        </span>
                      )}
                      
                      {/* VERIFIED BADGE */}
                      {(profileUser as any).is_verified && (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-cosmic-gold/20 text-cosmic-gold border border-cosmic-gold/30 text-[9px] font-mono">
                          <Verified size={10} />
                          LEGENDARY
                        </span>
                      )}
                    </div>
                    <p className="text-cosmic-text/40 text-sm font-mono">@{profileUser.username}</p>
                    {profileUser.bio && (
                      <p className="text-cosmic-text/70 text-sm mt-2 max-w-md leading-relaxed">
                        {profileUser.bio}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-cosmic-text/30 text-[10px] font-mono flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar size={10} /> Journey began {new Date(profileUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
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
                      {isFollowing ? "Walking Together" : "Join Journey"}
                    </GlassButton>
                  )}
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Journey Milestones */}
        <GlassCard className="p-6 mb-6" glow>
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
            <Trophy size={16} className="text-cosmic-gold" />
            <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">Journey Milestones</span>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MilestoneCard 
              icon={Users}
              label="Allies Made"
              value={(profileUser as any).friends_count || 0}
              description="Meaningful connections"
            />
            <MilestoneCard 
              icon={BookOpen}
              label="Chronicles"
              value={profileUser.posts_count || 0}
              description="Stories shared"
            />
            <MilestoneCard 
              icon={Award}
              label="Triumphs"
              value={12}
              description="Quests completed"
            />
            <MilestoneCard 
              icon={Zap}
              label="Wisdom"
              value="Level 7"
              description="Experience earned"
            />
          </div>
        </GlassCard>

        {/* Achievement Vault */}
        <GlassCard className="p-6 mb-6">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
            <Star size={16} className="text-cosmic-gold" />
            <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">Achievement Vault</span>
          </div>
          
          <div className="grid md:grid-cols-2 gap-3">
            <AchievementBadge 
              icon={Shield}
              label="Trusted Guardian"
              description="Built a reputation for kindness and wisdom"
              unlocked={true}
            />
            <AchievementBadge 
              icon={Users}
              label="Community Builder"
              description="Connected with 50+ members of the realm"
              unlocked={true}
            />
            <AchievementBadge 
              icon={BookOpen}
              label="Prolific Creator"
              description="Shared 25+ creations with the kingdom"
              unlocked={true}
            />
            <AchievementBadge 
              icon={Target}
              label="Quest Master"
              description="Completed 10+ quests"
              unlocked={false}
            />
          </div>
        </GlassCard>

        {/* Legacy Creations */}
        <GlassCard className="p-6" glow>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-cosmic-gold/10">
            <div className="flex items-center gap-2">
              <BookOpen size={12} className="text-cosmic-gold" />
              <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">
                {isOwnProfile ? "Your Legacy" : `@${profileUser.username}'s Legacy`}
              </span>
            </div>
            <span className="text-cosmic-text/30 text-[8px] font-mono">
              {creations?.length || 0} creations
            </span>
          </div>

          {creationsLoading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-cosmic-text/40 text-xs italic">Loading legacy...</p>
            </div>
          ) : !creations || creations.length === 0 ? (
            <div className="text-center py-12">
              <Sparkles size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
              <p className="font-orbitron text-sm italic text-cosmic-text/40">
                {isOwnProfile ? "Your journey awaits its first creation" : `@${profileUser.username}'s journey is just beginning`}
              </p>
              {isOwnProfile && (
                <GlassButton variant="gradient" className="mt-4" onClick={() => navigate("/create")}>
                  Begin Your Legacy →
                </GlassButton>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {creations.map((creation) => (
                <LegacyCreationCard 
                  key={creation.id} 
                  creation={creation} 
                  onLike={() => handleLike(creation.id)}
                  isLiked={likedCreations.has(creation.id)}
                />
              ))}
            </div>
          )}
        </GlassCard>

        {/* Connect Section (only for own profile) */}
        {isOwnProfile && (
          <div className="mt-4">
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Mail size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Continue Your Journey</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <GlassButton variant="secondary" onClick={() => navigate("/settings/profile")}>
                  <Edit3 size={12} />
                  Edit Journey
                </GlassButton>
<GlassButton variant="secondary" onClick={() => navigate("/kingdom/quest-grounds")}>
                  <Target size={12} />
                  View Quests
                </GlassButton>
                <GlassButton variant="secondary" onClick={() => navigate("/impact")}>
                  <Trophy size={12} />
                  View Impact
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            Journey · Legacy · Growth
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
          </span>
          <span className="font-mono text-[8px] text-cosmic-text/30">
            {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
      </footer>
    </div>
  );
}
