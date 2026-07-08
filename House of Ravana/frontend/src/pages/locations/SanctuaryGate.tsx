import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Sun, Heart, Sparkles, ChevronRight,
  Calendar, Zap
} from "lucide-react";
import { toast } from "sonner";

export default function SanctuaryGate() {
  const [timeOfDay, setTimeOfDay] = useState<"dawn" | "day" | "dusk" | "night">("day");
  const [blessings] = useState<string[]>([
    "May your day be filled with creativity",
    "New connections await you",
    "Your journey continues to inspire",
    "Wisdom guides your path"
  ]);
  const [dailyBlessing, setDailyBlessing] = useState<string>("");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 8) setTimeOfDay("dawn");
    else if (hour >= 8 && hour < 17) setTimeOfDay("day");
    else if (hour >= 17 && hour < 20) setTimeOfDay("dusk");
    else setTimeOfDay("night");

    // Select daily blessing based on date
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
    setDailyBlessing(blessings[dayOfYear % blessings.length]);
  }, []);

  const timeThemes = {
    dawn: {
      gradient: "from-orange-300/20 to-pink-300/20",
      particles: "from-orange-400",
      icon: Sun,
      title: "Dawn Blessings"
    },
    day: {
      gradient: "from-amber-300/20 to-yellow-300/20",
      particles: "from-amber-400",
      icon: Sun,
      title: "Daylight Blessings"
    },
    dusk: {
      gradient: "from-purple-300/20 to-orange-300/20",
      particles: "from-purple-400",
      icon: Sparkles,
      title: "Dusk Blessings"
    },
    night: {
      gradient: "from-indigo-300/20 to-purple-300/20",
      particles: "from-indigo-400",
      icon: Sparkles,
      title: "Night Blessings"
    }
  };

  const theme = timeThemes[timeOfDay];
  const TimeIcon = theme.icon;

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Time-based animated background */}
      <div className="absolute inset-0">
        <div className={`absolute inset-0 bg-gradient-to-br ${theme.gradient} opacity-50`} />
        
        {/* Floating light orbs */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute w-2 h-2 bg-gradient-to-r ${theme.particles} rounded-full blur-sm`}
            initial={{
              x: Math.random() * 100 + "%",
              y: Math.random() * 100 + "%",
              opacity: 0,
            }}
            animate={{
              y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              x: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
              opacity: [0, 0.8, 0],
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-12">
        {/* Header with time-based icon */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <motion.div
            animate={{ 
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-500/30 to-orange-500/30 
              border-2 border-amber-500/40 flex items-center justify-center
              shadow-2xl shadow-amber-500/30">
              <TimeIcon size={48} className="text-amber-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-amber-300 via-yellow-200 to-orange-300 bg-clip-text text-transparent mb-4">
            SANCTUARY GATE
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            The grand entrance to your digital sanctuary. Here, light meets purpose, 
            and every visit begins with a blessing.
          </p>
        </motion.div>

        {/* Daily Blessing Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-amber-500/10 to-orange-500/10 
            border-2 border-amber-500/30 p-8 md:p-12 overflow-hidden">
            
            {/* Animated rays */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute top-0 left-1/2 w-px h-full bg-gradient-to-b from-amber-400/20 to-transparent"
                  style={{ 
                    transform: `rotate(${i * 45}deg)`,
                    transformOrigin: 'top center'
                  }}
                  animate={{
                    opacity: [0.2, 0.5, 0.2],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.2,
                  }}
                />
              ))}
            </div>

            <div className="relative z-10 text-center">
              <motion.div
                animate={{ 
                  scale: [1, 1.05, 1],
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="inline-block mb-6"
              >
                <Heart size={48} className="text-amber-400" />
              </motion.div>

              <h2 className="text-2xl md:text-3xl font-orbitron font-bold text-amber-300 mb-4">
                {theme.title}
              </h2>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-xl md:text-2xl text-cosmic-text/90 font-light italic max-w-3xl mx-auto leading-relaxed"
              >
                "{dailyBlessing}"
              </motion.p>

              <div className="mt-6 flex items-center justify-center gap-4 text-xs text-cosmic-text/50">
                <span className="flex items-center gap-2">
                  <Calendar size={12} />
                  {new Date().toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Entry Rituals */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {[
            {
              icon: Sun,
              title: "Morning Ritual",
              description: "Start your day with intention and purpose",
              action: "Set Daily Intentions",
              color: "from-amber-500/20 to-yellow-500/20",
              borderColor: "border-amber-500/30"
            },
            {
              icon: Heart,
              title: "Gratitude Practice",
              description: "Reflect on what brings you joy",
              action: "Express Gratitude",
              color: "from-rose-500/20 to-pink-500/20",
              borderColor: "border-rose-500/30"
            },
            {
              icon: Sparkles,
              title: "Mindful Entry",
              description: "Enter with presence and awareness",
              action: "Begin Mindfully",
              color: "from-purple-500/20 to-indigo-500/20",
              borderColor: "border-purple-500/30"
            }
          ].map((ritual, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.success(`${ritual.action} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${ritual.color} 
                border ${ritual.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent 
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/20 
                  flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <ritual.icon size={24} className="text-cosmic-gold" />
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {ritual.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {ritual.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>{ritual.action}</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Welcome Message */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full 
            bg-cosmic-space/20 border border-cosmic-gold/20">
            <Zap size={16} className="text-cosmic-gold" />
            <p className="text-sm text-cosmic-text/70">
              You have arrived at the <span className="text-cosmic-gold font-semibold">Sanctuary Gate</span>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}