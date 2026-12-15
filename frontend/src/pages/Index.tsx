import { useEffect, useState, useCallback, useMemo, useId } from "react";
import type { ReactNode, ElementType } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Brain,
  ChevronDown,
  Compass,
  Crown,
  FileText,
  Gamepad2,
  Globe2,
  Heart,
  Layers,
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
import { isSupabaseConfigured, supabase } from "@/services/supabaseClient";
import { GlassButton } from "@/components/GlassButton";
import { GlassCard } from "@/components/GlassCard";

// ─── Sub-components ────────────────────────────────────────────────────────────

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-cosmic-gold/10 px-3 py-2 text-[11px] font-sans tabular-nums   text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold " />
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-cosmic-gold/8 px-3 py-2 text-[11px] font-sans tabular-nums   text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold " />
      {children}
    </p>
  );
}

function FeatureChip({ icon: Icon, text }: { icon: ElementType; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-6">
      <Icon size={18} className="text-cosmic-gold shrink-0" />
      <span className="text-sm text-cosmic-text/65">{text}</span>
    </div>
  );
}

function StatCard({ value, label, sub }: { value: string; label: string; sub: string }) {
  const loading = value === "...";
  return (
    <div className="rounded-2xl border border-border bg-card p-6 text-center group hover:border-border transition-colors">
      <p className={`font-orbitron text-2xl md:text-3xl font-bold gradient-text ${loading ? "mx-auto w-16 rounded-lg border border-border bg-[hsl(var(--surface-2))] py-1" : ""}`}>{value}</p>
      <p className="mt-2 text-[11px] font-sans tabular-nums   text-muted-foreground">{label}</p>
      <p className="mt-1 text-[11px] font-sans tabular-nums text-muted-foreground">{sub}</p>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K+";
  return String(n);
}

function ReputationCard({ tier, icon: Icon, score, color }: { tier: string; icon: ElementType; score: string; color: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6 hover:border-border transition-colors group">
      <Icon size={30} className={color} aria-hidden="true" />
      <div>
        <p className={`font-orbitron text-base font-bold ${color}`}>{tier}</p>
        <p className="text-xs text-muted-foreground mt-1">{score}</p>
      </div>
    </div>
  );
}

function ContributionCard({ icon: Icon, title, desc, examples }: { icon: ElementType; title: string; desc: string; examples: string[] }) {
  return (
    <GlassCard className="p-6 group luxury-hover" glow>
      <Icon size={24} className="text-cosmic-gold mb-4 transition-transform duration-300 " />
      <h3 className="font-orbitron text-lg text-cosmic-text mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{desc}</p>
      <div className="space-y-2">
        {examples.map((ex) => (
          <div key={ex} className="flex items-center gap-2 text-xs text-muted-foreground">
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
    <GlassCard className="p-6 group luxury-hover" glow>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-cosmic-terracotta/20 flex items-center justify-center">
          <Icon size={20} className="text-cosmic-gold" />
        </div>
        <div>
          <h3 className="font-orbitron text-base text-cosmic-text">{name}</h3>
          <p className="text-[11px] font-sans tabular-nums text-muted-foreground">{members} members</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </GlassCard>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const reactId = useId();
  const triggerId = `faq-trigger-${reactId.replace(/:/g, "")}`;
  const panelId = `faq-panel-${reactId.replace(/:/g, "")}`;

  return (
    <div className="border-b border-border/8 last:border-0">
      <button
        id={triggerId}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-cosmic-text hover:text-cosmic-gold transition-colors"
      >
        {q}
        <ChevronDown size={16} className={`shrink-0 text-cosmic-gold/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <p
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className="pb-4 text-sm leading-relaxed text-muted-foreground"
      >
        {a}
      </p>
    </div>
  );
}

// ─── Landing page specific components ─────────────────────────────────────────

function GameCard({ icon: Icon, name, desc, players }: { icon: ElementType; name: string; desc: string; players: string }) {
  return (
    <GlassCard className="p-6 group luxury-hover" glow>
      <div className="mb-3 flex items-center justify-between">
        <Icon size={30} className="text-cosmic-gold" aria-hidden="true" />
        <span className="text-[11px] font-sans tabular-nums text-muted-foreground border border-border rounded-full px-2 py-1">{players}</span>
      </div>
      <h3 className="font-orbitron text-lg text-cosmic-text">{name}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
      <div className="mt-4 flex items-center gap-2 text-cosmic-gold text-xs font-sans tabular-nums">
        <Zap size={12} />
        Play & earn XP
      </div>
    </GlassCard>
  );
}

function AchievementCard({ icon: Icon, name, desc, rarity }: { icon: ElementType; name: string; desc: string; rarity: "common" | "rare" | "legendary" }) {
  const rarityStyles = {
    common: "text-muted-foreground border-border",
    rare: "text-cosmic-terracotta border-cosmic-terracotta/30",
    legendary: "text-cosmic-gold border-border",
  };
  return (
    <GlassCard className="flex items-center gap-4 p-6 luxury-hover" glow>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border bg-card ${rarityStyles[rarity]}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <h3 className="font-orbitron text-lg text-cosmic-text truncate">{name}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
        <span className={`mt-1 inline-block text-[11px] font-sans tabular-nums   ${rarityStyles[rarity]}`}>{rarity}</span>
      </div>
    </GlassCard>
  );
}

function LeaderRow({ rank, name, score, avatar }: { rank: number; name: string; score: string; avatar: string }) {
  const isTop3 = rank <= 3;
  const RankIcon = rank === 1 ? Trophy : rank === 2 ? Medal : Star;
  const rankColor = rank === 1 ? "text-cosmic-gold" : rank === 2 ? "text-cosmic-text/70" : rank === 3 ? "text-cosmic-terracotta" : "text-muted-foreground";
  return (
    <div className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-card ${isTop3 ? "border border-border" : ""}`}>
      <span className={`flex w-7 shrink-0 items-center justify-center font-orbitron text-sm ${rankColor}`}>
        {rank <= 3 ? <RankIcon size={16} aria-hidden="true" /> : rank}
      </span>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cosmic-terracotta/40 text-base">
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
  const [statsError, setStatsError] = useState<string | null>(null);
  const [statsRetryNonce, setStatsRetryNonce] = useState(0);
  const year = new Date().getFullYear();

  useEffect(() => { setLoaded(true); }, []);

  // ── Fetch live landing page stats ──
  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let completedAttempt = 0;
    const maxAttempts = 3;

    if (!isSupabaseConfigured) {
      setStatsLoading(false);
      setStatsError("Statistics unavailable because Supabase is not configured.");
      setMemberCount(null);
      setGamesPlayed(null);
      return () => { cancelled = true; };
    }

    const withTimeout = <T,>(promise: PromiseLike<T>, timeoutMs: number): Promise<T> =>
      new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => reject(new Error("Statistics request timed out.")), timeoutMs);
        Promise.resolve(promise).then(
          (value) => {
            clearTimeout(timeoutId);
            resolve(value);
          },
          (error) => {
            clearTimeout(timeoutId);
            reject(error);
          },
        );
      });

    const fetchStats = async () => {
      setStatsLoading(true);
      if (completedAttempt === 0) setStatsError(null);

      try {
        const [{ count: members, error: membersError }, { count: games, error: gamesError }] =
          await withTimeout(Promise.all([
            supabase.from("profiles").select("user_id", { count: "exact", head: true }),
            supabase.from("leaderboard_entries").select("*", { count: "exact", head: true }),
          ]), 8000);

        if (membersError || gamesError) {
          throw membersError || gamesError;
        }
        if (members === null || games === null) {
          throw new Error("Statistics response did not include verified counts.");
        }

        if (!cancelled) {
          setMemberCount(members);
          setGamesPlayed(games);
          setStatsError(null);
          setStatsLoading(false);
        }
      } catch (err) {
        console.error("Failed to fetch landing stats:", err);
        if (!cancelled && completedAttempt < maxAttempts - 1) {
          completedAttempt++;
          setStatsError(`Temporary issue loading statistics. Retrying... (${completedAttempt}/${maxAttempts - 1})`);
          retryTimer = setTimeout(() => {
            if (!cancelled) {
              fetchStats();
            }
          }, 2000);
        } else if (!cancelled) {
          setStatsLoading(false);
          setMemberCount(null);
          setGamesPlayed(null);
          setStatsError("Statistics unavailable. The data could not be verified.");
        }
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [statsRetryNonce]);

  const retryStats = useCallback(() => {
    setStatsLoading(true);
    setStatsError(null);
    setMemberCount(null);
    setGamesPlayed(null);
    setStatsRetryNonce((nonce) => nonce + 1);
  }, []);

  const goJoin = useCallback(() => navigate("/login"), [navigate]);

  const navLinks = useMemo(() => [
    ["Vision", "#vision"],
    ["Reputation", "#reputation"],
    ["Guilds", "#guilds"],
    ["The AI", "#ai"],
    ["FAQ", "#faq"],
  ], []);

  const [activeSection, setActiveSection] = useState(() => window.location.hash || "#vision");

  useEffect(() => {
    const updateActiveSection = () => setActiveSection(window.location.hash || "#vision");
    window.addEventListener("hashchange", updateActiveSection);
    return () => window.removeEventListener("hashchange", updateActiveSection);
  }, []);

  const faqItems = useMemo(() => [
    { q: "What makes House of Ravana different?", a: "House of Ravana is not a social network. It is a reputation platform. Your contributions build permanent, visible reputation. No algorithms, no advertising, no purchased status." },
    { q: "How does the reputation system work?", a: "Every action earns XP — creating, playing games, helping others. XP determines your reputation tier. Achievements unlock at milestones. All visible on your public profile." },
    { q: "What is a guild? Do I have to join one?", a: "Guilds are communities around interests. You don't have to join one. But guilds offer deeper collaboration and challenges." },
    { q: "Is my data private? Do you show ads?", a: "We do not show ads. We do not sell data. Direct messages are protected in transit (TLS) and restricted by conversation-membership access controls." },
    { q: "What is Cassie?", a: "Cassie is an AI companion powered by OpenAI (gpt-4o-mini). She helps you navigate the kingdom, suggests achievements, and answers questions with opt-in history storage." },
    { q: "Is it free?", a: "Creating an account, posting, joining guilds, playing games, messaging, and using custom themes are free with zero ad economy." },
  ], []);

  const testimonials = useMemo(() => [
    { quote: "My reputation here actually means something. When someone sees my badge, they know I earned it.", name: "Kiran Raja", role: "Content creator · 2 months in the kingdom", stars: 5 },
    { quote: "I was skeptical about another platform. But no ads, no tracking, and an AI that actually helps — I'm here for good.", name: "Nisha Rao", role: "Security researcher · Guild member", stars: 5 },
    { quote: "The guilds are what keep me coming back. It's about knowing there's a group building something real.", name: "Kabir Sen", role: "Guild leader · Innovators' Atelier", stars: 5 },
  ], []);

  const privacyStats = useMemo(() => [
    { value: "0", label: "Ads shown", sub: "No advertising economy exists" },
    { value: "TLS", label: "Protected in transit", sub: "Row-level access controls enforced" },
    { value: "0", label: "Data sold", sub: "No ad tracking or data brokerage" },
    { value: "Audit", label: "Accountable safety", sub: "Logged moderation & export/delete tools" },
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
    <div className="flex min-h-screen flex-col bg-[#0B0C10] overflow-x-hidden text-cosmic-text">
      {/* Ambient background orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-[600px] w-[600px] rounded-full bg-cosmic-terracotta/8 blur-[120px]" />
        <div className="absolute top-1/2 -right-32 h-[500px] w-[500px] rounded-full bg-cosmic-gold/6 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/3 h-[400px] w-[400px] rounded-full bg-cosmic-terracotta/5 blur-[100px]" />
      </div>

      {/* ── NAV ── */}
      <header className="relative z-50 h-16 w-full border-b border-border">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-6">
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex h-11 items-center gap-3" aria-label="Scroll to top">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-cosmic-terracotta">
                <span className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                <Crown size={18} className="relative text-[#0B0C10]" />
              </span>
              <span className="hidden sm:inline font-orbitron text-lg font-bold gradient-text">HOUSE OF RAVANA</span>
            </button>

            <nav className="hidden lg:flex items-center gap-6">
              {navLinks.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  aria-current={activeSection === href ? "location" : undefined}
                  onClick={() => setActiveSection(href)}
                  className={`text-[11px] font-sans tabular-nums transition-colors duration-150 hover:text-cosmic-gold focus-visible:ring-2 focus-visible:ring-ring/30 ${activeSection === href ? "text-cosmic-gold" : "text-muted-foreground"}`}
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <GlassButton variant="secondary" onClick={goJoin} className="hidden h-11 px-6 text-sm sm:inline-flex">Enter the Kingdom</GlassButton>
              <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 text-sm font-semibold">
                Build Your Legacy <ArrowRight size={14} />
              </GlassButton>
            </div>
          </div>
      </header>

      <main className="relative z-10 flex-1">

        {/* ── HERO ── */}
        <section className="relative flex min-h-[calc(100vh-64px)] flex-col items-center justify-center overflow-hidden px-6 py-6 text-center lg:py-12">
          {/* Hero gradient mesh */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(201,122,99,0.18),transparent)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_80%_80%,rgba(232,220,196,0.07),transparent)]" />

          <div className={`relative mx-auto w-full max-w-[1200px] transition-[transform,opacity] duration-700 ${loaded ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"}`}>
            <Badge>A reputation civilization, not a social network</Badge>

            <h1 className="mt-6 font-orbitron text-5xl md:text-7xl xl:text-[88px] font-bold tracking-tight">
              <span className="gradient-text">Your Legacy</span>
              <br />
              <span className="gradient-text">Begins Here</span>
            </h1>

            <p className="mt-4 text-lg md:text-xl font-medium text-cosmic-gold">
              Create. Compete. Curate. Climb.
            </p>

            <p className="mx-auto mt-6 max-w-2xl text-base md:text-lg leading-relaxed text-muted-foreground">
              House of Ravana is a digital kingdom where every contribution builds permanent reputation.
              No algorithms. No ads. No data sold. Just the honest signal of what you create and how you participate.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 text-base font-semibold">
                <Crown size={16} />
                Enter the Kingdom — Free
              </GlassButton>
              <GlassButton variant="secondary" onClick={() => document.getElementById("vision")?.scrollIntoView({ behavior: "smooth" })} className="h-11 px-6 text-base">
                Understand the Vision
              </GlassButton>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                value={statsLoading ? "Loading" : statsError ? "Unavailable" : memberCount !== null ? formatCount(memberCount) : "Unavailable"}
                label="Citizens"
                sub={statsLoading ? "Verifying data" : statsError ? "Could not verify" : "Verified live data"}
              />
              <StatCard value="0" label="Ads Shown" sub="No ad economy" />
              <StatCard value="AI" label="Companion" sub="Cassie (OpenAI) guides you" />
              <StatCard value="Free" label="Ad-Free Core" sub="Your data is never sold" />
            </div>

            {/* ── Live citizen counter ── */}
 <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-cosmic-gold/8 px-4 py-2 text-[11px] font-sans tabular-nums text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full  rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
              <span>
                {statsLoading
                  ? "Loading verified statistics..."
                  : statsError
                    ? statsError
                    : memberCount !== null
                      ? `${formatCount(memberCount)} members`
                      : "Statistics unavailable"}
              </span>
              {statsError && !statsLoading && (
                <button
                  type="button"
                  onClick={retryStats}
                  className="ml-1 rounded-full border border-border px-2 py-1 text-cosmic-gold transition-colors hover:border-cosmic-gold/50"
                >
                  Retry
                </button>
              )}
            </div>

            {/* ── Feed preview: blurred sneak peek ── */}
            <div className="mt-6 mx-auto max-w-2xl">
              <div className="relative rounded-2xl overflow-hidden border border-border ">
                <div className="absolute inset-0 bg-[#0B0C10] z-10 pointer-events-none" />
                <div className=" select-none scale-[0.98] origin-top">
                  <div className="bg-[#0B0C10] p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-cosmic-terracotta/50" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded bg-card" />
                        <div className="h-2 w-1/4 rounded bg-card" />
                      </div>
                    </div>
                    <div className="h-3 w-full rounded bg-card" />
                    <div className="h-3 w-5/6 rounded bg-card" />
                    <div className="h-3 w-2/3 rounded bg-card" />
                    <div className="flex gap-3 pt-2 border-t border-border">
                      <div className="h-2 w-12 rounded bg-card" />
                      <div className="h-2 w-12 rounded bg-card" />
                      <div className="h-2 w-12 rounded bg-card" />
                    </div>
                  </div>
                  <div className="bg-[#0B0C10]/95 border-t border-border p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-cosmic-terracotta/40" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/4 rounded bg-card" />
                        <div className="h-2 w-1/5 rounded bg-card" />
                      </div>
                    </div>
                    <div className="h-3 w-full rounded bg-card" />
                    <div className="h-3 w-4/6 rounded bg-card" />
                  </div>
                </div>
                <div className="absolute inset-0 z-20 flex items-center justify-center">
                  <span className="px-4 py-2 rounded-full border border-border bg-card/80  text-[11px] font-sans tabular-nums  text-cosmic-gold">
                     Sign in to view the feed
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll cue */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 ">
            <ChevronDown size={20} className="text-cosmic-gold/40" />
          </div>
        </section>

        {/* ── VISION ── */}
        <section id="vision" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>The Problem</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">
                  Social platforms extract from you.
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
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
                <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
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
        <section id="games" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-8">
              <SectionLabel>Games</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Play & Earn XP</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Built-in games earn you real XP, achievements, and leaderboard rankings. Every match counts.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <GameCard icon={Brain} name="Trivia Battle" desc="Race through knowledge rounds against the community. Categories from tech to culture." players={statsLoading ? "Loading statistics" : statsError ? "Statistics unavailable" : gamesPlayed !== null ? `${formatCount(gamesPlayed)} entries` : "Statistics unavailable"} />
              <GameCard icon={Zap} name="Snake Rivals" desc="Classic snake - upgraded with multiplier streaks and daily high-score boards." players={statsLoading ? "Loading statistics" : statsError ? "Statistics unavailable" : gamesPlayed !== null ? `${formatCount(gamesPlayed)} entries` : "Statistics unavailable"} />
              <GameCard icon={Layers} name="Memory Match" desc="Flip cards, beat the clock, and unlock rare badge tiers with perfect rounds." players={statsLoading ? "Loading statistics" : statsError ? "Statistics unavailable" : gamesPlayed !== null ? `${formatCount(gamesPlayed)} entries` : "Statistics unavailable"} />
            </div>
            <div className="mt-8 flex justify-center">
                <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 font-semibold">
                  <Gamepad2 size={16} />
                  Play Now — It's Free
                </GlassButton>
            </div>
          </div>
        </section>

        {/* ── ACHIEVEMENTS ── */}
        <section id="achievements" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>Achievements & Rewards</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Every action earns something.</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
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
        <section id="leaderboard" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div>
                <SectionLabel>Leaderboards</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Compete. Climb. Dominate.</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                  Global and game-specific leaderboards update in real-time. Your rank is your reputation.
                </p>
                <div className="mt-6 grid gap-3">
                  <FeatureChip icon={Trophy} text="Global XP rankings updated every 24 hours" />
                  <FeatureChip icon={Gamepad2} text="Per-game boards for Trivia, Snake, and Memory" />
                  <FeatureChip icon={Users} text="Friend leaderboards to compete with your circle" />
                </div>
                <div className="mt-6">
                  <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 font-semibold">
                    See Full Leaderboard <ArrowRight size={14} />
                  </GlassButton>
                </div>
              </div>

              <GlassCard className="p-6" glow>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-orbitron text-base text-cosmic-text"> Top Players This Week</h3>
                  <span className="text-[11px] font-sans tabular-nums text-muted-foreground border border-border rounded-full px-2 py-1">Live</span>
                </div>
                <div className="space-y-1">
                  <LeaderRow rank={1} name="Arjun Sharma" score="4,820 XP" avatar="‍" />
                  <LeaderRow rank={2} name="Priya Nair" score="4,310 XP" avatar="‍" />
                  <LeaderRow rank={3} name="Rohan Mehta" score="3,990 XP" avatar="‍" />
                  <LeaderRow rank={4} name="Sana Malik" score="3,450 XP" avatar="‍" />
                  <LeaderRow rank={5} name="Kiran Das" score="3,120 XP" avatar="‍" />
                  <LeaderRow rank={6} name="Aditi Rao" score="2,880 XP" avatar="‍" />
                </div>
                <div className="mt-4 rounded-xl bg-cosmic-gold/5 border border-border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Your rank: <span className="font-orbitron text-cosmic-gold">#--</span> · <button type="button" onClick={goJoin} className="inline-flex min-h-11 items-center text-cosmic-gold hover:underline">Join to compete</button></p>
                </div>
              </GlassCard>
            </div>
          </div>
        </section>

        {/* ── HOW REPUTATION WORKS ── */}
        <section id="reputation" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-6 text-center">
              <SectionLabel>Reputation System</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">
                Every action earns something. Every contribution is visible.
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-base leading-relaxed text-muted-foreground">
                Unlike social platforms where engagement is invisible, House of Ravana converts everything you do into
                a permanent, verifiable reputation signal. Your tier, your badges, your rank — they reflect real contributions.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
              <ReputationCard tier="Mythic Luminary" icon={Sparkles} score="5,000+ XP — the highest honour" color="text-cosmic-gold" />
              <ReputationCard tier="Royal Architect" icon={Crown} score="1,800+ XP — builders of the kingdom" color="text-cosmic-terracotta" />
              <ReputationCard tier="Trusted Vanguard" icon={Shield} score="650+ XP — proven contributors" color="text-cosmic-gold/80" />
              <ReputationCard tier="Rising Voice" icon={Star} score="0+ XP — every journey begins here" color="text-cosmic-text/70" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ContributionCard icon={FileText} title="Content" desc="Write dispatches, share insights, spark discussions. Each creation adds to your written legacy." examples={["Publish your first dispatch", "Receive 100 ignitions", "Get featured by the curators"]} />
              <ContributionCard icon={Gamepad2} title="Skill" desc="Play Trivia, Snake, Memory Match, and more. Every game session earns XP and proves mastery." examples={["Win a Trivia round", "Set a Snake high score", "Complete Memory Match perfectly"]} />
              <ContributionCard icon={MessageCircle} title="Community" desc="Help others, contribute to guilds, moderate discussions. Community service is the highest reputation signal." examples={["Answer a question helpfully", "Moderate a guild channel", "Mentor a new member"]} />
              <ContributionCard icon={Medal} title="Achievements" desc="Unlock badges across all categories. Rare and legendary badges display prominently on your profile." examples={["Earn your first badge", "Complete an achievement set", "Unlock a legendary badge"]} />
            </div>

            <div className="mt-6 text-center">
              <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 font-semibold">
                Start Building Your Reputation <ArrowRight size={14} />
              </GlassButton>
            </div>
          </div>
        </section>

        {/* ── GUILDS ── */}
        <section id="guilds" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-8">
              <SectionLabel>Guilds</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Find your circle. Build together.</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Guilds are purpose-built communities within the kingdom. Each guild has its own culture, challenges, and reputation track.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <GuildCard name="Innovators' Atelier" desc="For creators, builders, and product minds." members="240" icon={Zap} />
              <GuildCard name="Bards' Circle" desc="Writers, poets, storytellers. Dispatch your craft." members="180" icon={ScrollText} />
              <GuildCard name="Strategists' Keep" desc="Analysts, thinkers, debaters." members="120" icon={Shield} />
              <GuildCard name="Wayfarers' Lodge" desc="Help onboard new citizens." members="310" icon={Compass} />
            </div>
            <div className="mt-6 text-center">
              <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 font-semibold">
                <Users size={16} /> Join a Guild — Free
              </GlassButton>
            </div>
          </div>
        </section>

        {/* ── THE AI ── */}
        <section id="ai" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <GlassCard className="relative overflow-hidden p-6" glow>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_0%_50%,rgba(232,220,196,0.08),transparent)]" />
              <div className="relative grid gap-6 lg:grid-cols-2 lg:items-center">
                <div>
                  <SectionLabel>The Court Chronicler</SectionLabel>
                  <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">Cassie — Your Guide Through the Kingdom</h2>
                  <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                    Cassie is not a chatbot. She is your personal court chronicler — she knows your reputation, your guilds, your achievements, and your goals.
                  </p>
                  <div className="mt-6 grid gap-3">
                    <FeatureChip icon={Bot} text="" />
                    {[
                      "Which achievement should I pursue next?",
                      "What's happening in the Innovators' Atelier today?",
                      "How close am I to the next reputation tier?",
                    ].map((q) => (
                      <div key={q} className="flex items-center gap-2 text-sm text-muted-foreground italic">
                        <Sparkles size={10} className="text-cosmic-gold shrink-0" />"{q}"
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                      <Sparkles size={20} className="text-cosmic-space" />
                    </div>
                    <div>
                      <h3 className="font-orbitron text-base text-cosmic-text">Cassie</h3>
                      <p className="text-xs text-muted-foreground">Court Chronicler · Always present</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-lg border border-border bg-cosmic-gold/10 p-6">
                      <p className="text-sm text-cosmic-text/70 leading-relaxed">
                        "Welcome to the kingdom, correspondent. You have 3 unread missives, your Snake score is within striking distance of the top 10, and the Innovators' Atelier has a new challenge. Shall I brief you?"
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-6">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold " />
                        <span className="text-[11px] font-sans tabular-nums   text-cosmic-gold">Reputation Snapshot</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div>
                          <p className="font-orbitron text-lg font-bold text-cosmic-text">Rising Voice</p>
                          <p className="text-[11px] font-sans tabular-nums text-muted-foreground">Current Tier</p>
                        </div>
                        <div>
                          <p className="font-orbitron text-lg font-bold text-cosmic-text">92 XP</p>
                          <p className="text-[11px] font-sans tabular-nums text-muted-foreground">To Next Tier</p>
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
        <section className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <div>
                <SectionLabel>Privacy Is Infrastructure</SectionLabel>
                <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">A kingdom that treats your data like a crown jewel.</h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  We do not have an advertising business. We do not sell data. We do not profile behaviour.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <FeatureChip icon={Shield} text="No ad network or third-party trackers" />
                  <FeatureChip icon={LockKeyhole} text="Membership-isolated direct messages" />
                  <FeatureChip icon={Globe2} text="Export & permanent deletion controls" />
                  <FeatureChip icon={Medal} text="Moderation with transparent audit trails" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {privacyStats.map((s) => (
                  <div key={s.label} className="rounded-2xl border border-border bg-card p-6 text-center hover:border-border transition-colors">
                    <p className="font-orbitron text-2xl font-bold gradient-text">{s.value}</p>
                    <p className="mt-1 text-xs font-semibold text-cosmic-text/70">{s.label}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{s.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── SOCIAL PROOF ── */}
        <section className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-8 text-center">
              <SectionLabel>Voices from the Kingdom</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">What citizens are saying</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {testimonials.map((t) => (
                <GlassCard key={t.name} className="p-6 luxury-hover" glow>
                  <div className="mb-3 flex gap-1">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} size={13} className="fill-cosmic-gold text-cosmic-gold" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-cosmic-text/65">"{t.quote}"</p>
                  <div className="mt-6 border-t border-border pt-4">
                    <p className="font-orbitron text-sm text-cosmic-text">{t.name}</p>
                    <p className="mt-1 text-xs text-cosmic-text/38">{t.role}</p>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ── */}
        <section className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-3xl">
            <GlassCard className="relative overflow-hidden p-6 text-center" glow>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(201,122,99,0.15),transparent)]" />
              <div className="relative">
                <Crown size={40} className="mx-auto mb-6 text-cosmic-gold " />
                <h2 className="font-orbitron text-2xl md:text-4xl font-bold text-cosmic-text">Ready to build your legacy?</h2>
                <p className="mt-4 max-w-md mx-auto text-base text-muted-foreground">
                  Join free. Contribute across content, games, and community. Earn permanent reputation.
                  No ads. No data sold. Just your legacy.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <GlassButton variant="gradient" onClick={goJoin} className="h-11 px-6 text-base font-semibold">
                    <Crown size={16} /> Enter the Kingdom — Free <ArrowRight size={16} />
                  </GlassButton>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">No ads. No tracking. No spam. Your reputation is yours.</p>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="px-6 py-6 lg:py-12">
          <div className="mx-auto max-w-3xl">
            <div className="mb-8 text-center">
              <SectionLabel>FAQ</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">Common questions</h2>
            </div>
            <GlassCard className="p-6" glow>
              {faqItems.map((item) => (
                <FaqItem key={item.q} q={item.q} a={item.a} />
              ))}
            </GlassCard>
          </div>
        </section>

      </main>

      {/* ── FOOTER ── */}
      <footer className="relative w-full border-t border-border py-6 safe-area-pb">
        <div className="mx-auto w-full max-w-[1200px] px-6">
          <div className="grid gap-6 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Crown size={18} className="text-cosmic-gold" />
                <p className="font-orbitron text-xl gradient-text">HOUSE OF RAVANA</p>
              </div>
              <p className="max-w-xs text-sm text-muted-foreground leading-relaxed">A reputation-driven digital kingdom. Build your legacy through contribution, not consumption.</p>
              <p className="mt-4 text-xs font-sans tabular-nums text-muted-foreground">Built with purpose in India.</p>
            </div>
            <div>
              <p className="mb-3 text-[11px] font-sans tabular-nums   text-cosmic-gold/60">The Kingdom</p>
              {footerLinks.kingdom.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[11px] font-sans tabular-nums   text-cosmic-gold/60">Company</p>
              {footerLinks.company.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[11px] font-sans tabular-nums   text-cosmic-gold/60">Legal</p>
              {footerLinks.legal.map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2 border-t border-border/8 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-sans tabular-nums   text-cosmic-text/22">© {year} House of Ravana. Legacy over vanity.</p>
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
                  className="inline-flex min-h-11 items-center text-[11px] font-sans tabular-nums   text-cosmic-text/22 hover:text-cosmic-gold transition-colors duration-150"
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
