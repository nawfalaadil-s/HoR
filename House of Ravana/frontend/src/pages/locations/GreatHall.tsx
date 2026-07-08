import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Castle, Users, MessageCircle, Trophy, Crown,
  Sparkles, ChevronRight, BookOpen, Mic
} from "lucide-react";
import { toast } from "sonner";

export default function GreatHall() {
  const [activeStories] = useState(3);
  const [wisdomQuotes] = useState([
    "The kingdom grows stronger when we share our stories",
    "Every voice adds a new thread to our tapestry",
    "In the Great Hall, all are welcome",
    "Wisdom flows where stories are shared"
  ]);
  const [currentQuote, setCurrentQuote] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentQuote((prev) => (prev + 1) % wisdomQuotes.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Majestic animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-indigo-500/10 to-purple-500/10" />
        
        {/* Floating light orbs */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-3 bg-gradient-to-r from-purple-400/40 to-indigo-400/40 rounded-full blur-md"
            initial={{
              x: Math.random() * 100 + "%",
              y: Math.random() * 100 + "%",
              scale: 0,
            }}
            animate={{
              y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 5 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Crown motifs */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-purple-500/10"
            style={{
              left: `${10 + i * 15}%`,
              top: `${20 + (i % 3) * 30}%`,
            }}
            animate={{
              y: [0, -20, 0],
              rotate: [0, 10, -10, 0],
            }}
            transition={{
              duration: 4 + i,
              repeat: Infinity,
            }}
          >
            <Crown size={40} />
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
              y: [0, -10, 0],
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-purple-500/30 to-indigo-500/30 
              border-2 border-purple-500/40 flex items-center justify-center
              shadow-2xl shadow-purple-500/30">
              <Castle size={56} className="text-purple-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-purple-300 via-indigo-300 to-purple-300 bg-clip-text text-transparent mb-4">
            GREAT HALL
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            The heart of your kingdom where stories unfold, wisdom is shared, 
            and community gatherings bring everyone together.
          </p>
        </motion.div>

        {/* Rotating Wisdom Quote */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-purple-500/10 to-indigo-500/10 
            border-2 border-purple-500/30 p-8 md:p-12 overflow-hidden">
            
            <div className="relative z-10 text-center">
              <motion.div
                key={currentQuote}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-6"
              >
                <BookOpen size={48} className="text-purple-400 mx-auto mb-4" />
                <p className="text-xl md:text-2xl text-cosmic-text/90 font-light italic max-w-3xl mx-auto leading-relaxed">
                  "{wisdomQuotes[currentQuote]}"
                </p>
              </motion.div>

              <div className="flex items-center justify-center gap-2">
                {wisdomQuotes.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      i === currentQuote ? "w-8 bg-purple-400" : "w-4 bg-purple-400/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Hall Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: MessageCircle,
              title: "Story Circles",
              description: "Share your tales in intimate gathering spaces",
              participants: activeStories,
              color: "from-purple-500/20 to-violet-500/20",
              borderColor: "border-purple-500/30"
            },
            {
              icon: Mic,
              title: "Wisdom Sharing",
              description: "Teach and learn from fellow kingdom members",
              participants: 12,
              color: "from-indigo-500/20 to-blue-500/20",
              borderColor: "border-indigo-500/30"
            },
            {
              icon: Users,
              title: "Community Gatherings",
              description: "Join scheduled events and celebrations",
              participants: 45,
              color: "from-violet-500/20 to-purple-500/20",
              borderColor: "border-violet-500/30"
            },
            {
              icon: Trophy,
              title: "Achievement Showcase",
              description: "Display your kingdom accomplishments",
              participants: 8,
              color: "from-yellow-500/20 to-amber-500/20",
              borderColor: "border-yellow-500/30"
            },
            {
              icon: Crown,
              title: "Leadership Council",
              description: "Connect with kingdom leaders and guides",
              participants: 5,
              color: "from-amber-500/20 to-orange-500/20",
              borderColor: "border-amber-500/30"
            },
            {
              icon: Sparkles,
              title: "Hall of Memories",
              description: "Relive cherished moments from your journey",
              participants: 23,
              color: "from-pink-500/20 to-rose-500/20",
              borderColor: "border-pink-500/30"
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
                  <div className="flex items-center gap-1 text-xs text-cosmic-text/50">
                    <Users size={12} />
                    <span>{feature.participants}</span>
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {feature.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {feature.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Enter Hall</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Active Now Indicator */}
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
              <Sparkles size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{activeStories + 88}</span> members in the Great Hall now
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}