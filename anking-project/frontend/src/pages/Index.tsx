import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Zap, Globe, Star, ArrowRight, MessageCircle, Users, Image, Sparkles, Rocket, Lock, ChevronRight } from "lucide-react";
import type { ElementType } from "react";

// ─── Static data (module-level — never recreated on render) ──────────────────
interface Feature { icon: ElementType; title: string; desc: string; color: string; }
const FEATURES: Feature[] = [
  { icon: Shield, title: "Privacy First",  desc: "Zero ads. Zero tracking. Your data stays yours, always.", color: "text-cosmic-gold" },
  { icon: Globe,  title: "Multilingual",   desc: "Hindi, English and more. Connect in your language.",     color: "text-cosmic-terracotta" },
  { icon: Zap,    title: "Lightning Fast", desc: "PWA-powered. Install on any device. Works offline.",     color: "text-cosmic-gold"  },
  { icon: Star,   title: "Gamified",       desc: "Earn achievements, climb leaderboards, play games.",     color: "text-cosmic-terracotta"  },
];

interface Stat { icon: ElementType; val: string; label: string; }
const STATS: Stat[] = [
  { icon: Users,         val: "10K+",  label: "Members"  },
  { icon: MessageCircle, val: "50K+",  label: "Messages" },
  { icon: Image,         val: "100K+", label: "Posts"    },
];

const FOOTER_LINKS = ["/about", "/terms", "/privacy-policy", "/help"] as const;

