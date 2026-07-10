import { useEffect, useState, useCallback, useMemo } from "react";
import type { ReactNode, ElementType } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  ChevronDown,
  Compass,
  Crown,
  FileText,
  Gamepad2,
  Globe2,
  Heart,
  LockKeyhole,
  Medal,
  MessageCircle,
  ScrollText,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GlassButton } from "@/components/GlassButton";
import { GlassCard } from "@/components/GlassCard";

// ─── Sub-components ────────────────────────────────────────────────────────────

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-gold/10 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/15 bg-cosmic-gold/8 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
      {children}
    </p>
  );
}

function FeatureChip({ icon: Icon, text }: { icon: ElementType; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4">
      <Icon size={18} className="text-cosmic-gold shrink-0" />
      <span className="text-sm text-cosmic-text/65">{text}</span>
    </div>
  );
}

function StatCard({ value, label, sub }: { value: string; label: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.03] backdrop-blur-xl p-4 text-center group hover:border-cosmic-gold/30 transition-all">
      <p className="font-orbitron text-2xl md:text-3xl font-bold gradient-text">{value}</p>
      <p className="mt-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-text/45">{label}</p>
      <p className="mt-1 text-[8px] font-mono text-cosmic-text/25">{sub}</p>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K+";
  return String(n);
}

function ReputationCard({ tier, emoji, score, color }: { tier: string; emoji: string; score: string; color: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-5 hover:border-cosmic-gold/30 transition-all group">
      <span className="text-3xl">{emoji}</span>
      <div>
        <p className={`font-orbitron text-base font-bold ${color}`}>{tier}</p>
        <p className="text-xs text-cosmic-text/50 mt-0.5">{score}</p>
      </div>
    </div>
  );
}

