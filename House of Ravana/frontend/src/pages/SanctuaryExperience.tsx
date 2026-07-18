import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useHappiness } from "@/contexts/HappinessContext";
import {
  Users, Sparkles, Trophy, Calendar,
  MessageCircle, Target, HandHeart, UserPlus,
  ChevronRight, ArrowRight, Smile, RefreshCw, Globe, Gift
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { MotionWrapper } from "@/components/MotionWrapper";
import HappinessEngine from "@/components/HappinessEngine";
import AdaptiveContent from "@/components/AdaptiveContent";
import type { Profile, Creation, Quest, Relationship, KingdomEvent } from "@/types";
import { getKingdomDashboard, getWorldEvents, getGuilds } from "@/services/kingdomApi";

// ─── Welcome Card ─────────────────────────────────────────────────────────────
function WelcomeCard({ profile }: { profile: Profile | null }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  
  // Pick a stable quote once per mount
  const [randomEncouragement] = useState(() => {
    const encouragements = [
      "Every journey begins with a single step.",
      "Today is full of possibilities.",
      "Your presence matters here.",
      "Small acts create big changes.",
      "You belong in this community.",
    ];
    return encouragements[Math.floor(Math.random() * encouragements.length)];
  });

  return (
    <GlassCard className="p-2.5 bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10 border-cosmic-gold/20" glow>
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center shrink-0">
          <Sparkles size={14} className="text-cosmic-space" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-orbitron font-bold text-cosmic-text truncate">
            {greeting}, {profile?.display_name || profile?.username || "Traveler"}
          </h2>
          <p className="text-sm text-cosmic-text/85 font-light italic leading-relaxed">
            "{randomEncouragement}"
          </p>
          <p className="text-[10px] text-cosmic-text/40 font-mono mt-0.5">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Daily Purpose Card ───────────────────────────────────────────────────────
function DailyPurposeCard({ quests, onQuestClick }: { quests: Quest[]; onQuestClick: (id: string) => void }) {
  const [_navigate] = useState(0); // dummy to keep import
  const navigate = useNavigate();
  
  const dailyPurposes = quests?.slice(0, 3) || [
    { id: "1", title: "Share wisdom with the realm", difficulty: "easy", xp_reward: 50, progress: 0, max_progress: 1 },
    { id: "2", title: "Strengthen a friendship bond", difficulty: "medium", xp_reward: 100, progress: 0, max_progress: 1 },
    { id: "3", title: "Create something meaningful", difficulty: "hard", xp_reward: 200, progress: 0, max_progress: 1 },
  ];

  const difficultyColors = {
    easy: "border-green-400/30 bg-green-400/5",
    medium: "border-blue-400/30 bg-blue-400/5",
    hard: "border-purple-400/30 bg-purple-400/5",
    epic: "border-cosmic-gold/30 bg-cosmic-gold/5",
  };

  return (
    <GlassCard className="p-2.5" glow>
      <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-cosmic-gold/10">
        <Target size={14} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs font-bold text-cosmic-text tracking-wider">
          TODAY'S PURPOSE
        </span>
      </div>
      
      <div className="space-y-1.5">
        {dailyPurposes.map((quest) => (
          <div
            key={quest.id}
            onClick={() => onQuestClick(quest.id)}
            className={`p-2.5 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-[1.01] ${difficultyColors[quest.difficulty] || difficultyColors.easy}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[9px] font-orbitron tracking-wider text-cosmic-gold uppercase">
                    {quest.difficulty}
                  </span>
                  <span className="text-[9px] text-cosmic-text/40">•</span>
                  <span className="text-[9px] text-cosmic-text/40 font-mono">+{quest.xp_reward} XP</span>
                </div>
                <h4 className="text-xs font-semibold text-cosmic-text truncate">{quest.title}</h4>
              </div>
              <ChevronRight size={14} className="text-cosmic-text/30 shrink-0 mt-0.5" />
            </div>
            
            {quest.progress > 0 && (
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex-1 h-1 bg-cosmic-space/40 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
                    style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-cosmic-text/40 font-mono">
                  {quest.progress}/{quest.max_progress}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <button 
        onClick={() => navigate("/kingdom/quest-grounds")}
        className="w-full mt-1.5 flex items-center justify-center gap-2 py-1.5 rounded-xl text-cosmic-text/50 text-[10px] hover:text-cosmic-gold hover:bg-cosmic-gold/5 transition-all"
      >
        View All Available Quests
        <ArrowRight size={10} />
      </button>
    </GlassCard>
  );
}

// ─── Help Needed Card ─────────────────────────────────────────────────────────
function HelpNeededCard({ helpRequests, friends }: { helpRequests: Creation[]; friends: Relationship[] }) {
  const [_navigate] = useState(0);
  const navigate = useNavigate();

  if (helpRequests.length === 0 && friends.length === 0) {
    return (
    <GlassCard className="p-2.5">
        <div className="flex items-center gap-2 mb-1.5">
          <HandHeart size={14} className="text-cosmic-terracotta" />
          <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
            LEND A HELPING HAND
          </h3>
        </div>
        <p className="text-[11px] text-cosmic-text/60 text-center py-1.5">
          No one needs help right now. Check back later to make a difference.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-2.5" glow>
      <div className="flex items-center gap-2 mb-1.5">
        <HandHeart size={14} className="text-cosmic-terracotta" />
        <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
          SOMEONE NEEDS YOUR HELP
        </h3>
      </div>
      
      <div className="space-y-1.5">
        {helpRequests.slice(0, 2).map((request) => (
          <div 
            key={request.id}
            onClick={() => navigate(`/create/${request.id}`)}
            className="p-2.5 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/10 cursor-pointer hover:border-cosmic-terracotta/30 transition-all duration-300"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0">
                {request.profiles?.avatar_url ? (
                  <img src={request.profiles.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                ) : (
                  <UserPlus size={12} className="text-cosmic-terracotta" />
                )}
              </div>
              <div className="flex-1 min-w-0">
<p className="text-[11px] font-semibold text-cosmic-text truncate">
                  {request.profiles?.display_name || request.profiles?.username || "Someone"}
                </p>
                <p className="text-[11px] text-cosmic-text/60 line-clamp-1">
                  {request.content}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        {friends.length > 0 && (
          <button 
            onClick={() => navigate("/relationships")}
            className="w-full flex items-center justify-center gap-2 py-1.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/20 text-cosmic-terracotta text-[10px] font-orbitron tracking-wider hover:bg-cosmic-terracotta/20 transition-all duration-300"
          >
            <Users size={12} />
            View {friends.length} Friend{friends.length !== 1 ? 's' : ''}
          </button>
        )}
      </div>
    </GlassCard>
  );
}

// ─── Active Quest Card ────────────────────────────────────────────────────────
function ActiveQuestCard({ quest }: { quest: Quest | null }) {
  const [_navigate] = useState(0);
  const navigate = useNavigate();
  const difficultyColors = {
    easy: "from-green-500/20 to-green-400/20 border-green-400/30",
    medium: "from-blue-500/20 to-blue-400/20 border-blue-400/30",
    hard: "from-purple-500/20 to-purple-400/20 border-purple-400/30",
    epic: "from-cosmic-gold/20 to-cosmic-terracotta/20 border-cosmic-gold/30",
  };

  if (!quest) {
    return (
    <GlassCard className="p-2.5">
        <div className="flex items-center gap-2 mb-1.5">
          <Trophy size={14} className="text-cosmic-gold" />
          <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
            ACTIVE QUEST
          </h3>
        </div>
        <p className="text-[11px] text-cosmic-text/60 text-center py-1.5">
          No active quests. Explore available quests to begin your next adventure.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className={`p-2.5 bg-gradient-to-br ${difficultyColors[quest.difficulty]}`}>
      <div className="flex items-start justify-between mb-1.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {quest.difficulty}
            </span>
            <span className="text-[9px] text-cosmic-text/40">•</span>
            <span className="text-[9px] text-cosmic-text/40 font-mono">
              +{quest.xp_reward} XP
            </span>
          </div>
          <h4 className="text-xs font-bold text-cosmic-text truncate">
            {quest.title}
          </h4>
          <p className="text-[11px] text-cosmic-text/60 line-clamp-1">
            {quest.description}
          </p>
        </div>
        <Trophy size={16} className="text-cosmic-gold shrink-0" />
      </div>
      
      <div className="flex items-center gap-2 mb-1.5">
        <div className="flex-1 h-1 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
            style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-cosmic-text/40 font-mono">
          {quest.progress}/{quest.max_progress}
        </span>
      </div>
      
      <button onClick={() => navigate("/kingdom/quest-grounds")} className="w-full flex items-center justify-center gap-2 py-1.5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300">
        View Quest Details
        <ChevronRight size={12} />
      </button>
    </GlassCard>
  );
}

// ─── Kingdom Event Card ───────────────────────────────────────────────────────
function KingdomEventCard({ event }: { event: any }) {
  const [_navigate] = useState(0);
  const navigate = useNavigate();
  if (!event) {
    return (
    <GlassCard className="p-2.5">
        <div className="flex items-center gap-2 mb-1.5">
          <Globe size={14} className="text-cosmic-gold" />
          <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
            KINGDOM EVENT
          </h3>
        </div>
        <p className="text-[11px] text-cosmic-text/60 text-center py-1.5">
          No active kingdom events. The realm is peaceful... for now.
        </p>
      </GlassCard>
    );
  }

  const progress = (event.participants / event.max_participants) * 100;

  return (
    <GlassCard className="p-2.5 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-start justify-between mb-1.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Calendar size={12} className="text-cosmic-gold" />
            <span className="text-[9px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {event.season} Season
            </span>
          </div>
          <h4 className="text-xs font-bold text-cosmic-text truncate">
            {event.title}
          </h4>
          <p className="text-[11px] text-cosmic-text/60 line-clamp-1">
            {event.description}
          </p>
        </div>
        <Globe size={16} className="text-cosmic-gold shrink-0" />
      </div>
      
      <div className="flex items-center gap-2 mb-1.5">
        <div className="flex-1 h-1 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-gold to-cosmic-terracotta"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[10px] text-cosmic-text/40 font-mono">
          {event.participants}/{event.max_participants}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Gift size={10} className="text-cosmic-gold" />
          <span className="text-[10px] text-cosmic-text/60">
            {event.rewards?.length || 0} rewards
          </span>
        </div>
        <button onClick={() => navigate("/kingdom/great-hall")} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300">
          Join Event
          <ArrowRight size={10} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Cassie's Guidance Card ───────────────────────────────────────────────────
function CassieGuidanceCard({ message }: { message: string | null }) {
  const [_navigate] = useState(0);
  const navigate = useNavigate();

  const defaultMessages = [
    "I noticed you've been exploring new ideas. Would you like to connect with others who share your interests?",
    "Your recent creations show great growth. Consider joining a guild to collaborate with fellow builders.",
    "Someone in your network just completed a quest. Why not celebrate their achievement?",
    "I see you have unused skills. Would you like to start a new project to apply them?",
  ];

  const [displayMessage] = useState(() => message || defaultMessages[Math.floor(Math.random() * defaultMessages.length)]);

  return (
    <GlassCard className="p-2.5 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-start gap-2">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
          <Sparkles size={14} className="text-cosmic-space" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-xs font-orbitron font-bold text-cosmic-text mb-0.5">
            CASSIE'S GUIDANCE
          </h3>
          <p className="text-[11px] text-cosmic-text/70 leading-relaxed mb-1.5">
            {displayMessage}
          </p>
          <button 
            onClick={() => navigate("/cassie")}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
          >
            <MessageCircle size={10} />
            Chat with Cassie
          </button>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Discover One New Person Card ─────────────────────────────────────────────
function DiscoverPersonCard({ suggestion }: { suggestion: any }) {
  const [_navigate] = useState(0);
  const navigate = useNavigate();

  if (!suggestion) {
    return (
    <GlassCard className="p-2.5">
        <div className="flex items-center gap-2 mb-1.5">
          <UserPlus size={14} className="text-cosmic-gold" />
          <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
            DISCOVER SOMEONE NEW
          </h3>
        </div>
        <p className="text-[11px] text-cosmic-text/60 text-center py-1.5">
          Check back later for new connections.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-2.5">
      <div className="flex items-center gap-2 mb-1.5">
        <UserPlus size={14} className="text-cosmic-gold" />
        <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
          DISCOVER ONE NEW PERSON
        </h3>
      </div>
      
      <div className="flex items-start gap-2">
        <div 
          onClick={() => navigate(`/profile/${suggestion.user_id}`)}
          className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0 cursor-pointer hover:ring-2 hover:ring-cosmic-gold/50 transition-all duration-300"
        >
          {suggestion.avatar_url ? (
            <img src={suggestion.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
          ) : (
<span className="text-cosmic-gold font-bold font-orbitron text-sm">
              {suggestion.username?.[0]?.toUpperCase() || '?'}
            </span>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
<h4 
            onClick={() => navigate(`/profile/${suggestion.user_id}`)}
            className="text-xs font-semibold text-cosmic-text truncate cursor-pointer hover:text-cosmic-gold transition-colors"
          >
            {suggestion.display_name || suggestion.username || "Someone"}
          </h4>
          <p className="text-[10px] text-cosmic-text/40 font-mono">
            @{suggestion.username || "unknown"}
          </p>
          {suggestion.bio && (
            <p className="text-[11px] text-cosmic-text/60 line-clamp-1 mt-0.5">
              {suggestion.bio}
            </p>
          )}
          <button 
            onClick={() => navigate(`/profile/${suggestion.user_id}`)}
            className="mt-1 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
          >
            View Profile
            <ChevronRight size={10} />
          </button>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Sanctuary Page ──────────────────────────────────────────────────────
export default function SanctuaryExperience() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { hasActiveMood, clearMood } = useHappiness();
  
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [kingdomEvent, setKingdomEvent] = useState<KingdomEvent | null>(null);
  const [helpRequests, setHelpRequests] = useState<Creation[]>([]);
  const [friends, setFriends] = useState<Relationship[]>([]);
  const [personSuggestion, setPersonSuggestion] = useState<Profile | null>(null);
  const [cassieMessage, setCassieMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleQuestClick = useCallback((questId: string) => {
    navigate(`/kingdom/quest-grounds`);
  }, [navigate]);

  useEffect(() => {
    let active = true;

    const loadSanctuaryData = async () => {
      try {
        const [dashboard, events, guilds] = await Promise.all([
          getKingdomDashboard(),
          getWorldEvents({ upcoming: true }),
          getGuilds({ status: "active" }),
        ]);

        if (!active) return;

        const currentSeason = dashboard.current_season;
        const firstEvent = events[0];

        setActiveQuest({
          id: currentSeason?.id || "season-quest",
          title: currentSeason?.title || "Live your next quest",
          description: currentSeason?.description || "Keep building your sanctuary and connecting with the community.",
          difficulty: "epic",
          xp_reward: dashboard.kingdom?.total_impact_score || 120,
          progress: dashboard.kingdom?.total_quests_completed || 0,
          max_progress: 8,
          requirements: [],
          status: "active",
          created_at: new Date().toISOString(),
          completed_at: null,
        } as Quest);

        setKingdomEvent(
          firstEvent
            ? ({
                id: firstEvent.id,
                title: firstEvent.title,
                description: firstEvent.description,
                season: currentSeason?.season_type_display || "Live",
                participants: firstEvent.participants_count || 0,
                max_participants: Math.max(firstEvent.participants_count || 0, 25),
                rewards: (firstEvent.rewards || []).map((r: any) => typeof r === 'string' ? r : r?.name || 'Reward'),
                status: firstEvent.status || "active",
                start_date: firstEvent.started_at || new Date().toISOString(),
                end_date: firstEvent.deadline || new Date().toISOString(),
                created_at: firstEvent.created_at || new Date().toISOString(),
              } as KingdomEvent)
            : null
        );

        setHelpRequests([]);
        setFriends([]);
        setPersonSuggestion(null);
        setCassieMessage(
          currentSeason?.theme
            ? `The realm is shifting toward ${currentSeason.theme}. Stay present and keep building.`
            : null
        );
        setError(null);
      } catch (err) {
        if (active) {
          console.error("Failed to load sanctuary data", err);
          setError("Unable to load your sanctuary data right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadSanctuaryData();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <MotionWrapper>
        <div className="min-h-screen cosmic-bg flex items-center justify-center px-4">
          <BackgroundStars />
          <FloatingOrbs />
          <div className="cosmic-card p-6 text-center relative z-10">
            <p className="text-sm text-cosmic-text">Loading your sanctuary…</p>
          </div>
        </div>
      </MotionWrapper>
    );
  }

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-x-hidden">
        <BackgroundStars />
        <FloatingOrbs />
        
        <main className="max-w-7xl mx-auto py-1.5 relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Sparkles size={12} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <h1 className="text-sm font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  YOUR SANCTUARY
                </h1>
                <p className="text-[9px] text-cosmic-text/40 font-mono tracking-wider">
                  A place to belong, grow, and thrive
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-1.5 md:grid md:grid-cols-2 md:gap-3">
            {/* Full-width sections */}
            <div className="md:col-span-2 space-y-1.5">
              
              {error && (
                <div className="cosmic-card p-3 border-cosmic-terracotta/30">
                  <p className="text-sm text-cosmic-text/70">{error}</p>
                </div>
              )}

              {/* 1. Today's Welcome */}
              <WelcomeCard profile={profile} />
            </div>

            {/* 2. Happiness Engine */}
            <GlassCard className="p-2.5 md:col-span-2">
              <div className="flex items-center gap-2 mb-1.5">
                <Smile size={14} className="text-cosmic-gold" />
                <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider">
                  HOW ARE YOU TODAY?
                </h3>
                {hasActiveMood && (
                  <button
                    onClick={clearMood}
                    className="ml-auto p-1 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10 
                      text-cosmic-text/40 hover:text-cosmic-text/70 transition-all"
                    title="Reset"
                  >
                    <RefreshCw size={10} />
                  </button>
                )}
              </div>
              <HappinessEngine />
            </GlassCard>

            {/* 3. Adaptive Content */}
            <div className="md:col-span-2">
              <AdaptiveContent />
            </div>
            
            {/* 4. Today's Purpose */}
            <DailyPurposeCard quests={[]} onQuestClick={handleQuestClick} />
            
            {/* 5. Someone Needs Your Help */}
            <HelpNeededCard 
              helpRequests={helpRequests}
              friends={friends}
            />
            
            {/* 6. Active Quest */}
            <ActiveQuestCard quest={activeQuest} />
            
            {/* 7. Kingdom Event */}
            <KingdomEventCard event={kingdomEvent} />
            
            {/* 8. Cassie's Guidance */}
            <CassieGuidanceCard message={cassieMessage} />
            
            {/* 9. Discover One New Person */}
            <DiscoverPersonCard suggestion={personSuggestion} />
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}