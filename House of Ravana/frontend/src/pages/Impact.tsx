import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Heart, Users, Trophy, Zap, BookOpen, Gift,
  TrendingUp, Star, Sparkles, ChevronRight,
  Calendar, Award, Target, Globe
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { getKingdomDashboard } from "@/services/kingdomApi";
import type { Journey, Milestone, Quest, Creation, Relationship } from "@/types";

// ─── Impact Metric Card ───────────────────────────────────────────────────────
function ImpactMetricCard({ 
  icon: Icon, 
  label, 
  value, 
  description, 
  trend,
  color 
}: { 
  icon: any; 
  label: string; 
  value: number; 
  description: string;
  trend?: string;
  color: string;
}) {
  return (
    <GlassCard className="p-5">
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${color} flex items-center justify-center shrink-0`}>
          <Icon size={20} className="text-cosmic-space" />
        </div>
        
        <div className="flex-1">
          <p className="text-[10px] text-cosmic-text/60 uppercase tracking-wider mb-1">
            {label}
          </p>
          <p className="text-2xl font-bold font-orbitron text-cosmic-text mb-1">
            {value}
          </p>
          <p className="text-xs text-cosmic-text/60 mb-2">
            {description}
          </p>
          {trend && (
            <div className="flex items-center gap-1 text-[10px] text-green-400">
              <TrendingUp size={10} />
              <span>{trend}</span>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Growth Timeline ──────────────────────────────────────────────────────────
function GrowthTimeline({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return (
      <GlassCard className="p-8 text-center">
        <Award size={40} className="text-cosmic-text/20 mx-auto mb-4" />
        <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-2">
          Your impact is growing
        </h3>
        <p className="text-xs text-cosmic-text/60">
          Every action you take creates ripples of positive change.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3">
      {milestones.slice(0, 5).map((milestone, index) => (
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

// ─── Community Impact ─────────────────────────────────────────────────────────
function CommunityImpact({ journey }: { journey: Journey | null }) {
  const impactStats = [
    {
      icon: Heart,
      label: "Kindness Shown",
      value: journey?.kindness_shown || 0,
      description: "Times you helped others",
      color: "from-cosmic-terracotta/20 to-cosmic-gold/20",
      iconColor: "text-cosmic-terracotta",
    },
    {
      icon: Users,
      label: "Friendships Formed",
      value: journey?.friendships_count || 0,
      description: "Meaningful connections made",
      color: "from-blue-500/20 to-blue-400/20",
      iconColor: "text-blue-400",
    },
    {
      icon: Globe,
      label: "Collaborations",
      value: journey?.collaborations_count || 0,
      description: "Projects built together",
      color: "from-cosmic-gold/20 to-cosmic-terracotta/20",
      iconColor: "text-cosmic-gold",
    },
    {
      icon: BookOpen,
      label: "Communities Joined",
      value: journey?.communities_joined || 0,
      description: "Guilds and groups",
      color: "from-green-500/20 to-green-400/20",
      iconColor: "text-green-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {impactStats.map((stat) => (
        <ImpactMetricCard
          key={stat.label}
          icon={stat.icon}
          label={stat.label}
          value={stat.value}
          description={stat.description}
          color={stat.color}
        />
      ))}
    </div>
  );
}

// ─── Personal Growth ──────────────────────────────────────────────────────────
function PersonalGrowth({ journey }: { journey: Journey | null }) {
  const growthStats = [
    {
      icon: Trophy,
      label: "Quests Completed",
      value: journey?.quests_completed || 0,
      description: "Challenges overcome",
      trend: "Keep growing!",
      color: "from-cosmic-gold/20 to-cosmic-terracotta/20",
    },
    {
      icon: Zap,
      label: "Skills Learned",
      value: journey?.skills_learned || 0,
      description: "New abilities gained",
      trend: "Knowledge is power",
      color: "from-purple-500/20 to-purple-400/20",
    },
    {
      icon: Gift,
      label: "Projects Created",
      value: journey?.projects_created || 0,
      description: "Things you've built",
      trend: "Creator mindset",
      color: "from-green-500/20 to-green-400/20",
    },
    {
      icon: Star,
      label: "Total XP",
      value: journey?.total_xp || 0,
      description: "Experience points earned",
      trend: "Level up!",
      color: "from-cosmic-terracotta/20 to-cosmic-gold/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {growthStats.map((stat) => (
        <ImpactMetricCard
          key={stat.label}
          icon={stat.icon}
          label={stat.label}
          value={stat.value}
          description={stat.description}
          trend={stat.trend}
          color={stat.color}
        />
      ))}
    </div>
  );
}

// ─── Belonging Score ──────────────────────────────────────────────────────────
function BelongingScore({ journey, relationships }: { journey: Journey | null; relationships: Relationship[] }) {
  const calculateScore = () => {
    if (!journey) return 0;
    
    let score = 0;
    score += Math.min(journey.friendships_count * 10, 30);
    score += Math.min(journey.collaborations_count * 15, 30);
    score += Math.min(journey.communities_joined * 10, 20);
    score += Math.min(journey.kindness_shown * 2, 20);
    
    return Math.min(score, 100);
  };

  const score = calculateScore();
  const scoreLevel = score >= 80 ? "Belonging Master" : score >= 60 ? "Connected" : score >= 40 ? "Growing" : score >= 20 ? "Exploring" : "Beginning";

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-cosmic-gold/10 to-cosmic-terracotta/10 border-cosmic-gold/20">
      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          <svg className="w-24 h-24 transform -rotate-90">
            <circle
              cx="48"
              cy="48"
              r="40"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-cosmic-space/40"
            />
            <circle
              cx="48"
              cy="48"
              r="40"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${score * 2.51} 251`}
              className="text-cosmic-gold"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold font-orbitron text-cosmic-text">
              {score}
            </span>
          </div>
        </div>
        
        <div>
          <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-1">
            Belonging Score
          </h3>
          <p className="text-xs text-cosmic-gold font-semibold mb-2">
            {scoreLevel}
          </p>
          <p className="text-xs text-cosmic-text/60">
            Based on connections, collaborations, and community participation
          </p>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-lg bg-cosmic-space/30">
          <p className="text-lg font-bold font-orbitron text-cosmic-text">
            {relationships.length}
          </p>
          <p className="text-[10px] text-cosmic-text/60">Relationships</p>
        </div>
        <div className="p-2 rounded-lg bg-cosmic-space/30">
          <p className="text-lg font-bold font-orbitron text-cosmic-text">
            {journey?.communities_joined || 0}
          </p>
          <p className="text-[10px] text-cosmic-text/60">Communities</p>
        </div>
        <div className="p-2 rounded-lg bg-cosmic-space/30">
          <p className="text-lg font-bold font-orbitron text-cosmic-text">
            {journey?.quests_completed || 0}
          </p>
          <p className="text-[10px] text-cosmic-text/60">Quests Done</p>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Impact Page ─────────────────────────────────────────────────────────
export default function Impact() {
  const navigate = useNavigate();

  const [journey, setJourney] = useState<Journey | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [recentCreations, setRecentCreations] = useState<Creation[]>([]);
  const [completedQuests, setCompletedQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadImpactData = async () => {
      try {
        const dashboard = await getKingdomDashboard();
        if (!active) return;

        const derivedJourney = {
          kindness_shown: dashboard.kingdom?.total_friendships || 0,
          friendships_count: dashboard.kingdom?.total_friendships || 0,
          collaborations_count: dashboard.kingdom?.total_creations || 0,
          communities_joined: dashboard.top_guilds?.length || 0,
          quests_completed: dashboard.kingdom?.total_quests_completed || 0,
          skills_learned: dashboard.active_achievements?.length || 0,
          projects_created: dashboard.kingdom?.total_creations || 0,
          total_xp: dashboard.kingdom?.total_impact_score || 0,
        } as Journey;

        setJourney(derivedJourney);
        setMilestones(
          (dashboard.active_achievements || []).map((achievement: any) => ({
            id: achievement.id,
            title: achievement.title,
            description: achievement.description,
            achieved_at: achievement.created_at || new Date().toISOString(),
          })) as Milestone[]
        );
        setRelationships([]);
        setRecentCreations([]);
        setCompletedQuests([]);
        setError(null);
      } catch (err) {
        if (active) {
          console.error("Failed to load impact data", err);
          setError("Unable to load impact data right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadImpactData();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <MotionWrapper>
        <div className="min-h-screen cosmic-bg flex items-center justify-center px-4">
          <GlassCard className="p-6 text-center">
            <p className="text-sm text-cosmic-text">Loading your impact data…</p>
          </GlassCard>
        </div>
      </MotionWrapper>
    );
  }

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
            <div className="flex items-center gap-2 mb-4">
              <Heart size={20} className="text-cosmic-terracotta" />
              <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                YOUR IMPACT
              </h1>
            </div>
            <p className="text-xs text-cosmic-text/60">
              True success is measured by connections made, lives touched, and growth achieved.
            </p>
          </div>

          {error && (
            <GlassCard className="p-4 mb-6 border-cosmic-terracotta/30">
              <p className="text-sm text-cosmic-text/70">{error}</p>
            </GlassCard>
          )}

          {/* Belonging Score */}
          <section className="mb-6">
            <BelongingScore journey={journey} relationships={relationships} />
          </section>

          {/* Community Impact */}
          <section className="mb-6">
            <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
              <Heart size={16} className="text-cosmic-terracotta" />
              COMMUNITY IMPACT
            </h2>
            <CommunityImpact journey={journey} />
          </section>

          {/* Personal Growth */}
          <section className="mb-6">
            <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-cosmic-gold" />
              PERSONAL GROWTH
            </h2>
            <PersonalGrowth journey={journey} />
          </section>

          {/* Growth Timeline */}
          <section className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider flex items-center gap-2">
                <Award size={16} className="text-cosmic-gold" />
                MILESTONES
              </h2>
              <button 
                onClick={() => navigate("/journey")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
              >
                View All
                <ChevronRight size={12} />
              </button>
            </div>
            <GrowthTimeline milestones={milestones} />
          </section>

          {/* Success Principles */}
          <section>
            <GlassCard className="p-6 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
                  <Sparkles size={24} className="text-cosmic-space" />
                </div>
                <div>
                  <h3 className="text-sm font-orbitron font-bold text-cosmic-text mb-2">
                    WHAT TRULY MATTERS
                  </h3>
                  <p className="text-xs text-cosmic-text/70 leading-relaxed mb-3">
                    We don't measure success by likes, views, or followers. We measure it by:
                  </p>
                  <ul className="space-y-1.5">
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Friendships formed and nurtured
                    </li>
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Collaborations started and completed
                    </li>
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Members helped and supported
                    </li>
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Loneliness reduced through connection
                    </li>
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Skills learned and shared
                    </li>
                    <li className="flex items-center gap-2 text-xs text-cosmic-text/60">
                      <div className="w-1.5 h-1.5 rounded-full bg-cosmic-gold" />
                      Projects launched and completed
                    </li>
                  </ul>
                </div>
              </div>
            </GlassCard>
          </section>
        </main>
      </div>
    </MotionWrapper>
  );
}