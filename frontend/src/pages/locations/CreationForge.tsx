/**
 * Creation Forge Location Page
 * @route /kingdom/creation-forge
 * Kingdom location dedicated to creative crafting and collaborative building.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { getKingdomDashboard } from "@/services/kingdomApi";
import { 
  Hammer, Palette, Code, Image, Music,
  ChevronRight, Sparkles, Zap, Layers
} from "lucide-react";

export default function CreationForge() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [forgeTemperature, setForgeTemperature] = useState(2000);
  const [totalCreations, setTotalCreations] = useState(0);

  useEffect(() => {
    let active = true;
    getKingdomDashboard()
      .then((dash) => {
        if (!active) return;
        const energy = Math.max(0, Math.min(100, dash.kingdom.world_energy || 0));
        setForgeTemperature(Math.round(2000 + energy * 8));
        setTotalCreations(dash.kingdom.total_creations || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleTemperatureChange = (temp: number) => {
    // Handle temperature adjustment
  };

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Forge animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Creative sparks */}
        {[...Array(25)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-cosmic-terracotta/30 rounded-full opacity-50"
            style={{
              left: Math.random() * 100 + "%",
              top: Math.random() * 100 + "%",
            }}
            animate={{ 
              y: [Math.random() * -100, 100, Math.random() * -100],
              opacity: [0.2, 0.8, 0.2],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 5, delay: i * 0.1 } }}
          />
        ))}

        {/* Forge temperature gauges */}
        {[...Array(4)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 bg-cosmic-terracotta/10 opacity-50"
            style={{
              left: `${25 + i * 25}%`,
              top: `${25 + (i % 2) * 30}%`,
              width: `20%`,
              height: `20%`,
            }}
            animate={{ opacity: [0, 1, 0.5] }}
            transition={{ delay: i * 0.3, reduceMotion ? { duration: 0 } : { duration: 2 } }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-12">
        {/* Forge Header */}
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
            CREATION FORGE
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto mt-4">
            Craft, build, and create alongside fellow artisans.
          </p>
        </motion.div>

        {/* Forge Stats */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Hammer size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Forge Temperature</h3>
              <p className="text-sm text-muted-foreground">{forgeTemperature}°K</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Palette size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Total Creations</h3>
              <p className="text-sm text-muted-foreground">{totalCreations}</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Image size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Active Projects</h3>
              <p className="text-sm text-muted-foreground">Currently crafting</p>
            </div>
          </div>
        </motion.div>

        {/* Creations List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="space-y-4"
        >
          {/* Creations would be populated from dashboard API data */}
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border cursor-pointer transition-${durationClass} hover:scale-103">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-bg bg-cosmic-gold/20 flex items-center justify-center flex-shrink-0">
                <Layers size={20} className="text-cosmic-gold" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-orbitron font-bold text-cosmic-text">Creative Project</h4>
                <p className="text-sm text-muted-foreground">Collaborative building in progress</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Temperature Control */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-12"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <h3 className="font-orbitron font-bold text-cosmic-text mb-4">Forge Temperature</h3>
            <div className="space-y-4">
              <button className="relative rounded-full bg-cosmic-gold/20 p-2 hover:bg-cosmic-gold/30 transition-${durationClass} flex items-center justify-center">
                <Zap size={20} className="text-cosmic-gold" />
                <span className="text-cosmic-text/70 ml-2">Cool Down</span>
              </button>
              <button className="relative rounded-full bg-cosmic-gold/20 p-2 hover:bg-cosmic-gold/30 transition-${durationClass} flex items-center justify-center">
                <Sparkles size={20} className="text-cosmic-gold" />
                <span className="text-cosmic-text/70 ml-2">Heat Up</span>
              </button>
              <div>
                <p className="text-cosmic-text font-medium">Current: {forgeTemperature}°K</p>
                <p className="text-cosmic-text/70">Optimal range: 2000-2500°K</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}