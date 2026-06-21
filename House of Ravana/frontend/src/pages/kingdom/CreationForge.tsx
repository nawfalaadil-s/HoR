import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Hammer, Flame, Sparkles, Zap, Trophy, ChevronRight,
  Star, Palette, Code, PenTool, Users
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Creative Energy Particles ─────────────────────────────────────────────────
function CreativeParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{
            x: Math.random() * 100 + "%",
            y: Math.random() * 100 + "%",
            opacity: 0,
          }}
          animate={{
            y: [Math.random() * 100 + "%", Math.random() * 100 + "%"],
            opacity: [0, 0.8, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 3,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
        >
          <div className="w-2 h-2 rounded-full bg-gradient-to-r from-red-400 to-orange-400 shadow-lg shadow-red-400/50" />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Creative Studios ──────────────────────────────────────────────────────────
function CreativeStudios() {
  const navigate = useNavigate();
  const studios = [
    { name: "Artisan Workshop", icon: Palette, projects: 45, color: "from-red-400 to-orange-400" },
    { name: "Code Forge", icon: Code, projects: 78, color: "from-orange-400 to-amber-400" },
    { name: "Story Studio", icon: PenTool, projects: 32, color: "from-red-500 to-pink-400" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-400/30 relative overflow-hidden">
      <CreativeParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-orange-400 flex items-center justify-center">
            <Flame size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Creative Studios</h3>
        </div>

        <div className="space-y-3">
          {studios.map((studio, i) => (
            <motion.div
              key={studio.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-red-400/20 cursor-pointer hover:border-red-400/40 transition-all duration-300 group"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${studio.color} flex items-center justify-center`}>
                  <studio.icon size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-red-300 transition-colors">
                    {studio.name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60">{studio.projects} active projects</p>
                </div>
                <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
              </div>
            </motion.div>
          ))}
        </div>

        <button
          onClick={() => navigate("/create")}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-400/10 border border-red-400/30 text-red-300 text-xs font-orbitron tracking-wider hover:bg-red-400/20 transition-all duration-300"
        >
          Start Creating
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Project Workshops ─────────────────────────────────────────────────────────
function ProjectWorkshops() {
  const navigate = useNavigate();
  const [activeProject, setActiveProject] = useState(0);

  const projects = [
    { name: "Community Mural", contributors: 23, status: "In Progress", completion: 65 },
    { name: "Knowledge Base", contributors: 15, status: "Planning", completion: 20 },
    { name: "Event Series", contributors: 8, status: "Active", completion: 80 },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveProject((prev) => (prev + 1) % projects.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-orange-500/10 to-red-500/10 border-orange-400/30 relative overflow-hidden">
      <CreativeParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-400 flex items-center justify-center">
            <Hammer size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Project Workshops</h3>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeProject}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-4"
          >
            <div className="p-4 rounded-xl bg-cosmic-space/20 border border-orange-400/20">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1">
                    {projects[activeProject].name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-cosmic-text/60">
                    <Users size={12} />
                    {projects[activeProject].contributors} contributors
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full bg-orange-400/10 text-[10px] font-orbitron text-orange-300">
                  {projects[activeProject].status}
                </span>
              </div>
              <div className="h-2 bg-cosmic-space/40 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-orange-400 to-red-400"
                  initial={{ width: 0 }}
                  animate={{ width: `${projects[activeProject].completion}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={() => navigate("/creations")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-400/10 border border-orange-400/30 text-orange-300 text-xs font-orbitron tracking-wider hover:bg-orange-400/20 transition-all duration-300"
        >
          View All Projects
          <ChevronRight size={14} />
        </button>
      </div>
    </GlassCard>
  );
}

// ─── Artisan Tools ─────────────────────────────────────────────────────────────
function ArtisanTools() {
  const navigate = useNavigate();
  const tools = [
    { name: "Creation Studio", desc: "Build and share your ideas", icon: Sparkles, path: "/create" },
    { name: "Collaboration Hub", desc: "Work together with others", icon: Users, path: "/groups" },
    { name: "Inspiration Vault", desc: "Discover creative sparks", icon: Zap, path: "/explore" },
  ];

  return (
    <GlassCard className="p-6 bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-400/30 relative overflow-hidden">
      <CreativeParticles />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-orange-400 flex items-center justify-center">
            <Sparkles size={20} className="text-white" />
          </div>
          <h3 className="text-lg font-orbitron font-bold text-cosmic-text">Artisan Tools</h3>
        </div>

        <div className="space-y-3">
          {tools.map((tool, i) => (
            <motion.div
              key={tool.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              onClick={() => navigate(tool.path)}
              className="p-4 rounded-xl bg-cosmic-space/20 border border-red-400/20 cursor-pointer hover:border-red-400/40 transition-all duration-300 group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-400/20 to-orange-400/20 border border-red-400/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <tool.icon size={24} className="text-red-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-cosmic-text mb-1 group-hover:text-red-300 transition-colors">
                    {tool.name}
                  </h4>
                  <p className="text-xs text-cosmic-text/60">{tool.desc}</p>
                </div>
                <ChevronRight size={16} className="text-cosmic-text/30 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Creation Forge Page ──────────────────────────────────────────────────
export default function CreationForge() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-red-900/20 via-cosmic-space to-orange-900/20" />
        <CreativeParticles />

        {/* Main Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 py-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              >
                <Hammer size={32} className="text-red-400" />
              </motion.div>
              <h1 className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-red-300 via-orange-200 to-red-400 bg-clip-text text-transparent">
                CREATION FORGE
              </h1>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              >
                <Hammer size={32} className="text-orange-400" />
              </motion.div>
            </div>
            <p className="text-cosmic-text/60 text-sm md:text-base max-w-2xl mx-auto">
              Where ideas transform into reality. Harness the power of creation 
              to build, design, and bring your visions to life.
            </p>
          </motion.div>

          {/* Three Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Creative Studios */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <CreativeStudios />
            </motion.div>

            {/* Project Workshops */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <ProjectWorkshops />
            </motion.div>

            {/* Artisan Tools */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <ArtisanTools />
            </motion.div>
          </div>

          {/* Forge Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <GlassCard className="p-6">
              <h3 className="text-sm font-orbitron font-bold text-cosmic-text tracking-wider mb-4 flex items-center gap-2">
                <Star size={16} className="text-red-400" />
                FORGE FEATURES
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: "Creative Studios", desc: "Dedicated spaces for different creation types" },
                  { title: "Project Workshops", desc: "Collaborative environments for building together" },
                  { title: "Artisan Tools", desc: "Powerful instruments to bring ideas to life" },
                ].map((feature, i) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + i * 0.1 }}
                    className="p-4 rounded-xl bg-red-400/5 border border-red-400/20"
                  >
                    <h4 className="text-sm font-semibold text-cosmic-text mb-2">{feature.title}</h4>
                    <p className="text-xs text-cosmic-text/60">{feature.desc}</p>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </MotionWrapper>
  );
}