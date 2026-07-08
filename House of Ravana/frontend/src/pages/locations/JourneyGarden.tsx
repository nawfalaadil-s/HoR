import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Flower, TreePine, Sprout, Sun, Cloud,
  ChevronRight, Heart, Star, Zap
} from "lucide-react";
import { toast } from "sonner";

export default function JourneyGarden() {
  const [growthStage, setGrowthStage] = useState(3);
  const [seasonalFlowers] = useState(12);

  useEffect(() => {
    const interval = setInterval(() => {
      setGrowthStage(prev => (prev % 5) + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Peaceful animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-emerald-500/10 to-green-500/10" />
        
        {/* Floating petals */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full blur-sm"
            initial={{
              x: Math.random() * 100 + "%",
              y: "-10%",
              opacity: 0,
            }}
            animate={{
              y: ["-10%", "110%"],
              x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              rotate: [0, 360],
              opacity: [0, 0.7, 0],
            }}
            transition={{
              duration: 8 + Math.random() * 4,
              repeat: Infinity,
              delay: Math.random() * 3,
            }}
          />
        ))}

        {/* Gentle light rays */}
        {[...Array(4)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute top-0 w-32 h-full bg-gradient-to-b from-green-400/10 to-transparent"
            style={{
              left: `${20 + i * 20}%`,
              transform: `rotate(${i * 5 - 10}deg)`,
            }}
            animate={{
              opacity: [0.2, 0.4, 0.2],
            }}
            transition={{
              duration: 3,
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
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-green-500/30 to-emerald-500/30 
              border-2 border-green-500/40 flex items-center justify-center
              shadow-2xl shadow-green-500/30">
              <Flower size={56} className="text-green-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-green-300 via-emerald-300 to-green-300 bg-clip-text text-transparent mb-4">
            JOURNEY GARDEN
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Your personal path of growth and discovery. Nurture your journey 
            and watch your potential bloom.
          </p>
        </motion.div>

        {/* Growth Progress */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 
            border-2 border-green-500/30 p-8 overflow-hidden">
            
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    rotate: [0, 10, -10, 0],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Sprout size={32} className="text-green-400" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Growth Stage</h3>
                  <p className="text-sm text-cosmic-text/60">Your journey progress</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-green-400">
                  {growthStage}/5
                </div>
                <div className="text-xs text-cosmic-text/50">Current Stage</div>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              {[1, 2, 3, 4, 5].map((stage) => (
                <div key={stage} className="flex items-center">
                  <motion.div
                    animate={stage <= growthStage ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 1, repeat: Infinity }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                      stage <= growthStage
                        ? "bg-gradient-to-br from-green-500/30 to-emerald-500/30 border-green-400"
                        : "bg-cosmic-space/30 border-cosmic-gold/20"
                    }`}
                  >
                    {stage <= growthStage ? (
                      <TreePine size={24} className="text-green-400" />
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-cosmic-gold/30" />
                    )}
                  </motion.div>
                  {stage < 5 && (
                    <div className={`h-0.5 w-12 mx-2 ${
                      stage < growthStage ? "bg-green-400" : "bg-cosmic-gold/20"
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Garden Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: TreePine,
              title: "Growth Paths",
              description: "Follow personalized learning journeys",
              progress: 68,
              color: "from-green-500/20 to-emerald-500/20",
              borderColor: "border-green-500/30"
            },
            {
              icon: Star,
              title: "Milestone Trees",
              description: "Track your achievements and growth",
              progress: 45,
              color: "from-emerald-500/20 to-teal-500/20",
              borderColor: "border-emerald-500/30"
            },
            {
              icon: Heart,
              title: "Reflection Ponds",
              description: "Meditate on your experiences",
              progress: 82,
              color: "from-green-500/20 to-lime-500/20",
              borderColor: "border-green-500/30"
            },
            {
              icon: Sun,
              title: "Daily Rituals",
              description: "Build consistent positive habits",
              progress: 91,
              color: "from-emerald-500/20 to-green-500/20",
              borderColor: "border-emerald-500/30"
            },
            {
              icon: Cloud,
              title: "Wisdom Weather",
              description: "Learn from life's changing seasons",
              progress: 56,
              color: "from-teal-500/20 to-green-500/20",
              borderColor: "border-teal-500/30"
            },
            {
              icon: Flower,
              title: "Blooming Moments",
              description: "Celebrate your personal victories",
              progress: 73,
              color: "from-lime-500/20 to-emerald-500/20",
              borderColor: "border-lime-500/30"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.info(`${feature.title} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${feature.color} 
                border ${feature.borderColor} p-6 group overflow-hidden cursor-pointer`}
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
                    <feature.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="text-xs text-cosmic-text/50 font-orbitron">
                    {feature.progress}%
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {feature.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {feature.description}
                </p>

                <div className="h-1.5 bg-cosmic-space/40 rounded-full overflow-hidden mb-3">
                  <motion.div
                    className="h-full bg-gradient-to-r from-green-400 to-emerald-400"
                    initial={{ width: 0 }}
                    animate={{ width: `${feature.progress}%` }}
                    transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                  />
                </div>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Explore</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Garden Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full 
            bg-cosmic-space/20 border border-cosmic-gold/20">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Flower size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{seasonalFlowers}</span> flowers blooming in your garden
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}