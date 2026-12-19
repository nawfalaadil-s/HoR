/**
 * Celebration Square Location Page
 * @route /kingdom/celebration-square
 * Kingdom location highlighting community festivals, milestones, and shared joy.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { getKingdomDashboard, getWorldEvents, type WorldEvent } from "@/services/kingdomApi";
import { 
  PartyPopper, Music, Trophy, Star, Heart, Gift,
  ChevronRight, Sparkles, Zap
} from "lucide-react";

export default function CelebrationSquare() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [festivalEnergy, setFestivalEnergy] = useState<number>(0);
  const [worldEvents, setWorldEvents] = useState<WorldEvent[]>([]);
  const [totalCelebrations, setTotalCelebrations] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getKingdomDashboard(), getWorldEvents()])
      .then(([dashRes, eventsRes]) => {
        if (!active) return;
        if (dashRes.status === "fulfilled") {
          setFestivalEnergy(dashRes.value?.kingdom?.festival_energy ?? 0);
          setTotalCelebrations(dashRes.value?.kingdom?.total_celebrations ?? 0);
        }
        if (eventsRes.status === "fulfilled") {
          setWorldEvents(eventsRes.value);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Celebration animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Floating celebration orbs */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-3 h-3 bg-cosmic-terracotta/20 rounded-full opacity-40"
            style={{
              left: Math.random() * 100 + "%",
              top: Math.random() * 100 + "%",
            }}
            animate={{ 
              y: [Math.random() * -50, 100, Math.random() * -50],
              x: [Math.random() * -50, 0, Math.random() * 50],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 6, delay: i * 0.1 } }}
          />
        ))}

        {/* Party banners */}
        {[...Array(6)].map((_, i) => (
          <motion.rect
            key={i}
            className="rounded-lg bg-cosmic-terracotta/15 opacity-70"
            style={{
              left: `${20 + i * 18}%`,
              top: `${10 + (i % 3) * 20}%`,
              width: `${30 - i * 4}%`,
              height: `${15 - i * 3}%`,
            }}
            animate={{ opacity: [0, 1, 0.5] }}
            transition={{ delay: i * 0.2, reduceMotion ? { duration: 0 } : { duration: 2 } }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-12">
        {/* Celebration Header */}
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
            CELEBRATION SQUARE
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto mt-4">
            Join community festivities and celebrate milestones together.
          </p>
        </motion.div>

        {/* Festival Energy */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="mb-12"
        >
          <div className="relative rounded-3xl bg-cosmic-terracotta/10 border border-border p-6">
            <div className="flex items-center gap-4">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ reduceMotion ? { duration: 0 } : { duration: 8, ease: "linear" }, repeat: Infinity }}
                className="w-16 h-16 rounded-full bg-cosmic-gold/20 flex items-center justify-center"
              >
                <PartyPopper size={48} className="text-cosmic-gold" />
              </motion.div>
              <div>
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Festival Energy</h3>
                <p className="text-sm text-muted-foreground">Community celebration power</p>
              </div>
            </div>

            <div className="mt-4 h-3 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cosmic-gold"
                animate={{ width: `${festivalEnergy}%` }}
                transition={{ duration: .5 }}
              />
            </div>
          </div>
        </motion.div>

        {/* World Events */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="space-y-4"
        >
          {worldEvents.length === 0 ? (
            <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border text-center">
              <p className="text-cosmic-text/70 no-events">No upcoming events. Be the first to celebrate!</p>
            </div>
          ) : worldEvents.map((event, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: .5 + i * .1, reduceMotion ? { duration: 0 } : { duration: .5 }}}
              whileHover={{ scale: 1.02 }}
              className={`relative rounded-xl p-5 border border-border last:border-0 cursor-pointer transition-${durationClass}`}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-bg bg-cosmic-gold/20 flex items-center justify-center flex-shrink-0">
                  <Trophy size={20} className="text-cosmic-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-orbitron font-bold text-cosmic-text">{event.name}</h4>
                  <p className="text-sm text-muted-foreground">{event.description}</p>
                  <div className="mt-2 text-xs">
                    <span className="text-cosmic-gold font-orbitron">#{event.id}</span>
                    <span className="text-cosmic-text/60">· {event.date}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Celebration Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 grid grid-cols-3 gap-6"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-4 text-center">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 mx-auto">
              <Star size={24} className="text-cosmic-gold" />
            </div>
            <h4 className="font-orbitron font-bold text-cosmic-text mt-2">{totalCelebrations}</h4>
            <p className="text-cosmic-text/70">Total Celebrations</p>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-4 text-center">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 mx-auto">
              <Gift size={24} className="text-cosmic-gold" />
            </div>
            <h4 className="font-orbitron font-bold text-cosmic-text mt-2">Gifts Given</h4>
            <p className="text-cosmic-text/70">Shared joy</p>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-4 text-center">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 mx-auto">
              <Zap size={24} className="text-cosmic-gold" />
            </div>
            <h4 className="font-orbitron font-bold text-cosmic-text mt-2">Moments</h4>
            <p className="text-cosmic-text/70">Memories created</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}