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
  spring: "from-green-500/20 to-emerald-500/20 border-green-500/30",
  summer: "from-yellow-500/20 to-orange-500/20 border-yellow-500/30",
  autumn: "from-orange-500/20 to-red-500/20 border-orange-500/30",
  winter: "from-blue-500/20 to-cyan-500/20 border-blue-500/30",
};

// ── Components ────────────────────────────────────────────────────────────────

function KingdomHeader({ kingdom }: { kingdom: any }) {
  const SeasonIcon = SEASON_ICONS[kingdom.current_season as keyof typeof SEASON_ICONS] || Globe;
  const seasonColor = SEASON_COLORS[kingdom.current_season as keyof typeof SEASON_COLORS] || SEASON_COLORS.spring;

  return (
    <div className="cosmic-card p-6 mb-6 bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${seasonColor} border flex items-center justify-center`}>
            <SeasonIcon size={32} className="text-cosmic-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-orbitron font-bold text-cosmic-text mb-1">
              HOUSE OF RAVANA
            </h1>
            <p className="text-sm text-cosmic-text/60">
              Year {kingdom.year_count} • Day {kingdom.day_count}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-cosmic-text/40 font-mono mb-1">WORLD ENERGY</div>
          <div className="flex items-center gap-2">
            <div className="w-24 h-2 rounded-full bg-cosmic-space/40 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                style={{ width: `${kingdom.world_energy}%` }}
              />
            </div>
            <span className="text-xs text-cosmic-gold font-mono">{kingdom.world_energy}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
          <div className="text-xs text-cosmic-text/40 font-mono mb-1">MEMBERS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_members}</div>
        </div>
        <div className="p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
          <div className="text-xs text-cosmic-text/40 font-mono mb-1">QUESTS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_quests_completed}</div>
        </div>
        <div className="p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
          <div className="text-xs text-cosmic-text/40 font-mono mb-1">FRIENDSHIPS</div>
          <div className="text-lg font-orbitron font-bold text-cosmic-text">{kingdom.total_friendships}</div>
        </div>
        <div className="p-3 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10">
          <div className="text-xs text-cosmic-text/40 font-mono mb-1">IMPACT</div>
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
            className="p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{event.title}</h3>
                <p className="text-xs text-cosmic-text/60">{event.description}</p>
              </div>
              <span className="px-2 py-1 rounded-full text-xs font-mono bg-cosmic-gold/10 text-cosmic-gold border border-cosmic-gold/20">
                {event.status}
              </span>
            </div>

            {event.completion_percentage > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-cosmic-text/40">Progress</span>
                  <span className="text-xs text-cosmic-gold font-mono">{event.completion_percentage}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-cosmic-space/40 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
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
            className="p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{state.title}</h3>
                <p className="text-xs text-cosmic-text/60">{state.description}</p>
              </div>
              {state.is_permanent && (
                <span className="px-2 py-1 rounded-full text-xs font-mono bg-cosmic-terracotta/10 text-cosmic-terracotta border border-cosmic-terracotta/20">
                  Permanent
                </span>
              )}
            </div>
            {state.location && (
              <div className="text-xs text-cosmic-text/40 font-mono mt-2">
                📍 {state.location}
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
            className="flex items-start gap-3 p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10"
          >
            <div className="w-8 h-8 rounded-lg bg-cosmic-gold/10 flex items-center justify-center shrink-0">
              <Trophy size={16} className="text-cosmic-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">{rec.title}</h3>
              <p className="text-xs text-cosmic-text/60">{rec.description}</p>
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
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Globe size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h1 className="text-3xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  KINGDOM CONSOLE
                </h1>
                <p className="text-xs text-cosmic-text/40 font-mono">
                  Living World Dashboard
                </p>
              </div>
            </div>

            <button
              onClick={handleEvolve}
              disabled={evolveMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
            >
              <RefreshCw size={16} className={evolveMutation.isPending ? "animate-spin" : ""} />
              <span className="text-xs font-mono">EVOLVE</span>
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
                  <span className="text-xs text-cosmic-text/60">Evolution System</span>
                </div>
                <span className="text-xs text-cosmic-gold font-mono">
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