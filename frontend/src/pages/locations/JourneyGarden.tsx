/**
 * Journey Garden Location Page
 * @route /kingdom/journey-garden
 * Kingdom location reflecting personal growth, reflection, and mindful progress.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { 
  Flower, TreePine, Sprout, Sun, Cloud,
  ChevronRight, Heart, Star, Zap
} from "lucide-react";

export default function JourneyGarden() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [growthStage, setGrowthStage] = useState(3);
  const [seasonalFlowers, setSeasonalFlowers] = useState(12);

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
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Floating petals */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-cosmic-terracotta/50 rounded-full opacity-60"
            initial={{ x: Math.random() * 200 + "%", y: -20, opacity: 0 }}
            animate={{ 
              y: [100, 300, 100],
              x: [Math.random() * 200, Math.random() * 200, Math.random() * 200],
              opacity: [0, 0.8, 0],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 6 + Math.random() * 3, delay: Math.random() * 2 } }}
          />
        ))}

        {/* Growth zones */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-3xl bg-cosmic-terracotta/20 opacity-80"
            style={{
              left: `${20 + i * 16}%`,
              top: `${30 + (i % 3) * 25}%`,
              width: `${40 - i * 5}%`,
              height: `${40 - i * 5}%`,
            }}
            animate={{ opacity: [0, 1, 0.5] }}
            transition={{ delay: i * 0.1, reduceMotion ? { duration: 0 } : { duration: 2 }}}
          />
        ))}

      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-12">
        {/* Hero section */}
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
            JOURNEY GARDEN
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto mt-4">
            Cultivate your personal growth through mindful reflection and gentle progress.
          </p>
        </motion.div>

        {/* Growth Stage */}
        <motion.div
          initial {{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="mb-12"
        >
          <div className="relative rounded-3xl bg-cosmic-terracotta/10 border border-border p-6">
            <div className="flex items-center gap-4">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: .2 }}
                className="w-16 h-16 rounded-xl flex items-center justify-center"
              >
                <TreePine size={48} className="text-cosmic-terracotta" />
              </motion.div>
              <div>
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Growth Stage</h3>
                <p className="text-sm text-muted-foreground">Where are you on your journey?</p>
              </div>
            </div>

            <div className="mt-4 h-3 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cosmic-gold"
                animate={{ width: `${growthStage}0%` }}
                transition={{ duration: .5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* Seasonal Progress */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[
            { name: "Spring", count: setSeasonalFlowers, icon: Flower },
            { name: "Summer", count: 8, icon: Sun },
            { name: "Autumn", count: 5, icon: Cloud },
            { name: "Winter", count: 1, icon: TreePine },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: .5 + i * .1 }}
              whileHover={{ scale: 1.02 }}
              className={`relative rounded-xl ${reduceMotion ? 'p-6' : 'p-6 hover:scale-103'} border border-border cursor-pointer`}
            >
              <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center mx-auto">
                <item.icon size={28} className="text-cosmic-gold" />
              </div>
              <h4 className="text-center mt-2 font-orbitron text-cosmic-text">{item.name}</h4>
              <p className="text-center text-sm text-muted-foreground">{item.count} blossoms</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Mindful Tips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12"
        >
          <p className="text-cosmic-text/80 italic text-center text-lg">
            "The garden grows one seed at a time. Be patient with your progress."
          </p>
        </motion.div>
      </div>
    </div>
  );
}