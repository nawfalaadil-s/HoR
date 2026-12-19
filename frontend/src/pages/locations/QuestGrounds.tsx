/**
 * Quest Grounds Location Page
 * @route /kingdom/quest-grounds
 * Kingdom location featuring challenges, quests, and skill-building activities.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useAuth } from "@/context/AuthContext";
import { useLeaderboard } from "@/hooks";
import { getKingdomDashboard } from "@/services/kingdomApi";

function LeaderboardBadge({ rank }: { rank: number }) {
  const Icon = rank === 1 ? Trophy : rank === 2 ? Medal : Award;
  const color = rank === 1 ? "text-cosmic-gold" : rank === 2 ? "text-cosmic-terracotta/70" : "text-cosmic-terracotta";
  return <Icon size={20} className={color} aria-hidden="true" />;
}

export default function QuestGrounds() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: leaderboardData, isLoading: leaderboardLoading } = useLeaderboard(user?.id);
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [quests, setQuests] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    let active = true;
    getKingdomDashboard()
      .then((dash) => {
        if (!active) return;
        setStreak(dash.kingdom?.daily_streak || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleQuestComplete = async (questId: string) => {
    try {
      // Handle quest completion
    } catch {
      // Error handled silently
    }
  };

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Quest animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Quest glowing orbs */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-3 bg-cosmic-terracotta/20 rounded-full opacity-40"
            style={{
              left: Math.random() * 100 + "%",
              top: Math.random() * 100 + "%",
            }}
            animate={{ 
              y: [Math.random() * -100, Math.random() * 100, Math.random() * -100],
              scale: [1, 1.5, 1],
              opacity: [0.4, 0.2, 0.4],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 8, delay: i * 0.2 } }}
          />
        ))}

        {/* Quest completion particles */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-cosmic-gold/30 rounded-full opacity-50"
            style={{
              left: Math.random() * 100 + "%",
              top: Math.random() * 100 + "%",
            }}
            animate={{ 
              y: [0, 50, 0],
              opacity: [1, 0.5, 1],
              scale: [1, 1.5, 1],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 6, delay: i * 0.3 } }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-12">
        {/* Quests Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <motion.h2
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: .3 }}
            className="inline-block mb-4 text-4xl md:text-6xl font-orbitron font-bold text-cosmic-gold"
          >
            QUEST GROUNDS
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto mt-4">
            Embark on challenges and build your skills through quests.
          </p>
        </motion.div>

        {/* Quest Stats */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Target size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Active Quests</h3>
              <p className="text-sm text-muted-foreground">{quests.length}</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Zap size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Completed Today</h3>
              <p className="text-sm text-muted-foreground">{completedCount}</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Medal size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Streak</h3>
              <p className="text-sm text-muted-foreground">{streak} days</p>
            </div>
          </div>
        </motion.div>

        {/* Quests List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="space-y-4"
        >
          {quests.length === 0 ? (
            <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border text-center">
              <p className="text-cosmic-text/70 no-quests">No active quests. Check back later!</p>
            </div>
          ) : quests.map((quest, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: .3, reduceMotion ? { duration: 0 } : { duration: .5 }}}
              whileHover={{ scale: 1.02 }}
              className={`relative padd-4 border-b border-border last:border-0 transition-${durationClass}`}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-bg bg-cosmic-gold/20 flex items-center justify-center flex-shrink-0">
                  <Sword size={20} className="text-cosmic-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-orbitron font-bold text-cosmic-text">{quest.title}</h4>
                  <p className="text-sm text-muted-foreground">{quest.description}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <LeaderboardBadge rank={quest.rank} />
                    <span className="text-cosmic-text/60 text-xs">{quest.reward} ⭐</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-12"
        >
          <h3 className="font-orbitron font-bold text-cosmic-text mb-4">Leaderboard</h3>
          {isLoading ? (
            <p className="text-cosmic-text/70">Loading leaderboard...</p>
          ) : leaderboardData?.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {leaderboardData.map((entry, i) => (
                <div key={entry.rank} className="relative rounded-xl bg-cosmic-terracotta/10 p-3 transition-${durationClass}">
                  <LeaderboardBadge rank={entry.rank} />
                  <span className="text-cosmic-text font-medium">{entry.name}</span>
                  <span className="text-cosmic-text/60 text-sm">{entry.score} pts</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-cosmic-text/70">No leaderboard data available</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}