import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  EyeOff,
  Globe2,
  HeartHandshake,
  LockKeyhole,
  MessageCircle,
  Rocket,
  Satellite,
  Shield,
  Sparkles,
  Star,
  Users,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { GlassButton } from "@/components/GlassButton";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { AnimatedGIF } from "@/components/AnimatedGIF";

// All GIFs are working URLs
const media = {
  heroStationGif: "https://media.giphy.com/media/ThqIFhE2WsPiP5KcSn/giphy.gif",
  galaxyGif: "https://media.giphy.com/media/3o6Zt6KHxJTbXCnSvu/giphy.gif",
  privacyGif: "https://media.giphy.com/media/4euEwk32Mohjqh3GXP/giphy.gif",
  communityGif: "https://media.giphy.com/media/gXvKrkAWoiuIyDntDi/giphy.gif",
  technologyGif: "https://media.giphy.com/media/YYbubs7mPKVkVyJgk4/giphy.gif",
  aiLabGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
  indiaTechGif: "https://media.giphy.com/media/VFqQX0lj2XZwBlY3i1/giphy.gif", // fixed
  aiAssistantGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
  missionGif: "https://media.giphy.com/media/yMV5s5YEiANGr1UJDY/giphy.gif",
};

// News / Discover cards – now with working GIFs
const newsScenes = [
  {
    title: "Trending Discussions",
    body: "See what members across the platform are talking about right now.",
    gif: "https://media.giphy.com/media/3o7abB06u9bNzA8LC8/giphy.gif",
    icon: Zap,
  },
  {
    title: "Creators Spotlight",
    body: "Discover creators, artists, writers, and innovators making an impact.",
    gif: "https://media.giphy.com/media/l0HlNQKJ6pBQzJ7iM/giphy.gif",
    icon: Sparkles,
  },
  {
    title: "AI & Technology",
    body: "Explore the latest breakthroughs in AI, software, and future tech.",
    gif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
    icon: Bot,
  },
  {
    title: "Startups & Business",
    body: "Ideas, entrepreneurship, innovation, and business growth.",
    gif: "https://media.giphy.com/media/3o6ZtqJjJ6l7VgJZQc/giphy.gif",
    icon: Building2,
  },
  {
    title: "Gaming & Entertainment",
    body: "Games, movies, streaming, music, and digital culture.",
    gif: "https://media.giphy.com/media/xT9IgG50Fb7Mi0prBC/giphy.gif",
    icon: Star,
  },
  {
    title: "Communities",
    body: "Join active groups, meet like-minded people, and grow together.",
    gif: "https://media.giphy.com/media/3o7abB06u9bNzA8LC8/giphy.gif",
    icon: Users,
  },
];

const navItems = ["Privacy", "Community", "Technology", "India", "AI", "Mission", "Discover"];

const stats = [
  { value: "100%", label: "No ad tracking" },
  { value: "2", label: "Core languages" },
  { value: "24/7", label: "AI companion" },
  { value: "0", label: "Data resale" },
];

const trustItems = [
  { icon: Shield, text: "Privacy-first architecture" },
  { icon: LockKeyhole, text: "Encrypted authentication" },
  { icon: CheckCircle2, text: "Moderation with audit trails" },
  { icon: Globe2, text: "Built for India and the world" },
];

const testimonials = [
  {
    quote: "It feels calm, premium, and human. The product makes privacy feel like power, not a compromise.",
    name: "Kiran Raja",
    role: "Founder, creator community",
  },
  {
    quote: "The AI companion and moderation layer make this feel like a serious platform, not another noisy feed.",
    name: "Nisha Rao",
    role: "Cybersecurity analyst",
  },
  {
    quote: "HOUSE OF RAVANA has the rare mix of Indian identity, modern infrastructure, and global polish.",
    name: "Kabir Sen",
    role: "Product strategist",
  },
];

// Parallax hook with cleanup
function useParallax() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const onMove = (event: MouseEvent) => {
      const rect = node.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      node.style.setProperty("--parallax-x", `${x * 20}px`);
      node.style.setProperty("--parallax-y", `${y * 20}px`);
    };

    node.addEventListener("mousemove", onMove);
    return () => node.removeEventListener("mousemove", onMove);
  }, []);

  return ref;
}

