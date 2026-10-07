import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { 
  Compass, TrendingUp, Users, Heart, MessageCircle, 
  Sparkles, Star, Flame, Hash, Clock, 
  ChevronRight, Search, Loader2, Verified
} from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type { Post, Profile } from "@/types";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useLike, useFollow } from "@/hooks";
import { useState, useEffect } from "react";
import { toast } from "sonner";

// ─── Custom Hook for Online Status ───────────────────────────────────────────
function useOnlineStatus(userId: string) {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase.channel('online-users');
    
    const handlePresenceSync = () => {
      const state = channel.presenceState();
      setIsOnline(!!state[userId]);
    };

    channel.on('presence', { event: 'sync' }, handlePresenceSync);
    channel.subscribe();

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return isOnline;
}

// ─── Online Dot Component ─────────────────────────────────────────────────────
function OnlineDot({ userId }: { userId: string }) {
  const isOnline = useOnlineStatus(userId);
  
  if (!isOnline) return null;
  
  return (
    <div className="absolute -bottom-0.5 -right-0.5">
      <div className="relative">
        <div className="w-3 h-3 rounded-full bg-green-500 border-2 border-cosmic-space" />
        <div className="absolute inset-0 w-3 h-3 rounded-full bg-green-500 animate-ping opacity-75" />
      </div>
    </div>
  );
}

