import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useParams } from "react-router-dom";
import { 
  Trophy, Users, BookOpen, Target, Heart, Zap,
  Calendar, Award, Star, ChevronRight, Sparkles,
  Globe, Gift, TrendingUp, Clock, CheckCircle
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import type { Journey, Milestone, Profile, Quest, Creation, Relationship } from "@/types";

// ─── Journey Header ───────────────────────────────────────────────────────────
function JourneyHeader({ profile, journey }: { profile: Profile | null; journey: Journey | null }) {
  const levelProgress = journey ? ((journey.total_xp % 1000) / 1000) * 100 : 0;

  return (
    <div className="cosmic-card p-6 bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10 border-cosmic-gold/20">
      <div className="flex items-start gap-5">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center ring-4 ring-cosmic-gold/30">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
            ) : (
              <span className="text-cosmic-space font-bold font-orbitron text-2xl">
                {profile?.username?.[0]?.toUpperCase()}
              </span>
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-cosmic-gold flex items-center justify-center border-2 border-cosmic-space">
            <span className="text-cosmic-space font-bold font-orbitron text-xs">
              {journey?.level || 1}
            </span>
          </div>
        </div>
        
        <div className="flex-1">
          <h1 className="text-xl font-bold font-orbitron text-cosmic-text mb-1">
            {profile?.display_name || profile?.username}
          </h1>
          <p className="text-xs text-cosmic-text/40 font-mono mb-3">
            @{profile?.username}
          </p>
          
          {profile?.bio && (
            <p className="text-sm text-cosmic-text/70 mb-4 leading-relaxed">
              {profile.bio}
            </p>
          )}
          
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
            <span className="text-xs text-cosmic-text/40 font-mono">
              {journey?.total_xp || 0} XP
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Journey Stats ────────────────────────────────────────────────────────────
function JourneyStats({ journey }: { journey: Journey | null }) {
  const stats = [
    { icon: Users, label: "Friendships", value: journey?.friendships_count || 0, color: "text-cosmic-terracotta" },
    { icon: Globe, label: "Collaborations", value: journey?.collaborations_count || 0, color: "text-cosmic-gold" },
    { icon: BookOpen, label: "Communities", value: journey?.communities_joined || 0, color: "text-blue-400" },
    { icon: Zap, label: "Skills Learned", value: journey?.skills_learned || 0, color: "text-purple-400" },
    { icon: Trophy, label: "Quests Completed", value: journey?.quests_completed || 0, color: "text-cosmic-gold" },
    { icon: Heart, label: "Kindness Shown", value: journey?.kindness_shown || 0, color: "text-cosmic-terracotta" },
    { icon: Gift, label: "Projects Created", value: journey?.projects_created || 0, color: "text-green-400" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <GlassCard key={stat.label} className="p-4 text-center">
          <stat.icon size={20} className={`${stat.color} mx-auto mb-2`} />
          <p className="text-lg font-bold font-orbitron text-cosmic-text mb-1">
            {stat.value}
          </p>
          <p className="text-[10px] text-cosmic-text/60 uppercase tracking-wider">
            {stat.label}
          </p>
        </GlassCard>
      ))}
    </div>
  );
}

// ─── Milestones Timeline ──────────────────────────────────────────────────────
function MilestonesTimeline({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return (
      <GlassCard className="p-6 text-center">
        <Award size={32} className="text-cosmic-text/20 mx-auto mb-3" />
        <p className="text-sm text-cosmic-text/60">
          No milestones yet. Your journey is just beginning.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3">
      {milestones.map((milestone, index) => (
        <GlassCard key={milestone.id} className="p-4">
          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0">
                <Star size={18} className="text-cosmic-gold" />
              </div>
              {index < milestones.length - 1 && (
                <div className="absolute top-10 left-1/2 -translate-x-1/2 w-0.5 h-8 bg-gradient-to-b from-cosmic-gold/30 to-transparent" />
              )}
            </div>
            
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">
                {milestone.title}
              </h3>
              <p className="text-xs text-cosmic-text/60 mb-2">
                {milestone.description}
              </p>
              <p className="text-[10px] text-cosmic-text/40 font-mono">
                {new Date(milestone.achieved_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </p>
            </div>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

// ─── Active Quests ────────────────────────────────────────────────────────────
function ActiveQuests({ quests }: { quests: Quest[] }) {
  const navigate = useNavigate();

  if (quests.length === 0) {
    return (
      <GlassCard className="p-6 text-center">
        <Target size={32} className="text-cosmic-text/20 mx-auto mb-3" />
        <p className="text-sm text-cosmic-text/60 mb-3">
          No active quests. Ready for a new adventure?
        </p>
        <button 
          onClick={() => navigate("/quests")}
          className="px-4 py-2 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
        >
          Find Quests
        </button>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3">
      {quests.map((quest) => (
        <GlassCard key={quest.id} className="p-4">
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
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">
                {quest.title}
              </h3>
              <p className="text-xs text-cosmic-text/60 mb-3">
                {quest.description}
              </p>
            </div>
            <Trophy size={18} className="text-cosmic-gold shrink-0" />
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
          
          <button className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300">
            Continue Quest
            <ChevronRight size={12} />
          </button>
        </GlassCard>
      ))}
    </div>
  );
}

// ─── Recent Creations ─────────────────────────────────────────────────────────
function RecentCreations({ creations }: { creations: Creation[] }) {
  const navigate = useNavigate();

  if (creations.length === 0) {
    return (
      <GlassCard className="p-6 text-center">
        <Sparkles size={32} className="text-cosmic-text/20 mx-auto mb-3" />
        <p className="text-sm text-cosmic-text/60">
          No creations yet. Start building something meaningful.
        </p>
      </GlassCard>
    );
  }

  const typeIcons: Record<string, any> = {
    idea: "💡",
    artwork: "🎨",
    project: "🔨",
    journal: "📔",
    lesson: "📚",
    challenge: "⚔️",
    story: "📖",
    help_request: "🤝",
    collaboration: "👥",
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {creations.slice(0, 6).map((creation) => (
        <GlassCard 
          key={creation.id} 
          className="p-4 cursor-pointer hover:border-cosmic-gold/30 transition-all duration-300"
          onClick={() => navigate(`/post/${creation.id}`)}
        >
          <div className="flex items-start gap-3">
            <div className="text-2xl shrink-0">
              {typeIcons[creation.type] || "✨"}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1 truncate">
                {creation.title || "Untitled Creation"}
              </h3>
              <p className="text-xs text-cosmic-text/60 capitalize mb-2">
                {creation.type.replace("_", " ")}
              </p>
              <p className="text-xs text-cosmic-text/40 line-clamp-2 mb-3">
                {creation.content}
              </p>
              <div className="flex items-center gap-3 text-[10px] text-cosmic-text/40">
                <span>{creation.likes_count} likes</span>
                <span>{creation.comments_count} comments</span>
                {creation.collaborations_count > 0 && (
                  <span>{creation.collaborations_count} collaborations</span>
                )}
              </div>
            </div>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

// ─── Relationships ────────────────────────────────────────────────────────────
function Relationships({ relationships }: { relationships: Relationship[] }) {
  const navigate = useNavigate();

  const relationshipLabels: Record<string, string> = {
    walk_together: "Walk Together",
    learn_together: "Learn Together",
    build_together: "Build Together",
    mentor: "Mentor",
    apprentice: "Apprentice",
    trusted_ally: "Trusted Ally",
    guild_companion: "Guild Companion",
  };

  if (relationships.length === 0) {
    return (
      <GlassCard className="p-6 text-center">
        <Users size={32} className="text-cosmic-text/20 mx-auto mb-3" />
        <p className="text-sm text-cosmic-text/60">
          No relationships yet. Start connecting with others.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3">
      {relationships.slice(0, 5).map((relationship) => (
        <GlassCard key={relationship.id} className="p-4">
          <div className="flex items-center gap-4">
            <div 
              onClick={() => navigate(`/profile/${relationship.related_user_id}`)}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center shrink-0 cursor-pointer hover:ring-2 hover:ring-cosmic-gold/50 transition-all duration-300"
            >
              {relationship.related_user?.avatar_url ? (
                <img src={relationship.related_user.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
              ) : (
                <span className="text-cosmic-gold font-bold font-orbitron">
                  {relationship.related_user?.username?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <h3 
                onClick={() => navigate(`/profile/${relationship.related_user_id}`)}
                className="text-sm font-semibold text-cosmic-text mb-1 cursor-pointer hover:text-cosmic-gold transition-colors"
              >
                {relationship.related_user?.display_name || relationship.related_user?.username}
              </h3>
              <p className="text-xs text-cosmic-text/60">
                {relationshipLabels[relationship.type] || relationship.type}
              </p>
              <p className="text-[10px] text-cosmic-text/40 font-mono mt-1">
                Since {new Date(relationship.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </p>
            </div>
            
            <ChevronRight size={16} className="text-cosmic-text/30" />
          </div>
        </GlassCard>
      ))}
      
      {relationships.length > 5 && (
        <button 
          onClick={() => navigate("/friends")}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
        >
          View All Relationships
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

// ─── Main Journey Page ────────────────────────────────────────────────────────
export default function Journey() {
  const { profile } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  const isOwnJourney = !userId || userId === profile?.user_id;
  
  // Placeholder data - will be connected to real hooks
  const [journey, setJourney] = useState<Journey | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [activeQuests, setActiveQuests] = useState<Quest[]>([]);
  const [recentCreations, setRecentCreations] = useState<Creation[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);

  // TODO: Connect to real data hooks
  useEffect(() => {
    // Placeholder: Load mock data
    // In production, these will be real queries based on userId
  }, [userId]);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="mb-6">
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-cosmic-text/60 hover:text-cosmic-gold transition-colors mb-4"
            >
              <ChevronRight size={16} className="rotate-180" />
              <span className="text-xs font-orbitron tracking-wider">BACK</span>
            </button>
            
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-cosmic-gold" />
              <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                {isOwnJourney ? "YOUR JOURNEY" : "THEIR JOURNEY"}
              </h1>
            </div>
          </div>
          
          <div className="flex flex-col gap-6">
            {/* Profile Header */}
            <JourneyHeader profile={profile} journey={journey} />
            
            {/* Journey Stats */}
            <section>
              <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <TrendingUp size={16} className="text-cosmic-gold" />
                JOURNEY STATISTICS
              </h2>
              <JourneyStats journey={journey} />
            </section>
            
            {/* Milestones */}
            <section>
              <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Award size={16} className="text-cosmic-gold" />
                MILESTONES
              </h2>
              <MilestonesTimeline milestones={milestones} />
            </section>
            
            {/* Active Quests */}
            <section>
              <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Target size={16} className="text-cosmic-gold" />
                ACTIVE QUESTS
              </h2>
              <ActiveQuests quests={activeQuests} />
            </section>
            
            {/* Recent Creations */}
            <section>
              <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Sparkles size={16} className="text-cosmic-gold" />
                RECENT CREATIONS
              </h2>
              <RecentCreations creations={recentCreations} />
            </section>
            
            {/* Relationships */}
            {isOwnJourney && (
              <section>
                <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                  <Users size={16} className="text-cosmic-gold" />
                  RELATIONSHIPS
                </h2>
                <Relationships relationships={relationships} />
              </section>
            )}
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}