import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  Castle, DoorOpen, Users, Hammer, Flower, BookOpen, 
  Sword, PartyPopper, Sparkles, ChevronRight, Map,
  Compass, Star, Zap, Heart, Trophy, Music
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SanctuaryGate from "@/pages/locations/SanctuaryGate";
import GreatHall from "@/pages/locations/GreatHall";
import GuildDistrict from "@/pages/locations/GuildDistrict";
import CreationForge from "@/pages/locations/CreationForge";
import JourneyGarden from "@/pages/locations/JourneyGarden";
import CassiesLibrary from "@/pages/locations/CassiesLibrary";
import QuestGrounds from "@/pages/locations/QuestGrounds";
import CelebrationSquare from "@/pages/locations/CelebrationSquare";

// ─── Location Definitions ─────────────────────────────────────────────────────
const LOCATIONS = [
  {
    id: "sanctuary-gate",
    name: "Sanctuary Gate",
    path: "/kingdom/sanctuary-gate",
    icon: DoorOpen,
    color: "from-amber-500/20 to-orange-500/20",
    borderColor: "border-amber-500/30",
    glowColor: "shadow-amber-500/20",
    description: "The grand entrance to your digital sanctuary",
    atmosphere: "warm",
    features: ["Welcome Portal", "Daily Blessings", "Entry Rituals"],
  },
  {
    id: "great-hall",
    name: "Great Hall",
    path: "/kingdom/great-hall",
    icon: Castle,
    color: "from-purple-500/20 to-indigo-500/20",
    borderColor: "border-purple-500/30",
    glowColor: "shadow-purple-500/20",
    description: "The heart of your kingdom where stories unfold",
    atmosphere: "majestic",
    features: ["Story Circles", "Wisdom Sharing", "Community Gatherings"],
  },
  {
    id: "guild-district",
    name: "Guild District",
    path: "/kingdom/guild-district",
    icon: Users,
    color: "from-blue-500/20 to-cyan-500/20",
    borderColor: "border-blue-500/30",
    glowColor: "shadow-blue-500/20",
    description: "Where communities and friendships flourish",
    atmosphere: "social",
    features: ["Guild Halls", "Friend Networks", "Group Quests"],
  },
  {
    id: "creation-forge",
    name: "Creation Forge",
    path: "/kingdom/creation-forge",
    icon: Hammer,
    color: "from-red-500/20 to-orange-500/20",
    borderColor: "border-red-500/30",
    glowColor: "shadow-red-500/20",
    description: "Where ideas transform into reality",
    atmosphere: "energetic",
    features: ["Creative Studios", "Project Workshops", "Artisan Tools"],
  },
  {
    id: "journey-garden",
    name: "Journey Garden",
    path: "/kingdom/journey-garden",
    icon: Flower,
    color: "from-green-500/20 to-emerald-500/20",
    borderColor: "border-green-500/30",
    glowColor: "shadow-green-500/20",
    description: "Your personal path of growth and discovery",
    atmosphere: "peaceful",
    features: ["Growth Paths", "Milestone Trees", "Reflection Ponds"],
  },
  {
    id: "cassies-library",
    name: "Cassie's Library",
    path: "/kingdom/cassies-library",
    icon: BookOpen,
    color: "from-yellow-500/20 to-amber-500/20",
    borderColor: "border-yellow-500/30",
    glowColor: "shadow-yellow-500/20",
    description: "Ancient wisdom and magical guidance await",
    atmosphere: "mystical",
    features: ["Ancient Tomes", "Wisdom Oracle", "Spell Books"],
  },
  {
    id: "quest-grounds",
    name: "Quest Grounds",
    path: "/kingdom/quest-grounds",
    icon: Sword,
    color: "from-rose-500/20 to-pink-500/20",
    borderColor: "border-rose-500/30",
    glowColor: "shadow-rose-500/20",
    description: "Challenges and adventures for the brave",
    atmosphere: "adventurous",
    features: ["Active Quests", "Battle Arenas", "Treasure Hunts"],
  },
  {
    id: "celebration-square",
    name: "Celebration Square",
    path: "/kingdom/celebration-square",
    icon: PartyPopper,
    color: "from-pink-500/20 to-purple-500/20",
    borderColor: "border-pink-500/30",
    glowColor: "shadow-pink-500/20",
    description: "Where joy and achievements are celebrated",
    atmosphere: "festive",
    features: ["Event Plaza", "Achievement Stage", "Festival Grounds"],
  },
];

