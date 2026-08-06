/**
 * Quests Page - Living Quest Dashboard
 * Shows available, active, and completed quests
 */

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserQuests, useCompleteQuest, useQuestStatusColor, useDifficultyColor, useTimeRemaining } from "@/hooks/useLivingEngine";
import { useGenerateQuest } from "@/hooks/useLivingEngine";
import type { QuestStatus } from "@/types/living-engine";
import { 
  Trophy, 
  Sparkles, 
  Clock, 
  CheckCircle, 
  RefreshCw,
  Star
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

type QuestFilter = "all" | "available" | "in_progress" | "completed";

type QuestSummary = {
  id: string;
  title: string;
  description: string;
  status: string;
  difficulty: string;
  difficulty_display: string;
  xp_reward: number;
  contribution_points: number;
  expires_at?: string;
  assignment_reason?: string;
};

function QuestCard({ quest, onComplete }: { quest: QuestSummary; onComplete: () => void }) {
  const statusColor = useQuestStatusColor(quest.status as QuestStatus);
  const difficultyColor = useDifficultyColor(quest.difficulty);
  const timeRemaining = useTimeRemaining(quest.expires_at);

  const isCompleted = quest.status === "completed";

  return (
    <div className="p-5 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-cosmic-text mb-1">{quest.title}</h3>
          <p className="text-xs text-cosmic-text/60 line-clamp-2">{quest.description}</p>
        </div>
        <div className="flex items-center gap-2 ml-3">
          <span className={`px-2 py-1 rounded-full text-xs font-mono bg-${difficultyColor}/10 text-${difficultyColor} border border-${difficultyColor}/20`}>
            {quest.difficulty_display}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-3 text-xs text-cosmic-text/40">
        <div className="flex items-center gap-1">
          <Trophy size={12} className="text-cosmic-gold" />
          <span>{quest.xp_reward} XP</span>
        </div>
        <div className="flex items-center gap-1">
          <Star size={12} />
          <span>{quest.contribution_points} points</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock size={12} />
          <span>{timeRemaining}</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className={`px-3 py-1 rounded-full text-xs font-mono bg-${statusColor}/10 text-${statusColor} border border-${statusColor}/20`}>
          {quest.status.replace('_', ' ')}
        </span>

        {!isCompleted && (
          <button
            onClick={onComplete}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-semibold hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
          >
            <CheckCircle size={14} />
            <span>COMPLETE</span>
          </button>
        )}

        {isCompleted && (
          <div className="flex items-center gap-2 text-cosmic-gold">
            <CheckCircle size={16} className="fill-current" />
            <span className="text-xs font-mono">COMPLETED</span>
          </div>
        )}
      </div>

      {quest.assignment_reason && (
        <div className="mt-3 pt-3 border-t border-cosmic-gold/10">
          <p className="text-xs text-cosmic-text/40 italic">
            {quest.assignment_reason}
          </p>
        </div>
      )}
    </div>
  );
}

export default function Quests() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<QuestFilter>("all");
  
  const { data: questsData, isLoading } = useUserQuests();
  const generateMutation = useGenerateQuest();
  const completeMutation = useCompleteQuest();

  const quests = questsData?.quests || [];

  const filteredQuests = quests.filter((quest: QuestSummary) => {
    if (filter === "all") return true;
    return quest.status === filter;
  });

  const handleComplete = (questId: string) => {
    completeMutation.mutate({ questId });
  };

  const handleGenerate = () => {
    if (user?.id) {
      generateMutation.mutate();
    }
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
                <Trophy size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h1 className="text-3xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  QUESTS
                </h1>
                <p className="text-xs text-cosmic-text/40 font-mono">
                  Your adventures in the kingdom
                </p>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generateMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
            >
              <RefreshCw size={16} className={generateMutation.isPending ? "animate-spin" : ""} />
              <span className="text-xs font-mono">NEW QUEST</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex gap-2 mb-6">
            {(["all", "available", "in_progress", "completed"] as QuestFilter[]).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-full text-xs font-mono transition-all duration-300 ${
                  filter === status
                    ? "bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/30"
                    : "text-cosmic-text/40 hover:text-cosmic-text/70 border border-transparent"
                }`}
              >
                {status.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="cosmic-card p-4 text-center">
              <div className="text-2xl font-orbitron font-bold text-cosmic-text">
                {quests.filter((q: QuestSummary) => q.status === "available").length}
              </div>
              <div className="text-xs text-cosmic-text/40">Available</div>
            </div>
            <div className="cosmic-card p-4 text-center">
              <div className="text-2xl font-orbitron font-bold text-cosmic-gold">
                {quests.filter((q: QuestSummary) => q.status === "in_progress" || q.status === "active").length}
              </div>
              <div className="text-xs text-cosmic-text/40">In Progress</div>
            </div>
            <div className="cosmic-card p-4 text-center">
              <div className="text-2xl font-orbitron font-bold text-cosmic-terracotta">
                {quests.filter((q: QuestSummary) => q.status === "completed").length}
              </div>
              <div className="text-xs text-cosmic-text/40">Completed</div>
            </div>
          </div>

          {/* Quests List */}
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="cosmic-card p-5 animate-pulse">
                  <div className="space-y-3">
                    <div className="h-4 w-3/4 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
                    <div className="h-3 w-full rounded-full bg-cosmic-text/5 skeleton-shimmer" />
                    <div className="h-3 w-1/2 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredQuests.length > 0 ? (
            <div className="space-y-4">
              {filteredQuests.map((quest: QuestSummary) => (
                <QuestCard 
                  key={quest.id} 
                  quest={quest} 
                  onComplete={() => handleComplete(quest.id)}
                />
              ))}
            </div>
          ) : (
            <div className="cosmic-card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                <Trophy size={32} className="text-cosmic-gold" />
              </div>
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                No quests yet
              </h3>
              <p className="text-sm text-cosmic-text/60 mb-6">
                Generate your first quest to begin your adventure
              </p>
              <button
                onClick={handleGenerate}
                className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-sm font-semibold hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300 mx-auto"
              >
                <Sparkles size={18} />
                <span>Generate Quest</span>
              </button>
            </div>
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}