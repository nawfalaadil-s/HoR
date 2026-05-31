import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Rocket, ArrowRight, Star, Shield, Globe, Zap, Users, MessageCircle, Heart } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";

function AnimatedCounter({ target, label }: { target: number; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          let start = 0;
          const duration = 2000;
          const step = (timestamp: number) => {
            start = start || timestamp;
            const progress = Math.min((timestamp - start) / duration, 1);
            setCount(Math.floor(progress * target));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, hasAnimated]);

  return (
    <div ref={ref} className="text-center">
      <p className="font-orbitron text-4xl md:text-5xl font-bold gradient-text">
        {count.toLocaleString()}+
      </p>
      <p className="text-cosmic-text/40 text-xs font-mono tracking-wider mt-2">{label}</p>
    </div>
  );
}

export default function Index() {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg overflow-x-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Glass Header */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-700 ${isLoaded ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
        <div className="mx-4 mt-4">
          <GlassCard className="px-6 py-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                    <Sparkles size={18} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="font-orbitron font-bold text-xl gradient-text">
                    ANKING GAZETTE
                  </span>
                  <p className="text-[9px] text-cosmic-text/30 font-mono tracking-wider">COSMIC EDITION 2026</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <GlassButton variant="secondary" onClick={() => navigate("/login")}>
                  Sign In
                </GlassButton>
                <GlassButton variant="gradient" onClick={() => navigate("/signup")}>
                  <Rocket size={14} />
                  Get Started
                </GlassButton>
              </div>
            </div>
          </GlassCard>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-4 pt-20">
        <div className="text-center max-w-5xl mx-auto">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism mb-6 transition-all duration-700 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
            <span className="text-xs font-mono text-cosmic-text/70 tracking-wider">PRIVACY-FIRST · COSMIC EDITION</span>
            <Sparkles size={12} className="text-cosmic-gold" />
          </div>

          <h1 className={`font-orbitron text-5xl md:text-7xl lg:text-8xl font-bold mb-6 transition-all duration-700 delay-100 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <span className="text-cosmic-text">Social media that</span>
            <br />
            <span className="gradient-text">actually respects you</span>
          </h1>

          <p className={`text-cosmic-text/60 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed transition-all duration-700 delay-200 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            Connect, share, and discover — without ads, algorithms, or surveillance.
            With your AI companion Cassie always by your side.
          </p>

          <div className={`flex flex-col sm:flex-row gap-4 justify-center mb-16 transition-all duration-700 delay-300 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <GlassButton variant="gradient" onClick={() => navigate("/signup")}>
              <Rocket size={16} />
              Launch Cosmos
            </GlassButton>
            <GlassButton variant="secondary" onClick={() => navigate("/about")}>
              <Star size={16} />
              Explore Universe
            </GlassButton>
          </div>

          <div className={`grid grid-cols-3 gap-8 max-w-md mx-auto transition-all duration-700 delay-400 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <AnimatedCounter target={10000} label="MEMBERS" />
            <AnimatedCounter target={50000} label="MESSAGES" />
            <AnimatedCounter target={100000} label="POSTS" />
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border border-cosmic-gold/30 flex justify-center">
            <div className="w-1 h-2 bg-cosmic-gold rounded-full mt-2 animate-pulse" />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text mb-4">
              Cosmic <span className="text-cosmic-gold">Features</span>
            </h2>
            <p className="text-cosmic-text/50 max-w-md mx-auto">
              Everything you need in a privacy-first social universe
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Shield, title: "Privacy First", desc: "Zero ads. Zero tracking. Your data stays yours, always." },
              { icon: Globe, title: "Multilingual", desc: "Hindi, English and more. Connect in your language." },
              { icon: Zap, title: "Lightning Fast", desc: "PWA-powered. Install on any device. Works offline." },
              { icon: Heart, title: "Community First", desc: "Built by users, for users. No corporate interests." },
            ].map((feature, idx) => (
              <GlassCard key={feature.title} className="p-6 text-center group" hover>
                <div className="mb-4 transition-all duration-500 group-hover:scale-110">
                  <feature.icon size={32} className="text-cosmic-gold mx-auto" />
                </div>
                <h3 className="font-orbitron text-lg font-semibold text-cosmic-text mb-2">{feature.title}</h3>
                <p className="text-cosmic-text/50 text-sm leading-relaxed">{feature.desc}</p>
                <div className="mt-4 h-px bg-gradient-to-r from-cosmic-gold/0 via-cosmic-gold/30 to-cosmic-gold/0 transition-all duration-500 group-hover:scale-x-100 scale-x-0" />
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <GlassCard className="p-10 text-center relative overflow-hidden group" glow>
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-terracotta/5 to-cosmic-gold/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            <div className="relative z-10">
              <Sparkles size={40} className="text-cosmic-gold mx-auto mb-4 animate-float" />
              <h2 className="font-orbitron text-2xl md:text-3xl font-bold text-cosmic-text mb-3">
                Ready to explore the cosmos?
              </h2>
              <p className="text-cosmic-text/50 max-w-md mx-auto mb-8">
                Join thousands of members already experiencing social media the way it should be.
              </p>
              <GlassButton variant="gradient" onClick={() => navigate("/signup")}>
                <ArrowRight size={16} />
                Join the Cosmos
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Glass Footer */}
      <footer className="relative border-t border-cosmic-gold/10 py-8 px-4 mt-8">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <span className="font-orbitron text-sm text-cosmic-text/30">ANKING</span>
            <span className="text-cosmic-text/20">✦</span>
            <span className="font-mono text-[10px] text-cosmic-text/30">COSMIC EDITION 2026</span>
          </div>
          <div className="flex gap-6">
            {['About', 'Privacy', 'Terms', 'Help'].map((item) => (
              <a key={item} href="#" className="font-mono text-[10px] text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
                {item.toUpperCase()}
              </a>
            ))}
          </div>
          <p className="font-mono text-[10px] text-cosmic-text/20">
            © 2026 AnKing. Made with 🚀 in India.
          </p>
        </div>
      </footer>
    </div>
  );
}