import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Zap, Globe, Star, ArrowRight, MessageCircle, Users, Image } from "lucide-react";
import type { ElementType } from "react";

// ─── Static data (module-level — never recreated on render) ──────────────────
interface Feature { icon: ElementType; title: string; desc: string; color: string; }
const FEATURES: Feature[] = [
  { icon: Shield, title: "Privacy First",  desc: "Zero ads. Zero tracking. Your data stays yours, always.", color: "text-emerald-400" },
  { icon: Globe,  title: "Multilingual",   desc: "Hindi, English and more. Connect in your language.",     color: "text-sky-400"     },
  { icon: Zap,    title: "Lightning Fast", desc: "PWA-powered. Install on any device. Works offline.",     color: "text-yellow-400"  },
  { icon: Star,   title: "Gamified",       desc: "Earn achievements, climb leaderboards, play games.",     color: "text-purple-400"  },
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
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Background mesh */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-sky-500/5 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-border/30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-black text-sm" aria-hidden="true">A</div>
          <span className="font-bold text-xl bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">AnKing</span>
        </div>
        <button onClick={() => navigate("/login")}
          className="px-5 py-2 rounded-full border border-primary/50 text-primary text-sm font-medium hover:bg-primary/10 transition-colors">
          Sign In
        </button>
      </header>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-20 pb-16">
        <div className="relative mb-8">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl scale-150" aria-hidden="true" />
          <img src="/cassie-avatar.svg" alt="Cassie AI assistant" className="relative w-24 h-24 rounded-full border-2 border-primary/50 shadow-2xl shadow-primary/30" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-400 rounded-full border-2 border-background flex items-center justify-center" aria-hidden="true">
            <span className="text-xs">✓</span>
          </div>
        </div>

        <p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-mono mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true" />
          Privacy-First · Made in India 🇮🇳
        </p>

        <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight">
          Social media that<br />
          <span className="bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
            actually respects you
          </span>
        </h1>
        <p className="text-muted-foreground text-lg max-w-xl mb-8 leading-relaxed">
          Connect, share, and discover — without ads, algorithms, or surveillance.
          With your AI companion Cassie always by your side.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={() => navigate("/login")}
            className="flex items-center justify-center gap-2 px-8 py-3 rounded-full bg-primary text-black font-semibold hover:bg-primary/90 transition-all hover:scale-105 shadow-lg shadow-primary/25">
            Get Started Free <ArrowRight size={18} />
          </button>
          <button onClick={() => navigate("/about")}
            className="flex items-center justify-center gap-2 px-8 py-3 rounded-full border border-border text-foreground font-medium hover:bg-muted transition-colors">
            Learn More
          </button>
        </div>

        <div className="flex items-center gap-4 mt-8 text-muted-foreground text-sm" aria-label="Social proof">
          <div className="flex -space-x-2" aria-hidden="true">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="w-7 h-7 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-xs">{i}</div>
            ))}
          </div>
          <span>Join thousands already on AnKing</span>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 pb-20" aria-label="Features">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FEATURES.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="p-5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur hover:border-border transition-colors group">
              <div className={`${color} mb-3 group-hover:scale-110 transition-transform inline-block`} aria-hidden="true">
                <Icon size={24} />
              </div>
              <h3 className="font-semibold mb-1.5">{title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="relative z-10 border-t border-border/30 py-10 px-6" aria-label="Platform statistics">
        <div className="max-w-2xl mx-auto flex justify-around text-center">
          {STATS.map(({ icon: Icon, val, label }) => (
            <div key={label} className="flex flex-col items-center gap-1">
              <Icon size={20} className="text-primary" aria-hidden="true" />
              <span className="text-2xl font-bold">{val}</span>
              <span className="text-muted-foreground text-xs">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/30 py-6 px-6 text-center text-muted-foreground text-xs">
        <nav className="flex flex-wrap justify-center gap-4 mb-2" aria-label="Footer navigation">
          {FOOTER_LINKS.map(path => (
            <a key={path} href={path} className="hover:text-foreground transition-colors capitalize">
              {path.replace("/", "").replace(/-/g, " ")}
            </a>
          ))}
        </nav>
        <p>© {new Date().getFullYear()} AnKing. Made with ❤️ in India.</p>
      </footer>
    </div>
  );
}