function ContributionCard({ icon: Icon, title, desc, examples }: { icon: ElementType; title: string; desc: string; examples: string[] }) {
  return (
    <GlassCard className="p-6 group luxury-hover" glow>
      <Icon size={24} className="text-cosmic-gold mb-4 transition-transform duration-300 group-hover:scale-110" />
      <h3 className="font-orbitron text-lg text-cosmic-text mb-2">{title}</h3>
      <p className="text-sm text-cosmic-text/55 mb-4 leading-relaxed">{desc}</p>
      <div className="space-y-1.5">
        {examples.map((ex) => (
          <div key={ex} className="flex items-center gap-2 text-xs text-cosmic-text/40">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold/40" />
            {ex}
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function GuildCard({ name, desc, members, icon: Icon }: { name: string; desc: string; members: string; icon: ElementType }) {
  return (
    <GlassCard className="p-5 group luxury-hover" glow>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
          <Icon size={20} className="text-cosmic-gold" />
        </div>
        <div>
          <h3 className="font-orbitron text-sm text-cosmic-text">{name}</h3>
          <p className="text-[10px] font-mono text-cosmic-text/30">{members} members</p>
        </div>
      </div>
      <p className="text-sm text-cosmic-text/55 leading-relaxed">{desc}</p>
    </GlassCard>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-cosmic-gold/8 last:border-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-cosmic-text hover:text-cosmic-gold transition-colors"
      >
        {q}
        <ChevronDown size={16} className={`shrink-0 text-cosmic-gold/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="pb-4 text-sm leading-relaxed text-cosmic-text/55">{a}</p>}
    </div>
  );
}

// ─── Landing page specific components ─────────────────────────────────────────

function GameCard({ emoji, name, desc, players }: { emoji: string; name: string; desc: string; players: string }) {
  return (
    <GlassCard className="p-5 group luxury-hover" glow>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-3xl">{emoji}</span>
        <span className="text-[10px] font-mono text-cosmic-text/40 border border-cosmic-gold/10 rounded-full px-2 py-0.5">{players}</span>
      </div>
      <h3 className="font-orbitron text-base text-cosmic-text">{name}</h3>
      <p className="mt-1.5 text-sm text-cosmic-text/50">{desc}</p>
      <div className="mt-4 flex items-center gap-2 text-cosmic-gold text-xs font-mono">
        <Zap size={12} />
        Play & earn XP
      </div>
    </GlassCard>
  );
}

function AchievementCard({ icon: Icon, name, desc, rarity }: { icon: ElementType; name: string; desc: string; rarity: "common" | "rare" | "legendary" }) {
  const rarityStyles = {
    common: "text-cosmic-text/60 border-cosmic-gold/10",
    rare: "text-blue-400 border-blue-400/20",
    legendary: "text-cosmic-gold border-cosmic-gold/30",
  };
  return (
    <GlassCard className="p-4 flex items-center gap-4 luxury-hover" glow>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border bg-white/[0.03] ${rarityStyles[rarity]}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="font-orbitron text-sm text-cosmic-text truncate">{name}</p>
        <p className="mt-0.5 text-xs text-cosmic-text/45">{desc}</p>
        <span className={`mt-1 inline-block text-[9px] font-mono uppercase tracking-wider ${rarityStyles[rarity]}`}>{rarity}</span>
      </div>
    </GlassCard>
  );
}

function LeaderRow({ rank, name, score, avatar }: { rank: number; name: string; score: string; avatar: string }) {
  const isTop3 = rank <= 3;
  return (
    <div className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-white/[0.03] ${isTop3 ? "border border-cosmic-gold/15" : ""}`}>
      <span className={`w-7 shrink-0 text-center font-orbitron text-sm ${rank === 1 ? "text-yellow-400" : rank === 2 ? "text-slate-300" : rank === 3 ? "text-amber-600" : "text-cosmic-text/30"}`}>
        {rank <= 3 ? ["🥇","🥈","🥉"][rank - 1] : rank}
      </span>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cosmic-terracotta/40 to-cosmic-gold/40 text-base">
        {avatar}
      </div>
      <span className="flex-1 text-sm text-cosmic-text">{name}</span>
      <span className="font-orbitron text-sm text-cosmic-gold">{score}</span>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Index() {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [gamesPlayed, setGamesPlayed] = useState<number | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const year = new Date().getFullYear();

  useEffect(() => { setLoaded(true); }, []);

  // ── Fetch live landing page stats ──
  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      try {
        const [{ count: members }, { count: games }] = await Promise.all([
          supabase.from("profiles").select("*", { count: "exact", head: true }),
          supabase.from("leaderboard_entries").select("*", { count: "exact", head: true }),
        ]);
        if (!cancelled) {
          setMemberCount(members ?? null);
          setGamesPlayed(games ?? null);
        }
      } catch {
        // Graceful fallback — keep null so UI shows fallback text
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    };
    fetchStats();
    return () => { cancelled = true; };
  }, []);

  const goJoin = useCallback(() => navigate("/login"), [navigate]);

  const navLinks = useMemo(() => [
    ["Vision", "#vision"],
    ["Reputation", "#reputation"],
    ["Guilds", "#guilds"],
    ["The AI", "#ai"],
    ["FAQ", "#faq"],
  ], []);

  const faqItems = useMemo(() => [
    { q: "What makes House of Ravana different?", a: "House of Ravana is not a social network. It is a reputation platform. Your contributions build permanent, visible reputation. No algorithms, no advertising, no purchased status." },
    { q: "How does the reputation system work?", a: "Every action earns XP — creating, playing games, helping others. XP determines your reputation tier. Achievements unlock at milestones. All visible on your public profile." },
    { q: "What is a guild? Do I have to join one?", a: "Guilds are communities around interests. You don't have to join one. But guilds offer deeper collaboration and challenges." },
    { q: "Is my data private? Do you show ads?", a: "We do not show ads. We do not sell data. Your messages are encrypted. Privacy is our foundation." },
    { q: "What is Cassie?", a: "Cassie is your AI court chronicler. She helps you navigate the kingdom, suggests achievements, and answers questions. No upselling." },
    { q: "Is it free?", a: "Creating an account, creating content, playing games, and messaging are free. Premium features like custom themes are optional subscriptions." },
  ], []);

  const testimonials = useMemo(() => [
    { quote: "My reputation here actually means something. When someone sees my badge, they know I earned it.", name: "Kiran Raja", role: "Content creator · 2 months in the kingdom", stars: 5 },
    { quote: "I was skeptical about another platform. But no ads, no tracking, and an AI that actually helps — I'm here for good.", name: "Nisha Rao", role: "Security researcher · Guild member", stars: 5 },
    { quote: "The guilds are what keep me coming back. It's about knowing there's a group building something real.", name: "Kabir Sen", role: "Guild leader · Innovators' Atelier", stars: 5 },
  ], []);

  const privacyStats = useMemo(() => [
    { value: "0", label: "Ads shown", sub: "No advertising economy exists" },
    { value: "100%", label: "Private by design", sub: "Encryption is default, not optional" },
    { value: "0", label: "Data sold", sub: "We have no data to sell — by architecture" },
    { value: "24/7", label: "Human + AI safety", sub: "Visible, accountable moderation" },
  ], []);

  const footerLinks = useMemo(() => ({
    kingdom: [
      ["Vision", "#vision"],
      ["Reputation", "#reputation"],
      ["Guilds", "#guilds"],
      ["Cassie AI", "#ai"],
    ],
    company: [
      ["About", "/about"],
      ["Manifesto", "/about"],
      ["Careers", "/help"],
      ["Press", "/report"],
    ],
    legal: [
      ["Privacy", "/privacy-policy"],
      ["Terms", "/terms"],
      ["Help", "/help"],
      ["Contact", "/report"],
    ],
  }), []);

  return (
    <div className="min-h-screen bg-[#0B0C10] overflow-x-hidden text-cosmic-text">
      {/* Ambient background orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-[600px] w-[600px] rounded-full bg-cosmic-terracotta/8 blur-[120px]" />
        <div className="absolute top-1/2 -right-32 h-[500px] w-[500px] rounded-full bg-cosmic-gold/6 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/3 h-[400px] w-[400px] rounded-full bg-cosmic-terracotta/5 blur-[100px]" />
      </div>

      {/* ── NAV ── */}
      <header className={`fixed inset-x-0 top-0 z-50 px-4 pt-4 transition-all duration-700 ${loaded ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}>
        <GlassCard className="mx-auto max-w-7xl px-5 py-3" glow>
          <div className="flex items-center justify-between gap-4">
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3" aria-label="Scroll to top">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold">
                <span className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <Crown size={18} className="relative text-[#0B0C10]" />
              </span>
              <span className="hidden sm:inline font-orbitron text-lg font-bold gradient-text">HOUSE OF RAVANA</span>
            </button>

            <nav className="hidden lg:flex items-center gap-6">
              {navLinks.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="text-[11px] font-mono uppercase tracking-[0.16em] text-cosmic-text/45 transition-colors hover:text-cosmic-gold"
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <GlassButton variant="secondary" onClick={goJoin} className="hidden sm:inline-flex text-sm">Enter the Kingdom</GlassButton>
              <GlassButton variant="gradient" onClick={goJoin} className="text-sm font-semibold">
                Build Your Legacy <ArrowRight size={14} />
              </GlassButton>
            </div>
          </div>
        </GlassCard>
      </header>

      <main className="relative z-10">

        {/* ── HERO ── */}
        <section className="relative min-h-screen flex flex-col items-center justify-center px-4 pt-28 pb-16 text-center overflow-hidden">
          {/* Hero gradient mesh */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(201,122,99,0.18),transparent)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_80%_80%,rgba(232,220,196,0.07),transparent)]" />

          <div className={`relative max-w-4xl mx-auto transition-all duration-700 ${loaded ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"}`}>
            <Badge>A reputation civilization, not a social network</Badge>

            <h1 className="mt-6 font-orbitron text-5xl md:text-7xl xl:text-[88px] font-bold leading-[0.95] tracking-tight">
              <span className="gradient-text">Your Legacy</span>
              <br />
              <span className="gradient-text">Begins Here</span>
            </h1>

            <p className="mt-4 text-lg md:text-xl font-medium tracking-[0.1em] text-cosmic-gold uppercase">
              Create. Compete. Curate. Climb.
            </p>

            <p className="mx-auto mt-5 max-w-2xl text-base md:text-lg leading-relaxed text-cosmic-text/60">
              House of Ravana is a digital kingdom where every contribution builds permanent reputation.
              No algorithms. No ads. No data sold. Just the honest signal of what you create and how you participate.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <GlassButton variant="gradient" onClick={goJoin} className="px-8 py-3 text-base font-semibold">
                <Crown size={16} />
                Enter the Kingdom — Free
              </GlassButton>
              <GlassButton variant="secondary" onClick={() => document.getElementById("vision")?.scrollIntoView({ behavior: "smooth" })} className="px-8 py-3 text-base">
                Understand the Vision
              </GlassButton>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                value={statsLoading ? "..." : memberCount !== null ? formatCount(memberCount) : "10K+"}
                label="Citizens"
                sub="And growing daily"
              />
              <StatCard value="0" label="Ads Shown" sub="No ad economy" />
              <StatCard value="24/7" label="AI Companion" sub="Cassie guides you" />
              <StatCard value="100%" label="Privacy First" sub="Your data is yours" />
            </div>

            {/* ── Live urgency indicator ── */}
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/15 bg-cosmic-gold/8 px-4 py-2 text-[11px] font-mono tracking-wider text-cosmic-text/60">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              <span>
                {statsLoading
                  ? "Loading..."
                  : memberCount !== null
                    ? `${formatCount(memberCount)} members`
                    : "283 joined this week"}
              </span>
            </div>

            {/* ── Feed preview: blurred sneak peek ── */}
            <div className="mt-12 mx-auto max-w-2xl">
              <div className="relative rounded-2xl overflow-hidden border border-cosmic-gold/10 shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/70 to-transparent z-10 pointer-events-none" />
                <div className="blur-sm select-none scale-[0.98] origin-top">
                  <div className="bg-[#0B0C10] p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta/50 to-cosmic-gold/50" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-1/3 rounded bg-white/10" />
                        <div className="h-2 w-1/4 rounded bg-white/5" />
                      </div>
                    </div>
                    <div className="h-3 w-full rounded bg-white/10" />
                    <div className="h-3 w-5/6 rounded bg-white/8" />
                    <div className="h-3 w-2/3 rounded bg-white/5" />
                    <div className="flex gap-3 pt-2 border-t border-white/5">
                      <div className="h-2 w-12 rounded bg-white/8" />
                      <div className="h-2 w-12 rounded bg-white/8" />
                      <div className="h-2 w-12 rounded bg-white/8" />
                    </div>
                  </div>
                  <div className="bg-[#0B0C10]/95 border-t border-white/5 p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta/40 to-cosmic-gold/40" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-1/4 rounded bg-white/8" />
                        <div className="h-2 w-1/5 rounded bg-white/5" />
                      </div>
                    </div>
                    <div className="h-3 w-full rounded bg-white/8" />
                    <div className="h-3 w-4/6 rounded bg-white/6" />
                  </div>
                </div>
                <div className="absolute inset-0 z-20 flex items-center justify-center">
                  <span className="px-4 py-2 rounded-full border border-cosmic-gold/20 bg-[#0B0C10]/80 backdrop-blur-sm text-[10px] font-mono tracking-wider text-cosmic-gold">
                    🔒 Sign in to view the feed
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll cue */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <ChevronDown size={20} className="text-cosmic-gold/40" />
          </div>
        </section>

        {/* ── VISION ── */}
        <section id="vision" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>The Problem</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">
                  Social platforms extract from you.
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                  Every like, every scroll, every message — it feeds an algorithm that sells your attention.
                  Your reputation is invisible. Your data is the product. Your status requires paid boosts.
                </p>
                <div className="mt-6 grid gap-3">
                  <FeatureChip icon={Heart} text="Your engagement is auctioned to advertisers" />
                  <FeatureChip icon={Star} text="Your status can be purchased, not earned" />
                  <FeatureChip icon={Shield} text="Your profile disappears if the platform shuts down" />
                </div>
              </div>
              <div className="space-y-4">
                <SectionLabel>The Alternative</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">
                  House of Ravana returns to you.
                </h2>
                <p className="max-w-xl text-base leading-relaxed text-cosmic-text/55">
                  Every creation, every game won, every community helped — it builds your permanent reputation.
                  No ads. No algorithmic manipulation. No data resale. Your legacy is real.
                </p>
                <div className="grid gap-3">
                  <FeatureChip icon={Crown} text="Your reputation is transparent and permanent" />
                  <FeatureChip icon={LockKeyhole} text="Your data is encrypted and never sold" />
                  <FeatureChip icon={Globe2} text="Your profile travels with you across the kingdom" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── GAMES ── */}
        <section id="games" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10">
              <SectionLabel>Games</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Play & Earn XP</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                Built-in games earn you real XP, achievements, and leaderboard rankings. Every match counts.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <GameCard emoji="🧠" name="Trivia Battle" desc="Race through knowledge rounds against the community. Categories from tech to culture." players={`${statsLoading ? "..." : gamesPlayed !== null ? `${formatCount(gamesPlayed)} played` : "2.4K playing"}`} />
              <GameCard emoji="🐍" name="Snake Rivals" desc="Classic snake — upgraded with multiplier streaks and daily high-score boards." players={`${statsLoading ? "..." : gamesPlayed !== null ? `${formatCount(gamesPlayed)} played` : "1.8K playing"}`} />
              <GameCard emoji="🃏" name="Memory Match" desc="Flip cards, beat the clock, and unlock rare badge tiers with perfect rounds." players={`${statsLoading ? "..." : gamesPlayed !== null ? `${formatCount(gamesPlayed)} played` : "3.1K playing"}`} />
            </div>
            <div className="mt-8 flex justify-center">
                <GlassButton variant="gradient" onClick={goJoin} className="px-8 py-3 font-semibold">
                  <Gamepad2 size={16} />
                  Play Now — It's Free
                </GlassButton>
            </div>
          </div>
        </section>

        {/* ── ACHIEVEMENTS ── */}
        <section id="achievements" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>Achievements & Rewards</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Every action earns something.</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                  Post, play, reply, help — every interaction contributes to your profile reputation and unlocks exclusive badges displayed on your public profile.
                </p>
                <div className="mt-6 grid gap-3">
                  <FeatureChip icon={CheckCircle2} text="Unlock badges for creations, games, and milestones" />
                  <FeatureChip icon={Crown} text="Rare and legendary tiers for top contributors" />
                  <FeatureChip icon={Trophy} text="Achievement history visible on your profile" />
                  <FeatureChip icon={Star} text="XP multipliers on streaks and special events" />
                </div>
              </div>
              <div className="grid gap-3">
                <AchievementCard icon={Star} name="First Creation" desc="Published your very first creation" rarity="common" />
                <AchievementCard icon={Zap} name="Speed Thinker" desc="Answered 10 trivia questions in under 5s each" rarity="rare" />
                <AchievementCard icon={Crown} name="Community Pillar" desc="Received 500 reactions on your content" rarity="legendary" />
                <AchievementCard icon={Trophy} name="Snake Champion" desc="Reached top 3 on the Snake leaderboard" rarity="legendary" />
                <AchievementCard icon={Medal} name="Memory Master" desc="Completed a Memory Match with zero mistakes" rarity="rare" />
              </div>
            </div>
          </div>
        </section>

        {/* ── LEADERBOARD ── */}
        <section id="leaderboard" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div>
                <SectionLabel>Leaderboards</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Compete. Climb. Dominate.</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                  Global and game-specific leaderboards update in real-time. Your rank is your reputation.
                </p>
                <div className="mt-6 grid gap-3">
                  <FeatureChip icon={Trophy} text="Global XP rankings updated every 24 hours" />
                  <FeatureChip icon={Gamepad2} text="Per-game boards for Trivia, Snake, and Memory" />
                  <FeatureChip icon={Users} text="Friend leaderboards to compete with your circle" />
                </div>
                <div className="mt-6">
                  <GlassButton variant="gradient" onClick={goJoin} className="px-8 py-3 font-semibold">
                    See Full Leaderboard <ArrowRight size={14} />
                  </GlassButton>
                </div>
              </div>

              <GlassCard className="p-5" glow>
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-orbitron text-sm text-cosmic-text">🏆 Top Players This Week</p>
                  <span className="text-[10px] font-mono text-cosmic-text/35 border border-cosmic-gold/10 rounded-full px-2 py-0.5">Live</span>
                </div>
                <div className="space-y-1">
                  <LeaderRow rank={1} name="Arjun Sharma" score="4,820 XP" avatar="🧑‍💻" />
                  <LeaderRow rank={2} name="Priya Nair" score="4,310 XP" avatar="👩‍🎨" />
                  <LeaderRow rank={3} name="Rohan Mehta" score="3,990 XP" avatar="🧑‍🔬" />
                  <LeaderRow rank={4} name="Sana Malik" score="3,450 XP" avatar="👩‍💻" />
                  <LeaderRow rank={5} name="Kiran Das" score="3,120 XP" avatar="🧑‍🚀" />
                  <LeaderRow rank={6} name="Aditi Rao" score="2,880 XP" avatar="👩‍🔬" />
                </div>
                <div className="mt-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10 p-3 text-center">
                  <p className="text-xs text-cosmic-text/50">Your rank: <span className="font-orbitron text-cosmic-gold">#--</span> · <button type="button" onClick={goJoin} className="text-cosmic-gold hover:underline">Join to compete</button></p>
                </div>
              </GlassCard>
            </div>
          </div>
        </section>

        {/* ── HOW REPUTATION WORKS ── */}
        <section id="reputation" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <SectionLabel>Reputation System</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">
                Every action earns something. Every contribution is visible.
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-base leading-relaxed text-cosmic-text/55">
                Unlike social platforms where engagement is invisible, House of Ravana converts everything you do into
                a permanent, verifiable reputation signal. Your tier, your badges, your rank — they reflect real contributions.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-12">
              <ReputationCard tier="Mythic Luminary" emoji="👑" score="5,000+ XP — the highest honour" color="text-cosmic-gold" />
              <ReputationCard tier="Royal Architect" emoji="🏛️" score="1,800+ XP — builders of the kingdom" color="text-cosmic-terracotta" />
              <ReputationCard tier="Trusted Vanguard" emoji="🛡️" score="650+ XP — proven contributors" color="text-emerald-300" />
              <ReputationCard tier="Rising Voice" emoji="⭐" score="0+ XP — every journey begins here" color="text-cosmic-text/70" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ContributionCard icon={FileText} title="Content" desc="Write dispatches, share insights, spark discussions. Each creation adds to your written legacy." examples={["Publish your first dispatch", "Receive 100 ignitions", "Get featured by the curators"]} />
              <ContributionCard icon={Gamepad2} title="Skill" desc="Play Trivia, Snake, Memory Match, and more. Every game session earns XP and proves mastery." examples={["Win a Trivia round", "Set a Snake high score", "Complete Memory Match perfectly"]} />
              <ContributionCard icon={MessageCircle} title="Community" desc="Help others, contribute to guilds, moderate discussions. Community service is the highest reputation signal." examples={["Answer a question helpfully", "Moderate a guild channel", "Mentor a new member"]} />
              <ContributionCard icon={Medal} title="Achievements" desc="Unlock badges across all categories. Rare and legendary badges display prominently on your profile." examples={["Earn your first badge", "Complete an achievement set", "Unlock a legendary badge"]} />
            </div>

            <div className="mt-10 text-center">
              <GlassButton variant="gradient" onClick={goJoin} className="px-8 py-3 font-semibold">
                Start Building Your Reputation <ArrowRight size={14} />
              </GlassButton>
            </div>
          </div>
        </section>

        {/* ── GUILDS ── */}
        <section id="guilds" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10">
              <SectionLabel>Guilds</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Find your circle. Build together.</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                Guilds are purpose-built communities within the kingdom. Each guild has its own culture, challenges, and reputation track.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <GuildCard name="Innovators' Atelier" desc="For creators, builders, and product minds." members="240" icon={Zap} />
              <GuildCard name="Bards' Circle" desc="Writers, poets, storytellers. Dispatch your craft." members="180" icon={ScrollText} />
              <GuildCard name="Strategists' Keep" desc="Analysts, thinkers, debaters." members="120" icon={Shield} />
              <GuildCard name="Wayfarers' Lodge" desc="Help onboard new citizens." members="310" icon={Compass} />
            </div>
            <div className="mt-10 text-center">
              <GlassButton variant="gradient" onClick={goJoin} className="px-8 py-3 font-semibold">
                <Users size={16} /> Join a Guild — Free
              </GlassButton>
            </div>
          </div>
        </section>

        {/* ── THE AI ── */}
        <section id="ai" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <GlassCard className="p-8 md:p-12 overflow-hidden relative" glow>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_0%_50%,rgba(232,220,196,0.08),transparent)]" />
              <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
                <div>
                  <SectionLabel>The Court Chronicler</SectionLabel>
                  <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">Cassie — Your Guide Through the Kingdom</h2>
                  <p className="mt-4 text-base leading-relaxed text-cosmic-text/55">
                    Cassie is not a chatbot. She is your personal court chronicler — she knows your reputation, your guilds, your achievements, and your goals.
                  </p>
                  <div className="mt-6 grid gap-3">
                    <FeatureChip icon={Bot} text="" />
                    {[
                      "Which achievement should I pursue next?",
                      "What's happening in the Innovators' Atelier today?",
                      "How close am I to the next reputation tier?",
                    ].map((q) => (
                      <div key={q} className="flex items-center gap-2 text-sm text-cosmic-text/50 italic">
                        <Sparkles size={10} className="text-cosmic-gold shrink-0" />"{q}"
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-cosmic-gold/15 bg-white/[0.03] p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                      <Sparkles size={20} className="text-cosmic-space" />
                    </div>
                    <div>
                      <p className="font-orbitron text-base text-cosmic-text">Cassie</p>
                      <p className="text-xs text-cosmic-text/40">Court Chronicler · Always present</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/15 p-4">
                      <p className="text-sm text-cosmic-text/70 leading-relaxed">
                        "Welcome to the kingdom, correspondent. You have 3 unread missives, your Snake score is within striking distance of the top 10, and the Innovators' Atelier has a new challenge. Shall I brief you?"
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-cosmic-gold/10 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold animate-pulse" />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-cosmic-gold">Reputation Snapshot</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div>
                          <p className="font-orbitron text-lg font-bold text-cosmic-text">Rising Voice</p>
                          <p className="text-[8px] font-mono text-cosmic-text/30">Current Tier</p>
                        </div>
                        <div>
                          <p className="font-orbitron text-lg font-bold text-cosmic-text">92 XP</p>
                          <p className="text-[8px] font-mono text-cosmic-text/30">To Next Tier</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* ── PRIVACY ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>Privacy Is Infrastructure</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">A kingdom that treats your data like a crown jewel.</h2>
                <p className="mt-4 text-base leading-relaxed text-cosmic-text/55">
                  We do not have an advertising business. We do not sell data. We do not profile behaviour.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <FeatureChip icon={Shield} text="No ad network or third-party trackers" />
                  <FeatureChip icon={LockKeyhole} text="End-to-end encrypted conversations" />
                  <FeatureChip icon={Globe2} text="GDPR-aligned by default, not by checkbox" />
                  <FeatureChip icon={Medal} text="Moderation with transparent audit trails" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {privacyStats.map((s) => (
                  <div key={s.label} className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.02] p-4 text-center hover:border-cosmic-gold/30 transition-all">
                    <p className="font-orbitron text-2xl font-bold gradient-text">{s.value}</p>
                    <p className="mt-1 text-xs font-semibold text-cosmic-text/70">{s.label}</p>
                    <p className="mt-0.5 text-[10px] text-cosmic-text/35">{s.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── SOCIAL PROOF ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 text-center">
              <SectionLabel>Voices from the Kingdom</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">What citizens are saying</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {testimonials.map((t) => (
                <GlassCard key={t.name} className="p-6 luxury-hover" glow>
                  <div className="mb-3 flex gap-0.5">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} size={13} className="fill-cosmic-gold text-cosmic-gold" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-cosmic-text/65">"{t.quote}"</p>
                  <div className="mt-5 border-t border-cosmic-gold/10 pt-4">
                    <p className="font-orbitron text-sm text-cosmic-text">{t.name}</p>
                    <p className="mt-0.5 text-xs text-cosmic-text/38">{t.role}</p>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-3xl">
            <GlassCard className="p-10 md:p-16 text-center overflow-hidden relative" glow>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(201,122,99,0.15),transparent)]" />
              <div className="relative">
                <Crown size={40} className="mx-auto mb-5 text-cosmic-gold animate-float" />
                <h2 className="font-orbitron text-2xl md:text-4xl font-bold text-cosmic-text">Ready to build your legacy?</h2>
                <p className="mt-4 max-w-md mx-auto text-base text-cosmic-text/55">
                  Join free. Contribute across content, games, and community. Earn permanent reputation.
                  No ads. No data sold. Just your legacy.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <GlassButton variant="gradient" onClick={goJoin} className="px-10 py-3.5 text-base font-semibold">
                    <Crown size={16} /> Enter the Kingdom — Free <ArrowRight size={16} />
                  </GlassButton>
                </div>
                <p className="mt-4 text-xs text-cosmic-text/30">No ads. No tracking. No spam. Your reputation is yours.</p>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="px-4 py-20">
          <div className="mx-auto max-w-3xl">
            <div className="mb-10 text-center">
              <SectionLabel>FAQ</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">Common questions</h2>
            </div>
            <GlassCard className="p-6 md:p-8" glow>
              {faqItems.map((item) => (
                <FaqItem key={item.q} q={item.q} a={item.a} />
              ))}
            </GlassCard>
          </div>
        </section>

      </main>

      {/* ── FOOTER ── */}
      <footer className="relative border-t border-cosmic-gold/8 px-4 py-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Crown size={18} className="text-cosmic-gold" />
                <p className="font-orbitron text-xl gradient-text">HOUSE OF RAVANA</p>
              </div>
              <p className="max-w-xs text-sm text-cosmic-text/40 leading-relaxed">A reputation-driven digital kingdom. Build your legacy through contribution, not consumption.</p>
              <p className="mt-4 text-xs font-mono text-cosmic-text/25">Built with purpose in India.</p>
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">The Kingdom</p>
              {footerLinks.kingdom.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">Company</p>
              {footerLinks.company.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">Legal</p>
              {footerLinks.legal.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-cosmic-gold/8 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-cosmic-text/22">© {year} House of Ravana. Legacy over vanity.</p>
            <div className="flex gap-4">
              {["Privacy", "Terms", "Cookies"].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    if (l === "Privacy") window.location.href = "/privacy-policy";
                    else if (l === "Terms") window.location.href = "/terms";
                    else window.location.href = "/privacy-policy";
                  }}
                  className="text-[10px] font-mono uppercase tracking-[0.14em] text-cosmic-text/22 hover:text-cosmic-gold transition-colors"
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
