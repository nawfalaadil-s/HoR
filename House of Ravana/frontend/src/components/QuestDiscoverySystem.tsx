// ─── Quest & Discovery System ────────────────────────────────────────────────
// World quests, hidden discoveries, and community events

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWorldState, worldEngine } from "@/lib/worldEngine";
import { useNavigate } from "react-router-dom";
import {
  Target, Compass, MapPin, Gift, Users, Calendar,
  Clock, Star, Trophy, ArrowRight, Sparkles, Eye, Globe
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type {
  WorldQuest, HiddenDiscovery, CollaborativeAdventure,
  QuestObjective, KingdomEvent
} from "@/types";

// ─── World Quest Card ─────────────────────────────────────────────────────────

function WorldQuestCard({ quest, onJoin }: { quest: WorldQuest; onJoin: () => void }) {
  const navigate = useNavigate();
  const progress = quest.objectives.reduce((acc, obj) => acc + obj.current, 0) / 
                   quest.objectives.reduce((acc, obj) => acc + obj.target, 0) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5 bg-gradient-to-br from-cosmic-gold/10 to-cosmic-terracotta/10 border-cosmic-gold/20"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
          <Globe size={24} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              World Quest
            </span>
            <span className="text-[10px] text-cosmic-text/40">•</span>
            <span className="text-[10px] text-cosmic-text/40 capitalize">{quest.difficulty}</span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{quest.title}</h4>
          <p className="text-xs text-cosmic-text/60">{quest.description}</p>
        </div>
      </div>

      {/* Objectives */}
      <div className="space-y-2 mb-3">
        {quest.objectives.map((objective, i) => (
          <div key={objective.id} className="flex items-center gap-2">
            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
              objective.current >= objective.target 
                ? "bg-cosmic-gold border-cosmic-gold" 
                : "border-cosmic-text/30"
            }`}>
              {objective.current >= objective.target && (
                <Star size={10} className="text-cosmic-space" />
              )}
            </div>
            <span className={`text-xs flex-1 ${
              objective.current >= objective.target 
                ? "text-cosmic-text/40 line-through" 
                : "text-cosmic-text/70"
            }`}>
              {objective.description}
            </span>
            <span className="text-[10px] text-cosmic-text/40 font-mono">
              {objective.current}/{objective.target}
            </span>
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <span className="text-xs text-cosmic-text/40 font-mono">
          {Math.round(progress)}%
        </span>
      </div>

      {/* Rewards */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {quest.rewards.slice(0, 3).map((reward, i) => (
            <div key={i} className="flex items-center gap-1">
              <Gift size={12} className="text-cosmic-gold" />
              <span className="text-[10px] text-cosmic-text/60">{reward.description}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onJoin}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all"
        >
          Join Quest
          <ArrowRight size={10} />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Hidden Discovery Card ────────────────────────────────────────────────────

function HiddenDiscoveryCard({ discovery, onDiscover }: { discovery: HiddenDiscovery; onDiscover: () => void }) {
  const navigate = useNavigate();
  const [isDiscovered, setIsDiscovered] = useState(false);

  const rarityColors = {
    common: "border-cosmic-text/20",
    rare: "border-cosmic-gold/40",
    epic: "border-purple-400/40",
    legendary: "border-cosmic-terracotta/40"
  };

  const rarityIcons = {
    common: "🔍",
    rare: "✨",
    epic: "💎",
    legendary: "👑"
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`cosmic-card p-5 bg-gradient-to-br ${rarityColors[discovery.rarity]} border-2`}
    >
      <div className="flex items-start gap-3">
        <div className="text-3xl">{rarityIcons[discovery.rarity]}</div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <MapPin size={12} className="text-cosmic-gold" />
            <span className="text-[10px] text-cosmic-text/50 font-mono uppercase">
              {discovery.location}
            </span>
            <span className="text-[10px] text-cosmic-text/40 capitalize">•</span>
            <span className="text-[10px] text-cosmic-gold capitalize">{discovery.rarity}</span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{discovery.title}</h4>
          <p className="text-xs text-cosmic-text/60 mb-3">{discovery.description}</p>

          {/* Requirements */}
          <div className="space-y-1 mb-3">
            {discovery.requirements.map((req, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border border-cosmic-text/30" />
                <span className="text-[10px] text-cosmic-text/60">{req}</span>
              </div>
            ))}
          </div>

          {/* Rewards preview */}
          <div className="flex items-center gap-2 mb-3">
            <Gift size={12} className="text-cosmic-gold" />
            <span className="text-[10px] text-cosmic-text/60">
              {discovery.rewards.map(r => r.description).join(", ")}
            </span>
          </div>

          <button 
            onClick={onDiscover}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all"
          >
            <Eye size={12} />
            Attempt Discovery
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Collaborative Adventure Card ─────────────────────────────────────────────

function CollaborativeAdventureCard({ adventure, onJoin }: { adventure: CollaborativeAdventure; onJoin: () => void }) {
  const navigate = useNavigate();
  const progress = adventure.phases.reduce((acc, phase) => {
    return acc + (phase.completed_by.length / adventure.current_participants.length) * (100 / adventure.phases.length);
  }, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5 bg-gradient-to-br from-blue-500/10 to-cosmic-gold/10 border-cosmic-gold/20"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-cosmic-gold flex items-center justify-center shrink-0">
          <Users size={24} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-orbitron tracking-wider text-cosmic-gold uppercase">
              Collaborative Adventure
            </span>
            <span className="text-[10px] text-cosmic-text/40">•</span>
            <span className="text-[10px] text-cosmic-text/40">
              {adventure.duration_hours}h
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{adventure.title}</h4>
          <p className="text-xs text-cosmic-text/60 mb-2">{adventure.description}</p>
          
          {/* Participants */}
          <div className="flex items-center gap-2 mb-3">
            <Users size={12} className="text-cosmic-gold" />
            <span className="text-xs text-cosmic-text/60">
              {adventure.current_participants.length} / {adventure.participants_needed} participants
            </span>
          </div>
        </div>
      </div>

      {/* Phases */}
      <div className="space-y-2 mb-3">
        {adventure.phases.map((phase, i) => (
          <div key={phase.id} className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-cosmic-space/30 border border-cosmic-gold/20 flex items-center justify-center text-[10px] font-orbitron text-cosmic-gold">
              {i + 1}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-cosmic-text">{phase.name}</p>
              <p className="text-[10px] text-cosmic-text/50">{phase.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Rewards */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {adventure.rewards.slice(0, 2).map((reward, i) => (
            <div key={i} className="flex items-center gap-1">
              <Trophy size={12} className="text-cosmic-gold" />
              <span className="text-[10px] text-cosmic-text/60">{reward.description}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onJoin}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all"
        >
          Join Adventure
          <ArrowRight size={10} />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Festival Event Card ──────────────────────────────────────────────────────

function FestivalEventCard({ event, onParticipate }: { event: KingdomEvent; onParticipate: () => void }) {
  const navigate = useNavigate();
  const progress = (event.participants / event.max_participants) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="cosmic-card p-5 bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10 border-cosmic-gold/20"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center shrink-0 text-2xl">
          🎉
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Calendar size={12} className="text-cosmic-gold" />
            <span className="text-[10px] text-cosmic-text/50 font-mono uppercase">
              {event.season} Festival
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{event.title}</h4>
          <p className="text-xs text-cosmic-text/60 mb-2">{event.description}</p>
        </div>
      </div>

      {/* Participation */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <span className="text-xs text-cosmic-text/40 font-mono">
          {event.participants}/{event.max_participants}
        </span>
      </div>

      {/* Rewards */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {event.rewards.slice(0, 2).map((reward, i) => (
            <div key={i} className="flex items-center gap-1">
              <Gift size={12} className="text-cosmic-gold" />
              <span className="text-[10px] text-cosmic-text/60">{reward}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onParticipate}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all"
        >
          Participate
          <ArrowRight size={10} />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Main Quest & Discovery System Component ──────────────────────────────────

export default function QuestDiscoverySystem() {
  const { profile } = useAuth();
  const worldState = useWorldState();
  const navigate = useNavigate();

  // Placeholder data - will be connected to real hooks
  const [worldQuests, setWorldQuests] = useState<WorldQuest[]>([]);
  const [discoveries, setDiscoveries] = useState<HiddenDiscovery[]>([]);
  const [adventures, setAdventures] = useState<CollaborativeAdventure[]>([]);
  const [festivals, setFestivals] = useState<KingdomEvent[]>([]);

  // TODO: Connect to real data hooks
  useEffect(() => {
    // Generate mock data from world engine
    if (worldState.active_festival) {
      setFestivals([worldState.active_festival as KingdomEvent]);
    }

    // Generate world quests
    const worldQuest = worldEngine.generateWorldQuest();
    if (worldQuest) {
      setWorldQuests([worldQuest]);
    }

    // Generate discoveries
    const discovery = worldEngine.generateHiddenDiscovery();
    if (discovery) {
      setDiscoveries([discovery]);
    }

    // Generate collaborative adventures
    const adventure = worldEngine.generateCollaborativeAdventure();
    if (adventure) {
      setAdventures([adventure]);
    }
  }, [worldState]);

  const handleJoinQuest = () => {
    navigate("/quests");
  };

  const handleDiscover = () => {
    navigate("/kingdom/quest-grounds");
  };

  const handleJoinAdventure = () => {
    navigate("/kingdom");
  };

  const handleParticipate = () => {
    navigate("/kingdom/celebration-square");
  };

  return (
    <div className="space-y-4">
      {/* World Quests */}
      {worldQuests.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Globe size={18} className="text-cosmic-gold" />
            <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
              WORLD QUESTS
            </h3>
          </div>
          <div className="space-y-3">
            {worldQuests.map((quest, i) => (
              <WorldQuestCard 
                key={quest.id} 
                quest={quest} 
                onJoin={handleJoinQuest} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Hidden Discoveries */}
      {discoveries.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Compass size={18} className="text-cosmic-terracotta" />
            <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
              HIDDEN DISCOVERIES
            </h3>
          </div>
          <div className="space-y-3">
            {discoveries.map((discovery, i) => (
              <HiddenDiscoveryCard 
                key={discovery.id} 
                discovery={discovery} 
                onDiscover={handleDiscover} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Collaborative Adventures */}
      {adventures.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Users size={18} className="text-blue-400" />
            <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
              COLLABORATIVE ADVENTURES
            </h3>
          </div>
          <div className="space-y-3">
            {adventures.map((adventure, i) => (
              <CollaborativeAdventureCard 
                key={adventure.id} 
                adventure={adventure} 
                onJoin={handleJoinAdventure} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Festival Events */}
      {festivals.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={18} className="text-cosmic-terracotta" />
            <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider">
              FESTIVAL EVENTS
            </h3>
          </div>
          <div className="space-y-3">
            {festivals.map((event, i) => (
              <FestivalEventCard 
                key={event.id} 
                event={event} 
                onParticipate={handleParticipate} 
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {worldQuests.length === 0 && discoveries.length === 0 && adventures.length === 0 && festivals.length === 0 && (
        <div className="cosmic-card p-8 text-center">
          <Sparkles size={32} className="text-cosmic-gold/40 mx-auto mb-3" />
          <p className="text-sm text-cosmic-text/60">
            The realm is peaceful. Check back later for quests and discoveries.
          </p>
        </div>
      )}
    </div>
  );
}