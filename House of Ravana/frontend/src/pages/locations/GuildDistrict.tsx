import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Users, Shield, Network, UserPlus, MessageCircle,
  ChevronRight, Star, Heart
} from "lucide-react";

export default function GuildDistrict() {
  const [guildCount, setGuildCount] = useState(24);
  const [activeNetworks, setActiveNetworks] = useState(156);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Social animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-blue-500/10" />
        
        {/* Connection lines */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-px bg-gradient-to-r from-blue-400/30 to-cyan-400/30"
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
              repeat: Infinity,
              delay: i * 0.3,
            }}
          />
        ))}

        {/* Floating connection nodes */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full"
            initial={{
              x: Math.random() * 100 + "%",
              y: Math.random() * 100 + "%",
            }}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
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
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-block mb-4"
          >
            <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-blue-500/30 to-cyan-500/30 
              border-2 border-blue-500/40 flex items-center justify-center
              shadow-2xl shadow-blue-500/30">
              <Users size={56} className="text-blue-300" />
            </div>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-orbitron font-bold bg-gradient-to-r 
            from-blue-300 via-cyan-300 to-blue-300 bg-clip-text text-transparent mb-4">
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
            { label: "Active Guilds", value: guildCount, icon: Shield },
            { label: "Social Networks", value: activeNetworks, icon: Network },
            { label: "New Friends", value: "12", icon: UserPlus }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="relative rounded-2xl bg-gradient-to-br from-blue-500/10 to-cyan-500/10 
                border-2 border-blue-500/30 p-6 text-center overflow-hidden"
            >
              <div className="relative z-10">
                <stat.icon size={32} className="text-blue-400 mx-auto mb-3" />
                <div className="text-3xl font-orbitron font-bold text-cosmic-text mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-cosmic-text/60">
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
              color: "from-blue-500/20 to-cyan-500/20",
              borderColor: "border-blue-500/30"
            },
            {
              icon: Network,
              title: "Friend Networks",
              description: "Build your personal network of kingdom connections",
              members: "Unlimited",
              color: "from-cyan-500/20 to-teal-500/20",
              borderColor: "border-cyan-500/30"
            },
            {
              icon: MessageCircle,
              title: "Group Chats",
              description: "Real-time conversations with your guild members",
              members: "25-100",
              color: "from-blue-500/20 to-indigo-500/20",
              borderColor: "border-blue-500/30"
            },
            {
              icon: Star,
              title: "Collaborative Projects",
              description: "Work together on kingdom-wide initiatives",
              members: "10-50",
              color: "from-cyan-500/20 to-blue-500/20",
              borderColor: "border-cyan-500/30"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              whileHover={{ scale: 1.02, y: -3 }}
              className={`relative rounded-2xl bg-gradient-to-br ${feature.color} 
                border ${feature.borderColor} p-6 cursor-pointer group overflow-hidden`}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent 
                  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-14 h-14 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/20 
                    flex items-center justify-center group-hover:scale-110 transition-transform">
                    <feature.icon size={28} className="text-cosmic-gold" />
                  </div>
                  <div className="px-3 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20 
                    text-xs text-cosmic-text/60">
                    {feature.members}
                  </div>
                </div>

                <h3 className="text-xl font-orbitron font-bold text-cosmic-text mb-2">
                  {feature.title}
                </h3>

                <p className="text-sm text-cosmic-text/60 mb-4">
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

        {/* Social Activity Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <div className="rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Heart size={20} className="text-cosmic-terracotta" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
                Recent Connections
              </h3>
            </div>
            
            <div className="space-y-3">
              {[
                { user: "Alex", action: "joined", target: "Creative Guild", time: "2m ago" },
                { user: "Jordan", action: "started", target: "a new project", time: "5m ago" },
                { user: "Sam", action: "invited", target: "3 friends", time: "8m ago" }
              ].map((activity, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500/20 to-cyan-500/20 
                    border border-blue-500/30 flex items-center justify-center">
                    <Users size={14} className="text-blue-400" />
                  </div>
                  <span className="text-cosmic-text/80">
                    <span className="font-semibold text-cosmic-text">{activity.user}</span>
                    {" "}{activity.action}{" "}
                    <span className="text-cosmic-gold">{activity.target}</span>
                  </span>
                  <span className="text-xs text-cosmic-text/40 ml-auto">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}