// ─── Component ────────────────────────────────────────────────────────────────
export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate("/home", { replace: true });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      {/* Animated stars background */}
      <div className="stars-container">
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
        <div className="star" />
      </div>

      {/* Floating orbs */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-cosmic-terracotta/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cosmic-gold/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-cosmic-terracotta/3 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '4s' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 cosmic-card mx-6 mt-6 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow">
                <span className="font-orbitron font-bold text-cosmic-space text-sm">A</span>
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cosmic-gold animate-ping-slow" />
            </div>
            <div>
              <span className="font-orbitron font-bold text-xl bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent tracking-wider">
                ANKING
              </span>
              <p className="text-[10px] text-cosmic-text/40 font-mono tracking-wider">COSMIC EDITION</p>
            </div>
          </div>
          <button 
            onClick={() => navigate("/login")}
            className="group relative px-6 py-2 rounded-full bg-gradient-to-r from-cosmic-terracotta/20 to-cosmic-gold/20 border border-cosmic-gold/30 text-cosmic-text text-sm font-medium hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300 overflow-hidden">
            <span className="relative z-10 flex items-center gap-2">
              SIGN IN <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-16 pb-20">
        {/* Floating AI avatar with rings */}
        <div className="relative mb-10">
          <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 blur-2xl scale-150 animate-pulse" aria-hidden="true" />
          <div className="absolute -inset-4 rounded-full border border-cosmic-gold/20 animate-spin-slow" />
          <div className="absolute -inset-8 rounded-full border border-cosmic-terracotta/10 animate-spin-slower" />
          <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-cosmic-terracotta/40 to-cosmic-gold/40 flex items-center justify-center ring-2 ring-cosmic-gold/30 shadow-2xl shadow-cosmic-gold/20">
            <Sparkles size={40} className="text-cosmic-gold" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center ring-2 ring-cosmic-space">
            <span className="text-xs text-cosmic-space font-bold">AI</span>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full cosmic-card mb-6">
          <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" aria-hidden="true" />
          <span className="text-xs font-mono text-cosmic-text/70 tracking-wider">PRIVACY-FIRST · COSMIC EDITION</span>
          <span className="text-xs text-cosmic-gold">✨</span>
        </div>

        <h1 className="text-4xl md:text-7xl font-bold mb-5 leading-tight">
          <span className="text-cosmic-text">Social media that</span><br />
          <span className="bg-gradient-to-r from-cosmic-text via-cosmic-gold to-cosmic-terracotta bg-clip-text text-transparent">
            actually respects you
          </span>
        </h1>
        <p className="text-cosmic-text/60 text-lg max-w-xl mb-10 leading-relaxed">
          Connect, share, and discover — without ads, algorithms, or surveillance.
          With your AI companion Cassie always by your side.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <button 
            onClick={() => navigate("/login")}
            className="group flex items-center justify-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-xl hover:shadow-cosmic-gold/30 transition-all duration-300 hover:scale-105">
            <Rocket size={18} /> 
            Launch Cosmos 
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>
          <button 
            onClick={() => navigate("/about")}
            className="flex items-center justify-center gap-2 px-8 py-3 rounded-full cosmic-card text-cosmic-text/80 font-medium hover:border-cosmic-gold/40 transition-all duration-300">
            <Star size={16} />
            Explore Universe
          </button>
        </div>

        {/* Social proof */}
        <div className="flex items-center gap-4 mt-12">
          <div className="flex -space-x-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 border-2 border-cosmic-space flex items-center justify-center text-xs font-mono text-cosmic-text/80">
                {i}
              </div>
            ))}
          </div>
          <div className="text-left">
            <p className="text-cosmic-text/90 text-sm font-semibold">10,000+ members</p>
            <p className="text-cosmic-text/40 text-xs">Joined the cosmic community</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 px-6 pb-20" aria-label="Features">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-orbitron text-2xl md:text-3xl font-bold text-cosmic-text mb-3 tracking-wider">
              COSMIC FEATURES
            </h2>
            <p className="text-cosmic-text/50 text-sm max-w-md mx-auto">
              Everything you need in a privacy-first social universe
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="cosmic-card p-6 hover:border-cosmic-gold/30 group transition-all duration-300 hover:transform hover:scale-[1.02]">
                <div className={`${color} mb-4 group-hover:scale-110 transition-transform duration-300`} aria-hidden="true">
                  <Icon size={28} />
                </div>
                <h3 className="font-orbitron font-semibold text-cosmic-text mb-2 text-sm tracking-wide">
                  {title}
                </h3>
                <p className="text-cosmic-text/50 text-sm leading-relaxed">{desc}</p>
                <div className="mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-8 h-[1px] bg-gradient-to-r from-cosmic-gold to-transparent" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative z-10 py-12 px-6" aria-label="Platform statistics">
        <div className="max-w-3xl mx-auto">
          <div className="cosmic-card p-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
              {STATS.map(({ icon: Icon, val, label }) => (
                <div key={label} className="flex flex-col items-center gap-2 group">
                  <div className="p-3 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 group-hover:scale-110 transition-transform duration-300">
                    <Icon size={24} className="text-cosmic-gold" aria-hidden="true" />
                  </div>
                  <span className="font-orbitron text-3xl font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                    {val}
                  </span>
                  <span className="text-cosmic-text/40 text-xs tracking-wide">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-6 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <div className="cosmic-card p-10 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-cosmic-gold/5 blur-2xl" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 rounded-full bg-cosmic-terracotta/5 blur-2xl" />
            
            <Sparkles size={32} className="text-cosmic-gold mx-auto mb-4" />
            <h2 className="font-orbitron text-2xl md:text-3xl font-bold text-cosmic-text mb-3 tracking-wider">
              Ready to explore the cosmos?
            </h2>
            <p className="text-cosmic-text/50 text-sm max-w-md mx-auto mb-8">
              Join thousands of members already experiencing social media the way it should be.
            </p>
            <button 
              onClick={() => navigate("/signup")}
              className="group inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-xl hover:shadow-cosmic-gold/30 transition-all duration-300 hover:scale-105">
              Join the Cosmos
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-8 px-6 mt-8">
        <div className="max-w-4xl mx-auto">
          <nav className="flex flex-wrap justify-center gap-6 mb-4" aria-label="Footer navigation">
            {FOOTER_LINKS.map(path => (
              <a 
                key={path} 
                href={path} 
                className="text-cosmic-text/40 hover:text-cosmic-gold text-xs font-mono tracking-wider transition-colors duration-300 capitalize"
              >
                {path.replace("/", "").replace(/-/g, " ")}
              </a>
            ))}
          </nav>
          <div className="text-center">
            <p className="text-cosmic-text/30 text-xs font-mono">
              © {new Date().getFullYear()} AnKing. Made with 🚀 in India.
            </p>
            <p className="text-cosmic-text/20 text-[10px] mt-2 font-mono tracking-wider">
              COSMIC EDITION ✨
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}