import { useState } from "react";
import { Check, Palette, Sparkles, Moon, Sun, Leaf, Flower2, Star } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useTheme } from "@/contexts/ThemeContext";   // ✅ import the hook from your context file

const THEMES = [
  { 
    id: "cosmic", 
    label: "Cosmic", 
    desc: "Glass morphism with deep space and gold accents", 
    preview: "from-cosmic-terracotta to-cosmic-gold", 
    accent: "bg-cosmic-gold",
    icon: Sparkles,
    color: "text-cosmic-gold"
  },
  { 
    id: "dark", 
    label: "Dark", 
    desc: "Sleek dark mode with cyan neon accents", 
    preview: "from-cyan-600 to-blue-800", 
    accent: "bg-cyan-400",
    icon: Moon,
    color: "text-cyan-400"
  },
  { 
    id: "light", 
    label: "Light", 
    desc: "Clean and minimal bright interface", 
    preview: "from-teal-400 to-emerald-500", 
    accent: "bg-teal-500",
    icon: Sun,
    color: "text-teal-500"
  },
  { 
    id: "aurora", 
    label: "Aurora", 
    desc: "Northern lights inspired with emerald tones", 
    preview: "from-emerald-600 to-teal-700", 
    accent: "bg-emerald-400",
    icon: Leaf,
    color: "text-emerald-400"
  },
  { 
    id: "sakura", 
    label: "Sakura", 
    desc: "Cherry blossom nights with pink accents", 
    preview: "from-pink-500 to-rose-600", 
    accent: "bg-pink-400",
    icon: Flower2,
    color: "text-pink-400"
  },
] as const;

type Theme = typeof THEMES[number];

function ThemeCard({ themeItem, isActive, onSelect }: { 
  themeItem: Theme; 
  isActive: boolean; 
  onSelect: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = themeItem.icon;

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        w-full flex items-center gap-4 p-4 rounded-xl transition-all duration-300 text-left
        ${isActive 
          ? 'glass-card border-cosmic-gold/50 bg-cosmic-gold/5 shadow-lg shadow-cosmic-gold/10' 
          : 'glass-morphism border border-cosmic-gold/10 hover:border-cosmic-gold/30'
        }
        ${isHovered ? 'transform scale-[1.02]' : 'scale-100'}
      `}
    >
      {/* Preview Swatch */}
      <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${themeItem.preview} border border-white/20 flex items-center justify-center shrink-0 relative overflow-hidden`}>
        <div className="absolute inset-0 bg-white/10 backdrop-blur-sm" />
        <Icon size={20} className="text-white drop-shadow-lg" />
        <div className={`absolute bottom-1 right-1 w-3 h-3 rounded-full ${themeItem.accent} animate-pulse`} />
      </div>
      
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="font-orbitron text-sm font-semibold text-cosmic-text">{themeItem.label}</p>
          {isActive && (
            <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-cosmic-gold/20 text-cosmic-gold font-mono tracking-wider">
              ACTIVE
            </span>
          )}
        </div>
        <p className="text-cosmic-text/40 text-xs mt-0.5">{themeItem.desc}</p>
        
        {/* Preview dots */}
        <div className="flex gap-1 mt-2">
          <div className={`w-1.5 h-1.5 rounded-full ${themeItem.accent} opacity-60`} />
          <div className={`w-1.5 h-1.5 rounded-full ${themeItem.accent} opacity-40`} />
          <div className={`w-1.5 h-1.5 rounded-full ${themeItem.accent} opacity-20`} />
        </div>
      </div>
      
      {isActive && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold flex items-center justify-center shadow-lg shadow-cosmic-gold/30">
          <Check size={14} className="text-cosmic-space" />
        </div>
      )}
      
      {!isActive && isHovered && (
        <div className="w-7 h-7 rounded-full glass-morphism flex items-center justify-center transition-all duration-300">
          <span className="text-[10px] font-mono text-cosmic-gold">USE</span>
        </div>
      )}
    </button>
  );
}

export default function ThemeSelector() {
  const { theme, setTheme } = useTheme();   // ✅ use the imported hook

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Glass Header */}
      <header className="relative z-20 mx-6 mt-6">
        <GlassCard className="px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
              <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Palette size={18} className="text-cosmic-space" />
              </div>
            </div>
            <div>
              <span className="font-orbitron font-bold text-xl gradient-text">
                Theme Studio
              </span>
              <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                CUSTOMIZE YOUR EXPERIENCE
                <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
              </p>
            </div>
          </div>
        </GlassCard>
      </header>

      {/* Main Content */}
      <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
        
        {/* Hero Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism mb-4">
            <Sparkles size={12} className="text-cosmic-gold" />
            <span className="text-[10px] font-mono text-cosmic-text/60 tracking-wider uppercase">Visual Identity</span>
          </div>
          <h1 className="font-orbitron text-3xl md:text-4xl font-bold gradient-text mb-2">
            Choose Your Theme
          </h1>
          <p className="text-cosmic-text/50 text-sm max-w-md mx-auto">
            Select a visual style that matches your personality. Changes apply instantly.
          </p>
        </div>

        {/* Theme Cards */}
        <div className="space-y-3 mb-8">
          {THEMES.map((t) => (
            <ThemeCard 
              key={t.id} 
              themeItem={t} 
              isActive={theme === t.id} 
              onSelect={() => setTheme(t.id as any)}
            />
          ))}
        </div>

        {/* Preview Section */}
        <GlassCard className="p-6 mt-6" glow>
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-cosmic-gold/10">
            <Star size={12} className="text-cosmic-gold" />
            <span className="font-orbitron text-[10px] tracking-wider text-cosmic-gold uppercase">Live Preview</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {/* Preview Card 1 */}
            <div className="p-3 rounded-xl glass-morphism">
              <div className="w-full h-20 rounded-lg bg-gradient-to-r from-cosmic-terracotta/20 to-cosmic-gold/20 mb-2" />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-cosmic-gold/30" />
                <div className="flex-1">
                  <div className="w-3/4 h-2 rounded bg-cosmic-gold/20" />
                  <div className="w-1/2 h-1.5 rounded bg-cosmic-gold/10 mt-1" />
                </div>
              </div>
            </div>
            
            {/* Preview Card 2 */}
            <div className="p-3 rounded-xl glass-morphism">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-cosmic-terracotta/30" />
                <div className="flex-1">
                  <div className="w-2/3 h-2 rounded bg-cosmic-text/30" />
                  <div className="w-1/2 h-1.5 rounded bg-cosmic-text/20 mt-1" />
                </div>
              </div>
              <div className="w-full h-8 rounded-lg bg-cosmic-gold/10" />
            </div>
          </div>
          
          <p className="text-cosmic-text/30 text-[9px] font-mono text-center mt-4">
            Your theme applies across the entire platform
          </p>
        </GlassCard>

        {/* Tip Section */}
        <div className="mt-6 text-center">
          <p className="text-cosmic-text/30 text-[9px] font-mono">
            💡 Tip: Your theme preference is saved to your profile
          </p>
        </div>
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-2xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            Theme · Style · Identity
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
          </span>
          <span className="font-mono text-[8px] text-cosmic-text/30">
            Changes apply instantly
          </span>
        </div>
      </footer>
    </div>
  );
}