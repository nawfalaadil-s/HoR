/**
 * Celebration Square Location Page
 * @route /kingdom/celebration-square
 * Kingdom location highlighting community festivals, milestones, and shared joy.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  PartyPopper, Music, Trophy, Star, Heart, Gift,
  ChevronRight, Sparkles, Zap
} from "lucide-react";
import { getKingdomDashboard, getWorldEvents, type WorldEvent } from "@/services/kingdomApi";

export default function CelebrationSquare() {
  const navigate = useNavigate();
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
          setFestivalEnergy(Math.max(0, Math.min(100, dashRes.value.kingdom.world_energy || 0)));
          setTotalCelebrations(dashRes.value.kingdom.total_quests_completed || 0);
        }
        if (eventsRes.status === "fulfilled") {
          setWorldEvents(eventsRes.value.slice(0, 4));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Festive animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-terracotta/10" />
        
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
              delay: i * 0.3,
            }}
          >
            <Sparkles size={20} className="text-cosmic-terracotta" />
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
            transition={{ duration: 2, }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-cosmic-terracotta/30
              border-2 border-cosmic-terracotta/30 flex items-center justify-center
               ">
              <PartyPopper size={56} className="text-cosmic-terracotta" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold
               text-cosmic-text  mb-4">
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
          <div className="relative rounded-3xl bg-cosmic-terracotta/10
            border-2 border-cosmic-terracotta/30 p-6 overflow-hidden">
            
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={{ 
                    scale: [1, 1.3, 1],
                  }}
                  transition={{ duration: 1, }}
                >
                  <Zap size={32} className="text-cosmic-terracotta" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Kingdom World Energy</h3>
                  <p className="text-sm text-muted-foreground">Live kingdom momentum across {totalCelebrations.toLocaleString()} completed milestones</p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-orbitron font-bold text-cosmic-terracotta">
                  {loading ? "—" : `${Math.round(festivalEnergy)}%`}
                </div>
                <div className="text-xs text-muted-foreground">Live Metric</div>
              </div>
            </div>

            <div className="h-3 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cosmic-terracotta"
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
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Star,
              title: "Achievement Stage",
              description: "Showcase your accomplishments to the kingdom",
              events: 45,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Music,
              title: "Festival Grounds",
              description: "Dance, sing, and enjoy live performances",
              events: 8,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Gift,
              title: "Gift Exchange",
              description: "Share tokens of appreciation with friends",
              events: 23,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: Heart,
              title: "Gratitude Garden",
              description: "Express thanks and spread positivity",
              events: 67,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            },
            {
              icon: PartyPopper,
              title: "Memory Lane",
              description: "Relive past celebrations and milestones",
              events: 34,
              color: "bg-cosmic-terracotta/20",
              borderColor: "border-cosmic-terracotta/30"
            }
          ].map((area, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -5 }}
              onClick={() => navigate(i === 0 ? "/achievements" : i === 1 ? "/kingdom" : "/impact")}
              className={`relative rounded-2xl ${area.color}
                border ${area.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-card border border-border
                    flex items-center justify-center  transition-transform">
                    <area.icon size={24} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-card border border-border
                    text-xs text-muted-foreground">
                    {area.events} events
                  </div>
                </div>

                <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                  {area.title}
                </h3>

                <p className="text-sm text-muted-foreground mb-4">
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

        {/* Live World Events Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-border p-6">
            <div className="flex items-center gap-3 mb-4">
              <PartyPopper size={20} className="text-cosmic-terracotta" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Kingdom Celebrations & Events
              </h3>
            </div>
            
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading community events…</p>
            ) : worldEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active world events at this moment. Check Community Council for upcoming gatherings.
              </p>
            ) : (
              <div className="space-y-3">
                {worldEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center gap-3 text-sm">
                    <PartyPopper size={16} className="text-cosmic-terracotta shrink-0" />
                    <span className="text-cosmic-text/80 truncate">
                      <span className="font-semibold text-cosmic-text">{ev.title}</span>
                      {" · "}{ev.event_type_display || ev.status_display}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto shrink-0">
                      {ev.participants_count} joined
                    </span>
                  </div>
                ))}
              </div>
            )}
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
            bg-cosmic-space/20 border border-border">
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                rotate: [0, 180, 360]
              }}
              transition={{ duration: 2, }}
            >
              <PartyPopper size={16} className="text-cosmic-gold" />
            </motion.div>
            <p className="text-sm text-cosmic-text/70">
              <span className="text-cosmic-gold font-semibold">{totalCelebrations.toLocaleString()}</span> milestones celebrated across the kingdom
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}