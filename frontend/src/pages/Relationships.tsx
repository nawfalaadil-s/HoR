/**
 * Relationships Page - Living Relationship Dashboard
 * @route /relationships
 * Shows connections, trust levels, and shared experiences.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNavigate } from "react-router-dom";
import { useLivingDashboard, useRelationshipUpdates } from "@/hooks/useLivingEngine";
import { 
  Users, 
  Heart, 
  Trophy, 
  Star,
  UserPlus
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

function RelationshipCard({ relationship }: { relationship: { id: string; other_username: string; relationship_type: string; trust_level: string; trust_score: number; total_interactions: number; last_interaction?: string | null } }) {
  const trustLevelColors: Record<string, string> = {
    acquaintance: "text-gray-400",
    friend: "text-blue-400",
    close_friend: "text-cosmic-gold",
    trusted: "text-cosmic-terracotta",
    bonded: "text-cosmic-terracotta",
    lifelong: "text-red-400",
  };

  return (
    <div className="p-4 rounded-xl bg-card border border-border hover:border-border transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center">
            <Users size={18} className="text-cosmic-gold" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-cosmic-text">
              {relationship.other_username}
            </h3>
            <p className="text-xs text-muted-foreground capitalize">
              {relationship.relationship_type.replace('_', ' ')}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xs font-sans tabular-nums capitalize ${trustLevelColors[relationship.trust_level] || 'text-cosmic-text'}`}>
            {relationship.trust_level.replace('_', ' ')}
          </div>
          <div className="text-xs text-muted-foreground">
            {relationship.trust_score}% trust
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Heart size={12} />
          <span>{relationship.total_interactions} interactions</span>
        </div>
        {relationship.last_interaction && (
          <div>
            Last: {new Date(relationship.last_interaction).toLocaleDateString()}
          </div>
        )}
      </div>
    </div>
  );
}

function MilestoneCard({ milestone }: { milestone: { id: string; title: string; description: string; occurred_at: string } }) {
  return (
    <div className="p-4 rounded-xl bg-cosmic-gold/5 border border-border">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
          <Trophy size={16} className="text-cosmic-gold" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-cosmic-text mb-1">{milestone.title}</h3>
          <p className="text-xs text-muted-foreground mb-2">{milestone.description}</p>
          <div className="text-xs text-muted-foreground font-sans tabular-nums">
            {new Date(milestone.occurred_at).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Relationships() {
  const navigate = useNavigate();
  const { data: dashboard, isLoading, isError, refetch } = useLivingDashboard();
  const relationshipUpdates = useRelationshipUpdates(dashboard?.dashboard);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center">
                <Users size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h1 className="text-3xl font-orbitron font-bold    text-cosmic-text ">
                  RELATIONSHIPS
                </h1>
                <p className="text-xs text-muted-foreground font-sans tabular-nums">
                  Your connections in the kingdom
                </p>
              </div>
            </div>

            {relationshipUpdates && (
              <div className="text-right">
                <div className="text-2xl font-orbitron font-bold text-cosmic-gold">
                  {relationshipUpdates.total_relationships}
                </div>
                <div className="text-xs text-muted-foreground">connections</div>
              </div>
            )}
          </div>

          {/* Relationships List */}
          {relationshipUpdates?.relationships && relationshipUpdates.relationships.length > 0 && (
            <div className="cosmic-card p-6 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Heart size={20} className="text-cosmic-gold" />
                <h2 className="text-lg font-orbitron font-bold text-cosmic-text">YOUR CONNECTIONS</h2>
              </div>

              <div className="space-y-3">
                {relationshipUpdates.relationships.map((rel) => (
                  <RelationshipCard key={rel.id} relationship={rel} />
                ))}
              </div>
            </div>
          )}

          {/* Recent Milestones */}
          {relationshipUpdates?.recent_milestones && relationshipUpdates.recent_milestones.length > 0 && (
            <div className="cosmic-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Star size={20} className="text-cosmic-gold" />
                <h2 className="text-lg font-orbitron font-bold text-cosmic-text">RECENT MILESTONES</h2>
              </div>

              <div className="space-y-3">
                {relationshipUpdates.recent_milestones.map((milestone) => (
                  <MilestoneCard key={milestone.id} milestone={milestone} />
                ))}
              </div>
            </div>
          )}

          {/* Loading / Error State */}
          {isLoading && (
            <div className="cosmic-card p-8 text-center text-sm text-muted-foreground mb-6">
              Loading relationships...
            </div>
          )}

          {isError && (
            <div className="cosmic-card p-6 mb-6 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-400">Could not load relationship data.</p>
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
          {!isLoading && (!relationshipUpdates?.relationships || relationshipUpdates.relationships.length === 0) && (
            <div className="cosmic-card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center">
                <UserPlus size={32} className="text-cosmic-gold" />
              </div>
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                No connections yet
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Start building relationships by joining guilds and connecting with fellow members.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/friends")}
                  className="px-4 py-2 rounded-xl bg-cosmic-terracotta text-cosmic-space text-xs font-semibold hover:opacity-90"
                >
                  Find Friends
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/guilds")}
                  className="px-4 py-2 rounded-xl bg-card border border-border text-cosmic-text text-xs hover:border-cosmic-gold"
                >
                  Browse Guilds
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}