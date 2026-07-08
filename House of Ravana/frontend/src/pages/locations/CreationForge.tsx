import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Hammer, Palette, Code, Image, Music,
  ChevronRight, Sparkles, Zap, Layers
} from "lucide-react";
import { toast } from "sonner";

export default function CreationForge() {
  const [activeProjects] = useState(47);
  const [forgeTemperature, setForgeTemperature] = useState(2400);

  useEffect(() => {
    const interval = setInterval(() => {
      setForgeTemperature(prev => {
        const change = Math.random() * 100 - 50;
        return Math.max(2000, Math.min(2800, prev + change));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Energetic animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-orange-500/10 to-red-500/10" />
        
        {/* Forge sparks */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-gradient-to-r from-orange-400 to-red-400 rounded-full"
            initial={{
              x: "50%",
              y: "60%",
              opacity: 0,
            }}
            animate={{
              y: [0, -30 - Math.random() * 50],
              x: [0, (Math.random() - 0.5) * 100],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 1 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Heat waves */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 bg-gradient-to-t from-orange-500/5 to-transparent"
            animate={{
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.4,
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
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-red-500/30 to-orange-500/30 
              border-2 border-red-500/40 flex items-center justify-center
              shadow-2xl shadow-red-500/30">
              <Hammer size={56} className="text-red-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-red-300 via-orange-300 to-red-300 bg-clip-text text-transparent mb-4">
            CREATION FORGE
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Where ideas transform into reality. Harness the power of creation 
            and bring your imagination to life.
          </p>
        </motion.div>

        {/* Forge Temperature Gauge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-red-500/10 to-orange-500/10 
            border-2 border-red-500/30 p-8 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.2, 1],
                  }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <Zap size={32} className="text-orange-400" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Forge Temperature</h3>
                  <p className="text-sm text-cosmic-text/60">Creative energy level</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-orange-400">
                  {Math.round(forgeTemperature)}°
                </div>
                <div className="text-xs text-cosmic-text/50">Fahrenheit</div>
              </div>
            </div>

            <div className="mt-4 h-3 bg-cosmic-space/40 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-orange-500 to-red-500"
                animate={{ width: `${((forgeTemperature - 2000) / 800) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Creation Studios */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: Palette,
              title: "Visual Arts Studio",
              description: "Create stunning visuals and digital artwork",
              projects: 234,
              color: "from-red-500/20 to-orange-500/20",
              borderColor: "border-red-500/30"
            },
            {
              icon: Code,
              title: "Code Workshop",
              description: "Build applications and digital experiences",
              projects: 456,
              color: "from-orange-500/20 to-amber-500/20",
              borderColor: "border-orange-500/30"
            },
            {
              icon: Music,
              title: "Sound Laboratory",
              description: "Compose music and audio experiences",
              projects: 123,
              color: "from-red-500/20 to-pink-500/20",
              borderColor: "border-red-500/30"
            },
            {
              icon: Image,
              title: "Photo Darkroom",
              description: "Edit and enhance your photographs",
              projects: 567,
              color: "from-orange-500/20 to-yellow-500/20",
              borderColor: "border-orange-500/30"
            },
            {
              icon: Layers,
              title: "3D Forge",
              description: "Model and render three-dimensional creations",
              projects: 89,
              color: "from-red-500/20 to-rose-500/20",
              borderColor: "border-red-500/30"
            },
            {
              icon: Sparkles,
              title: "Idea Incubator",
              description: "Develop and refine your concepts",
              projects: 345,
              color: "from-orange-500/20 to-red-500/20",
              borderColor: "border-orange-500/30"
            }
          ].map((studio, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.info(`${studio.title} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${studio.color} 
                border ${studio.borderColor} p-6 group overflow-hidden cursor-pointer`}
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
                    <studio.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20 
                    text-xs text-cosmic-text/60">
                    {studio.projects} projects
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {studio.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {studio.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Enter Studio</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Active Projects Counter */}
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
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <Sparkles size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{activeProjects}</span> active projects in the forge
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}