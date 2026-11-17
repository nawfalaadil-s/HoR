/**
 * Kingdom Console - Living Kingdom Dashboard
 * Shows kingdom state, world events, seasons, and evolution
 */

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLivingDashboard, useKingdomChanges, useRecommendations } from "@/hooks/useLivingEngine";
import { evolveKingdom, getEvolutionStatus } from "@/services/livingEngine";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Globe, 
  Calendar, 
  Zap, 
  Users, 
  Map, 
  Trophy, 
  RefreshCw, 
  Sparkles,
  Mountain,
  Sun,
  Snowflake,
  Leaf
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

// ── Season Icons ──────────────────────────────────────────────────────────────

const SEASON_ICONS = {
  spring: Leaf,
  summer: Sun,
  autumn: Mountain,
  winter: Snowflake,
};

const SEASON_COLORS = {
  spring: "bg-green-500/20",
  summer: "bg-yellow-500/20",
  autumn: "bg-orange-500/20",
  winter: "bg-blue-500/20",
};

// ── Components ────────────────────────────────────────────────────────────────

function KingdomHeader({ kingdom }: { kingdom: any }) {
  const SeasonIcon = SEASON_ICONS[kingdom.current_season as keyof typeof SEASON_ICONS] || Globe;
  const seasonColor = SEASON_COLORS[kingdom.current_season as keyof typeof SEASON_COLORS] || SEASON_COLORS.spring;

  return (
    <div className="cosmic-card p-6 mb-6 bg-cosmic-terracotta/10">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl ${seasonColor} border flex items-center justify-center`}>
            <SeasonIcon size={32} className="text-cosmic-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">
              HOUSE OF RAVANA
            </h1>
            <p className="text-sm text-muted-foreground">
              Year {kingdom.year_count} • Day {kingdom.day_count}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">WORLD ENERGY</div>
          <div className="flex items-center gap-2">
            <div className="w-24 h-2 rounded-full bg-card overflow-hidden">
              <div 
                className="h-full bg-cosmic-terracotta transition-all duration-500"
                style={{ width: `${kingdom.world_energy}%` }}
              />
            </div>
            <span className="text-xs text-cosmic-gold font-sans tabular-nums">{kingdom.world_energy}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">MEMBERS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_members}</div>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">QUESTS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_quests_completed}</div>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">FRIENDSHIPS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_friendships}</div>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <div className="text-xs text-muted-foreground font-sans tabular-nums mb-1">IMPACT</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-gold">{kingdom.total_impact_score}</div>
        </div>
      </div>
    </div>
  );
}

function WorldEventsSection({ events }: { events: any[] }) {
  if (!events || events.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Zap size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">WORLD EVENTS</h2>
      </div>

      <div className="space-y-3">
        {events.map((event) => (
          <div 
            key={event.id}
            className="p-4 rounded-xl bg-card border border-border hover:border-border transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{event.title}</h3>
                <p className="text-xs text-muted-foreground">{event.description}</p>
              </div>
              <span className="px-2 py-1 rounded-full text-xs font-sans tabular-nums bg-cosmic-gold/10 text-cosmic-gold border border-border">
                {event.status}
              </span>
            </div>

            {event.completion_percentage > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">Progress</span>
                  <span className="text-xs text-cosmic-gold font-sans tabular-nums">{event.completion_percentage}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-card overflow-hidden">
                  <div 
                    className="h-full bg-cosmic-terracotta transition-all duration-500"
                    style={{ width: `${event.completion_percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function WorldStatesSection({ states }: { states: any[] }) {
  if (!states || states.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Map size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">KINGDOM CHANGES</h2>
      </div>

      <div className="space-y-3">
        {states.map((state) => (
          <div 
            key={state.id}
            className="p-4 rounded-xl bg-card border border-border"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{state.title}</h3>
                <p className="text-xs text-muted-foreground">{state.description}</p>
              </div>
              {state.is_permanent && (
                <span className="px-2 py-1 rounded-full text-xs font-sans tabular-nums bg-cosmic-terracotta/10 text-cosmic-terracotta border border-cosmic-terracotta/20">
                  Permanent
                </span>
              )}
            </div>
            {state.location && (
              <div className="text-xs text-muted-foreground font-sans tabular-nums mt-2">
                 {state.location}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendationsSection({ recommendations }: { recommendations: any[] }) {
  if (!recommendations || recommendations.length === 0) return null;

  const kingdomRecs = recommendations.filter(r => 
    ["world_event", "guild", "exploration"].includes(r.type)
  );

  if (kingdomRecs.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">KINGDOM NEEDS</h2>
      </div>

      <div className="space-y-2">
        {kingdomRecs.map((rec, idx) => (
          <div 
            key={idx}
            className="flex items-start gap-3 p-3 rounded-xl bg-cosmic-gold/5 border border-border"
          >
            <div className="w-8 h-8 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
              <Trophy size={16} className="text-cosmic-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">{rec.title}</h3>
              <p className="text-xs text-muted-foreground">{rec.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function KingdomConsole() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const { data: dashboard } = useLivingDashboard();
  const kingdomChanges = useKingdomChanges(dashboard?.dashboard);
  const recommendations = useRecommendations(dashboard?.dashboard);

  const { data: evolutionStatus } = useQuery({
    queryKey: ['evolution-status'],
    queryFn: () => getEvolutionStatus(),
    staleTime: 60 * 1000,
  });

  const evolveMutation = useMutation({
    mutationFn: () => evolveKingdom(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kingdom'] });
      queryClient.invalidateQueries({ queryKey: ['living-dashboard'] });
    },
  });

  const handleEvolve = () => {
    evolveMutation.mutate();
  };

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
                <Globe size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h1 className="text-3xl font-orbitron font-bold    text-cosmic-text ">
                  KINGDOM CONSOLE
                </h1>
                <p className="text-xs text-muted-foreground font-sans tabular-nums">
                  Living World Dashboard
                </p>
              </div>
            </div>

            <button
              onClick={handleEvolve}
              disabled={evolveMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-gold/10 border border-border text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
            >
              <RefreshCw size={16} className={evolveMutation.isPending ? "animate-spin" : ""} />
              <span className="text-xs font-sans tabular-nums">EVOLVE</span>
            </button>
          </div>

          {/* Kingdom Stats */}
          {kingdomChanges && (
            <KingdomHeader kingdom={kingdomChanges} />
          )}

          {/* World Events */}
          {kingdomChanges?.active_events && (
            <WorldEventsSection events={kingdomChanges.active_events} />
          )}

          {/* Kingdom Changes */}
          {kingdomChanges?.recent_world_states && (
            <WorldStatesSection states={kingdomChanges.recent_world_states} />
          )}

          {/* Recommendations */}
          <RecommendationsSection recommendations={recommendations || []} />

          {/* Evolution Status */}
          {evolutionStatus && (
            <div className="cosmic-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-cosmic-gold" />
                  <span className="text-xs text-muted-foreground">Evolution System</span>
                </div>
                <span className="text-xs text-cosmic-gold font-sans tabular-nums">
                  {evolutionStatus.status.toUpperCase()}
                </span>
              </div>
            </div>
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}