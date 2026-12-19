/**
 * Quest Grounds Location Page
 * @route /kingdom/quest-grounds
 * Kingdom location featuring challenges, quests, and skill-building activities.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Sword, Shield, Trophy, Medal, Award, Target, Zap, Flame,
  ChevronRight, Star, Heart
} from "lucide-react";
import { getKingdomDashboard } from "@/services/kingdomApi";
import { useAuth } from "@/context/AuthContext";
import { useLeaderboard } from "@/hooks";

function LeaderboardBadge({ rank }: { rank: number }) {
  const Icon = rank === 1 ? Trophy : rank === 2 ? Medal : Award;
  const color = rank === 1 ? "text-cosmic-gold" : rank === 2 ? "text-cosmic-text/70" : "text-cosmic-terracotta";
  return <Icon size={20} className={color} aria-hidden="true" />;
}

export default function QuestGrounds() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: leaderboardData, isLoading: leaderboardLoading } = useLeaderboard(user?.id);
  const [activeQuests, setActiveQuests] = useState(0);
  const [battleEnergy, setBattleEnergy] = useState(0);

  useEffect(() => {
    let active = true;
    getKingdomDashboard()
      .then((dash) => {
        if (!active) return;
        setActiveQuests(dash.kingdom.total_quests_completed || 0);
        setBattleEnergy(Math.round((dash.kingdom.world_energy || 0) * 10));
      })
      .catch(() => {
        // Leave zeroed fallback when backend is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Adventurous animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-terracotta/10" />
        
        {/* Battle energy particles */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-cosmic-terracotta rounded-full"
            initial={{
              x: Math.random() * 100 + "%",
              y: Math.random() * 100 + "%",
              opacity: 0,
            }}
            animate={{
              y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Lightning effects */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-px "
            style={{
              width: "40%",
              left: `${30 + i * 20}%`,
              top: `${20 + i * 30}%`,
            }}
            animate={{
              scaleX: [0, 1, 0],
              opacity: [0, 0.8, 0],
            }}
            transition={{
              duration: 1.5,
              delay: i * 0.5,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <motion.div
            animate={{ 
              rotate: [0, 5, -5, 0],
            }}
            transition={{ duration: 2, }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-cosmic-terracotta/30
              border-2 border-cosmic-terracotta/30 flex items-center justify-center
               ">
              <Sword size={56} className="text-cosmic-terracotta" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold
               text-cosmic-text  mb-4">
            QUEST GROUNDS
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Challenges and adventures for the brave. Embark on epic quests, 
            battle formidable foes, and claim legendary rewards.
          </p>
        </motion.div>

        {/* Battle Energy Gauge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-cosmic-terracotta/10
            border-2 border-cosmic-terracotta/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.3, 1],
                  }}
                  transition={{ duration: 0.8, }}
                >
                  <Flame size={32} className="text-cosmic-terracotta" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Battle Energy</h3>
                  <p className="text-sm text-muted-foreground">Ready for adventure</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-cosmic-terracotta">
                  {Math.round(battleEnergy)}
                </div>
                <div className="text-xs text-muted-foreground">Energy Points</div>
              </div>
            </div>

            <div className="h-3 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cosmic-terracotta"
                animate={{ width: `${(battleEnergy / 1000) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Quest Types */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: Target,
              title: "Active Quests",
              description: "Current missions awaiting your valor",
              quests: activeQuests,
              difficulty: "Varies",
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Shield,
              title: "Battle Arenas",
              description: "Test your skills against worthy opponents",
              quests: 12,
              difficulty: "Challenging",
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Trophy,
              title: "Treasure Hunts",
              description: "Discover hidden riches and rare artifacts",
              quests: 8,
              difficulty: "Expert",
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Zap,
              title: "Speed Challenges",
              description: "Race against time for glory",
              quests: 15,
              difficulty: "Fast",
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Star,
              title: "Legendary Trials",
              description: "Face the ultimate tests of courage",
              quests: 3,
              difficulty: "Legendary",
              color: "bg-red-500/20",
              borderColor: "border-red-500/30"
            },
            {
              icon: Heart,
              title: "Bond Quests",
              description: "Strengthen connections through adventure",
              quests: 9,
              difficulty: "Cooperative",
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            }
          ].map((questType, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => navigate(i === 2 ? "/games" : "/journey")}
              className={`relative rounded-2xl ${questType.color}
                border ${questType.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-card border border-border
                    flex items-center justify-center  transition-transform">
                    <questType.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-card border border-border
                    text-xs text-muted-foreground">
                    {questType.difficulty}
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {questType.title}
                </h3>

                <p className="text-sm text-muted-foreground mb-4">
                  {questType.description}
                </p>

                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">
                    <span className="text-cosmic-gold font-semibold">{questType.quests}</span> available
                  </div>
                  <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                    <span>Accept</span>
                    <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Leaderboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-border p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <Trophy size={20} className="text-cosmic-gold" />
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                  Top Adventurers
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/leaderboards")}
                className="text-xs text-cosmic-gold hover:underline font-orbitron"
              >
                Full Leaderboard
              </button>
            </div>
            
            {leaderboardLoading ? (
              <p className="text-sm text-muted-foreground">Loading leaderboard…</p>
            ) : !leaderboardData?.top?.length ? (
              <p className="text-sm text-muted-foreground">
                No ranked adventurers yet. Complete quests or creations to earn points.
              </p>
            ) : (
              <div className="space-y-3">
                {leaderboardData.top.slice(0, 3).map((adventurer) => (
                  <button
                    key={adventurer.user_id}
                    type="button"
                    onClick={() => navigate(`/profile/${adventurer.user_id}`)}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-terracotta/30 hover:border-cosmic-gold/50 transition-colors"
                  >
                    <LeaderboardBadge rank={adventurer.rank} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-cosmic-text truncate">
                        {adventurer.profiles?.display_name || adventurer.profiles?.username || `Citizen #${adventurer.rank}`}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {adventurer.points.toLocaleString()} legacy points
                      </div>
                    </div>
                    <Star size={14} className="text-cosmic-gold shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Quest Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full 
            bg-cosmic-space/20 border border-border">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, ease: "linear" }}
            >
              <Sword size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{activeQuests}</span> quests await brave adventurers
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}