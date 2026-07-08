import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Sword, Shield, Trophy, Target, Zap, Flame,
  ChevronRight, Star, Heart
} from "lucide-react";
import { toast } from "sonner";

export default function QuestGrounds() {
  const [activeQuests] = useState(23);
  const [battleEnergy, setBattleEnergy] = useState(850);

  useEffect(() => {
    const interval = setInterval(() => {
      setBattleEnergy(prev => {
        const change = Math.random() * 100 - 50;
        return Math.max(500, Math.min(1000, prev + change));
      });
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Adventurous animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 via-pink-500/10 to-rose-500/10" />
        
        {/* Battle energy particles */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-gradient-to-r from-rose-400 to-pink-400 rounded-full"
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
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Lightning effects */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent"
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
              repeat: Infinity,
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
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-rose-500/30 to-pink-500/30 
              border-2 border-rose-500/40 flex items-center justify-center
              shadow-2xl shadow-rose-500/30">
              <Sword size={56} className="text-rose-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-rose-300 via-pink-300 to-rose-300 bg-clip-text text-transparent mb-4">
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
          <div className="relative rounded-3xl bg-gradient-to-br from-rose-500/10 to-pink-500/10 
            border-2 border-rose-500/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.3, 1],
                  }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                >
                  <Flame size={32} className="text-rose-400" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Battle Energy</h3>
                  <p className="text-sm text-cosmic-text/60">Ready for adventure</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-rose-400">
                  {Math.round(battleEnergy)}
                </div>
                <div className="text-xs text-cosmic-text/50">Energy Points</div>
              </div>
            </div>

            <div className="h-3 bg-cosmic-space/40 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-rose-500 to-pink-500"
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
              color: "from-rose-500/20 to-pink-500/20",
              borderColor: "border-rose-500/30"
            },
            {
              icon: Shield,
              title: "Battle Arenas",
              description: "Test your skills against worthy opponents",
              quests: 12,
              difficulty: "Challenging",
              color: "from-pink-500/20 to-red-500/20",
              borderColor: "border-pink-500/30"
            },
            {
              icon: Trophy,
              title: "Treasure Hunts",
              description: "Discover hidden riches and rare artifacts",
              quests: 8,
              difficulty: "Expert",
              color: "from-rose-500/20 to-red-500/20",
              borderColor: "border-rose-500/30"
            },
            {
              icon: Zap,
              title: "Speed Challenges",
              description: "Race against time for glory",
              quests: 15,
              difficulty: "Fast",
              color: "from-pink-500/20 to-rose-500/20",
              borderColor: "border-pink-500/30"
            },
            {
              icon: Star,
              title: "Legendary Trials",
              description: "Face the ultimate tests of courage",
              quests: 3,
              difficulty: "Legendary",
              color: "from-red-500/20 to-rose-500/20",
              borderColor: "border-red-500/30"
            },
            {
              icon: Heart,
              title: "Bond Quests",
              description: "Strengthen connections through adventure",
              quests: 9,
              difficulty: "Cooperative",
              color: "from-rose-500/20 to-pink-500/20",
              borderColor: "border-rose-500/30"
            }
          ].map((questType, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.info(`${questType.title} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${questType.color} 
                border ${questType.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent 
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/20 
                    flex items-center justify-center group-hover:scale-110 transition-transform">
                    <questType.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20 
                    text-xs text-cosmic-text/60">
                    {questType.difficulty}
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {questType.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {questType.description}
                </p>

                <div className="flex items-between justify-between">
                  <div className="text-xs text-cosmic-text/50">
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
          <div className="rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Trophy size={20} className="text-yellow-400" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Top Adventurers
              </h3>
            </div>
            
            <div className="space-y-3">
              {[
                { rank: 1, name: "DragonSlayer", quests: 156, badge: "🥇" },
                { rank: 2, name: "ShadowHunter", quests: 142, badge: "🥈" },
                { rank: 3, name: "MysticBlade", quests: 138, badge: "🥉" }
              ].map((adventurer, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-rose-400/20">
                  <div className="text-2xl">{adventurer.badge}</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-cosmic-text">{adventurer.name}</div>
                    <div className="text-xs text-cosmic-text/60">{adventurer.quests} quests completed</div>
                  </div>
                  <Star size={14} className="text-yellow-400" />
                </div>
              ))}
            </div>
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
            bg-cosmic-space/20 border border-cosmic-gold/20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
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