// ─── Quest & Discovery System ────────────────────────────────────────────────
// World quests, hidden discoveries, and community events

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedExperience } from "@/hooks/useLivingEngine";
import { useNavigate } from "react-router-dom";
import {
  Target, Compass, MapPin, Gift, Users, Calendar,
  Clock, Star, Trophy, ArrowRight, Sparkles, Eye, Globe,
  Crown, Gem, Search, type LucideIcon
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
      className="cosmic-card p-5 bg-cosmic-gold/10 border-border"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-cosmic-gold flex items-center justify-center shrink-0">
          <Globe size={24} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-sans  text-cosmic-gold ">
              World Quest
            </span>
            <span className="text-xs text-muted-foreground">•</span>
            <span className="text-xs text-muted-foreground capitalize">{quest.difficulty}</span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{quest.title}</h4>
          <p className="text-xs text-muted-foreground">{quest.description}</p>
        </div>
      </div>

      {/* Objectives */}
      <div className="space-y-2 mb-3">
        {quest.objectives.map((objective, i) => (
          <div key={objective.id} className="flex items-center gap-2">
            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
              objective.current >= objective.target 
                ? "bg-cosmic-gold border-border"
                : "border-cosmic-text/30"
            }`}>
              {objective.current >= objective.target && (
                <Star size={10} className="text-cosmic-space" />
              )}
            </div>
            <span className={`text-xs flex-1 ${
              objective.current >= objective.target 
                ? "text-muted-foreground line-through"
                : "text-cosmic-text/70"
            }`}>
              {objective.description}
            </span>
            <span className="text-xs text-muted-foreground font-sans tabular-nums">
              {objective.current}/{objective.target}
            </span>
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-2 bg-card rounded-full overflow-hidden">
          <div 
            className="h-full bg-cosmic-terracotta transition-[width] duration-500"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground font-sans tabular-nums">
          {Math.round(progress)}%
        </span>
      </div>

      {/* Rewards */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {quest.rewards.slice(0, 3).map((reward, i) => (
            <div key={i} className="flex items-center gap-1">
              <Gift size={12} className="text-cosmic-gold" />
              <span className="text-xs text-muted-foreground">{reward.description}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onJoin}
 className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-border text-cosmic-gold text-xs font-orbitron hover:bg-cosmic-gold/20 transition-colors"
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
    rare: "border-border",
    epic: "border-cosmic-terracotta/30",
    legendary: "border-cosmic-terracotta/40"
  };

  const rarityIcons: Record<HiddenDiscovery["rarity"], LucideIcon> = {
    common: Search,
    rare: Sparkles,
    epic: Gem,
    legendary: Crown,
  };

  const RarityIcon = rarityIcons[discovery.rarity];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`cosmic-card p-5 ${rarityColors[discovery.rarity]} border-2`}
    >
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          <RarityIcon size={28} className="text-cosmic-gold" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <MapPin size={12} className="text-cosmic-gold" />
            <span className="text-xs text-muted-foreground font-sans tabular-nums ">
              {discovery.location}
            </span>
            <span className="text-xs text-muted-foreground capitalize">•</span>
            <span className="text-xs text-cosmic-gold capitalize">{discovery.rarity}</span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{discovery.title}</h4>
          <p className="text-xs text-muted-foreground mb-3">{discovery.description}</p>

          {/* Requirements */}
          <div className="space-y-1 mb-3">
            {discovery.requirements.map((req, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border border-cosmic-text/30" />
                <span className="text-xs text-muted-foreground">{req}</span>
              </div>
            ))}
          </div>

          {/* Rewards preview */}
          <div className="flex items-center gap-2 mb-3">
            <Gift size={12} className="text-cosmic-gold" />
            <span className="text-xs text-muted-foreground">
              {discovery.rewards.map(r => r.description).join(", ")}
            </span>
          </div>

          <button 
            onClick={onDiscover}
 className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-cosmic-gold/10 border border-border text-cosmic-gold text-xs font-orbitron hover:bg-cosmic-gold/20 transition-colors"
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
      className="cosmic-card p-5 bg-cosmic-terracotta/10 border-border"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center shrink-0">
          <Users size={24} className="text-cosmic-space" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-sans  text-cosmic-gold ">
              Collaborative Adventure
            </span>
            <span className="text-xs text-muted-foreground">•</span>
            <span className="text-xs text-muted-foreground">
              {adventure.duration_hours}h
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{adventure.title}</h4>
          <p className="text-xs text-muted-foreground mb-2">{adventure.description}</p>
          
          {/* Participants */}
          <div className="flex items-center gap-2 mb-3">
            <Users size={12} className="text-cosmic-gold" />
            <span className="text-xs text-muted-foreground">
              {adventure.current_participants.length} / {adventure.participants_needed} participants
            </span>
          </div>
        </div>
      </div>

      {/* Phases */}
      <div className="space-y-2 mb-3">
        {adventure.phases.map((phase, i) => (
          <div key={phase.id} className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-card border border-border flex items-center justify-center text-xs font-sans text-cosmic-gold">
              {i + 1}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-cosmic-text">{phase.name}</p>
              <p className="text-xs text-muted-foreground">{phase.description}</p>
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
              <span className="text-xs text-muted-foreground">{reward.description}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onJoin}
 className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-border text-cosmic-gold text-xs font-orbitron hover:bg-cosmic-gold/20 transition-colors"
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
      className="cosmic-card p-5 bg-cosmic-terracotta/10 border-border"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center shrink-0">
          <Sparkles size={20} className="text-cosmic-space" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Calendar size={12} className="text-cosmic-gold" />
            <span className="text-xs text-muted-foreground font-sans tabular-nums ">
              {event.season} Festival
            </span>
          </div>
          <h4 className="text-sm font-bold text-cosmic-text mb-1">{event.title}</h4>
          <p className="text-xs text-muted-foreground mb-2">{event.description}</p>
        </div>
      </div>

      {/* Participation */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-2 bg-card rounded-full overflow-hidden">
          <div 
            className="h-full bg-cosmic-terracotta transition-[width] duration-500"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground font-sans tabular-nums">
          {event.participants}/{event.max_participants}
        </span>
      </div>

      {/* Rewards */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {event.rewards.slice(0, 2).map((reward, i) => (
            <div key={i} className="flex items-center gap-1">
              <Gift size={12} className="text-cosmic-gold" />
              <span className="text-xs text-muted-foreground">{reward}</span>
            </div>
          ))}
        </div>
        <button 
          onClick={onParticipate}
 className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 border border-border text-cosmic-gold text-xs font-orbitron hover:bg-cosmic-gold/20 transition-colors"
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
  const navigate = useNavigate();
  const { data: unifiedData } = useUnifiedExperience();

  const [worldQuests, setWorldQuests] = useState<WorldQuest[]>([]);
  const [discoveries, setDiscoveries] = useState<HiddenDiscovery[]>([]);
  const [adventures, setAdventures] = useState<CollaborativeAdventure[]>([]);
  const [festivals, setFestivals] = useState<KingdomEvent[]>([]);

  useEffect(() => {
    // Rely on real API data where available, otherwise gracefully empty.
    if (unifiedData?.kingdom_status?.active_world_events > 0) {
      // Logic to parse world events if provided directly
    }
  }, [unifiedData]);

const handleJoinQuest = () => {
    navigate("/kingdom/quest-grounds");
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
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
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
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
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
            <Users size={18} className="text-cosmic-terracotta" />
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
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
 <h3 className="text-sm font-orbitron font-bold text-cosmic-text ">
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
          <p className="text-sm text-muted-foreground">
            The realm is peaceful. Check back later for quests and discoveries.
          </p>
        </div>
      )}
    </div>
  );
}