/**
 * Theme Selector Page
 * @route /theme
 * Allows selecting and previewing visual themes across the application.
 */

import { Check, Palette, Sparkles, Moon, Sun, Leaf, Flower2 } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useAuth } from "@/context/AuthContext";

const THEMES = [
  { 
    id: "cosmic", 
    label: "Cosmic", 
    desc: "Glass morphism with deep space and gold accents", 
    preview: "bg-cosmic-terracotta",
    accent: "bg-cosmic-gold",
    icon: Sparkles,
    color: "text-cosmic-gold"
  },
  { 
    id: "dark", 
    label: "Dark", 
    desc: "Sleek dark mode with cyan neon accents", 
    preview: "bg-cyan-600",
    accent: "bg-cyan-400",
    icon: Moon,
    color: "text-cyan-400"
  },
  { 
    id: "light", 
    label: "Light", 
    desc: "Clean and minimal bright interface", 
    preview: "bg-teal-400",
    accent: "bg-teal-500",
    icon: Sun,
    color: "text-teal-500"
  },
  { 
    id: "aurora", 
    label: "Aurora", 
    desc: "Northern lights inspired with emerald tones", 
    preview: "bg-emerald-600",
    accent: "bg-emerald-400",
    icon: Leaf,
    color: "text-emerald-400"
  },
  { 
    id: "sakura", 
    label: "Sakura", 
    desc: "Cherry blossom nights with pink accents", 
    preview: "bg-cosmic-terracotta",
    accent: "bg-cosmic-terracotta",
    icon: Flower2,
    color: "text-cosmic-terracotta"
  },
];

export default function ThemeSelector() {
  const { profile, updateTheme } = useAuth();
  const currentTheme = profile?.theme || localStorage.getItem('theme') || 'cosmic';

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Palette size={24} className="text-cosmic-gold" />
          <div>
            <h1 className="font-orbitron text-2xl font-bold gradient-text">Theme Selector</h1>
            <p className="text-muted-foreground text-sm">Choose your visual experience</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {THEMES.map((theme) => {
            const Icon = theme.icon;
            const isActive = currentTheme === theme.id;
            return (
              <GlassCard
                key={theme.id}
                className={`p-6 cursor-pointer transition-all duration-300 ${
                  isActive ? 'ring-2 ring-cosmic-gold/50 border-border' : ''
                }`}
                glow={isActive}
                onClick={() => updateTheme(theme.id)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl ${theme.preview} flex items-center justify-center`}>
                    <Icon size={22} className="text-foreground" />
                  </div>
                  {isActive && (
                    <div className="w-6 h-6 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
                      <Check size={14} className="text-cosmic-gold" />
                    </div>
                  )}
                </div>
                <h3 className="font-orbitron text-lg font-bold text-cosmic-text mb-1">{theme.label}</h3>
                <p className="text-muted-foreground text-sm mb-4">{theme.desc}</p>
                <div className="flex gap-1.5">
                  <div className={`w-4 h-4 rounded-full ${theme.accent}`} />
                  <div className={`w-4 h-4 rounded-full ${theme.accent} opacity-60`} />
                  <div className={`w-4 h-4 rounded-full ${theme.accent} opacity-30`} />
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}