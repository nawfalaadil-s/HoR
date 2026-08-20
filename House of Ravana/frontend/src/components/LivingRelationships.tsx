import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart, Users, Star, Shield, Gift, ChevronRight,
  CheckCircle2, Circle, Sparkles, Trophy, Flame,
  BookOpen, MessageCircle, ArrowRight, X
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { MotionWrapper } from "@/components/MotionWrapper";
import { useAuth } from "@/contexts/AuthContext";
import { getRelationships } from "@/services/onboardingApi";

interface Relationship {
  id: string;
  user_b: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
  relationship_type: string;
  trust_level: string;
  trust_score: number;
  total_interactions: number;
  times_helped_each_other: number;
  collaborations_completed: number;
  last_interaction: string;
  shared_quests: any[];
  memories: any[];
  milestones: any[];
}

interface TrustLevel {
  current_level: string;
  trust_score: number;
  next_level: string;
  progress_to_next: number;
}

export default function LivingRelationships() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"all" | "close" | "companions">("all");
  const [selectedRelationship, setSelectedRelationship] = useState<Relationship | null>(null);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadRelationships = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await getRelationships(Number(user.id));
        if (active) {
          setRelationships(data);
        }
      } catch (err) {
        if (active) {
          console.error("Failed to load relationships", err);
          setError("Unable to load your connections right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadRelationships();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const getTrustLevelColor = (level: string) => {
    switch (level) {
      case "acquaintance": return "text-cosmic-text/40";
      case "friend": return "text-blue-400";
      case "close_friend": return "text-cosmic-gold";
      case "trusted": return "text-cosmic-terracotta";
      case "bonded": return "text-purple-400";
      case "lifelong": return "text-cosmic-gold";
      default: return "text-cosmic-text/60";
    }
  };

  const getTrustLevelIcon = (level: string) => {
    switch (level) {
      case "acquaintance": return Circle;
      case "friend": return Users;
      case "close_friend": return Heart;
      case "trusted": return Shield;
      case "bonded": return Star;
      case "lifelong": return Trophy;
      default: return Circle;
    }
  };

  const filteredRelationships = relationships.filter(rel => {
    if (activeTab === "close") {
      return ["close_friend", "trusted", "bonded", "lifelong"].includes(rel.trust_level);
    }
    if (activeTab === "companions") {
      return rel.relationship_type === "companion";
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Tab Navigation */}
      <div className="flex gap-2">
        {[
          { value: "all", label: "All Connections", icon: Users },
          { value: "close", label: "Close Friends", icon: Heart },
          { value: "companions", label: "Companions", icon: Star },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${
              activeTab === tab.value
                ? "bg-cosmic-gold/10 border border-cosmic-gold/30 text-cosmic-gold"
                : "text-cosmic-text/50 hover:text-cosmic-text/70"
            }`}
          >
            <tab.icon size={16} />
            <span className="text-xs font-mono tracking-wider">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Relationships List */}
      <div className="space-y-3">
        {filteredRelationships.map((relationship) => {
          const TrustIcon = getTrustLevelIcon(relationship.trust_level);
          const trustColor = getTrustLevelColor(relationship.trust_level);
          
          return (
            <div
              key={relationship.id}
              onClick={() => setSelectedRelationship(relationship)}
              className="p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/20 cursor-pointer transition-all duration-300 hover:scale-[1.01]"
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center">
                  {relationship.user_b.avatar_url ? (
                    <img src={relationship.user_b.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                  ) : (
                    <span className="text-cosmic-gold font-bold font-orbitron">
                      {relationship.user_b.display_name?.[0]?.toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-cosmic-text">
                      {relationship.user_b.display_name}
                    </h3>
                    <TrustIcon size={14} className={trustColor} />
                    <span className={`text-[10px] font-mono capitalize ${trustColor}`}>
                      {relationship.trust_level.replace(/_/g, ' ')}
                    </span>
                  </div>
                  
                  <p className="text-xs text-cosmic-text/60 mb-2">
                    @{relationship.user_b.username}
                  </p>

                  {/* Trust Score Bar */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                        style={{ width: `${relationship.trust_score}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-cosmic-text/40 font-mono">
                      {relationship.trust_score}%
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-[10px] text-cosmic-text/50">
                    <span className="flex items-center gap-1">
                      <MessageCircle size={10} />
                      {relationship.total_interactions} interactions
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart size={10} />
                      {relationship.times_helped_each_other} helped
                    </span>
                    <span className="flex items-center gap-1">
                      <Sparkles size={10} />
                      {relationship.collaborations_completed} collabs
                    </span>
                  </div>
                </div>

                <ChevronRight size={16} className="text-cosmic-text/30" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Relationship Detail Modal */}
      {selectedRelationship && (
        <MotionWrapper>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-cosmic-space/80 backdrop-blur-xl">
            <GlassCard className="p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center">
                    {selectedRelationship.user_b.avatar_url ? (
                      <img src={selectedRelationship.user_b.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                    ) : (
                      <span className="text-cosmic-gold font-bold font-orbitron text-2xl">
                        {selectedRelationship.user_b.display_name?.[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-orbitron font-bold text-cosmic-text mb-1">
                      {selectedRelationship.user_b.display_name}
                    </h3>
                    <p className="text-xs text-cosmic-text/60 mb-2">
                      @{selectedRelationship.user_b.username}
                    </p>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const TrustIcon = getTrustLevelIcon(selectedRelationship.trust_level);
                        return <TrustIcon size={14} className={getTrustLevelColor(selectedRelationship.trust_level)} />;
                      })()}
                      <span className={`text-xs font-mono capitalize ${getTrustLevelColor(selectedRelationship.trust_level)}`}>
                        {selectedRelationship.trust_level.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRelationship(null)}
                  className="p-2 rounded-lg hover:bg-cosmic-gold/10 transition-colors"
                >
                  <X size={20} className="text-cosmic-text/60" />
                </button>
              </div>

              {/* Trust Score */}
              <div className="mb-6 p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-orbitron text-cosmic-gold uppercase tracking-wider">
                    Trust Level
                  </span>
                  <span className="text-sm font-semibold text-cosmic-text">
                    {selectedRelationship.trust_score}%
                  </span>
                </div>
                <div className="h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                    style={{ width: `${selectedRelationship.trust_score}%` }}
                  />
                </div>
              </div>

              {/* Journey Together */}
              <div className="mb-6">
                <h4 className="text-xs font-orbitron text-cosmic-gold uppercase tracking-wider mb-3">
                  Journey Together
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-cosmic-space/30 text-center">
                    <MessageCircle size={20} className="text-cosmic-gold mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.total_interactions}
                    </p>
                    <p className="text-[10px] text-cosmic-text/60">Interactions</p>
                  </div>
                  <div className="p-3 rounded-lg bg-cosmic-space/30 text-center">
                    <Heart size={20} className="text-cosmic-terracotta mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.times_helped_each_other}
                    </p>
                    <p className="text-[10px] text-cosmic-text/60">Times Helped</p>
                  </div>
                  <div className="p-3 rounded-lg bg-cosmic-space/30 text-center">
                    <Sparkles size={20} className="text-blue-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.collaborations_completed}
                    </p>
                    <p className="text-[10px] text-cosmic-text/60">Collaborations</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <GlassButton
                  variant="gradient"
                  onClick={() => navigate(`/journey/${selectedRelationship.user_b.username}`)}
                  className="flex-1"
                >
                  <BookOpen size={16} />
                  View Journey
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  onClick={() => navigate(`/messages?user=${selectedRelationship.user_b.username}`)}
                  className="flex-1"
                >
                  <MessageCircle size={16} />
                  Send Message
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </MotionWrapper>
      )}
    </div>
  );
}