// ─── Trending Hashtag Component ──────────────────────────────────────────────
function TrendingHashtag({ tag, posts, trend, rank }: { tag: string; posts: string; trend: string; rank: number }) {
  const [isHovered, setIsHovered] = useState(false);
  const rankColor = rank === 1 ? "text-yellow-400" : rank === 2 ? "text-gray-300" : "text-amber-600";
  
  return (
    <div 
      className="flex items-center justify-between p-3 rounded-xl transition-all duration-300 cursor-pointer group"
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => toast.info(`#${tag} - Coming soon!`)}
    >
      <div className="flex items-center gap-3">
        <div className={`w-6 text-center font-orbitron text-sm font-bold ${rankColor}`}>
          #{rank}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Hash size={12} className={`transition-all duration-300 ${isHovered ? 'text-cosmic-gold rotate-12' : 'text-cosmic-text/30'}`} />
            <p className="font-orbitron text-sm font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
              {tag}
            </p>
          </div>
          <p className="text-cosmic-text/30 text-[10px] font-mono">{posts} creations</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-[10px] font-mono transition-all duration-300 ${trend.startsWith('+') ? 'text-green-400' : 'text-cosmic-terracotta'}`}>
          {trend}
        </span>
        {trend.startsWith('+') && <Flame size={10} className="text-orange-400" />}
        <ChevronRight size={12} className={`text-cosmic-text/20 transition-all duration-300 ${isHovered ? 'translate-x-1 opacity-100' : 'opacity-0'}`} />
      </div>
    </div>
  );
}

// ─── User Card Component with Online Status ──────────────────────────────────
function UserCard({ profile, onClick }: { profile: Profile; onClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const isOnline = useOnlineStatus(profile.user_id);
  const { isFollowing, toggle: toggleFollow, busy: followBusy } = useFollow(profile.user_id);
  
  return (
    <div 
      className="flex items-center gap-3 p-3 rounded-xl transition-all duration-300 cursor-pointer group"
      style={{ background: isHovered ? 'rgba(232, 220, 196, 0.05)' : 'transparent' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <div className="relative">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-cosmic-gold/30 transition-all duration-300 group-hover:border-cosmic-gold/60 group-hover:scale-105">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
              <span className="font-orbitron text-lg font-bold text-cosmic-gold">
                {profile.username?.[0]?.toUpperCase()}
              </span>
            </div>
          )}
        </div>
        {/* Online Status Indicator */}
        {isOnline && <OnlineDot userId={profile.user_id} />}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-orbitron text-sm font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
            {profile.display_name || profile.username}
          </p>
          {profile.is_verified && (
            <Verified size={12} className="text-cosmic-gold" />
          )}
        </div>
        <p className="text-cosmic-text/40 text-[10px] font-mono">@{profile.username}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-cosmic-text/30 text-[9px]">{profile.followers_count?.toLocaleString()} followers</span>
          <span className="text-cosmic-text/20">•</span>
          <span className="text-cosmic-text/30 text-[9px]">{profile.following_count?.toLocaleString()} following</span>
        </div>
      </div>
      <GlassButton 
        variant="secondary" 
        className="text-[10px] py-1.5 px-3"
        onClick={() => toggleFollow()}
        disabled={followBusy}
      >
        <Users size={10} />
        {isFollowing ? "Following" : "Follow"}
      </GlassButton>
    </div>
  );
}

// ─── Creation Card Component ─────────────────────────────────────────────────
function CreationCard({ creation, onAuthorClick, onCreationClick }: { 
  creation: Post; 
  onAuthorClick: (userId: string) => void; 
  onCreationClick: (creationId: string) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const { liked, toggle: toggleLike } = useLike(creation.id);
  
  return (
    <GlassCard 
      className="p-5 transition-all duration-300 cursor-pointer group"
      hover
      onClick={() => onCreationClick(creation.id)}
    >
      <div className="flex items-start gap-3">
        <div 
          className="cursor-pointer relative"
          onClick={(e) => { e.stopPropagation(); onAuthorClick(creation.user_id); }}
        >
          <div className="w-10 h-10 rounded-full overflow-hidden border border-cosmic-gold/30 transition-all duration-300 hover:border-cosmic-gold/60 hover:scale-105">
            {creation.profiles?.avatar_url ? (
              <img src={creation.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
                <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                  {creation.profiles?.username?.[0]?.toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <button 
              onClick={(e) => { e.stopPropagation(); onAuthorClick(creation.user_id); }}
              className="font-orbitron text-sm font-semibold text-cosmic-text hover:text-cosmic-gold transition-colors flex items-center gap-1"
            >
              {creation.profiles?.display_name || creation.profiles?.username}
              {creation.profiles?.is_verified && (
                <Verified size={10} className="text-cosmic-gold" />
              )}
            </button>
            <span className="text-cosmic-text/30 text-[10px]">@{(creation.profiles?.username || '').slice(0, 12)}</span>
            <span className="text-cosmic-text/20">•</span>
            <span className="text-cosmic-text/30 text-[10px] font-mono">{formatRelativeTime(creation.created_at)}</span>
            {(creation.likes_count || 0) > 100 && (
              <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-cosmic-gold/10 text-cosmic-gold">
                <Flame size={8} /> Trending
              </span>
            )}
          </div>
          <p className={`text-cosmic-text/80 text-sm leading-relaxed transition-colors mb-3 ${isHovered ? 'text-cosmic-text' : ''}`}>
            {creation.content.slice(0, 280)}{creation.content.length > 280 ? "…" : ""}
          </p>
          <div className="flex items-center gap-4 text-cosmic-text/40">
            <button 
              className={`flex items-center gap-1.5 text-xs transition-all duration-300 hover:scale-110 ${liked ? 'text-cosmic-terracotta' : 'hover:text-cosmic-terracotta'}`}
              onClick={(e) => { e.stopPropagation(); toggleLike(); }}
            >
              <Heart size={14} className={liked ? 'fill-current' : ''} />
              <span>{creation.likes_count || 0}</span>
            </button>
            <button className="flex items-center gap-1.5 text-xs hover:text-cosmic-gold transition-all duration-300 hover:scale-110">
              <MessageCircle size={14} />
              <span>{creation.comments_count || 0}</span>
            </button>
          </div>
        </div>
      </div>
      <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
      </div>
    </GlassCard>
  );
}

// ─── Category Pill Component ─────────────────────────────────────────────────
function CategoryPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <span
      className={`
        px-4 py-1.5 rounded-full text-xs font-mono tracking-wider transition-all duration-300 cursor-pointer
        ${active 
          ? 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/30' 
          : 'text-cosmic-text/40 hover:text-cosmic-text/70'
        }
      `}
      onClick={onClick}
    >
      {label}
    </span>
  );
}

export default function Explore() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"trending" | "latest" | "top">("trending");

  const categories = ["All", "Tech", "Art", "Music", "Gaming", "News", "Lifestyle"];

  const { data: creations, isLoading: creationsLoading } = useQuery({
    queryKey: ["explore", "creations", sortBy],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      let query = supabase
        .from("posts")
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false);
      
      if (sortBy === "trending") {
        query = query.order("likes_count", { ascending: false });
      } else if (sortBy === "latest") {
        query = query.order("created_at", { ascending: false });
      } else {
        query = query.order("likes_count", { ascending: false });
      }
      
      const { data, error } = await query.limit(30);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
  });

  const { data: profiles, isLoading: profilesLoading } = useQuery({
    queryKey: ["explore", "profiles"],
    staleTime: 120_000,
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("followers_count", { ascending: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const trendingHashtags = [
    { tag: "PrivacyFirst", posts: "12.4K", trend: "+124%", rank: 1 },
    { tag: "CosmicUpdate", posts: "8.2K", trend: "+87%", rank: 2 },
    { tag: "CassieAI", posts: "5.1K", trend: "+56%", rank: 3 },
    { tag: "DailyDigest", posts: "3.8K", trend: "+32%", rank: 4 },
    { tag: "Web3Social", posts: "2.9K", trend: "+28%", rank: 5 },
  ];

  const filteredCreations = creations?.filter(creation => 
    searchQuery === "" || 
    creation.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    creation.profiles?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Compass size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  Explore
                </span>
                <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  DISCOVER NEW CREATIONS
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                </p>
              </div>
            </div>
              <div className="relative w-full sm:w-auto">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 rounded-xl glass-input text-sm w-full sm:w-48 md:w-64"
                />
              </div>
          </div>
        </GlassCard>
      </header>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN - Categories & Trending */}
          <aside className="lg:col-span-3 space-y-4">
            {/* Categories */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Hash size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Categories</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <CategoryPill 
                    key={cat} 
                    label={cat} 
                    active={selectedCategory === cat.toLowerCase()}
                    onClick={() => toast.info(`${cat} category - Coming soon!`)}
                  />
                ))}
              </div>
            </GlassCard>

            {/* Trending Hashtags */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <TrendingUp size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Trending Now</span>
              </div>
              <div className="space-y-1">
                {trendingHashtags.map((hashtag) => (
                  <TrendingHashtag key={hashtag.tag} {...hashtag} />
                ))}
              </div>
            </GlassCard>

            {/* Sort Options */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Sparkles size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Sort By</span>
              </div>
              <div className="flex gap-2">
                {[
                  { value: "trending", label: "🔥 Trending", icon: Flame },
                  { value: "latest", label: "⏰ Latest", icon: Clock },
                  { value: "top", label: "⭐ Top", icon: Star },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSortBy(option.value as any)}
                    className={`
                      flex-1 py-2 px-2 rounded-lg text-[10px] font-mono tracking-wider transition-all duration-300
                      ${sortBy === option.value 
                        ? 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/30' 
                        : 'glass-morphism text-cosmic-text/50 hover:text-cosmic-text/70'
                      }
                    `}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </GlassCard>

            {/* Stats Card */}
            <GlassCard className="p-4 text-center">
              <Sparkles size={16} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
              <p className="font-orbitron text-sm font-bold text-cosmic-text">
                {creations?.length || 0}
              </p>
              <p className="text-cosmic-text/30 text-[9px] font-mono">Creations available</p>
              <div className="mt-2 flex items-center justify-center gap-1">
                <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
                <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
                <div className="w-1 h-1 rounded-full bg-cosmic-gold/30" />
              </div>
            </GlassCard>
          </aside>

          {/* CENTER COLUMN - Creations Feed */}
          <main className="lg:col-span-6 space-y-4">
            {/* Popular Users Section */}
            {profiles && profiles.length > 0 && (
              <GlassCard className="p-4" glow>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <Users size={12} className="text-cosmic-gold" />
                    <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Popular Creators</span>
                  </div>
                  <button 
                    className="text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors"
                    onClick={() => toast.info("View all creators - Coming soon!")}
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-2">
                  {profiles.slice(0, 5).map((profile) => (
                    <UserCard 
                      key={profile.user_id} 
                      profile={profile} 
                      onClick={() => navigate(`/profile/${profile.user_id}`)}
                    />
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Creations Feed */}
            <GlassCard className="p-4" glow>
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Compass size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">
                  {sortBy === "trending" ? "Trending Creations" : sortBy === "latest" ? "Latest Creations" : "Top Creations"}
                </span>
                <span className="ml-auto text-cosmic-text/30 text-[8px] font-mono">
                  {filteredCreations?.length || 0} results
                </span>
              </div>

              {creationsLoading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="relative mb-4">
                    <div className="w-12 h-12 rounded-2xl glass-morphism flex items-center justify-center">
                      <Loader2 size={24} className="text-cosmic-gold animate-spin" />
                    </div>
                  </div>
                  <p className="text-cosmic-text/50 text-sm font-mono tracking-wider">Discovering creations...</p>
                </div>
              ) : filteredCreations?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="relative mb-4">
                    <div className="absolute inset-0 rounded-full bg-cosmic-gold/10 animate-pulse" />
                    <Sparkles size={32} className="text-cosmic-gold/40 relative z-10" />
                  </div>
                  <p className="font-orbitron text-base font-semibold text-cosmic-text/80 mb-2">No creations found</p>
                  <p className="text-cosmic-text/40 text-xs font-mono">Try adjusting your search or sort options</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredCreations?.map((creation) => (
                    <CreationCard 
                      key={creation.id} 
                      creation={creation} 
                      onAuthorClick={(userId) => navigate(`/profile/${userId}`)}
                      onCreationClick={(creationId) => navigate(`/profile/${creation.user_id}`)}
                    />
                  ))}
                </div>
              )}

              {/* Load More Button */}
              {filteredCreations && filteredCreations.length > 0 && (
                <div className="text-center mt-6 pt-4 border-t border-cosmic-gold/10">
                  <GlassButton 
                    variant="secondary" 
                    className="text-xs"
                    onClick={() => toast.info("Load more - Coming soon!")}
                  >
                    <Sparkles size={12} />
                    Load More
                  </GlassButton>
                </div>
              )}
            </GlassCard>
          </main>

          {/* RIGHT COLUMN - Discovery & Tips */}
          <aside className="lg:col-span-3 space-y-4">
            {/* Discovery Tips */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Star size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Discovery Tips</span>
              </div>
              <div className="space-y-3">
                {[
                  { icon: Hash, text: "Follow hashtags to see related creations", color: "text-cosmic-terracotta" },
                  { icon: Users, text: "Connect with active community creators", color: "text-cosmic-gold" },
                  { icon: Heart, text: "Like and comment to boost engagement", color: "text-pink-400" },
                  { icon: Sparkles, text: "Check trending section daily", color: "text-purple-400" },
                ].map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <tip.icon size={10} className={`${tip.color} mt-0.5`} />
                    <p className="text-cosmic-text/50 text-[10px] leading-relaxed">{tip.text}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Community Stats */}
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-cosmic-gold/10">
                <Users size={12} className="text-cosmic-gold" />
                <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Community</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 rounded-lg glass-morphism">
                  <p className="font-orbitron text-lg font-bold text-cosmic-gold">10K+</p>
                  <p className="text-cosmic-text/30 text-[8px] font-mono">Members</p>
                </div>
                <div className="p-2 rounded-lg glass-morphism">
                  <p className="font-orbitron text-lg font-bold text-cosmic-terracotta">50K+</p>
                  <p className="text-cosmic-text/30 text-[8px] font-mono">Creations</p>
                </div>
                <div className="p-2 rounded-lg glass-morphism">
                  <p className="font-orbitron text-lg font-bold text-green-400">100K+</p>
                  <p className="text-cosmic-text/30 text-[8px] font-mono">Likes</p>
                </div>
                <div className="p-2 rounded-lg glass-morphism">
                  <p className="font-orbitron text-lg font-bold text-blue-400">25K+</p>
                  <p className="text-cosmic-text/30 text-[8px] font-mono">Comments</p>
                </div>
              </div>
            </GlassCard>

            {/* Daily Quote */}
            <GlassCard className="p-4 text-center">
              <Sparkles size={14} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
              <p className="font-orbitron text-[9px] italic text-cosmic-text/60 leading-relaxed">
                "Explore the unknown, discover the extraordinary."
              </p>
              <p className="font-mono text-[7px] tracking-wider text-cosmic-gold/40 mt-2">
                — Explore Daily
              </p>
            </GlassCard>
          </aside>
        </div>
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            Explore · Create · Connect
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
          </span>
          <span className="font-mono text-[8px] text-cosmic-text/30">
            Updated in real-time
          </span>
        </div>
      </footer>
    </div>
  );
}