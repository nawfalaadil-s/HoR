import { useEffect, useRef, useState } from "react";
import React from "react";
import { Sparkles, Rocket, ArrowRight, Star, Zap, Shield, Globe } from "lucide-react";
import { AnimatedGIF } from "@/components/AnimatedGIF";

// Animated counter component for statistics
function AnimatedCounter({ target, label }: { target: number; label: string }) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
      <p className="font-orbitron text-4xl md:text-5xl font-bold bg-gradient-to-r from-cosmic-gold to-cosmic-terracotta bg-clip-text text-transparent">
        {count.toLocaleString()}+
      </p>
      <p className="text-cosmic-text/40 text-xs font-mono tracking-wider mt-2">{label}</p>
    </div>
  );
}

// Glass card component for features
function GlassFeatureCard({ icon: Icon, title, desc, delay }: { icon: React.ElementType; title: string; desc: string; delay: number }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="group relative overflow-hidden rounded-2xl p-6 transition-all duration-500 hover:-translate-y-3 cinematic-lighting depth-of-field"
      style={{
        background: 'linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
        backdropFilter: 'blur(16px)',
        border: isHovered ? '1px solid rgba(232, 220, 196, 0.3)' : '1px solid rgba(232, 220, 196, 0.08)',
        boxShadow: isHovered ? '0 20px 60px rgba(232, 220, 196, 0.12), 0 0 40px rgba(232, 220, 196, 0.1)' : '0 8px 32px rgba(0, 0, 0, 0.3)',
        transitionDelay: `${delay}ms`,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Cinematic photorealistic gradient overlay */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 30% 30%, rgba(232, 220, 196, 0.08), transparent 60%)',
        }}
      />
      {/* Realistic depth shadows */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
        style={{
          background: 'radial-gradient(circle at 70% 70%, rgba(201, 122, 99, 0.05), transparent 70%)',
        }}
      />
      
      <div className="relative z-10">
        <div className={`mb-4 transition-all duration-500 ${isHovered ? 'scale-125 drop-shadow-lg' : 'scale-100'}`}>
          <Icon size={32} className="text-cosmic-gold drop-shadow-md" />
        </div>
        <h3 className="font-orbitron text-lg font-semibold text-cosmic-text mb-2 drop-shadow-sm">{title}</h3>
        <p className="text-cosmic-text/50 text-sm leading-relaxed">{desc}</p>
        
        {/* Cinematic animated decorative line */}
        <div className="mt-4 h-px bg-gradient-to-r from-cosmic-gold/0 via-cosmic-gold/30 to-cosmic-gold/0 transition-all duration-500 group-hover:via-cosmic-gold/50 shadow-lg shadow-cosmic-gold/20" />
      </div>
    </div>
  );
}

