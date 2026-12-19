/**
 * Guild District Location Page
 * @route /kingdom/guild-district
 * Kingdom location showcasing guild halls, alliances, and group collaboration.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { getGuilds, getKingdomDashboard, type Guild } from "@/services/kingdomApi";
import { 
  Users, Shield, Network, UserPlus, MessageCircle,
  ChevronRight, Star, Heart
} from "lucide-react";

export default function GuildDistrict() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";

  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [friendCount, setFriendCount] = useState<number>(0);
  const [memberCount, setMemberCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getGuilds(), getKingdomDashboard()])
      .then(([guildsRes, dashRes]) => {
        if (!active) return;
        if (guildsRes.status === "fulfilled") {
          setGuilds(guildsRes.value);
        }
        if (dashRes.status === "fulfilled") {
          setFriendCount(dashRes.value?.kingdom?.friend_count || 0);
          setMemberCount(dashRes.value?.kingdom?.member_count || 0);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGuildJoin = async (guildId: string) => {
    try {
      // Handle guild join logic
    } catch {
      // Error handled silently
    }
  };

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Guild animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-cosmic-gold/10" />
        
        {/* Guild connection lines */}
        {[...Array(12)].map((_, i) => (
          <motion.line
            key={i}
            className="stroke-cosmic-gold/30"
            style={{
              x1: Math.random() * 100,
              y1: Math.random() * 100,
              x2: Math.random() * 100,
              y2: Math.random() * 100,
              strokeWidth: 1 + Math.random(),
            }}
            animate={{ 
              x1: [Math.random() * 100, Math.random() * 100],
              y1: [Math.random() * 100, Math.random() * 100],
              x2: [Math.random() * 100, Math.random() * 100],
              y2: [Math.random() * 100, Math.random() * 100],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 8, delay: i * 0.1 } }}
          />
        ))}

        {/* Active guild pulses */}
        {[...Array(4)].map((_, i) => (
          <motion.circle
            key={i}
            className="no-pointer-events fill-cosmic-terracotta/20"
            cx={10 + Math.random() * 40}
            cy={10 + Math.random() * 40}
            r={2 + Math.random() * 3}
            animate={{ 
              r: [2, 4, 2],
              opacity: [0.5, 0.2, 0.5],
            }}
            transition={{ reduceMotion ? { duration: 0 } : { duration: 4, delay: i * 0.5 } }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-12">
        {/* Guilds Header */}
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
            GUILD DISTRICT
          </motion.h2>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto mt-4">
            Form alliances and collaborate with fellow adventurers.
          </p>
        </motion.div>

        {/* Guild Stats */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: .2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Users size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Total Guilds</h3>
              <p className="text-sm text-muted-foreground">{guilds.length}</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <Shield size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">Total Members</h3>
              <p className="text-sm text-muted-foreground">{memberCount}</p>
            </div>
          </div>

          <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border">
            <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
              <UserPlus size={28} className="text-cosmic-gold" />
            </div>
            <div>
              <h3 className="text-xl font-orbitron font-bold text-cosmic-text">New Friends</h3>
              <p className="text-sm text-muted-foreground">{friendCount}</p>
            </div>
          </div>
        </motion.div>

        {/* Guild List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: .4 }}
          className="space-y-6"
        >
          {loading ? (
            <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border text-center">
              <p className="text-cosmic-text/70 loading">Loading guilds...</p>
            </div>
          ) : guilds.length === 0 ? (
            <div className="relative rounded-2xl bg-cosmic-terracotta/10 p-6 border border-border text-center">
              <p className="text-cosmic-text/70 no-guilds">No guilds found. Create one to get started!</p>
            </div>
          ) : guilds.map((guild, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: .5 + i * .1 }}
              whileHover={{ scale: 1.02 }}
              onTap={() => navigate(`/guild/${guild.id}`)}
              className={`relative rounded-2xl p-6 group hover:scale-103 border border-border cursor-pointer ${reduceMotion ? '' : ''}`}>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-bg bg-cosmic-gold/20 flex items-center justify-center flex-shrink-0">
                  <Shield size={20} className="text-cosmic-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-orbitron font-bold text-cosmic-text">{guild.name}</h4>
                  <p className="text-sm text-muted-foreground">{guild.description || 'No description'}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Create Guild CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center"
        >
          <div className="relative inline-block rounded-2xl bg-cosmic-gold/20 p-8 border border-cosmic-gold/30 cursor-pointer hover:scale-103 transition-${durationClass}">
            <div className="flex items-center gap-3">
              <Star size={28} className="text-cosmic-gold" />
              <div>
                <h3 className="font-orbitron font-bold text-cosmic-text">Create a Guild</h3>
                <p className="text-cosmic-text/70">Bring friends together under one banner</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}