// Animated counter with proper cleanup
function AnimatedCounter({ target, suffix = "", label }: { target: number; suffix?: string; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [played, setPlayed] = useState(false);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played) return;
        setPlayed(true);
        let start: number | null = null;

        const tick = (timestamp: number) => {
          if (!start) start = timestamp;
          const progress = Math.min((timestamp - start) / 1600, 1);
          setCount(Math.floor(progress * target));
          if (progress < 1) {
            animationIdRef.current = requestAnimationFrame(tick);
          }
        };

        animationIdRef.current = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );

    const currentRef = ref.current;
    if (currentRef) observer.observe(currentRef);
    return () => {
      if (currentRef) observer.unobserve(currentRef);
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    };
  }, [played, target]);

  return (
    <div ref={ref} className="rounded-2xl border border-cosmic-gold/10 bg-cosmic-space/45 backdrop-blur-xl p-4 text-center luxury-hover">
      <p className="font-orbitron text-3xl md:text-4xl font-bold gradient-text">
        {count.toLocaleString()}
        {suffix}
      </p>
      <p className="mt-2 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-text/45">{label}</p>
    </div>
  );
}

function MediaPanel({ gif, alt, label, className = "" }: { gif: string; alt: string; label: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-cosmic-gold/10 bg-white/[0.03] shadow-[0_24px_80px_rgba(0,0,0,0.45)] ${className}`}>
      <AnimatedGIF src={gif} alt={alt} className="h-full min-h-[260px] w-full" cinematic />
      <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-cosmic-space/25 to-transparent" />
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
        <span className="rounded-full border border-cosmic-gold/20 bg-cosmic-space/55 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-cosmic-gold backdrop-blur-xl">
          {label}
        </span>
      </div>
    </div>
  );
}

function SectionHeader({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="mb-8 max-w-3xl">
      <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/15 bg-cosmic-gold/10 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
        <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
        {eyebrow}
      </p>
      <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">{title}</h2>
      <p className="mt-4 text-base leading-relaxed text-cosmic-text/60">{body}</p>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <GlassCard className="p-5 group luxury-hover" glow>
      <Icon size="22" className="mb-4 text-cosmic-gold transition-transform duration-300 group-hover:scale-110" />
      <h3 className="font-orbitron text-base text-cosmic-text">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-cosmic-text/55">{body}</p>
    </GlassCard>
  );
}

export default function Index() {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const heroRef = useParallax();
  const year = new Date().getFullYear();

  useEffect(() => {
    setLoaded(true);
  }, []);

  return (
    <div className="min-h-screen cosmic-bg overflow-x-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      <header className={`fixed left-0 right-0 top-0 z-50 px-4 pt-4 transition-all duration-700 ${loaded ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}>
        <GlassCard className="mx-auto max-w-7xl px-4 py-3" glow>
          <div className="flex items-center justify-between gap-4">
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3 text-left">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold">
                <span className="absolute inset-0 rounded-full bg-cosmic-gold/25 animate-ping" />
                <Sparkles size={18} className="relative text-cosmic-space" />
              </span>
              <span>
                <span className="block font-orbitron text-lg font-bold gradient-text">HOUSE OF RAVANA</span>
                <span className="block text-[9px] font-mono uppercase tracking-[0.2em] text-cosmic-text/35">Ravana House</span>
              </span>
            </button>

            <nav className="hidden lg:flex items-center gap-5">
              {navItems.map((item) => (
                <a key={item} href={`#${item.toLowerCase().replace(" ", "-")}`} className="text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-text/45 transition-colors hover:text-cosmic-gold">
                  {item}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <GlassButton variant="secondary" onClick={() => navigate("/login")} className="hidden sm:inline-flex">
                Sign In
              </GlassButton>
              <GlassButton variant="gradient" onClick={() => navigate("/login")}>
                <Rocket size={14} />
                Join
              </GlassButton>
            </div>
          </div>
        </GlassCard>
      </header>

      <main>
        {/* Hero section */}
        <section ref={heroRef} className="relative min-h-screen overflow-hidden px-4 pt-28">
          <div className="absolute inset-0">
            <AnimatedGIF src={media.heroStationGif} alt="Space station orbiting Earth" className="absolute inset-0 h-full w-full rounded-none landing-parallax" cinematic />
            <AnimatedGIF src={media.galaxyGif} alt="Moving stars, nebulae, and planets" className="absolute inset-0 h-full w-full rounded-none opacity-30 mix-blend-screen" cinematic />
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-space via-cosmic-space/78 to-cosmic-space/18" />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-cosmic-space/10 to-transparent" />
          </div>

          <div className="relative z-10 mx-auto flex min-h-[calc(100vh-7rem)] max-w-5xl flex-col items-center justify-center text-center">
            <div className={`max-w-4xl transition-all duration-700 ${loaded ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"}`}>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-space/50 px-4 py-2 text-[10px] font-mono uppercase tracking-[0.24em] text-cosmic-gold backdrop-blur-xl">
                <Users size={13} />
                Communities first. Privacy by design.
              </div>

              <h1 className="font-orbitron text-5xl font-bold leading-[0.98] text-cosmic-text md:text-7xl xl:text-8xl max-w-3xl mx-auto">
                HOUSE OF RAVANA
              </h1>
              <p className="mt-4 text-xl font-semibold tracking-[0.18em] text-cosmic-gold uppercase md:text-2xl">
                A New Home for Creators, Thinkers, Builders, and Dreamers
              </p>

              <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-cosmic-text/68">
                Where communities thrive, conversations inspire, and meaningful connections create endless opportunities.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <GlassButton variant="gradient" onClick={() => navigate("/login")} className="px-8 py-3">
                  <Rocket size={16} />
                  Enter The House
                </GlassButton>
                <GlassButton variant="secondary" onClick={() => document.getElementById("mission")?.scrollIntoView({ behavior: "smooth" })} className="px-8 py-3">
                  <Star size={16} />
                  Explore Mission
                </GlassButton>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map((item) => (
                  <div key={item.label} className="rounded-2xl border border-cosmic-gold/10 bg-cosmic-space/45 p-3 backdrop-blur-xl">
                    <p className="font-orbitron text-xl text-cosmic-gold">{item.value}</p>
                    <p className="mt-1 text-[9px] font-mono uppercase tracking-wider text-cosmic-text/42">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Stats counters */}
        <section className="relative px-4 py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 md:grid-cols-4">
            <AnimatedCounter target={10000} suffix="+" label="Early members" />
            <AnimatedCounter target={50000} suffix="+" label="Private messages" />
            <AnimatedCounter target={24} suffix="/7" label="AI support" />
            <AnimatedCounter target={99} suffix="%" label="Trust focus" />
          </div>
        </section>

        {/* Privacy Section */}
        <section id="privacy" className="relative px-4 py-20">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <MediaPanel gif={media.privacyGif} alt="Animated cybersecurity operations center and secure servers" label="Cyber Defense Center" className="min-h-[440px]" />
            <div>
              <SectionHeader
                eyebrow="Privacy"
                title="A social platform that treats privacy as infrastructure."
                body="The experience is designed around dignity: no advertisement economy, no cross-web tracking, no selling user data, and a moderation center that keeps safety visible."
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <FeatureCard icon={EyeOff} title="No surveillance feed" body="Engagement is not built on hidden behavioral extraction or off-platform profiling." />
                <FeatureCard icon={Shield} title="Trust indicators" body="Clear privacy cues, secure authentication, and transparent safety workflows." />
                <FeatureCard icon={LockKeyhole} title="Protected accounts" body="Authentication, user settings, and moderation actions stay accountable." />
                <FeatureCard icon={Database} title="Respectful data" body="The platform keeps only what it needs to operate the community." />
              </div>
            </div>
          </div>
        </section>

        {/* Community Section */}
        <section id="community" className="relative px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <SectionHeader
              eyebrow="Community"
              title="A premium public square with warmth and discipline."
              body="HOUSE OF RAVANA is not another social media platform. It is a premium social ecosystem where creators, thinkers, builders, dreamers, entrepreneurs, students, professionals, and communities connect, collaborate, learn, and grow together."
            />
            <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <MediaPanel gif={media.communityGif} alt="Real people collaborating and networking worldwide" label="Global Community Motion" className="min-h-[430px]" />
              <div className="grid gap-4">
                <FeatureCard icon={Users} title="Meaningful circles" body="Groups, followers, conversations, and recommendations help users find their people." />
                <FeatureCard icon={MessageCircle} title="Conversation-first" body="Replies and messages sit at the center of the experience, not vanity metrics alone." />
                <FeatureCard icon={HeartHandshake} title="Trust culture" body="Moderation, reporting, and profile reputation keep the ecosystem professional." />
              </div>
            </div>
          </div>
        </section>

        {/* Technology Section */}
        <section id="technology" className="relative px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
              <div>
                <SectionHeader
                  eyebrow="Technology"
                  title="Data centers, AI labs, space-grade interfaces."
                  body="The visual language is cinematic, but the product promise is practical: fast access, modern infrastructure, installable web app patterns, and intelligent assistance."
                />
                <div className="grid sm:grid-cols-2 gap-4">
                  <FeatureCard icon={Cpu} title="Modern web stack" body="Responsive, animated, installable, and tuned for a polished app experience." />
                  <FeatureCard icon={Zap} title="Fast interactions" body="Glass controls, smooth transitions, and lightweight sections built for repeat use." />
                  <FeatureCard icon={Satellite} title="Cosmic identity" body="Deep-space visuals, stars, glow, gold, and terracotta create a memorable world." />
                  <FeatureCard icon={Database} title="Operational foundation" body="Profiles, posts, moderation, messages, and AI features fit into one ecosystem." />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <MediaPanel gif={media.technologyGif} alt="Animated data centers and server infrastructure" label="Data Center Motion" className="min-h-[360px]" />
                <MediaPanel gif={media.aiLabGif} alt="Futuristic computing facility with subtle motion" label="Computing Facility" className="min-h-[360px] sm:translate-y-10" />
              </div>
            </div>
          </div>
        </section>

        {/* India Section */}
        <section id="india" className="relative px-4 py-20">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <GlassCard className="p-0 overflow-hidden" cinematic glow>
              <div className="relative min-h-[500px]">
                <AnimatedGIF src={media.indiaTechGif} alt="Indian technology networking and business collaboration" className="absolute inset-0 h-full w-full rounded-none" cinematic />
                <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-cosmic-space/35 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-cosmic-gold">India Tech Hub</p>
                  <h3 className="mt-2 font-orbitron text-3xl text-cosmic-text">Made for India's scale, languages, and ambition.</h3>
                </div>
              </div>
            </GlassCard>
            <div>
              <SectionHeader
                eyebrow="India"
                title="Rooted in India. Ready for everyone."
                body="The platform carries an India-first spirit with Hindi and English support, local cultural texture, and a global quality bar."
              />
              <div className="grid gap-4">
                <FeatureCard icon={Globe2} title="Multilingual identity" body="Designed for users who move naturally between English, Hindi, and broader community contexts." />
                <FeatureCard icon={Building2} title="Startup-grade ambition" body="A polished ecosystem that feels credible to founders, creators, students, and professionals." />
                <FeatureCard icon={Rocket} title="Future-facing culture" body="A luxury social layer that celebrates technology without losing human warmth." />
              </div>
            </div>
          </div>
        </section>

        {/* AI Section */}
        <section id="ai" className="relative px-4 py-20">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <SectionHeader
                eyebrow="AI Assistant"
                title="Cassie turns the platform into a guided ecosystem."
                body="A holographic assistant layer helps users navigate, write, discover, and stay oriented without making the product feel impersonal."
              />
              <div className="space-y-3">
                {[
                  "Personal recommendations for communities, profiles, and content.",
                  "Helpful writing support for posts, replies, and onboarding.",
                  "Contextual guidance that keeps privacy and safety easy to understand.",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4">
                    <CheckCircle2 size={18} className="text-cosmic-gold shrink-0" />
                    <span className="text-sm text-cosmic-text/65">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <GlassCard className="relative p-4 overflow-hidden" cinematic glow>
              <AnimatedGIF src={media.aiAssistantGif} alt="Holographic AI assistant interface" className="h-[460px] border border-cosmic-gold/10" cinematic />
              <div className="absolute bottom-8 left-8 right-8 rounded-2xl border border-cosmic-gold/15 bg-cosmic-space/70 p-5 backdrop-blur-2xl">
                <div className="flex items-center gap-3">
                  <Bot className="text-cosmic-gold" />
                  <div>
                    <p className="font-orbitron text-lg text-cosmic-text">Cassie AI Assistant</p>
                    <p className="text-sm text-cosmic-text/50">Online for onboarding, discovery, and support.</p>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* Mission Section */}
        <section id="mission" className="relative px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <GlassCard className="overflow-hidden p-0" cinematic glow>
              <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
                <MediaPanel gif={media.missionGif} alt="Astronaut spacewalk near Earth horizon" label="Deep-Space Mission" className="min-h-[460px] rounded-none border-0" />
                <div className="p-6 md:p-10">
                  <SectionHeader
                    eyebrow="Mission"
                    title="Build a place people actually want to return to."
                    body="The mission is simple: make social media feel premium, protective, useful, and emotionally rewarding without turning people into products."
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {trustItems.map(({ icon: Icon, text }) => (
                      <div key={text} className="flex items-center gap-3 rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4">
                        <Icon size={18} className="text-cosmic-gold shrink-0" />
                        <span className="text-sm text-cosmic-text/65">{text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <GlassButton variant="gradient" onClick={() => navigate("/login")} className="px-8 py-3">
                      Start Now
                      <ArrowRight size={16} />
                    </GlassButton>
                    <GlassButton variant="secondary" onClick={() => navigate("/about")} className="px-8 py-3">
                      Read About
                    </GlassButton>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* Discover Section (formerly News) */}
        <section id="discover" className="relative px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <SectionHeader
                eyebrow="Discover"
                title="What The Community Is Talking About"
                body="Explore trending discussions, creators, technology, startups, gaming, entertainment, AI, and the ideas shaping tomorrow."
              />
              <GlassCard className="p-4 lg:w-80" glow>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Live community pulse</p>
                <p className="mt-2 text-sm leading-relaxed text-cosmic-text/60">
                  Discover what members are loving, sharing, and building right now.
                </p>
              </GlassCard>
            </div>

            <div className="mt-2 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {newsScenes.map(({ title, body, gif, icon: Icon }) => (
                <GlassCard key={title} className="group overflow-hidden p-0 luxury-hover" cinematic glow>
                  <div className="relative h-60 overflow-hidden">
                    <AnimatedGIF src={gif} alt={title} className="h-full w-full rounded-none transition-transform duration-700 group-hover:scale-105" cinematic />
                    <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-cosmic-space/25 to-transparent" />
                    <div className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-cosmic-gold/20 bg-cosmic-space/60 backdrop-blur-xl">
                      <Icon size={20} className="text-cosmic-gold" />
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-orbitron text-lg text-cosmic-text">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-cosmic-text/58">{body}</p>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="relative px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <SectionHeader
              eyebrow="Testimonials"
              title="Trusted by people who care about signal."
              body="A platform built for users who want community, privacy, identity, and technology to feel like one coherent world."
            />
            <div className="grid gap-4 md:grid-cols-3">
              {testimonials.map((item) => (
                <GlassCard key={item.name} className="p-6 luxury-hover" glow>
                  <div className="mb-4 flex gap-1 text-cosmic-gold">
                    {[0, 1, 2, 3, 4].map((star) => (
                      <Star key={star} size={14} className="fill-current" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-cosmic-text/68">"{item.quote}"</p>
                  <div className="mt-5 border-t border-cosmic-gold/10 pt-4">
                    <p className="font-orbitron text-sm text-cosmic-text">{item.name}</p>
                    <p className="mt-1 text-xs text-cosmic-text/40">{item.role}</p>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-cosmic-gold/10 px-4 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-orbitron text-xl gradient-text">HOUSE OF RAVANA</p>
            <p className="mt-2 max-w-md text-sm text-cosmic-text/45">
                Where communities thrive, conversations inspire, and meaningful connections create endless opportunities.
              </p>
          </div>
          <div className="flex flex-wrap gap-4">
            {[
              { label: "About", href: "/about" },
              { label: "Privacy", href: "/privacy-policy" },
              { label: "Terms", href: "/terms" },
              { label: "Help", href: "/help" },
            ].map((link) => (
              <a key={link.href} href={link.href} className="text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-text/35 transition-colors hover:text-cosmic-gold">
                {link.label}
              </a>
            ))}
          </div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-cosmic-text/25">
            Copyright {year} HOUSE OF RAVANA. Made in India.
          </p>
        </div>
      </footer>
    </div>
  );
}