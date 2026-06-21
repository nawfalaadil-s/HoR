import { useState, useCallback, useEffect, memo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { 
  Heart, Users, Compass, Sparkles, Trophy, Calendar,
  MessageCircle, BookOpen, Target, HandHeart, UserPlus,
  ChevronRight, Star, Zap, Globe, Gift, ArrowRight
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import type { 
  Quest, DailyBriefing, KingdomEvent, Relationship, 
  Creation, Profile, Guild 
} from "@/types";

// ─── Welcome Card ─────────────────────────────────────────────────────────────
function WelcomeCard({ profile }: { profile: Profile | null }) {
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  
  const encouragements = [
    "Every journey begins with a single step.",
    "Today is full of possibilities.",
    "Your presence matters here.",
    "Small acts create big changes.",
    "You belong in this community.",
  ];
  const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)];

  return (
    <div className="cosmic-card p-6 bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10 border-cosmic-gold/20">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center shrink-0">
          <Sparkles size={24} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-orbitron font-bold text-cosmic-text mb-1">
            {greeting}, {profile?.display_name || profile?.username || "Traveler"}
          </h2>
          <p className="text-sm text-cosmic-text/60 font-light italic mb-3">
            "{randomEncouragement}"
          </p>
          <p className="text-xs text-cosmic-text/40 font-mono">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Continue Your Journey Card ───────────────────────────────────────────────
function ContinueJourneyCard({ 
  activeQuest, 
  inProgressCreations 
}: { 
  activeQuest: Quest | null;
  inProgressCreations: Creation[];
}) {
  const navigate = useNavigate();

  return (
    <div className="cosmic-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Target size={18} className="text-cosmic-gold" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          CONTINUE YOUR JOURNEY
        </h3>
      </div>
      
      {activeQuest ? (
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                {activeQuest.title}
              </h4>
              <p className="text-xs text-cosmic-text/60 mb-2">
                {activeQuest.description}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                    style={{ width: `${(activeQuest.progress / activeQuest.max_progress) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-cosmic-text/40 font-mono">
                  {activeQuest.progress}/{activeQuest.max_progress}
                </span>
              </div>
            </div>
            <Zap size={16} className="text-cosmic-gold shrink-0 ml-3" />
          </div>
          <button 
            onClick={() => navigate("/quests")}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
          >
            Continue Quest
            <ArrowRight size={14} />
          </button>
        </div>
      ) : inProgressCreations.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs text-cosmic-text/60 mb-2">You have works in progress:</p>
          {inProgressCreations.slice(0, 2).map((creation) => (
            <div 
              key={creation.id}
              onClick={() => navigate("/my-posts")}
              className="p-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 cursor-pointer hover:border-cosmic-gold/30 transition-all duration-300"
            >
              <h4 className="text-sm font-medium text-cosmic-text mb-1">
                {creation.title || "Untitled Creation"}
              </h4>
              <p className="text-xs text-cosmic-text/40 capitalize">
                {creation.type.replace("_", " ")}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6">
          <BookOpen size={32} className="text-cosmic-text/20 mx-auto mb-3" />
          <p className="text-sm text-cosmic-text/60 mb-3">
            Your journey awaits. Start by creating something meaningful.
          </p>
          <button 
            onClick={() => navigate("/create")}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
          >
            Begin Your Journey
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Someone Needs Your Help Card ─────────────────────────────────────────────
function HelpNeededCard({ 
  helpRequests,
  friends 
}: { 
  helpRequests: Creation[];
  friends: Relationship[];
}) {
  const navigate = useNavigate();

  if (helpRequests.length === 0 && friends.length === 0) {
    return (
      <div className="cosmic-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <HandHeart size={18} className="text-cosmic-terracotta" />
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
            LEND A HELPING HAND
          </h3>
        </div>
        <p className="text-xs text-cosmic-text/60 text-center py-4">
          No one needs help right now. Check back later to make a difference.
        </p>
      </div>
    );
  }

  return (
    <div className="cosmic-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <HandHeart size={18} className="text-cosmic-terracotta" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          SOMEONE NEEDS YOUR HELP
        </h3>
      </div>
      
      <div className="space-y-2">
        {helpRequests.slice(0, 2).map((request) => (
          <div 
            key={request.id}
            onClick={() => navigate(`/post/${request.id}`)}
            className="p-3 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/10 cursor-pointer hover:border-cosmic-terracotta/30 transition-all duration-300"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0">
                {request.profiles?.avatar_url ? (
                  <img src={request.profiles.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                ) : (
                  <UserPlus size={14} className="text-cosmic-terracotta" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-cosmic-text mb-1">
                  {request.profiles?.display_name || request.profiles?.username}
                </p>
                <p className="text-xs text-cosmic-text/60 line-clamp-2">
                  {request.content}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        {friends.length > 0 && (
          <button 
            onClick={() => navigate("/friends")}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/20 text-cosmic-terracotta text-xs font-orbitron tracking-wider hover:bg-cosmic-terracotta/20 transition-all duration-300"
          >
            <Users size={14} />
            View {friends.length} Friend{friends.length !== 1 ? 's' : ''}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Active Quest Card ────────────────────────────────────────────────────────
function ActiveQuestCard({ quest }: { quest: Quest | null }) {
  const difficultyColors = {
    easy: "from-green-500/20 to-green-400/20 border-green-400/30",
    medium: "from-blue-500/20 to-blue-400/20 border-blue-400/30",
    hard: "from-purple-500/20 to-purple-400/20 border-purple-400/30",
    epic: "from-cosmic-gold/20 to-cosmic-terracotta/20 border-cosmic-gold/30",
  };

  if (!quest) {
    return (
      <div className="cosmic-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy size={18} className="text-cosmic-gold" />
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
            ACTIVE QUEST
          </h3>
        </div>
        <p className="text-xs text-cosmic-text/60 text-center py-4">
          No active quests. Explore available quests to begin your next adventure.
        </p>
      </div>
    );
  }

  return (
    <div className={`cosmic-card p-5 bg-gradient-to-br ${difficultyColors[quest.difficulty]}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {quest.difficulty}
            </span>
            <span className="text-[10px] text-cosmic-text/40">•</span>
            <span className="text-[10px] text-cosmic-text/40 font-mono">
              +{quest.xp_reward} XP
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">
            {quest.title}
          </h4>
          <p className="text-xs text-cosmic-text/60 mb-3">
            {quest.description}
          </p>
        </div>
        <Trophy size={20} className="text-cosmic-gold shrink-0" />
      </div>
      
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
            style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
          />
        </div>
        <span className="text-xs text-cosmic-text/40 font-mono">
          {quest.progress}/{quest.max_progress}
        </span>
      </div>
      
      <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300">
        View Quest Details
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

// ─── Kingdom Event Card ───────────────────────────────────────────────────────
function KingdomEventCard({ event }: { event: KingdomEvent | null }) {
  if (!event) {
    return (
      <div className="cosmic-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Globe size={18} className="text-cosmic-gold" />
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
            KINGDOM EVENT
          </h3>
        </div>
        <p className="text-xs text-cosmic-text/60 text-center py-4">
          No active kingdom events. The realm is peaceful... for now.
        </p>
      </div>
    );
  }

  const progress = (event.participants / event.max_participants) * 100;

  return (
    <div className="cosmic-card p-5 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={14} className="text-cosmic-gold" />
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              {event.season} Season
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">
            {event.title}
          </h4>
          <p className="text-xs text-cosmic-text/60 mb-3">
            {event.description}
          </p>
        </div>
        <Globe size={20} className="text-cosmic-gold shrink-0" />
      </div>
      
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-gold to-cosmic-terracotta"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-cosmic-text/40 font-mono">
          {event.participants}/{event.max_participants}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Gift size={12} className="text-cosmic-gold" />
          <span className="text-xs text-cosmic-text/60">
            {event.rewards.length} rewards
          </span>
        </div>
        <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300">
          Join Event
          <ArrowRight size={12} />
        </button>
      </div>
    </div>
  );
}

// ─── Cassie's Guidance Card ───────────────────────────────────────────────────
function CassieGuidanceCard({ message }: { message: string | null }) {
  const navigate = useNavigate();

  const defaultMessages = [
    "I noticed you've been exploring new ideas. Would you like to connect with others who share your interests?",
    "Your recent creations show great growth. Consider joining a guild to collaborate with fellow builders.",
    "Someone in your network just completed a quest. Why not celebrate their achievement?",
    "I see you have unused skills. Would you like to start a new project to apply them?",
  ];

  const displayMessage = message || defaultMessages[Math.floor(Math.random() * defaultMessages.length)];

  return (
    <div className="cosmic-card p-5 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
          <Sparkles size={20} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-2">
            CASSIE'S GUIDANCE
          </h3>
          <p className="text-xs text-cosmic-text/70 leading-relaxed mb-3">
            {displayMessage}
          </p>
          <button 
            onClick={() => navigate("/cassie")}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
          >
            <MessageCircle size={12} />
            Chat with Cassie
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Discover One New Person Card ─────────────────────────────────────────────
function DiscoverPersonCard({ suggestion }: { suggestion: Profile | null }) {
  const navigate = useNavigate();

  if (!suggestion) {
    return (
      <div className="cosmic-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus size={18} className="text-cosmic-gold" />
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
            DISCOVER SOMEONE NEW
          </h3>
        </div>
        <p className="text-xs text-cosmic-text/60 text-center py-4">
          Check back later for new connections.
        </p>
      </div>
    );
  }

  return (
    <div className="cosmic-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <UserPlus size={18} className="text-cosmic-gold" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
          DISCOVER ONE NEW PERSON
        </h3>
      </div>
      
      <div className="flex items-start gap-4">
        <div 
          onClick={() => navigate(`/profile/${suggestion.user_id}`)}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0 cursor-pointer hover:ring-2 hover:ring-cosmic-gold/50 transition-all duration-300"
        >
          {suggestion.avatar_url ? (
            <img src={suggestion.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
          ) : (
            <span className="text-cosmic-gold font-bold font-orbitron">
              {suggestion.username[0].toUpperCase()}
            </span>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 
            onClick={() => navigate(`/profile/${suggestion.user_id}`)}
            className="text-sm font-semibold text-cosmic-text mb-1 cursor-pointer hover:text-cosmic-gold transition-colors"
          >
            {suggestion.display_name || suggestion.username}
          </h4>
          <p className="text-xs text-cosmic-text/40 font-mono mb-2">
            @{suggestion.username}
          </p>
          {suggestion.bio && (
            <p className="text-xs text-cosmic-text/60 line-clamp-2 mb-3">
              {suggestion.bio}
            </p>
          )}
          <button 
            onClick={() => navigate(`/profile/${suggestion.user_id}`)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
          >
            View Profile
            <ChevronRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Daily Briefing Preview ───────────────────────────────────────────────────
function DailyBriefingPreview({ briefing }: { briefing: DailyBriefing | null }) {
  const navigate = useNavigate();

  if (!briefing) return null;

  const items = [];
  if (briefing.friends_need_help > 0) items.push(`${briefing.friends_need_help} friend${briefing.friends_need_help !== 1 ? 's' : ''} need help`);
  if (briefing.quests_completed > 0) items.push(`${briefing.quests_completed} quest${briefing.quests_completed !== 1 ? 's' : ''} completed`);
  if (briefing.invitations > 0) items.push(`${briefing.invitations} invitation${briefing.invitations !== 1 ? 's' : ''}`);
  if (briefing.achievements > 0) items.push(`${briefing.achievements} achievement${briefing.achievements !== 1 ? 's' : ''}`);
  if (briefing.celebrations > 0) items.push(`${briefing.celebrations} celebration${briefing.celebrations !== 1 ? 's' : ''}`);

  if (items.length === 0) return null;

  return (
    <div className="cosmic-card p-4 border-cosmic-gold/10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-cosmic-gold/10 flex items-center justify-center">
            <Star size={16} className="text-cosmic-gold" />
          </div>
          <div>
            <p className="text-xs font-semibold text-cosmic-text">
              Daily Briefing
            </p>
            <p className="text-[10px] text-cosmic-text/60">
              {items.slice(0, 3).join(" • ")}
            </p>
          </div>
        </div>
        <button 
          onClick={() => navigate("/notifications")}
          className="p-2 rounded-lg hover:bg-cosmic-gold/10 transition-colors"
        >
          <ChevronRight size={16} className="text-cosmic-text/40" />
        </button>
      </div>
    </div>
  );
}

// ─── Main Sanctuary Home Page ─────────────────────────────────────────────────
export default function SanctuaryHome() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  
  // Placeholder data - will be connected to real hooks
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [dailyBriefing, setDailyBriefing] = useState<DailyBriefing | null>(null);
  const [kingdomEvent, setKingdomEvent] = useState<KingdomEvent | null>(null);
  const [helpRequests, setHelpRequests] = useState<Creation[]>([]);
  const [friends, setFriends] = useState<Relationship[]>([]);
  const [inProgressCreations, setInProgressCreations] = useState<Creation[]>([]);
  const [personSuggestion, setPersonSuggestion] = useState<Profile | null>(null);
  const [cassieMessage, setCassieMessage] = useState<string | null>(null);

  // TODO: Connect to real data hooks
  useEffect(() => {
    // Placeholder: Load mock data
    // In production, these will be real queries
  }, []);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-2xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  YOUR SANCTUARY
                </h1>
                <p className="text-[10px] text-cosmic-text/40 font-mono tracking-wider">
                  A place to belong, grow, and thrive
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-4">
            {/* 1. Today's Welcome */}
            <WelcomeCard profile={profile} />
            
            {/* 2. Daily Briefing Preview */}
            <DailyBriefingPreview briefing={dailyBriefing} />
            
            {/* 3. Continue Your Journey */}
            <ContinueJourneyCard 
              activeQuest={activeQuest}
              inProgressCreations={inProgressCreations}
            />
            
            {/* 4. Someone Needs Your Help */}
            <HelpNeededCard 
              helpRequests={helpRequests}
              friends={friends}
            />
            
            {/* 5. Active Quest */}
            <ActiveQuestCard quest={activeQuest} />
            
            {/* 6. Kingdom Event */}
            <KingdomEventCard event={kingdomEvent} />
            
            {/* 7. Cassie's Guidance */}
            <CassieGuidanceCard message={cassieMessage} />
            
            {/* 8. Discover One New Person */}
            <DiscoverPersonCard suggestion={personSuggestion} />
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}