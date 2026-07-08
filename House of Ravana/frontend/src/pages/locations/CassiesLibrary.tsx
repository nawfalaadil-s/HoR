import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  BookOpen, Sparkles, Wand2, ScrollText, Lightbulb,
  ChevronRight, Star, Zap, Heart
} from "lucide-react";
import { toast } from "sonner";

export default function CassiesLibrary() {
  const [wisdomLevel, setWisdomLevel] = useState(87);
  const [magicBooks] = useState(234);

  useEffect(() => {
    const interval = setInterval(() => {
      setWisdomLevel(prev => {
        const change = Math.random() * 10 - 5;
        return Math.max(0, Math.min(100, prev + change));
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Mystical animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 via-amber-500/10 to-yellow-500/10" />
        
        {/* Floating magical particles */}
        {[...Array(18)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-gradient-to-r from-yellow-400 to-amber-400 rounded-full blur-sm"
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

        {/* Magical runes */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-yellow-500/10 font-serif text-4xl"
            style={{
              left: `${10 + i * 12}%`,
              top: `${15 + (i % 4) * 20}%`,
            }}
            animate={{
              rotate: [0, 360],
              scale: [1, 1.2, 1],
              opacity: [0.1, 0.3, 0.1],
            }}
            transition={{
              duration: 8 + i,
              repeat: Infinity,
            }}
          >
            ✧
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
              rotate: [0, 5, -5, 0],
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-yellow-500/30 to-amber-500/30 
              border-2 border-yellow-500/40 flex items-center justify-center
              shadow-2xl shadow-yellow-500/30">
              <BookOpen size={56} className="text-yellow-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-yellow-300 via-amber-300 to-yellow-300 bg-clip-text text-transparent mb-4">
            CASSIE'S LIBRARY
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Ancient wisdom and magical guidance await. Discover enchanted knowledge 
            that illuminates your path forward.
          </p>
        </motion.div>

        {/* Wisdom Level Indicator */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-yellow-500/10 to-amber-500/10 
            border-2 border-yellow-500/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.2, 1],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Sparkles size={32} className="text-yellow-400" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Wisdom Level</h3>
                  <p className="text-sm text-cosmic-text/60">Your magical attunement</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-yellow-400">
                  {Math.round(wisdomLevel)}%
                </div>
                <div className="text-xs text-cosmic-text/50">Enlightened</div>
              </div>
            </div>

            <div className="h-3 bg-cosmic-space/40 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-yellow-500 to-amber-500"
                animate={{ width: `${wisdomLevel}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Library Sections */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: ScrollText,
              title: "Ancient Tomes",
              description: "Access timeless wisdom from ages past",
              books: 1247,
              color: "from-yellow-500/20 to-amber-500/20",
              borderColor: "border-yellow-500/30"
            },
            {
              icon: Wand2,
              title: "Wisdom Oracle",
              description: "Seek guidance from mystical sources",
              books: 89,
              color: "from-amber-500/20 to-orange-500/20",
              borderColor: "border-amber-500/30"
            },
            {
              icon: Lightbulb,
              title: "Spell Books",
              description: "Learn transformative practices",
              books: 234,
              color: "from-yellow-500/20 to-yellow-600/20",
              borderColor: "border-yellow-500/30"
            },
            {
              icon: Star,
              title: "Celestial Maps",
              description: "Navigate by the stars above",
              books: 56,
              color: "from-amber-500/20 to-yellow-500/20",
              borderColor: "border-amber-500/30"
            },
            {
              icon: Heart,
              title: "Heart Chronicles",
              description: "Stories of love and connection",
              books: 432,
              color: "from-yellow-500/20 to-orange-500/20",
              borderColor: "border-yellow-500/30"
            },
            {
              icon: Zap,
              title: "Power Scrolls",
              description: "Unlock your inner potential",
              books: 167,
              color: "from-amber-500/20 to-amber-600/20",
              borderColor: "border-amber-500/30"
            }
          ].map((section, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => toast.info(`${section.title} - Coming soon!`)}
              className={`relative rounded-2xl bg-gradient-to-br ${section.color} 
                border ${section.borderColor} p-6 group overflow-hidden cursor-pointer`}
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
                    <section.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20 
                    text-xs text-cosmic-text/60">
                    {section.books} books
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {section.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
                  {section.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Browse</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Daily Wisdom Quote */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
            <div className="flex items-center gap-3 mb-4">
              <BookOpen size={20} className="text-yellow-400" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Today's Wisdom
              </h3>
            </div>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-cosmic-text/80 italic text-center text-lg"
            >
              "The journey of a thousand miles begins with a single step, 
              but the library holds maps to every destination."
            </motion.p>
          </div>
        </motion.div>

        {/* Library Stats */}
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
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            >
              <BookOpen size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{magicBooks}</span> magical texts in the collection
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}