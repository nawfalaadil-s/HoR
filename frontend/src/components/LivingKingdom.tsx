// Developer: Nawfal Aadil S (Co-Founder)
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
    color: "bg-amber-500/20",
    borderColor: "border-amber-500/30",
    glowColor: "",
    description: "The grand entrance to your digital sanctuary",
    atmosphere: "warm",
    features: ["Welcome Portal", "Daily Blessings", "Entry Rituals"],
  },
  {
    id: "great-hall",
    name: "Great Hall",
    path: "/kingdom/great-hall",
    icon: Castle,
    color: "bg-cosmic-terracotta/20",
    borderColor: "border-cosmic-terracotta/30",
    glowColor: "",
    description: "The heart of your kingdom where stories unfold",
    atmosphere: "majestic",
    features: ["Story Circles", "Wisdom Sharing", "Community Gatherings"],
  },
  {
    id: "guild-district",
    name: "Guild District",
    path: "/kingdom/guild-district",
    icon: Users,
    color: "bg-blue-500/20",
    borderColor: "border-blue-500/30",
    glowColor: "",
    description: "Where communities and friendships flourish",
    atmosphere: "social",
    features: ["Guild Halls", "Friend Networks", "Group Quests"],
  },
  {
    id: "creation-forge",
    name: "Creation Forge",
    path: "/kingdom/creation-forge",
    icon: Hammer,
    color: "bg-red-500/20",
    borderColor: "border-red-500/30",
    glowColor: "",
    description: "Where ideas transform into reality",
    atmosphere: "energetic",
    features: ["Creative Studios", "Project Workshops", "Artisan Tools"],
  },
  {
    id: "journey-garden",
    name: "Journey Garden",
    path: "/kingdom/journey-garden",
    icon: Flower,
    color: "bg-green-500/20",
    borderColor: "border-green-500/30",
    glowColor: "",
    description: "Your personal path of growth and discovery",
    atmosphere: "peaceful",
    features: ["Growth Paths", "Milestone Trees", "Reflection Ponds"],
  },
  {
    id: "cassies-library",
    name: "Cassie's Library",
    path: "/kingdom/cassies-library",
    icon: BookOpen,
    color: "bg-yellow-500/20",
    borderColor: "border-yellow-500/30",
    glowColor: "",
    description: "Ancient wisdom and magical guidance await",
    atmosphere: "mystical",
    features: ["Ancient Tomes", "Wisdom Oracle", "Spell Books"],
  },
  {
    id: "quest-grounds",
    name: "Quest Grounds",
    path: "/kingdom/quest-grounds",
    icon: Sword,
    color: "bg-cosmic-terracotta/20",
    borderColor: "border-cosmic-terracotta/30",
    glowColor: "",
    description: "Challenges and adventures for the brave",
    atmosphere: "adventurous",
    features: ["Active Quests", "Battle Arenas", "Treasure Hunts"],
  },
  {
    id: "celebration-square",
    name: "Celebration Square",
    path: "/kingdom/celebration-square",
    icon: PartyPopper,
    color: "bg-cosmic-terracotta/20",
    borderColor: "border-cosmic-terracotta/30",
    glowColor: "",
    description: "Where joy and achievements are celebrated",
    atmosphere: "festive",
    features: ["Event Plaza", "Achievement Stage", "Festival Grounds"],
  },
];

// ─── Atmosphere Particles ─────────────────────────────────────────────────────
function AtmosphereParticles({ atmosphere }: { atmosphere: string }) {
  const particles = {
    warm: "bg-amber-400/30",
    majestic: "bg-cosmic-terracotta/30",
    social: "bg-blue-400/30",
    energetic: "bg-red-400/30",
    peaceful: "bg-green-400/30",
    mystical: "bg-yellow-400/30",
    adventurous: "bg-cosmic-terracotta/30",
    festive: "bg-cosmic-terracotta/30",
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className={`absolute w-1 h-1 ${particles[atmosphere as keyof typeof particles] || "bg-card"} rounded-full`}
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
      className={`relative group cursor-pointer rounded-2xl ${location.color}
        border ${location.borderColor} p-6 transition-all duration-500
         ${location.glowColor} `}
    >
      {/* Atmosphere */}
      <AtmosphereParticles atmosphere={location.atmosphere} />
      
      {/* Content */}
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-14 h-14 rounded-xl ${location.color}
            border ${location.borderColor} flex items-center justify-center
             transition-transform duration-300`}>
            <Icon size={28} className="text-cosmic-gold" />
          </div>
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 + 0.3 }}
          >
            <ChevronRight size={20} className="text-muted-foreground group-hover:text-cosmic-gold
              group-hover:translate-x-1 transition-all duration-300" />
          </motion.div>
        </div>

        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2 
          group-hover:text-cosmic-gold transition-colors duration-300">
          {location.name}
        </h3>
        
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          {location.description}
        </p>

        <div className="flex flex-wrap gap-2">
          {location.features.map((feature, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-full bg-card border border-border
                text-[11px] font-sans  text-muted-foreground
                group-hover:border-border group-hover:text-cosmic-text/70
                transition-all duration-300"
            >
              {feature}
            </span>
          ))}
        </div>
      </div>

      {/* Hover glow effect */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 
        transition-opacity duration-500 bg-card" />
    </motion.div>
  );
}

// ─── Main Living Kingdom Component ────────────────────────────────────────────
export default function LivingKingdom() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);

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
                left: `${(i * 37) % 100}%`,
                top: `${(i * 53) % 100}%`,
                animationDelay: `${(i % 6) * 0.5}s`,
                animationDuration: `${2 + (i % 4) * 0.75}s`,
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
              transition={{ duration: 20, ease: "linear" }}
            >
              <Sparkles size={32} className="text-cosmic-gold" />
            </motion.div>
            <h1 className="text-4xl md:text-5xl font-orbitron font-bold
                 text-cosmic-text ">
              THE LIVING KINGDOM
            </h1>
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 20, ease: "linear" }}
            >
              <Sparkles size={32} className="text-cosmic-terracotta" />
            </motion.div>
          </div>
          
          <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto mb-6">
            Explore a world where every location tells a story. Choose your path and discover 
            what awaits in each corner of your digital realm.
          </p>

          {/* Kingdom Stats */}
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6 text-xs font-orbitron">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border">
              <Map size={14} className="text-cosmic-gold" />
              <span className="text-cosmic-text/70">8 Locations</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border">
              <Star size={14} className="text-cosmic-gold" />
              <span className="text-cosmic-text/70">Infinite Adventures</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border">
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
              {/* Back Button */}
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={handleBackToKingdom}
                className="mb-6 flex items-center gap-2 px-4 py-2 rounded-xl bg-card
                  border border-border text-cosmic-text/70 hover:text-cosmic-gold
                  hover:border-border transition-all duration-300"
              >
                <ChevronRight size={16} className="rotate-180" />
                <span className="text-sm font-orbitron">Back to Kingdom</span>
              </motion.button>
              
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
            <p className="text-xs text-muted-foreground font-sans tabular-nums">
              Click any location to begin your exploration
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}