/**
 * Guild District Location Page
 * @route /kingdom/guild-district
 * Kingdom location showcasing guild halls, alliances, and group collaboration.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Users, Shield, Network, UserPlus, MessageCircle,
  ChevronRight, Star, Heart
} from "lucide-react";
import { getGuilds, getKingdomDashboard, type Guild } from "@/services/kingdomApi";

export default function GuildDistrict() {
  const navigate = useNavigate();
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
          setFriendCount(dashRes.value.kingdom.total_friendships || 0);
          setMemberCount(dashRes.value.kingdom.total_members || 0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const guildCount = guilds.length;
  const activeNetworks = memberCount;

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Social animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-blue-500/10" />
        
        {/* Connection lines */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-px bg-blue-400/30"
            style={{
              width: "30%",
              left: `${10 + i * 10}%`,
              top: `${20 + i * 10}%`,
              transform: `rotate(${i * 22.5}deg)`,
            }}
            animate={{
              opacity: [0.2, 0.5, 0.2],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 3,
              delay: i * 0.3,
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
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 2, }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-blue-500/30
              border-2 border-blue-500/40 flex items-center justify-center
               ">
              <Users size={56} className="text-blue-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold
               text-cosmic-text  mb-4">
            GUILD DISTRICT
          </h1>
          
          <p className="text-cosmic-text/70 text-lg max-w-2xl mx-auto">
            Where communities and friendships flourish. Connect with like-minded 
            individuals and build lasting relationships.
          </p>
        </motion.div>

        {/* District Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          {[
            { label: "Active Guilds", value: loading ? "—" : guildCount, icon: Shield },
            { label: "Kingdom Citizens", value: loading ? "—" : activeNetworks, icon: Network },
            { label: "Friendships", value: loading ? "—" : friendCount, icon: UserPlus }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="relative rounded-2xl bg-blue-500/10
                border-2 border-blue-500/30 p-6 text-center overflow-hidden"
            >
              <div className="relative z-10">
                <stat.icon size={32} className="text-blue-400 mx-auto mb-3" />
                <div className="text-3xl font-orbitron font-bold text-cosmic-text mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* District Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {[
            {
              icon: Shield,
              title: "Guild Halls",
              description: "Join specialized communities centered around your interests",
              members: "50-500",
              color: "bg-blue-500/20",
              borderColor: "border-blue-500/30"
            },
            {
              icon: Network,
              title: "Friend Networks",
              description: "Build your personal network of kingdom connections",
              members: "Unlimited",
              color: "bg-cyan-500/20",
              borderColor: "border-cyan-500/30"
            },
            {
              icon: MessageCircle,
              title: "Group Chats",
              description: "Real-time conversations with your guild members",
              members: "25-100",
              color: "bg-blue-500/20",
              borderColor: "border-blue-500/30"
            },
            {
              icon: Star,
              title: "Collaborative Projects",
              description: "Work together on kingdom-wide initiatives",
              members: "10-50",
              color: "bg-cyan-500/20",
              borderColor: "border-cyan-500/30"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.02, y: -3 }}
              onClick={() => navigate(i === 1 ? "/friends" : i === 2 ? "/messages" : "/guilds")}
              className={`relative rounded-2xl ${feature.color}
                border ${feature.borderColor} p-6 group overflow-hidden cursor-pointer`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-14 h-14 rounded-xl bg-card border border-border
                    flex items-center justify-center  transition-transform">
                    <feature.icon size={28} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-card border border-border
                    text-xs text-muted-foreground">
                    {feature.members}
                  </div>
                </div>

                <h3 className="text-xl font-orbitron font-bold text-cosmic-text mb-2">
                  {feature.title}
                </h3>

                <p className="text-sm text-muted-foreground mb-4">
                  {feature.description}
                </p>

                <div className="flex items-center gap-2 text-xs text-cosmic-gold font-orbitron">
                  <span>Explore</span>
                  <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Active Guilds Directory Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-border p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <Heart size={20} className="text-cosmic-terracotta" />
                <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                  Featured Active Guilds
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/guilds")}
                className="text-xs text-cosmic-gold hover:underline font-orbitron"
              >
                View All Guilds
              </button>
            </div>
            
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading guild directory…</p>
            ) : guilds.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No guilds created yet. Visit Guilds to found the first community hall.
              </p>
            ) : (
              <div className="space-y-3">
                {guilds.slice(0, 4).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate(`/guilds/${g.slug}`)}
                    className="w-full flex items-center gap-3 text-sm text-left hover:bg-card/40 p-2 rounded-xl transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center shrink-0">
                      <Users size={14} className="text-blue-400" />
                    </div>
                    <span className="text-cosmic-text/80 truncate">
                      <span className="font-semibold text-cosmic-text">{g.name}</span>
                      {" · "}{g.guild_type_display}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto shrink-0">{g.member_count} members</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}