// Main Index Component
export default function Index() {
  const [isLoaded, setIsLoaded] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg overflow-x-hidden">
      {/* Enhanced Stars Background */}
      <div className="stars-container">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="star"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              width: `${Math.random() * 3 + 1}px`,
              height: `${Math.random() * 3 + 1}px`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
            }}
          />
        ))}
      </div>

      {/* Floating Glass Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 -left-20 w-96 h-96 rounded-full bg-cosmic-terracotta/10 blur-3xl animate-float-slow" />
        <div className="absolute bottom-20 -right-20 w-96 h-96 rounded-full bg-cosmic-gold/10 blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cosmic-terracotta/5 blur-3xl animate-pulse" />
      </div>

      {/* Header - Glass Navigation */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isLoaded ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
        <div className="mx-4 mt-4 rounded-2xl glass-card">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  HOUSE OF RAVANA
                </span>
                <p className="text-[9px] text-cosmic-text/30 font-mono tracking-wider">COSMIC EDITION</p>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              {['Features', 'Community', 'About'].map((item) => (
                <a key={item} href={`#${item.toLowerCase()}`} className="text-cosmic-text/60 hover:text-cosmic-gold text-sm font-mono tracking-wider transition-colors">
                  {item}
                </a>
              ))}
            </nav>
            <button className="px-5 py-2 rounded-full glass-button text-cosmic-text text-sm font-medium flex items-center gap-2 group">
              Launch App
              <Rocket size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center px-4 pt-20 overflow-hidden">
        {/* Ultra-realistic cinematic space background layer */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 opacity-50 mix-blend-screen">
            <AnimatedGIF src="https://media.giphy.com/media/3o6Zt6KHxJTbXCnSvu/giphy.gif" alt="galaxy" className="w-full h-full object-cover" cinematic />
          </div>
          {/* Photorealistic overlay gradient for cinema depth */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cosmic-space/20 to-cosmic-space/60 pointer-events-none" />
        </div>
        {/* Realistic starfield overlay */}
        <div className="absolute inset-0 z-0 opacity-30 mix-blend-overlay pointer-events-none">
          <AnimatedGIF src="https://media.giphy.com/media/l0HlQJi1PkzMVfP9K/giphy.gif" alt="stars" className="w-full h-full object-cover" />
        </div>
        <div className="text-center max-w-5xl mx-auto">
          {/* Animated badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6 transition-all duration-700 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
            <span className="text-xs font-mono text-cosmic-text/70 tracking-wider">PRIVACY-FIRST · COSMIC EDITION 2026</span>
            <Sparkles size={12} className="text-cosmic-gold" />
          </div>

          {/* Main heading with animated gradient */}
          <h1 className={`font-orbitron text-5xl md:text-7xl lg:text-8xl font-bold mb-6 transition-all duration-700 delay-100 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <span className="text-cosmic-text">Social media that</span>
            <br />
            <span className="bg-gradient-to-r from-cosmic-text via-cosmic-gold to-cosmic-terracotta bg-clip-text text-transparent animate-gradient">
              actually respects you
            </span>
          </h1>

          {/* Description */}
          <p className={`text-cosmic-text/60 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed transition-all duration-700 delay-200 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            Connect, share, and discover — without ads, algorithms, or surveillance.
            With your AI companion Cassie always by your side.
          </p>

          {/* CTA Buttons */}
          <div className={`flex flex-col sm:flex-row gap-4 justify-center mb-12 transition-all duration-700 delay-300 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <button className="group px-8 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold flex items-center gap-2 hover:shadow-xl hover:shadow-cosmic-gold/30 transition-all hover:scale-105">
              Launch Cosmos
              <Rocket size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button className="px-8 py-3 rounded-full glass-card text-cosmic-text/80 font-medium flex items-center gap-2 hover:border-cosmic-gold/30 transition-all">
              <Star size={16} />
              Explore Universe
            </button>
          </div>

          {/* Stats Row */}
          <div className={`grid grid-cols-3 gap-8 max-w-md mx-auto transition-all duration-700 delay-400 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <AnimatedCounter target={10000} label="MEMBERS" />
            <AnimatedCounter target={50000} label="MESSAGES" />
            <AnimatedCounter target={100000} label="POSTS" />
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border border-cosmic-gold/30 flex justify-center">
            <div className="w-1 h-2 bg-cosmic-gold rounded-full mt-2 animate-pulse" />
          </div>
        </div>
      </section>

      {/* Features Section with Glass Cards */}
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
              { icon: Star, title: "Gamified", desc: "Earn achievements, climb leaderboards, play games." },
            ].map((feature, idx) => (
              <GlassFeatureCard key={feature.title} {...feature} delay={idx * 100} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section - Glass Card with Premium Cinematic Background */}
      <section className="relative py-20 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Cinematic photorealistic background GIF */}
          <div className="absolute -inset-20 -z-10 opacity-30 pointer-events-none rounded-3xl overflow-hidden blur-2xl">
            <AnimatedGIF src="https://media.giphy.com/media/l0HlFGgTGW8Hj41BS/giphy.gif" alt="space station" className="w-full h-full object-cover" cinematic />
          </div>
          
          <div className="glass-morphism-cinematic p-10 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-terracotta/8 to-cosmic-gold/8 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            {/* Cinematic particle effect */}
            <div className="absolute inset-0 cinematic-particles opacity-0 group-hover:opacity-50 transition-opacity duration-700" />
            
            <div className="relative z-10">
              <Sparkles size={40} className="text-cosmic-gold mx-auto mb-4 animate-float drop-shadow-lg" />
              <h2 className="font-orbitron text-2xl md:text-3xl font-bold text-cosmic-text mb-3 drop-shadow-md">
                Ready to explore the cosmos?
              </h2>
              <p className="text-cosmic-text/50 max-w-md mx-auto mb-8">
                Join thousands of members already experiencing social media the way it should be.
              </p>
              <button className="group inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-xl hover:shadow-cosmic-gold/40 transition-all hover:scale-105 drop-shadow-lg">
                Join the Cosmos
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Glass Footer */}
      <footer className="relative border-t border-cosmic-gold/10 py-8 px-4 mt-8">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <span className="font-orbitron text-sm text-cosmic-text/30">HOUSE OF RAVANA</span>
            <span className="text-cosmic-text/20">✦</span>
            <span className="font-mono text-[10px] text-cosmic-text/30">COSMIC EDITION</span>
          </div>
          <div className="flex gap-6">
            {['About', 'Privacy', 'Terms', 'Help'].map((item) => (
              <a key={item} href="#" className="font-mono text-[10px] text-cosmic-text/30 hover:text-cosmic-gold transition-colors">
                {item.toUpperCase()}
              </a>
            ))}
          </div>
          <p className="font-mono text-[10px] text-cosmic-text/20">
            © 2026 House of Ravana. Made with 🚀 in India.
          </p>
        </div>
      </footer>
    </div>
  );
}