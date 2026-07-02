import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { 
  Compass, TrendingUp, Users, Heart, MessageCircle, 
  Sparkles, Star, Flame, Hash, Clock, 
  ChevronRight, Search, Loader2, Verified, Target,
  BookOpen, Globe, Gift, Map
} from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type { Post, Profile } from "@/types";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useLike, useFollow } from "@/hooks";
import { useState, useEffect } from "react";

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

// ─── Quest Opportunity Card ──────────────────────────────────────────────────
function QuestOpportunityCard({ quest, onClick }: { quest: any; onClick: () => void }) {
  const difficultyColors = {
    easy: "border-green-400/30 bg-green-400/5",
    medium: "border-blue-400/30 bg-blue-400/5",
    hard: "border-purple-400/30 bg-purple-400/5",
    epic: "border-cosmic-gold/30 bg-cosmic-gold/5",
  };

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-[1.02] ${difficultyColors[quest.difficulty] || difficultyColors.easy}`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {quest.difficulty}
            </span>
            <span className="text-[10px] text-cosmic-text/40">•</span>
            <span className="text-[10px] text-cosmic-text/40 font-mono">+{quest.xp_reward} XP</span>
          </div>
          <h4 className="text-sm font-semibold text-cosmic-text mb-1">{quest.title}</h4>
          <p className="text-xs text-cosmic-text/60 line-clamp-2">{quest.description}</p>
        </div>
        <Target size={18} className="text-cosmic-gold shrink-0 ml-2" />
      </div>
      
      <div className="flex items-center justify-between mt-3">
        <span className="text-[10px] text-cosmic-text/40 font-mono">
          {quest.category || "General"}
        </span>
        <ChevronRight size={14} className="text-cosmic-text/30" />
      </div>
    </div>
  );
}

// ─── Pathfinder Card (Person) ────────────────────────────────────────────────
function PathfinderCard({ profile, onClick }: { profile: Profile; onClick: () => void }) {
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
        {profile.bio && (
          <p className="text-cosmic-text/50 text-[10px] mt-1 line-clamp-2">{profile.bio}</p>
        )}
      </div>
      <GlassButton 
        variant="secondary" 
        className="text-[10px] py-1.5 px-3"
        onClick={(e) => {
          e.stopPropagation();
          toggleFollow();
        }}
        disabled={followBusy}
      >
        <Users size={10} />
        {isFollowing ? "Walking" : "Join"}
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
    </GlassCard>
  );
}

// ─── Category Pill Component ─────────────────────────────────────────────────
function CategoryPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`
        px-4 py-1.5 rounded-full text-xs font-mono tracking-wider transition-all duration-300
        ${active 
          ? 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/30' 
          : 'text-cosmic-text/40 hover:text-cosmic-text/60'
        }
      `}
    >
      {label}
    </button>
  );
}

// ─── Main Pathfinding Page ───────────────────────────────────────────────────
export default function Pathfinding() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState<"quests" | "people" | "creations">("quests");

  const categories = ["All", "Tech", "Art", "Music", "Gaming", "Learning", "Community"];

  const { data: creations, isLoading: creationsLoading } = useQuery({
    queryKey: ["pathfinding", "creations", activeTab],
    staleTime: 60_000,
    enabled: activeTab === "creations",
    queryFn: async (): Promise<Post[]> => {
      let query = supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .order("created_at", { ascending: false })
        .limit(20);
      
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Post[];
    },
  });

  const { data: profiles, isLoading: profilesLoading } = useQuery({
    queryKey: ["pathfinding", "profiles"],
    staleTime: 120_000,
    enabled: activeTab === "people",
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const questOpportunities = [
    { id: "1", title: "Share your wisdom with a comment", description: "Find a creation that inspires you and leave thoughtful feedback", difficulty: "easy", xp_reward: 50, category: "Community" },
    { id: "2", title: "Strengthen a friendship", description: "Reach out to someone you haven't connected with recently", difficulty: "medium", xp_reward: 100, category: "Relationships" },
    { id: "3", title: "Create something meaningful", description: "Share a creation that reflects your current journey", difficulty: "hard", xp_reward: 200, category: "Creation" },
    { id: "4", title: "Explore a new guild", description: "Discover and join a guild that aligns with your interests", difficulty: "medium", xp_reward: 150, category: "Community" },
    { id: "5", title: "Complete your profile", description: "Add a bio and avatar to help others connect with you", difficulty: "easy", xp_reward: 75, category: "Personal" },
  ];

  const filteredCreations = creations?.filter(creation => 
    searchQuery === "" || 
    creation.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    creation.profiles?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredProfiles = profiles?.filter(profile =>
    searchQuery === "" ||
    profile.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    profile.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    profile.bio?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Header */}
      <header className="relative z-20 mx-6 mt-6">
        <GlassCard className="px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Map size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  Pathfinding
                </span>
                <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  DISCOVER • CONNECT • GROW
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                </p>
              </div>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
              <input
                type="text"
                placeholder="Search paths..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 rounded-xl glass-input text-sm w-48 md:w-64"
              />
            </div>
          </div>
        </GlassCard>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6">
          {[
            { value: "quests", label: "Quest Opportunities", icon: Target },
            { value: "people", label: "Find Travelers", icon: Users },
            { value: "creations", label: "Discover Creations", icon: BookOpen },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                activeTab === tab.value
                  ? "bg-cosmic-gold/10 border border-cosmic-gold/30 text-cosmic-gold"
                  : "text-cosmic-text/50 hover:text-cosmic-text/70"
              }`}
            >
              <tab.icon size={16} />
              <span className="text-xs font-mono tracking-wider">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Quests Tab */}
        {activeTab === "quests" && (
          <div className="space-y-4">
            <GlassCard className="p-5" glow>
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                <Target size={16} className="text-cosmic-gold" />
                <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">Available Quests</span>
              </div>
              
              <div className="space-y-2">
                {questOpportunities.map((quest) => (
                  <QuestOpportunityCard
                    key={quest.id}
                    quest={quest}
                    onClick={() => navigate(`/quest-grounds/${quest.id}`)}
                  />
                ))}
              </div>
            </GlassCard>

            {/* Discovery Tips */}
            <GlassCard className="p-5">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                <Sparkles size={16} className="text-cosmic-gold" />
                <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">Pathfinding Tips</span>
              </div>
              
              <div className="space-y-3">
                {[
                  { icon: Compass, text: "Complete daily quests to earn XP and level up", color: "text-cosmic-gold" },
                  { icon: Users, text: "Connect with travelers who share your interests", color: "text-cosmic-terracotta" },
                  { icon: BookOpen, text: "Explore creations to find inspiration", color: "text-blue-400" },
                  { icon: Globe, text: "Visit different realms to discover new opportunities", color: "text-purple-400" },
                ].map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <tip.icon size={16} className={`${tip.color} mt-0.5 shrink-0`} />
                    <p className="text-xs text-cosmic-text/70 leading-relaxed">{tip.text}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        )}

        {/* People Tab */}
        {activeTab === "people" && (
          <div className="space-y-4">
            <GlassCard className="p-5" glow>
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                <Users size={16} className="text-cosmic-gold" />
                <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">
                  {searchQuery ? "Search Results" : "Travelers to Discover"}
                </span>
              </div>
              
              {profilesLoading ? (
                <div className="text-center py-12">
                  <Loader2 size={32} className="text-cosmic-gold animate-spin mx-auto mb-3" />
                  <p className="text-cosmic-text/50 text-sm">Discovering travelers...</p>
                </div>
              ) : filteredProfiles && filteredProfiles.length > 0 ? (
                <div className="space-y-2">
                  {filteredProfiles.map((profile) => (
                    <PathfinderCard
                      key={profile.user_id}
                      profile={profile}
                      onClick={() => navigate(`/journey/${profile.user_id}`)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Users size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
                  <p className="text-cosmic-text/50 text-sm">No travelers found</p>
                </div>
              )}
            </GlassCard>
          </div>
        )}

        {/* Creations Tab */}
        {activeTab === "creations" && (
          <div className="space-y-4">
            <GlassCard className="p-5" glow>
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
                <BookOpen size={16} className="text-cosmic-gold" />
                <span className="font-orbitron text-sm text-cosmic-gold uppercase tracking-wider">
                  {searchQuery ? "Search Results" : "Recent Creations"}
                </span>
              </div>
              
              {creationsLoading ? (
                <div className="text-center py-12">
                  <Loader2 size={32} className="text-cosmic-gold animate-spin mx-auto mb-3" />
                  <p className="text-cosmic-text/50 text-sm">Discovering creations...</p>
                </div>
              ) : filteredCreations && filteredCreations.length > 0 ? (
                <div className="space-y-4">
                  {filteredCreations.map((creation) => (
                    <CreationCard
                      key={creation.id}
                      creation={creation}
                      onAuthorClick={(userId) => navigate(`/journey/${userId}`)}
                      onCreationClick={(creationId) => navigate(`/create/${creationId}`)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <BookOpen size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
                  <p className="text-cosmic-text/50 text-sm">No creations found</p>
                </div>
              )}
            </GlassCard>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-5xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            Pathfinding • Discover Your Path
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
          </span>
        </div>
      </footer>
    </div>
  );
}