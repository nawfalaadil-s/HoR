/**
 * Cassie's Library Location Page
 * @route /kingdom/cassies-library
 * Kingdom location focused on wisdom, lore, and guided knowledge.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { 
  BookOpen, Sparkles, Wand2, ScrollText, Lightbulb,
  ChevronRight, Star, Zap, Heart
} from "lucide-react";
import { getKingdomDashboard } from "@/services/kingdomApi";

export default function CassiesLibrary() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [wisdomLevel, setWisdomLevel] = useState(0);
  const [discoveriesCount, setDiscoveriesCount] = useState(0);

  useEffect(() => {
    let active = true;
    getKingdomDashboard()
      .then((dash) => {
        if (!active) return;
        setWisdomLevel(Math.max(0, Math.min(100, dash.kingdom.world_energy || 0)));
        setDiscoveriesCount(Array.isArray(dash.kingdom.discoveries_made) ? dash.kingdom.discoveries_made.length : 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Mystical animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Floating magical particles */}
        {[...Array(18)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-cosmic-gold/40 rounded-full "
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
              duration: .4,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Magical runes */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-cosmic-gold/10 font-serif text-4xl"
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
              duration: .8,
              }}
          >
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
            transition={{ duration: .3 }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-cosmic-gold/30
              border-2 border-cosmic-gold/40 flex items-center justify-center
               ">
              <BookOpen size={56} className="text-cosmic-gold" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold
               text-cosmic-text  mb-4">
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
          transition={{ delay: .2 }}
          className="mb-8"
        >
          <div className="relative rounded-3xl bg-cosmic-terracotta/10
            border-2 border-cosmic-terracotta/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate{{ { scale: [1, 1.2, 1] } }}
                  transition={{ duration: .2 }}
                >
                  <Sparkles size={32} className="text-cosmic-gold" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Wisdom Level</h3>
                  <p className="text-sm text-muted-foreground">Your magical attunement</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-cosmic-gold">
                  {Math.round(wisdomLevel)}%
                </div>
                <div className="text-xs text-muted-foreground">Enlightened</div>
              </div>
            </div>

            <div className="h-3 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cosmic-terracotta"
                animate={{ width: `${wisdomLevel}%` }}
                transition={{ duration: .5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Library Sections */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            {
              icon: ScrollText,
              title: "Ancient Tomes",
              description: "Access timeless wisdom from ages past",
              books: 1247,
              color: "bg-cosmic-gold/20",
              borderColor: "border-cosmic-gold/30"
            },
            {
              icon: Wand2,
              title: "Wisdom Oracle",
              description: "Seek guidance from mystical sources",
              books: 89,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Lightbulb,
              title: "Spell Books",
              description: "Learn transformative practices",
              books: 234,
              color: "bg-cosmic-gold/20",
              borderColor: "border-cosmic-gold/30"
            },
            {
              icon: Star,
              title: "Celestial Maps",
              description: "Navigate by the stars above",
              books: 56,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Heart,
              title: "Heart Chronicles",
              description: "Stories of love and connection",
              books: 432,
              color: "bg-cosmic-gold/20",
              borderColor: "border-cosmic-gold/30"
            },
            {
              icon: Zap,
              title: "Power Scrolls",
              description: "Unlock your inner potential",
              books: 167,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            }
          ].map((section, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: .5 + i * .1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => navigate("/cassie-guide")}
              className={`relative rounded-2xl ${section.color}
                border ${section.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${durationClass}">
                <div className="absolute inset-0
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform ${durationClass}" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-card border border-border
                    flex items-center justify-center  transition-transform">
                    <section.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-card border border-border
                    text-xs text-muted-foreground">
                    {section.books} books
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {section.title}
                </h3>

                <p className="text-sm text-muted-foreground mb-4">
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
          transition={{ delay: .6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-border p-6">
            <div className="flex items-center gap-3 mb-4">
              <BookOpen size={20} className="text-cosmic-gold" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Today's Wisdom
              </h3>
            </div>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: .8 }}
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
            bg-cosmic-space/20 border border-border">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: .4, ease: "linear" }}
            >
              <BookOpen size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{discoveriesCount}</span> sanctuary discoveries archived
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}