/**
 * Sanctuary Gate Location Page
 * @route /kingdom/sanctuary-gate
 * Kingdom entrance welcoming arrivals with daily check-ins and orientation.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { 
  Sun, Heart, Sparkles, ChevronRight,
  Calendar, Zap
} from "lucide-react";

export default function SanctuaryGate() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [timeOfDay, setTimeOfDay] = useState<"dawn" | "day" | "dusk" | "night">("day");
  const [blessings, setBlessings] = useState<string[]>([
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

    // Set a daily blessing on first load
    let active = true;
    if (active) {
      setDailyBlessing(blessings[Math.floor(Math.random() * blessings.length)]);
    }
    return () => {
      active = false;
    };
  }, []);

  const blessingsByTime: Record<"dawn" | "day" | "dusk" | "night", string[]> = {
    dawn: ["The dawn brings new possibilities", "Morning light guides your way", "Start your day with intention"],
    day: ["Creative energy flows throughout the day", "Your inspiration lights the path for others", "Make today count"],
    dusk: ["The sunset reflects on your achievements", "Wind down with gratitude for today's gifts", "Prepare for tomorrow's journey"],
    night: ["The night sky inspires dreams and reflection", "Rest well, your journey continues tomorrow", "The stars guide your path"],
  };

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Sanctuary animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Time of day indicators */}
        {[...Array(12)].map((_, i) => (
          <motion.circle
            key={i}
            className="no-pointer-events fill-cosmic-terracotta/10"
            cx={20 + Math.random() * 40}
            cy={20 + Math.random() * 40}
            r={5 + Math.random() * 5}
            animate={{ 
              cx: [20 + Math.random() * 40, 20 + Math.random() * 40],
              cy: [20 + Math.random() * 40, 20 + Math.random() * 40],
              r: [5, 10, 5],
              opacity: [0.3, 0.1, 0.3],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 6, delay: i * 0.3 } }}
          />
        ))}

        {/* Daily check-in pulses */}
        {[...Array(4)].map((_, i) => (
          <motion.rect
            key={i}
            className="rounded-bl-lg bg-cosmic-terracotta/15 opacity-70"
            x={10 + Math.random() * 30}
            y={10 + Math.random() * 30}
            width={30 + Math.random() * 20}
            height={30 + Math.random() * 20}
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 4, delay: i * 0.5 } }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-xl mx-auto px-4 py-12">
        {/* Sanctuary Header */}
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
            SANCTUARY GATE
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-xl mx-auto mt-4">
            Welcome home. Begin your journey with us.
          </p>
        </motion.div>

        {/* Time of Day Display */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="mb-12"
        >
          <div className="relative rounded-3xl bg-cosmic-terracotta/10 border border-border p-8">
            <div className="text-8xl font-orbitron font-bold text-cosmic-gold">{timeOfDay}</div>
            <p className="text-cosmic-text/70 mt-2 text-center">Time of day</p>
          </div>
        </motion.div>

        {/* Daily Blessing */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="mb-12"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-bg bg-cosmic-gold/20 flex items-center justify-center flex-shrink-0">
                <Heart size={24} className="text-cosmic-gold" />
              </div>
              <div>
                <h3 className="font-orbitron font-bold text-cosmic-text">Daily Blessing</h3>
                <p className="text-cosmic-text/70">{dailyBlessing}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Check-in Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 grid grid-cols-2 gap-4"
        >
          <div className="relative rounded-xl bg-cosmic-terracotta/10 p-4 text-center">
            <div className="w-10 h-10 rounded-full bg-cosmic-gold/20 mx-auto">
              <Calendar size={20} className="text-cosmic-gold" />
            </div>
            <h4 className="font-orbitron font-bold text-cosmic-text mt-2">Days Joined</h4>
            <p className="text-cosmic-text/70">Your membership duration</p>
          </div>

          <div className="relative rounded-xl bg-cosmic-terracotta/10 p-4 text-center">
            <div className="w-10 h-10 rounded-full bg-cosmic-gold/20 mx-auto">
              <Zap size={20} className="text-cosmic-gold" />
            </div>
            <h4 className="font-orbitron font-bold text-cosmic-text mt-2">Blessings Received</h4>
            <p className="text-cosmic-text/70">Guidance messages</p>
          </div>
        </motion.div>

        {/* Welcome CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-12"
        >
          <div className="relative rounded-3xl bg-cosmic-gold/20 p-8 border border-cosmic-gold/30 cursor-pointer hover:scale-103 transition-${durationClass}">
            <div className="text-center">
              <h3 className="font-orbitron font-bold text-cosmic-text mb-2">Welcome to the Kingdom</h3>
              <p className="text-cosmic-text/70">Begin your adventure with daily check-ins and community support</p>
              <ChevronRight size={24} className="text-cosmic-gold ml-2 group-hover:translate-x-2 transition-transform" />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}