// ─── Atmosphere Particles ─────────────────────────────────────────────────────
function AtmosphereParticles({ atmosphere }: { atmosphere: string }) {
  const particles = {
    warm: "from-amber-400/30",
    majestic: "from-purple-400/30",
    social: "from-blue-400/30",
    energetic: "from-red-400/30",
    peaceful: "from-green-400/30",
    mystical: "from-yellow-400/30",
    adventurous: "from-rose-400/30",
    festive: "from-pink-400/30",
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className={`absolute w-1 h-1 bg-gradient-to-r ${particles[atmosphere as keyof typeof particles] || "from-white/30"} rounded-full`}
          initial={{
            x: Math.random() * 100 + "%",
            y: Math.random() * 100 + "%",
            opacity: 0,
          }}
          animate={{
            y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            opacity: [0, 0.6, 0],
          }}
          transition={{
            duration: 3 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
        />
      ))}
    </div>
  );
}

// ─── Location Card ────────────────────────────────────────────────────────────
function LocationCard({ 
  location, 
  index, 
  onNavigate 
}: { 
  location: typeof LOCATIONS[0]; 
  index: number;
  onNavigate: (path: string) => void;
}) {
  const Icon = location.icon;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onNavigate(location.path)}
      className={`relative group cursor-pointer rounded-2xl bg-gradient-to-br ${location.color} 
        border ${location.borderColor} p-6 transition-all duration-500
        hover:shadow-2xl ${location.glowColor} backdrop-blur-sm`}
    >
      {/* Atmosphere */}
      <AtmosphereParticles atmosphere={location.atmosphere} />
      
      {/* Content */}
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${location.color} 
            border ${location.borderColor} flex items-center justify-center
            group-hover:scale-110 transition-transform duration-300`}>
            <Icon size={28} className="text-cosmic-gold" />
          </div>
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 + 0.3 }}
          >
            <ChevronRight size={20} className="text-cosmic-text/30 group-hover:text-cosmic-gold 
              group-hover:translate-x-1 transition-all duration-300" />
          </motion.div>
        </div>

        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2 
          group-hover:text-cosmic-gold transition-colors duration-300">
          {location.name}
        </h3>
        
        <p className="text-sm text-cosmic-text/60 mb-4 leading-relaxed">
          {location.description}
        </p>

        <div className="flex flex-wrap gap-2">
          {location.features.map((feature, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-full bg-cosmic-space/30 border border-cosmic-gold/10 
                text-[10px] font-orbitron tracking-wider text-cosmic-text/50 
                group-hover:border-cosmic-gold/30 group-hover:text-cosmic-text/70 
                transition-all duration-300"
            >
              {feature}
            </span>
          ))}
        </div>
      </div>

      {/* Hover glow effect */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 
        transition-opacity duration-500 bg-gradient-to-br from-white/5 to-transparent" />
    </motion.div>
  );
}

// ─── Main Living Kingdom Component ────────────────────────────────────────────
export default function LivingKingdom() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [isExploring, setIsExploring] = useState(false);

  // Check if we're on a kingdom sub-route
  const currentPath = location.pathname;
  const isInKingdom = currentPath.startsWith("/kingdom");

  useEffect(() => {
    if (isInKingdom && currentPath !== "/kingdom") {
      const locationId = currentPath.split("/kingdom/")[1];
      setSelectedLocation(locationId);
    } else {
      setSelectedLocation(null);
    }
  }, [currentPath, isInKingdom]);

  const handleLocationClick = (path: string) => {
    navigate(path);
  };

  const handleBackToKingdom = () => {
    navigate("/kingdom");
  };

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="stars-container">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="star"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            >
              <Sparkles size={32} className="text-cosmic-gold" />
            </motion.div>
            <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r 
              from-cosmic-text via-cosmic-gold to-cosmic-terracotta bg-clip-text text-transparent">
              THE LIVING KINGDOM
            </h1>
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            >
              <Sparkles size={32} className="text-cosmic-terracotta" />
            </motion.div>
          </div>
          
          <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto mb-6">
            Explore a world where every location tells a story. Choose your path and discover 
            what awaits in each corner of your digital realm.
          </p>

          {/* Kingdom Stats */}
          <div className="flex items-center justify-center gap-6 text-xs font-orbitron">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20">
              <Map size={14} className="text-cosmic-gold" />
              <span className="text-cosmic-text/70">8 Locations</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20">
              <Star size={14} className="text-cosmic-gold" />
              <span className="text-cosmic-text/70">Infinite Adventures</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-space/30 border border-cosmic-gold/20">
              <Compass size={14} className="text-cosmic-gold" />
              <span className="text-cosmic-text/70">Your Journey Awaits</span>
            </div>
          </div>
        </motion.div>

        {/* Location Grid */}
        <AnimatePresence mode="wait">
          {!selectedLocation ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {LOCATIONS.map((location, index) => (
                <LocationCard
                  key={location.id}
                  location={location}
                  index={index}
                  onNavigate={handleLocationClick}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="detail"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto"
            >
              {/* Render the appropriate location page */}
              {selectedLocation === "sanctuary-gate" && <SanctuaryGate />}
              {selectedLocation === "great-hall" && <GreatHall />}
              {selectedLocation === "guild-district" && <GuildDistrict />}
              {selectedLocation === "creation-forge" && <CreationForge />}
              {selectedLocation === "journey-garden" && <JourneyGarden />}
              {selectedLocation === "cassies-library" && <CassiesLibrary />}
              {selectedLocation === "quest-grounds" && <QuestGrounds />}
              {selectedLocation === "celebration-square" && <CelebrationSquare />}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Exploration Hint */}
        {!selectedLocation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-12 text-center"
          >
            <p className="text-xs text-cosmic-text/40 font-mono">
              Click any location to begin your exploration
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

// ─── Location Detail View ─────────────────────────────────────────────────────
function LocationDetail({ 
  location, 
  onBack 
}: { 
  location: typeof LOCATIONS[0];
  onBack: () => void;
}) {
  const Icon = location.icon;

  return (
    <div className="relative">
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="mb-6 flex items-center gap-2 px-4 py-2 rounded-xl bg-cosmic-space/30 
          border border-cosmic-gold/20 text-cosmic-text/70 hover:text-cosmic-gold 
          hover:border-cosmic-gold/40 transition-all duration-300"
      >
        <ChevronRight size={16} className="rotate-180" />
        <span className="text-sm font-orbitron">Back to Kingdom</span>
      </motion.button>

      {/* Location Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative rounded-3xl bg-gradient-to-br ${location.color} 
          border ${location.borderColor} p-8 md:p-12 mb-8 overflow-hidden`}
      >
        <AtmosphereParticles atmosphere={location.atmosphere} />
        
        <div className="relative z-10">
          <div className="flex items-start gap-6 mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${location.color} 
                border ${location.borderColor} flex items-center justify-center
                shadow-2xl ${location.glowColor}`}
            >
              <Icon size={40} className="text-cosmic-gold" />
            </motion.div>
            
            <div className="flex-1">
              <h2 className="text-3xl md:text-4xl font-orbitron font-bold text-cosmic-text mb-3">
                {location.name}
              </h2>
              <p className="text-cosmic-text/70 text-lg leading-relaxed">
                {location.description}
              </p>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {location.features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="p-4 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 
                  hover:border-cosmic-gold/30 transition-all duration-300"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-cosmic-gold" />
                  <span className="text-sm text-cosmic-text/80">{feature}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Interactive Elements */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {/* Coming Soon Card */}
        <div className="p-6 rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 
          hover:border-cosmic-gold/30 transition-all duration-300">
          <div className="flex items-center gap-3 mb-4">
            <Zap size={20} className="text-cosmic-gold" />
            <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
              Interactive Features
            </h3>
          </div>
          <p className="text-sm text-cosmic-text/60 mb-4">
            This location is being prepared with unique animations, mini-games, and 
            interactive experiences tailored to its theme.
          </p>
          <div className="flex items-center gap-2 text-xs text-cosmic-gold/70">
            <Sparkles size={12} />
            <span>Coming Soon</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="p-6 rounded-2xl bg-cosmic-space/20 border border-cosmic-gold/10 
          hover:border-cosmic-gold/30 transition-all duration-300">
          <div className="flex items-center gap-3 mb-4">
            <Heart size={20} className="text-cosmic-terracotta" />
            <h3 className="text-lg font-orbitron font-bold text-cosmic-text">
              Location Secrets
            </h3>
          </div>
          <p className="text-sm text-cosmic-text/60 mb-4">
            Every location holds hidden secrets, special items, and unique interactions 
            waiting to be discovered by curious explorers.
          </p>
          <div className="flex items-center gap-2 text-xs text-cosmic-terracotta/70">
            <Star size={12} />
            <span>Explore to unlock</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}