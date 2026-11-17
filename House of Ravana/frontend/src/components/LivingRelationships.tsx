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
import { getRelationships, type Relationship } from "@/services/onboardingApi";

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
        const data = await getRelationships(user.id);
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
      case "acquaintance": return "text-muted-foreground";
      case "friend": return "text-cosmic-gold";
      case "close_friend": return "text-cosmic-gold";
      case "trusted": return "text-cosmic-terracotta";
      case "bonded": return "text-cosmic-terracotta";
      case "lifelong": return "text-cosmic-gold";
      default: return "text-muted-foreground";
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
        {([
          { value: "all", label: "All Connections", icon: Users },
          { value: "close", label: "Close Friends", icon: Heart },
          { value: "companions", label: "Companions", icon: Star },
        ] as const).map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors duration-300 ${
              activeTab === tab.value
                ? "bg-cosmic-gold/10 border border-border text-cosmic-gold"
                : "text-muted-foreground hover:text-cosmic-text/70"
            }`}
          >
            <tab.icon size={16} />
 <span className="text-xs font-sans tabular-nums ">{tab.label}</span>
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
              className="p-4 rounded-xl bg-cosmic-gold/5 border border-border cursor-pointer transition-colors duration-300 "
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center">
                  {relationship.partner_avatar_url ? (
                    <img src={relationship.partner_avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                  ) : (
                    <span className="text-cosmic-gold font-bold font-orbitron">
                      {relationship.partner_display_name?.[0]?.toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-cosmic-text">
                      {relationship.partner_display_name}
                    </h3>
                    <TrustIcon size={14} className={trustColor} />
                    <span className={`text-xs font-sans tabular-nums capitalize ${trustColor}`}>
                      {relationship.trust_level.replace(/_/g, ' ')}
                    </span>
                  </div>
                  
                  <p className="text-xs text-muted-foreground mb-2">
                    @{relationship.partner_username}
                  </p>

                  {/* Trust Score Bar */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 h-1.5 bg-card rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-cosmic-terracotta transition-[width] duration-500"
                        style={{ width: `${relationship.trust_score}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground font-sans tabular-nums">
                      {relationship.trust_score}%
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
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

                <ChevronRight size={16} className="text-muted-foreground" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Relationship Detail Modal */}
      {selectedRelationship && (
        <MotionWrapper>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-cosmic-space/80 ">
            <GlassCard className="p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center">
                    {selectedRelationship.partner_avatar_url ? (
                      <img src={selectedRelationship.partner_avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                    ) : (
                      <span className="text-cosmic-gold font-bold font-orbitron text-2xl">
                        {selectedRelationship.partner_display_name?.[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-orbitron font-bold text-cosmic-text mb-1">
                      {selectedRelationship.partner_display_name}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      @{selectedRelationship.partner_username}
                    </p>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const TrustIcon = getTrustLevelIcon(selectedRelationship.trust_level);
                        return <TrustIcon size={14} className={getTrustLevelColor(selectedRelationship.trust_level)} />;
                      })()}
                      <span className={`text-xs font-sans tabular-nums capitalize ${getTrustLevelColor(selectedRelationship.trust_level)}`}>
                        {selectedRelationship.trust_level.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRelationship(null)}
                  className="p-2 rounded-lg hover:bg-cosmic-gold/10 transition-colors"
                >
                  <X size={20} className="text-muted-foreground" />
                </button>
              </div>

              {/* Trust Score */}
              <div className="mb-6 p-4 rounded-xl bg-cosmic-gold/5 border border-border">
                <div className="flex items-center justify-between mb-2">
 <span className="text-xs font-orbitron text-cosmic-gold ">
                    Trust Level
                  </span>
                  <span className="text-sm font-semibold text-cosmic-text">
                    {selectedRelationship.trust_score}%
                  </span>
                </div>
                <div className="h-2 bg-card rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-cosmic-terracotta transition-[width] duration-500"
                    style={{ width: `${selectedRelationship.trust_score}%` }}
                  />
                </div>
              </div>

              {/* Journey Together */}
              <div className="mb-6">
 <h4 className="text-xs font-orbitron text-cosmic-gold mb-3">
                  Journey Together
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-card text-center">
                    <MessageCircle size={20} className="text-cosmic-gold mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.total_interactions}
                    </p>
                    <p className="text-xs text-muted-foreground">Interactions</p>
                  </div>
                  <div className="p-3 rounded-lg bg-card text-center">
                    <Heart size={20} className="text-cosmic-terracotta mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.times_helped_each_other}
                    </p>
                    <p className="text-xs text-muted-foreground">Times Helped</p>
                  </div>
                  <div className="p-3 rounded-lg bg-card text-center">
                    <Sparkles size={20} className="text-cosmic-gold mx-auto mb-1" />
                    <p className="text-lg font-bold text-cosmic-text">
                      {selectedRelationship.collaborations_completed}
                    </p>
                    <p className="text-xs text-muted-foreground">Collaborations</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <GlassButton
                  variant="gradient"
                  onClick={() => navigate(`/journey/${selectedRelationship.partner_username}`)}
                  className="flex-1"
                >
                  <BookOpen size={16} />
                  View Journey
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  onClick={() => navigate(`/messages?user=${selectedRelationship.partner_username}`)}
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