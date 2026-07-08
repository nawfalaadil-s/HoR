import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  PartyPopper, Music, Trophy, Star, Heart, Gift,
  ChevronRight, Sparkles, Zap
} from "lucide-react";
import { toast } from "sonner";

export default function CelebrationSquare() {
  const [celebrationCount, setCelebrationCount] = useState(847);
  const [festivalEnergy, setFestivalEnergy] = useState(92);

  useEffect(() => {
    const interval = setInterval(() => {
      setCelebrationCount(prev => prev + Math.floor(Math.random() * 3));
      setFestivalEnergy(prev => {
        const change = Math.random() * 10 - 5;
        return Math.max(70, Math.min(100, prev + change));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Festive animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-pink-500/10" />
        
        {/* Confetti particles */}
        {[...Array(25)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              background: `linear-gradient(135deg, 
                ${['#ff6b9d', '#c44dff', '#ff9d6b', '#6bb5ff', '#ffd93d'][i % 5]} 
                ${['40', '40', '40', '40', '40'][i % 5]})`
            }}
            initial={{
              x: Math.random() * 100 + "%",
              y: "-10%",
              opacity: 0,
            }}
            animate={{
              y: ["-10%", "110%"],
              x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              rotate: [0, 360],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 6 + Math.random() * 4,
              repeat: Infinity,
              delay: Math.random() * 3,
            }}
          />
        ))}

        {/* Sparkle effects */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: `${10 + i * 8}%`,
              top: `${20 + (i % 3) * 25}%`,
            }}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.3,
            }}
          >
            <Sparkles size={20} className="text-pink-400/50" />
          </motion.div>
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
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-pink-500/30 to-purple-500/30 
              border-2 border-pink-500/40 flex items-center justify-center
              shadow-2xl shadow-pink-500/30">
              <PartyPopper size={56} className="text-pink-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-pink-300 via-purple-300 to-pink-300 bg-clip-text text-transparent mb-4">
            CELEBRATION SQUARE
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Where joy and achievements are celebrated. Join the festivities, 
            honor accomplishments, and share in collective happiness.
          </p>
        </motion.div>

        {/* Festival Energy Meter */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-pink-500/10 to-purple-500/10 
            border-2 border-pink-500/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.3, 1],
                  }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <Zap size={32} className="text-pink-400" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Festival Energy</h3>
                  <p className="text-sm text-cosmic-text/60">Collective celebration level</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-pink-400">
                  {Math.round(festivalEnergy)}%
                </div>
                <div className="text-xs text-cosmic-text/50">Electric</div>
              </div>
            </div>

            <div className="h-3 bg-cosmic-space/40 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-pink-500 to-purple-500"
                animate={{ width: `${festivalEnergy}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Celebration Areas */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: Trophy,
              title: "Event Plaza",
              description: "Join scheduled celebrations and ceremonies",
              events: 12,
              color: "from-pink-500/20 to-purple-500/20",
              borderColor: "border-pink-500/30"
            },
            {
              icon: Star,
              title: "Achievement Stage",
              description: "Showcase your accomplishments to the kingdom",
              events: 45,
              color: "from-purple-500/20 to-indigo-500/20",
              borderColor: "border-purple-500/30"
            },
            {
              icon: Music,
              title: "Festival Grounds",
              description: "Dance, sing, and enjoy live performances",
              events: 8,
              color: "from-pink-500/20 to-rose-500/20",
              borderColor: "border-pink-500/30"
            },
            {
              icon: Gift,
              title: "Gift Exchange",
              description: "Share tokens of appreciation with friends",
              events: 23,
              color: "from-purple-500/20 to-pink-500/20",
              borderColor: "border-purple-500/30"
            },
            {
              icon: Heart,
              title: "Gratitude Garden",
              description: "Express thanks and spread positivity",
              events: 67,
              color: "from-rose-500/20 to-pink-500/20",
              borderColor: "border-rose-500/30"
            },
            {
              icon: PartyPopper,
              title: "Memory Lane",
              description: "Relive past celebrations and milestones",
              events: 34,
              color: "from-pink-500/20 to-purple-500/20",
              borderColor: "border-pink-500/30"
            }
          ].map((area, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.info(`${area.title} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${area.color} 
                border ${area.borderColor} p-6 group overflow-hidden cursor-pointer`}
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
                    <area.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20 
                    text-xs text-cosmic-text/60">
                    {area.events} events
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {area.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {area.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Join</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Live Celebrations Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
            <div className="flex items-center gap-3 mb-4">
              <PartyPopper size={20} className="text-pink-400" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Live Celebrations
              </h3>
            </div>
            
            <div className="space-y-3">
              {[
                { user: "Alex", celebration: "earned the Creative Master badge", time: "now" },
                { user: "Jordan", celebration: "completed 100 quests", time: "2m ago" },
                { user: "Sam", celebration: "hosted a community event", time: "5m ago" },
                { user: "Riley", celebration: "reached Level 50", time: "8m ago" }
              ].map((celebration, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <motion.div
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  >
                    <PartyPopper size={16} className="text-pink-400" />
                  </motion.div>
                  <span className="text-cosmic-text/80">
                    <span className="font-semibold text-cosmic-text">{celebration.user}</span>
                    {" "}{celebration.celebration}
                  </span>
                  <span className="text-xs text-cosmic-text/40 ml-auto">{celebration.time}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Celebration Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full 
            bg-cosmic-space/20 border border-cosmic-gold/20">
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                rotate: [0, 180, 360]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <PartyPopper size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{celebrationCount.toLocaleString()}</span> celebrations and counting
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}