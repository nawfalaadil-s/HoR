/**
 * Pathfinding Page - Path Selection and Discovery
 * @route /explore
 * Shows the user's chosen path and available sanctuary discoveries.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNavigate } from "react-router-dom";
import { useLivingDashboard, useUserSummary, useRecommendations } from "@/hooks/useLivingEngine";
import { 
  Compass, 
  Map, 
  Sparkles, 
  Trophy,
  Eye,
  Lock,
  ArrowRight
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

function PathSection({ pathType, strengths }: { pathType: string | null; strengths: string[] }) {
  if (!pathType) return null;

  const pathDescriptions: Record<string, { title: string; description: string; color: string }> = {
    helper: {
      title: "Helper",
      description: "You guide and support others on their journey",
      color: "bg-blue-500/20",
    },
    creator: {
      title: "Creator",
      description: "You build and innovate, bringing new ideas to life",
      color: "bg-cosmic-terracotta/20",
    },
    explorer: {
      title: "Explorer",
      description: "You discover and learn, uncovering hidden knowledge",
      color: "bg-green-500/20",
    },
    connector: {
      title: "Connector",
      description: "You build community and bring people together",
      color: "bg-yellow-500/20",
    },
    teacher: {
      title: "Teacher",
      description: "You share knowledge and help others grow",
      color: "bg-cosmic-terracotta/20",
    },
    healer: {
      title: "Healer",
      description: "You support and nurture those in need",
      color: "bg-cosmic-terracotta/20",
    },
    builder: {
      title: "Builder",
      description: "You create lasting impact and infrastructure",
      color: "bg-orange-500/20",
    },
    storyteller: {
      title: "Storyteller",
      description: "You preserve and share wisdom through stories",
      color: "bg-cosmic-terracotta/20",
    },
  };

  const pathInfo = pathDescriptions[pathType] || pathDescriptions.helper;

  return (
    <div className="cosmic-card p-6 mb-6 bg-cosmic-terracotta/10">
      <div className="flex items-start gap-4 mb-4">
        <div className={`w-16 h-16 rounded-2xl ${pathInfo.color} border flex items-center justify-center`}>
          <Compass size={32} className="text-cosmic-gold" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">
            {pathInfo.title.toUpperCase()} PATH
          </h1>
          <p className="text-sm text-muted-foreground">
            {pathInfo.description}
          </p>
        </div>
      </div>

      {strengths.length > 0 && (
        <div>
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-2">YOUR STRENGTHS</div>
          <div className="flex flex-wrap gap-2">
            {strengths.map((strength, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-full bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold capitalize"
              >
                {strength.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ExplorationSection({ recommendations }: { recommendations: Array<{ type: string; title: string; description: string }> }) {
  const explorationRecs = recommendations?.filter(r => r.type === "exploration") || [];

  if (explorationRecs.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Map size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">EXPLORATION OPPORTUNITIES</h2>
      </div>

      <div className="space-y-3">
        {explorationRecs.map((rec, idx) => (
          <div 
            key={idx}
            className="p-4 rounded-xl bg-card border border-border hover:border-border transition-all duration-300"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
                <Eye size={16} className="text-cosmic-gold" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{rec.title}</h3>
                <p className="text-xs text-muted-foreground">{rec.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestOpportunities({ recommendations }: { recommendations: Array<{ type: string; title: string; description: string }> }) {
  const questRecs = recommendations?.filter(r => r.type === "quest") || [];

  if (questRecs.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">QUEST OPPORTUNITIES</h2>
      </div>

      <div className="space-y-3">
        {questRecs.map((rec, idx) => (
          <div 
            key={idx}
            className="p-4 rounded-xl bg-cosmic-gold/5 border border-border"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-cosmic-gold" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{rec.title}</h3>
                <p className="text-xs text-muted-foreground">{rec.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Pathfinding() {
  const navigate = useNavigate();
  const { data: dashboard, isLoading, isError, refetch } = useLivingDashboard();
  const summary = useUserSummary(dashboard?.dashboard);
  const recommendations = useRecommendations(dashboard?.dashboard);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center">
              <Map size={24} className="text-cosmic-space" />
            </div>
            <div>
              <h1 className="text-3xl font-orbitron font-bold    text-cosmic-text ">
                PATHFINDING
              </h1>
              <p className="text-xs text-muted-foreground font-sans tabular-nums">
                Discover your path in the kingdom
              </p>
            </div>
          </div>

          {/* Path Section */}
          {summary && (
            <PathSection 
              pathType={summary.path_type} 
              strengths={summary.strengths || []} 
            />
          )}

          {/* Quest Opportunities */}
          <QuestOpportunities recommendations={recommendations || []} />

          {/* Exploration Section */}
          <ExplorationSection recommendations={recommendations || []} />

          {/* Loading / Error State */}
          {isLoading && (
            <div className="cosmic-card p-8 text-center text-sm text-muted-foreground mb-6">
              Loading your pathfinding insights...
            </div>
          )}

          {isError && (
            <div className="cosmic-card p-6 mb-6 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-400">Could not load your pathfinding profile.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="px-4 py-2 rounded-xl bg-card border border-border text-xs text-cosmic-text hover:border-cosmic-gold"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !summary?.path_type && (
            <div className="cosmic-card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center">
                <Lock size={32} className="text-cosmic-gold" />
              </div>
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                Path not yet chosen
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Talk with Cassie or explore the Kingdom to discover your unique path.
              </p>
              <button
                type="button"
                onClick={() => navigate("/cassie-guide")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cosmic-terracotta text-cosmic-space font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Explore Paths with Cassie
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}