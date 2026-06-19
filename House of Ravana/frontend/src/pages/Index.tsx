import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Crown,
  Gamepad2,
  Globe2,
  LockKeyhole,
  Medal,
  MessageCircle,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { GlassButton } from "@/components/GlassButton";
import { GlassCard } from "@/components/GlassCard";

// ─── Sub-components ────────────────────────────────────────────────────────────

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-gold/10 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-cosmic-gold/15 bg-cosmic-gold/8 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-cosmic-gold">
      <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
      {children}
    </p>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.03] backdrop-blur-xl p-4 text-center">
      <p className="font-orbitron text-2xl md:text-3xl font-bold gradient-text">{value}</p>
      <p className="mt-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-text/45">{label}</p>
    </div>
  );
}

function FeatureChip({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4">
      <Icon size={18} className="text-cosmic-gold shrink-0" />
      <span className="text-sm text-cosmic-text/65">{text}</span>
    </div>
  );
}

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

function AchievementCard({ icon: Icon, name, desc, rarity }: { icon: React.ElementType; name: string; desc: string; rarity: "common" | "rare" | "legendary" }) {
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

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-cosmic-gold/8 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-cosmic-text hover:text-cosmic-gold transition-colors"
      >
        {q}
        <ChevronDown size={16} className={`shrink-0 text-cosmic-gold/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="pb-4 text-sm leading-relaxed text-cosmic-text/55">{a}</p>}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Index() {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const year = new Date().getFullYear();

  useEffect(() => { setLoaded(true); }, []);

  const goJoin = () => navigate("/login");
  const goSignup = () => navigate("/login?mode=signup");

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
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold">
                <span className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <Sparkles size={18} className="relative text-[#0B0C10]" />
              </span>
              <span className="font-orbitron text-lg font-bold gradient-text">HOUSE OF RAVANA</span>
            </button>

            <nav className="hidden lg:flex items-center gap-6">
              {[["Games","#games"],["Achievements","#achievements"],["Leaderboard","#leaderboard"],["Community","#community"],["FAQ","#faq"]].map(([label, href]) => (
                <a key={label} href={href} className="text-[11px] font-mono uppercase tracking-[0.16em] text-cosmic-text/45 transition-colors hover:text-cosmic-gold">
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <GlassButton variant="secondary" onClick={goJoin} className="hidden sm:inline-flex text-sm">Sign In</GlassButton>
              <GlassButton variant="gradient" onClick={goSignup} className="text-sm font-semibold">
                Join Now <ArrowRight size={14} />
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
            <Badge>Where every member is a legend</Badge>

            <h1 className="mt-6 font-orbitron text-5xl md:text-7xl xl:text-[88px] font-bold leading-[0.95] tracking-tight">
              <span className="gradient-text">HOUSE OF</span>
              <br />
              <span className="gradient-text">RAVANA</span>
            </h1>

            <p className="mt-4 text-lg md:text-xl font-medium tracking-[0.1em] text-cosmic-gold uppercase">
              Play. Compete. Connect. Rise.
            </p>

            <p className="mx-auto mt-5 max-w-2xl text-base md:text-lg leading-relaxed text-cosmic-text/60">
              A premium social gaming platform where creators, gamers, and builders earn real rewards,
              climb leaderboards, and build communities — without ads or surveillance.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <GlassButton variant="gradient" onClick={goSignup} className="px-8 py-3 text-base font-semibold">
                <Sparkles size={16} />
                Join Free — Start Playing
              </GlassButton>
              <GlassButton variant="secondary" onClick={() => document.getElementById("games")?.scrollIntoView({ behavior: "smooth" })} className="px-8 py-3 text-base">
                Explore Games
              </GlassButton>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard value="10K+" label="Members" />
              <StatCard value="50K+" label="Games played" />
              <StatCard value="24/7" label="AI companion" />
              <StatCard value="0" label="Ads shown" />
            </div>
          </div>

          {/* Scroll cue */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <ChevronDown size={20} className="text-cosmic-gold/40" />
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
              <GameCard emoji="🧠" name="Trivia Battle" desc="Race through knowledge rounds against the community. Categories from tech to culture." players="2.4K playing" />
              <GameCard emoji="🐍" name="Snake Rivals" desc="Classic snake — upgraded with multiplier streaks and daily high-score boards." players="1.8K playing" />
              <GameCard emoji="🃏" name="Memory Match" desc="Flip cards, beat the clock, and unlock rare badge tiers with perfect rounds." players="3.1K playing" />
            </div>
            <div className="mt-8 flex justify-center">
                <GlassButton variant="gradient" onClick={goSignup} className="px-8 py-3 font-semibold">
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
                  <FeatureChip icon={CheckCircle2} text="Unlock badges for posts, games, and milestones" />
                  <FeatureChip icon={Crown} text="Rare and legendary tiers for top contributors" />
                  <FeatureChip icon={Trophy} text="Achievement history visible on your profile" />
                  <FeatureChip icon={Star} text="XP multipliers on streaks and special events" />
                </div>
              </div>
              <div className="grid gap-3">
                <AchievementCard icon={Star} name="First Post" desc="Published your very first post" rarity="common" />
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
                  <GlassButton variant="gradient" onClick={goSignup} className="px-8 py-3 font-semibold">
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
                  <LeaderRow rank={1} name="Arjun Sharma" score="4,820 XP" avatar="⚡" />
                  <LeaderRow rank={2} name="Priya Nair" score="4,310 XP" avatar="🌟" />
                  <LeaderRow rank={3} name="Rohan Mehta" score="3,990 XP" avatar="🔥" />
                  <LeaderRow rank={4} name="Sana Malik" score="3,450 XP" avatar="💎" />
                  <LeaderRow rank={5} name="Kiran Das" score="3,120 XP" avatar="🎯" />
                  <LeaderRow rank={6} name="Aditi Rao" score="2,880 XP" avatar="✨" />
                </div>
                <div className="mt-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10 p-3 text-center">
                  <p className="text-xs text-cosmic-text/50">Your rank: <span className="font-orbitron text-cosmic-gold">#--</span> · <button onClick={goJoin} className="text-cosmic-gold hover:underline">Join to compete</button></p>
                </div>
              </GlassCard>
            </div>
          </div>
        </section>

        {/* ── COMMUNITY & MESSAGING ── */}
        <section id="community" className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10">
              <SectionLabel>Community & Messaging</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-5xl font-bold text-cosmic-text">Your circle, your rules.</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-cosmic-text/55">
                Encrypted private messages, public communities, and an AI companion that helps you navigate — all in one place.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: MessageCircle, title: "Private Messaging", body: "End-to-end encrypted DMs. No read receipts sold, no message scanning." },
                { icon: Users, title: "Community Groups", body: "Create or join groups around your interests, skills, or region." },
                { icon: Bot, title: "Cassie AI", body: "Your personal AI companion — helps with posts, discovery, and navigation." },
                { icon: Globe2, title: "Multilingual", body: "Full Hindi and English support with more languages on the roadmap." },
              ].map(({ icon: Icon, title, body }) => (
                <GlassCard key={title} className="p-5 group luxury-hover" glow>
                  <Icon size={22} className="mb-4 text-cosmic-gold transition-transform duration-300 group-hover:scale-110" />
                  <h3 className="font-orbitron text-base text-cosmic-text">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cosmic-text/50">{body}</p>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* ── PRIVACY & TRUST ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <GlassCard className="p-8 md:p-12 overflow-hidden" glow>
              <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
                <div>
                  <SectionLabel>Privacy & Trust</SectionLabel>
                  <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">
                    A platform that treats your data like it's yours.
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-cosmic-text/55">
                    No ad tracking. No data resale. No behavioral profiling. Privacy is infrastructure here, not a checkbox.
                  </p>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <FeatureChip icon={Shield} text="No ad network or third-party trackers" />
                    <FeatureChip icon={LockKeyhole} text="Encrypted authentication & sessions" />
                    <FeatureChip icon={CheckCircle2} text="Moderation with visible audit trails" />
                    <FeatureChip icon={Globe2} text="GDPR-aligned data practices" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "0", label: "Ads shown ever", sub: "No advertising economy" },
                    { value: "100%", label: "Private messages", sub: "Encrypted by default" },
                    { value: "0", label: "Data sold", sub: "We never sell user data" },
                    { value: "24/7", label: "Moderation", sub: "Human + AI safety layer" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.02] p-4 text-center">
                      <p className="font-orbitron text-2xl font-bold gradient-text">{s.value}</p>
                      <p className="mt-1 text-xs font-semibold text-cosmic-text/70">{s.label}</p>
                      <p className="mt-0.5 text-[10px] text-cosmic-text/35">{s.sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* ── SOCIAL PROOF ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 text-center">
              <SectionLabel>What people say</SectionLabel>
              <h2 className="font-orbitron text-3xl md:text-4xl font-bold text-cosmic-text">Trusted by early members</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { quote: "The games are addictive and the XP system keeps me coming back every day. It actually rewards you for participating.", name: "Kiran Raja", role: "Early member · Gamer", stars: 5 },
                { quote: "Finally a platform where I can DM without worrying about being tracked. The AI companion is genuinely helpful too.", name: "Nisha Rao", role: "Cybersecurity analyst", stars: 5 },
                { quote: "The leaderboard competition is real. I spent an entire weekend trying to get into top 10. No regrets.", name: "Kabir Sen", role: "Community builder", stars: 5 },
              ].map((t) => (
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

        {/* ── JOIN CTA ── */}
        <section className="px-4 py-20">
          <div className="mx-auto max-w-3xl">
            <GlassCard className="p-10 md:p-16 text-center overflow-hidden relative" glow>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(201,122,99,0.15),transparent)]" />
              <div className="relative">
                <Sparkles size={40} className="mx-auto mb-5 text-cosmic-gold animate-float" />
                <h2 className="font-orbitron text-2xl md:text-4xl font-bold text-cosmic-text">
                  Ready to enter the house?
                </h2>
                <p className="mt-4 max-w-md mx-auto text-base text-cosmic-text/55">
                  Join free. Play games. Earn achievements. Build your community. No credit card, no ads.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <GlassButton variant="gradient" onClick={goSignup} className="px-10 py-3.5 text-base font-semibold">
                    Join Now — It's Free
                    <ArrowRight size={16} />
                  </GlassButton>
                </div>
                <p className="mt-4 text-xs text-cosmic-text/30">No spam. No ads. Cancel anytime.</p>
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
              {[
                { q: "Is House of Ravana completely free to join?", a: "Yes. Creating an account, playing games, joining communities, and sending messages is completely free. There are no hidden charges or premium paywalls for core features." },
                { q: "How does the XP and achievements system work?", a: "Every action on the platform earns XP — posting, playing games, replying to discussions, helping members. XP accumulates to level up your profile and unlock achievement badges. Rare and legendary badges are harder to earn and display prominently on your profile." },
                { q: "Are my private messages actually private?", a: "Yes. Private messages are encrypted and never scanned for advertising or resold to third parties. We do not run an ad network. Messages are stored securely and accessible only to the participants." },
                { q: "What is Cassie?", a: "Cassie is your built-in AI companion. She helps you discover communities, improve your posts, navigate the platform, and get contextual support. She's available 24/7 and learns your preferences over time." },
                { q: "What languages does the platform support?", a: "House of Ravana currently supports English and Hindi with full UI localization. Additional Indian and global languages are on the roadmap." },
                { q: "How are leaderboards calculated?", a: "Leaderboards rank members by XP earned in each category — global, per game, and weekly. Scores update daily. You can also view friend-only leaderboards to compete within your circle." },
                { q: "Is my data sold or shared with advertisers?", a: "Never. House of Ravana does not run an advertising economy. We do not sell, share, or broker user data with any third parties. Revenue comes from platform growth, not from you." },
              ].map((item) => (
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
              <p className="font-orbitron text-xl gradient-text">HOUSE OF RAVANA</p>
              <p className="mt-2 max-w-xs text-sm text-cosmic-text/40 leading-relaxed">
                A premium social gaming platform. Play, compete, connect, and build — without ads.
              </p>
              <p className="mt-4 text-xs font-mono text-cosmic-text/25">Made with ❤️ in India.</p>
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">Platform</p>
              {[["Games", "#games"], ["Leaderboard", "#leaderboard"], ["Community", "#community"], ["Cassie AI", "/login"]].map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">Company</p>
              {[["About", "/about"], ["Blog", "#"], ["Careers", "#"], ["Press", "#"]].map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
            <div>
              <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.18em] text-cosmic-gold/60">Legal</p>
              {[["Privacy Policy", "/privacy-policy"], ["Terms of Service", "/terms"], ["Help Center", "/help"], ["Contact", "#"]].map(([l, h]) => (
                <a key={l} href={h} className="block py-1 text-sm text-cosmic-text/38 transition-colors hover:text-cosmic-gold">{l}</a>
              ))}
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-cosmic-gold/8 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-cosmic-text/22">
              © {year} House of Ravana. All rights reserved.
            </p>
            <div className="flex gap-4">
              {["Privacy", "Terms", "Cookies"].map((l) => (
                <a key={l} href="#" className="text-[10px] font-mono uppercase tracking-[0.14em] text-cosmic-text/22 hover:text-cosmic-gold transition-colors">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
