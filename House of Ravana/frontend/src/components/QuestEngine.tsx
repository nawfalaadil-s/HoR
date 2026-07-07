import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Target, Trophy, Clock, ChevronRight,
  CheckCircle2, Circle, Sparkles, Gift, Users,
  Globe, Heart, Shield, Flame, Zap, Award, X
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { MotionWrapper } from "@/components/MotionWrapper";
import { getKingdomAchievements, getKingdomDashboard, getWorldEvents } from "@/services/kingdomApi";

interface Quest {
  id: string;
  title: string;
  description: string;
  quest_type: string;
  category: string;
  difficulty: string;
  xp_reward: number;
  contribution_points: number;
  objectives: Array<{
    id: string;
    description: string;
    completed: boolean;
  }>;
  progress: number;
  max_progress: number;
  expires_at?: string;
  assigned_by: string;
  is_hidden?: boolean;
}

interface QuestStreak {
  streak_type: string;
  current_streak: number;
  longest_streak: number;
}

export default function QuestEngine() {
  const navigate = useNavigate();
  const [activeQuests, setActiveQuests] = useState<Quest[]>([]);
  const [availableQuests, setAvailableQuests] = useState<Quest[]>([]);
  const [streaks, setStreaks] = useState<QuestStreak[]>([]);
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [showQuestDetails, setShowQuestDetails] = useState(false);

  useEffect(() => {
    let active = true;

    const loadQuests = async () => {
      try {
        const [dashboard, achievements, events] = await Promise.all([
          getKingdomDashboard(),
          getKingdomAchievements({ completed: false }),
          getWorldEvents({ upcoming: true }),
        ]);

        if (!active) return;

        const liveActiveQuests: Quest[] = (achievements || []).slice(0, 3).map((achievement) => ({
          id: achievement.id,
          title: achievement.title,
          description: achievement.description,
          quest_type: achievement.achievement_type_display?.toLowerCase() || "daily",
          category: "kingdom",
          difficulty: achievement.target_value > 5 ? "hard" : "easy",
          xp_reward: achievement.xp_reward,
          contribution_points: achievement.target_value,
          objectives: [
            {
              id: `${achievement.id}-1`,
              description: achievement.description,
              completed: achievement.is_completed,
            },
          ],
          progress: achievement.current_progress,
          max_progress: achievement.target_value,
          expires_at: achievement.created_at,
          assigned_by: "kingdom",
        }));

        const liveAvailableQuests: Quest[] = (events || []).slice(0, 2).map((event) => ({
          id: event.id,
          title: event.title,
          description: event.description,
          quest_type: "world_event",
          category: "connecting",
          difficulty: event.participants_count > 10 ? "medium" : "easy",
          xp_reward: 75,
          contribution_points: event.participants_count,
          objectives: [
            { id: `${event.id}-1`, description: event.title, completed: false },
            { id: `${event.id}-2`, description: event.description, completed: false },
          ],
          progress: event.completion_percentage,
          max_progress: 100,
          assigned_by: "council",
        }));

        const liveStreaks: QuestStreak[] = [
          {
            streak_type: "daily",
            current_streak: Math.max(1, Math.round((dashboard.kingdom?.total_impact_score || 0) / 200)),
            longest_streak: Math.max(2, Math.round((dashboard.kingdom?.total_impact_score || 0) / 100)),
          },
          {
            streak_type: "weekly",
            current_streak: Math.max(1, dashboard.kingdom?.total_quests_completed || 0),
            longest_streak: Math.max(2, (dashboard.kingdom?.total_quests_completed || 0) + 1),
          },
        ];

        setActiveQuests(liveActiveQuests);
        setAvailableQuests(liveAvailableQuests);
        setStreaks(liveStreaks);
      } catch (error) {
        console.error("Failed to load quest data", error);
        setActiveQuests([]);
        setAvailableQuests([]);
        setStreaks([]);
      }
    };

    loadQuests();

    return () => {
      active = false;
    };
  }, []);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return "border-green-400/30 bg-green-400/5";
      case "medium": return "border-blue-400/30 bg-blue-400/5";
      case "hard": return "border-purple-400/30 bg-purple-400/5";
      case "epic": return "border-cosmic-gold/30 bg-cosmic-gold/5";
      case "legendary": return "border-cosmic-terracotta/30 bg-cosmic-terracotta/5";
      default: return "border-cosmic-gold/10 bg-white/[0.025]";
    }
  };

  const getQuestTypeIcon = (type: string) => {
    switch (type) {
      case "daily": return Clock;
      case "weekly": return Clock;
      case "seasonal": return Globe;
      case "friendship": return Heart;
      case "guild": return Users;
      case "world_event": return Sparkles;
      case "legendary": return Trophy;
      case "surprise": return Gift;
      case "mystery": return Shield;
      case "cassie_challenge": return Sparkles;
      default: return Target;
    }
  };

  const handleQuestClick = (quest: Quest) => {
    setSelectedQuest(quest);
    setShowQuestDetails(true);
  };

  const handleAcceptQuest = (quest: Quest) => {
    // Move from available to active
    setAvailableQuests(prev => prev.filter(q => q.id !== quest.id));
    setActiveQuests(prev => [...prev, { ...quest, status: "active" }]);
    setShowQuestDetails(false);
  };

  const formatTimeRemaining = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} remaining`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} remaining`;
    return "Expires soon";
  };

  return (
    <div className="space-y-4">
      {/* Quest Streaks */}
      {streaks.length > 0 && (
        <GlassCard className="p-4" glow>
          <div className="flex items-center gap-2 mb-3">
            <Flame size={16} className="text-cosmic-gold" />
            <span className="text-xs font-orbitron text-cosmic-gold uppercase tracking-wider">
              Quest Streaks
            </span>
          </div>
          <div className="flex gap-3">
            {streaks.map((streak) => (
              <div key={streak.streak_type} className="flex-1 p-3 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-cosmic-text/60 uppercase capitalize">
                    {streak.streak_type}
                  </span>
                  <Flame size={12} className="text-cosmic-terracotta" />
                </div>
                <p className="text-lg font-orbitron font-bold text-cosmic-text">
                  {streak.current_streak}
                </p>
                <p className="text-[9px] text-cosmic-text/40">
                  Best: {streak.longest_streak}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Active Quests */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-orbitron text-cosmic-gold uppercase tracking-wider">
            Active Quests ({activeQuests.length})
          </h3>
        </div>
        
        <div className="space-y-2">
          {activeQuests.map((quest) => {
            const TypeIcon = getQuestTypeIcon(quest.quest_type);
            const timeRemaining = formatTimeRemaining(quest.expires_at);
            
            return (
              <div
                key={quest.id}
                onClick={() => handleQuestClick(quest)}
                className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-[1.01] ${getDifficultyColor(quest.difficulty)}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="flex flex-col items-center gap-1">
                      <TypeIcon size={18} className="text-cosmic-gold" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[9px] font-mono text-cosmic-text/40 uppercase tracking-wider">
                          {quest.quest_type}
                        </span>
                        {quest.is_hidden && (
                          <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/20 text-cosmic-terracotta">
                            HIDDEN
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                        {quest.title}
                      </h4>
                      <p className="text-xs text-cosmic-text/60 line-clamp-2 mb-2">
                        {quest.description}
                      </p>
                      
                      {/* Progress Bar */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex-1 h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold transition-all duration-500"
                            style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-cosmic-text/40 font-mono">
                          {quest.progress}/{quest.max_progress}
                        </span>
                      </div>

                      {/* Objectives Preview */}
                      <div className="space-y-1">
                        {quest.objectives.slice(0, 2).map((obj) => (
                          <div key={obj.id} className="flex items-center gap-2">
                            {obj.completed ? (
                              <CheckCircle2 size={12} className="text-green-400" />
                            ) : (
                              <Circle size={12} className="text-cosmic-text/30" />
                            )}
                            <span className={`text-[10px] ${obj.completed ? 'text-cosmic-text/40 line-through' : 'text-cosmic-text/70'}`}>
                              {obj.description}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-cosmic-text/30 ml-2" />
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-cosmic-gold/10">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <Zap size={12} className="text-cosmic-gold" />
                      <span className="text-[10px] font-mono text-cosmic-text/60">
                        +{quest.xp_reward} XP
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Award size={12} className="text-cosmic-terracotta" />
                      <span className="text-[10px] font-mono text-cosmic-text/60">
                        +{quest.contribution_points} pts
                      </span>
                    </div>
                  </div>
                  {timeRemaining && (
                    <span className="text-[9px] font-mono text-cosmic-text/40">
                      {timeRemaining}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Available Quests */}
      {availableQuests.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-orbitron text-cosmic-text/60 uppercase tracking-wider">
              Available Quests ({availableQuests.length})
            </h3>
          </div>
          
          <div className="space-y-2">
            {availableQuests.map((quest) => {
              const TypeIcon = getQuestTypeIcon(quest.quest_type);
              
              return (
                <div
                  key={quest.id}
                  onClick={() => handleQuestClick(quest)}
                  className={`p-3 rounded-xl border border-dashed cursor-pointer transition-all duration-300 hover:scale-[1.01] ${getDifficultyColor(quest.difficulty)}`}
                >
                  <div className="flex items-start gap-3">
                    <TypeIcon size={16} className="text-cosmic-text/40 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[9px] font-mono text-cosmic-text/40 uppercase">
                          {quest.quest_type}
                        </span>
                        {quest.is_hidden && (
                          <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/20 text-cosmic-terracotta">
                            HIDDEN
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-medium text-cosmic-text/80 mb-1">
                        {quest.title}
                      </h4>
                      <p className="text-xs text-cosmic-text/50 line-clamp-2 mb-2">
                        {quest.description}
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Zap size={10} className="text-cosmic-gold/60" />
                          <span className="text-[9px] font-mono text-cosmic-text/50">
                            +{quest.xp_reward} XP
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Award size={10} className="text-cosmic-terracotta/60" />
                          <span className="text-[9px] font-mono text-cosmic-text/50">
                            +{quest.contribution_points} pts
                          </span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-cosmic-text/30" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quest Details Modal */}
      {showQuestDetails && selectedQuest && (
        <MotionWrapper>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-cosmic-space/80 backdrop-blur-xl">
            <GlassCard className="p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                    {(() => {
                      const Icon = getQuestTypeIcon(selectedQuest.quest_type);
                      return <Icon size={24} className="text-cosmic-gold" />;
                    })()}
                  </div>
                  <div>
                    <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-1">
                      {selectedQuest.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-mono text-cosmic-text/40 uppercase">
                        {selectedQuest.quest_type}
                      </span>
                      <span className="text-[8px] text-cosmic-text/20">•</span>
                      <span className="text-[9px] font-mono text-cosmic-text/40 capitalize">
                        {selectedQuest.difficulty}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setShowQuestDetails(false)}
                  className="p-2 rounded-lg hover:bg-cosmic-gold/10 transition-colors"
                >
                  <X size={20} className="text-cosmic-text/60" />
                </button>
              </div>

              <p className="text-sm text-cosmic-text/70 mb-4 leading-relaxed">
                {selectedQuest.description}
              </p>

              {/* Objectives */}
              <div className="mb-6">
                <h4 className="text-xs font-orbitron text-cosmic-gold uppercase tracking-wider mb-3">
                  Objectives
                </h4>
                <div className="space-y-2">
                  {selectedQuest.objectives.map((obj) => (
                    <div
                      key={obj.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-cosmic-space/30"
                    >
                      {obj.completed ? (
                        <CheckCircle2 size={16} className="text-green-400 mt-0.5" />
                      ) : (
                        <Circle size={16} className="text-cosmic-text/30 mt-0.5" />
                      )}
                      <span className={`text-sm ${obj.completed ? 'text-cosmic-text/40 line-through' : 'text-cosmic-text/80'}`}>
                        {obj.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rewards */}
              <div className="mb-6 p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/20">
                <h4 className="text-xs font-orbitron text-cosmic-gold uppercase tracking-wider mb-3">
                  Rewards
                </h4>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Zap size={16} className="text-cosmic-gold" />
                    <span className="text-sm font-semibold text-cosmic-text">
                      +{selectedQuest.xp_reward} XP
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award size={16} className="text-cosmic-terracotta" />
                    <span className="text-sm font-semibold text-cosmic-text">
                      +{selectedQuest.contribution_points} points
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                {activeQuests.find(q => q.id === selectedQuest.id) ? (
                  <GlassButton
                    variant="gradient"
                    onClick={() => navigate("/quest-grounds")}
                    className="flex-1"
                  >
                    <Target size={16} />
                    Continue Quest
                  </GlassButton>
                ) : (
                  <GlassButton
                    variant="gradient"
                    onClick={() => handleAcceptQuest(selectedQuest)}
                    className="flex-1"
                  >
                    <CheckCircle2 size={16} />
                    Accept Quest
                  </GlassButton>
                )}
                <GlassButton
                  variant="secondary"
                  onClick={() => setShowQuestDetails(false)}
                >
                  Close
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </MotionWrapper>
      )}
    </div>
  );
}
