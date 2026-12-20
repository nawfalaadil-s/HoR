/**
 * Landing Page
 * @route /, /landing
 * Public entry page introducing House of Ravana.
 * Phase 1 redesign: "The Reputation Ledger" with limited Guild Atlas exploration.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gamepad2,
  LockKeyhole,
  Menu,
  MessageCircle,
  Plus,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/services/supabaseClient";
import "@/styles/landing.css";

/* -------------------------------------------------------------------------- */
/* Types / data                                                               */
/* -------------------------------------------------------------------------- */

type LedgerAction = {
  id: string;
  index: string;
  name: string;
  xp: string;
  xpValue: number;
  description: string;
  unlock: string;
  tierAfter: string;
  progress: number;
  note: string;
};

type Guild = {
  index: string;
  name: string;
  type: string;
  focus: string;
  sampleActivity: string;
  entry: string;
  status: string;
};

const LEDGER_ACTIONS: LedgerAction[] = [
  {
    id: "publish",
    index: "01",
    name: "Publish a creation",
    xp: "+40 XP",
    xpValue: 40,
    description: "A member publishes an original creation to the kingdom feed.",
    unlock: "First Creation badge (example)",
    tierAfter: "Rising Voice",
    progress: 12,
    note: "Sample action. Actual XP values are defined by product rules.",
  },
  {
    id: "play",
    index: "02",
    name: "Complete a game run",
    xp: "+25 XP",
    xpValue: 25,
    description: "A member finishes a game session and posts a score.",
    unlock: "Challenger badge progress (example)",
    tierAfter: "Rising Voice",
    progress: 28,
    note: "Sample action. Actual XP values are defined by product rules.",
  },
  {
    id: "help",
    index: "03",
    name: "Help a guild member",
    xp: "+30 XP",
    xpValue: 30,
    description: "A member answers a question or contributes to a guild discussion.",
    unlock: "Community Contributor badge (example)",
    tierAfter: "Eternal Contributor",
    progress: 46,
    note: "Sample action. Actual XP values are defined by product rules.",
  },
  {
    id: "lead",
    index: "04",
    name: "Lead a guild challenge",
    xp: "+60 XP",
    xpValue: 60,
    description: "A member organizes a challenge that brings others into the work.",
    unlock: "Guild Steward badge (example)",
    tierAfter: "Trusted Vanguard",
    progress: 68,
    note: "Sample action. Actual XP values are defined by product rules.",
  },
];

const GUILDS: Guild[] = [
  {
    index: "01",
    name: "Bards' Circle",
    type: "Creative guild",
    focus: "Writing, storytelling, and shared creative practice.",
    sampleActivity: "A weekly prompt where members publish short pieces and give feedback.",
    entry: "Open to join after sign-in",
    status: "Sample preview",
  },
  {
    index: "02",
    name: "Innovators' Atelier",
    type: "Builder guild",
    focus: "Design, product thinking, and building useful things.",
    sampleActivity: "Members share work-in-progress and trade practical critique.",
    entry: "Open to join after sign-in",
    status: "Sample preview",
  },
  {
    index: "03",
    name: "Gamers' Arena",
    type: "Play guild",
    focus: "Games, challenges, score-chasing, and friendly competition.",
    sampleActivity: "Members compare runs, set challenges, and celebrate wins.",
    entry: "Open to join after sign-in",
    status: "Sample preview",
  },
  {
    index: "04",
    name: "Lorekeepers' Hall",
    type: "Knowledge guild",
    focus: "Culture, lore, curation, and thoughtful discussion.",
    sampleActivity: "Members collect references, document ideas, and host discussions.",
    entry: "Open to join after sign-in",
    status: "Sample preview",
  },
];

const FAQ_ITEMS = [
  {
    q: "What is House of Ravana?",
    a: "House of Ravana is a digital platform where people create, play, join guilds, and build reputation through participation. It is designed around contribution and identity rather than ad-driven feeds.",
  },
  {
    q: "How does reputation work?",
    a: "The landing page shows a sample reputation ledger to explain the idea: actions can earn XP, unlock achievements, and move a member toward a higher tier. Exact progression rules depend on the live product configuration.",
  },
  {
    q: "Is House of Ravana free to join?",
    a: "Creating an account is free. Some actions shown on this page, such as joining a guild or playing a game, require signing in first.",
  },
  {
    q: "Do I need to join a guild?",
    a: "No. Guilds are one way to participate. You can also create, play, explore, and build reputation through other actions.",
  },
  {
    q: "What is Cassie?",
    a: "Cassie is the platform's AI guide. The example on this page is a demo conversation to show the kind of help Cassie can offer. Cassie does not replace account, privacy, or safety controls.",
  },
  {
    q: "How is privacy handled?",
    a: "House of Ravana presents itself as a privacy-first platform. You can review the Privacy Policy and Terms for the actual product terms, and account controls are available inside the product after sign-in.",
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K+`;
  return String(n);
}

function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    if (!("IntersectionObserver" in window)) return true;
    return false;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: 0 | 1 | 2 | 3 | 4;
}) {
  const { ref, visible } = useReveal();
  const delayClass = delay ? ` lp-reveal-delay-${delay}` : "";
  return (
    <div ref={ref} className={`lp-reveal${delayClass} ${visible ? "is-visible" : ""} ${className}`.trim()}>
      {children}
    </div>
  );
}

function SectionHead({
  index,
  kicker,
  title,
  lead,
  id,
}: {
  index: string;
  kicker: string;
  title: ReactNode;
  lead: string;
  id?: string;
}) {
  return (
    <div className="lp-section-head">
      <div>
        <p className="lp-kicker">
          <span className="lp-kicker-index">{index}</span>
          <span>{kicker}</span>
        </p>
        <h2 className="lp-title lp-title-lg" id={id}>
          {title}
        </h2>
      </div>
      <p className="lp-lead">{lead}</p>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const contentId = useMemo(() => `faq-${q.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, [q]);
  return (
    <div className="lp-faq-item">
      <button
        type="button"
        className="lp-faq-trigger"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{q}</span>
        <Plus size={20} className={`lp-faq-icon ${open ? "is-open" : ""}`} aria-hidden="true" />
      </button>
      <div id={contentId} className="lp-faq-answer" role="region" hidden={!open}>
        <p>{a}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function Index() {
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeAction, setActiveAction] = useState<LedgerAction>(LEDGER_ACTIONS[0]);
  const [activeGuild, setActiveGuild] = useState<Guild>(GUILDS[0]);
  const [activeSection, setActiveSection] = useState<string>("");
  const [stats, setStats] = useState<{ members: number | null; games: number | null; state: "loading" | "ready" | "error" }>(
    { members: null, games: null, state: "loading" }
  );

  const year = new Date().getFullYear();

  const loadLiveStats = useCallback(async (isCancelled?: () => boolean) => {
    if (!isSupabaseConfigured) {
      if (!isCancelled?.()) setStats({ members: null, games: null, state: "error" });
      return;
    }
    if (!isCancelled?.()) {
      setStats((prev) => ({ ...prev, state: "loading" }));
    }
    try {
      const [membersRes, gamesRes] = await Promise.all([
        supabase.from("profiles").select("user_id", { count: "exact", head: true }),
        supabase.from("leaderboard_entries").select("*", { count: "exact", head: true }),
      ]);
      if (isCancelled?.()) return;
      const members = membersRes.count ?? null;
      const games = gamesRes.count ?? null;
      if (membersRes.error || gamesRes.error || (members === null && games === null)) {
        setStats({ members, games, state: "error" });
      } else {
        setStats({ members, games, state: "ready" });
      }
    } catch {
      if (!isCancelled?.()) setStats({ members: null, games: null, state: "error" });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadLiveStats(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadLiveStats]);

  const goLogin = useCallback(() => {
    navigate("/login");
  }, [navigate]);

  const goSignup = useCallback(() => {
    navigate("/login?mode=signup");
  }, [navigate]);

  const scrollTo = useCallback((id: string) => {
    setMobileNavOpen(false);
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      const reducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      window.history.pushState(null, "", `#${id}`);
    }
  }, []);

  const navItems = useMemo(
    () => [
      { label: "Vision", id: "vision" },
      { label: "Reputation", id: "reputation" },
      { label: "Guilds", id: "guilds" },
      { label: "Cassie", id: "cassie" },
      { label: "FAQ", id: "faq" },
    ],
    []
  );

  const statItems = [
    {
      value: stats.state === "loading" ? "Loading..." : stats.state === "ready" && stats.members !== null ? formatCount(stats.members) : "Unavailable",
      label: "Registered members",
      note: "Live count when available",
    },
    {
      value: stats.state === "loading" ? "Loading..." : stats.state === "ready" && stats.games !== null ? formatCount(stats.games) : "Unavailable",
      label: "Leaderboard entries",
      note: "Live count when available",
    },
    { value: "0", label: "Ads shown", note: "Product claim on this page" },
    { value: "Free", label: "Account entry", note: "Sign in required for actions" },
  ];

  return (
    <div className="landing">
      <a className="lp-skip-link" href="#main-content">Skip to content</a>

      {/* Header */}
      <header className="lp-header">
        <div className="lp-header-inner">
          <button
            type="button"
            className="lp-brand"
            onClick={() => {
              const reducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
            }}
            aria-label="House of Ravana home"
          >
            <span className="lp-brand-mark" aria-hidden="true">
              <Crown size={16} />
            </span>
            <span>
              <span className="lp-brand-name">House of Ravana</span>
              <span className="lp-brand-sub">A reputation-driven digital kingdom</span>
            </span>
          </button>

          <nav className="lp-nav" aria-label="Primary">
            {navItems.map((item) => (
              <button key={item.id} type="button" className={`lp-nav-link ${activeSection === item.id ? "is-active" : ""}`} onClick={() => scrollTo(item.id)}>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="lp-header-cta">
            <button type="button" className="lp-btn-secondary" onClick={goLogin}>
              Sign in
            </button>
            <button type="button" className="lp-btn-primary" onClick={goSignup}>
              Enter the Kingdom
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="lp-mobile-toggle"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              aria-controls="lp-mobile-nav"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="lp-mobile-nav" id="lp-mobile-nav">
            <div className="lp-mobile-nav-inner">
              {navItems.map((item) => (
                <button key={item.id} type="button" className={`lp-nav-link ${activeSection === item.id ? "is-active" : ""}`} onClick={() => scrollTo(item.id)}>
                  <span>{item.label}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="lp-nav-link" onClick={() => { setMobileNavOpen(false); goLogin(); }}>
                <span>Sign in</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* ------------------------------------------------------------------ */}
        {/* HERO                                                                */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-hero" aria-label="Introduction">
          <div className="lp-container">
            <div className="lp-hero-grid">
              <div className="lp-hero-copy">
                <p className="lp-kicker lp-hero-line-in">
                  <span className="lp-kicker-index">00</span>
                  <span>The Reputation Ledger</span>
                </p>

                <h1 className="lp-title lp-title-xl lp-hero-title">
                  <span className="lp-hero-title-line lp-hero-line-in">Build a name</span>
                  <span className="lp-hero-title-line is-muted lp-hero-line-in-2">that holds.</span>
                </h1>

                <p className="lp-lead lp-hero-lead lp-hero-line-in-2">
                  House of Ravana is a digital kingdom where creations, games, guilds, and community work
                  become visible reputation. Not a feed designed to disappear.
                </p>

                <div className="lp-actions lp-hero-actions lp-hero-line-in-2">
                  <button type="button" className="lp-btn-primary" onClick={goSignup}>
                    Enter the Kingdom
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="lp-btn-secondary" onClick={() => scrollTo("reputation")}>
                    See how reputation works
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </div>

                <div className="lp-hero-proof lp-hero-line-in-2" aria-label="Key facts">
                  {statItems.map((item) => (
                    <div className="lp-proof-item" key={item.label}>
                      <span className="lp-proof-value">{item.value}</span>
                      <span className="lp-proof-label">{item.label}</span>
                    </div>
                  ))}
                </div>
                {stats.state === "error" && (
                  <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>Live ledger counts are temporarily unavailable.</span>
                    <button
                      type="button"
                      onClick={() => void loadLiveStats()}
                      className="underline underline-offset-4 text-primary hover:opacity-80 cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>

              {/* Product demonstration: Reputation Receipt */}
              <div className="lp-receipt lp-hero-line-in-2" aria-label="Sample reputation receipt demonstration">
                <div className="lp-receipt-head">
                  <div>
                    <p className="lp-meta">Reputation Receipt</p>
                    <p className="lp-receipt-title">Sample member ledger</p>
                  </div>
                  <span className="lp-stamp">Example data</span>
                </div>

                <div className="lp-receipt-grid">
                  <div className="lp-receipt-row">
                    <div>
                      <span className="lp-receipt-label">Action</span>
                      <span className="lp-receipt-value">Publish a creation</span>
                    </div>
                    <span className="lp-receipt-arrow" aria-hidden="true">+40 XP</span>
                  </div>
                  <div className="lp-receipt-row">
                    <div>
                      <span className="lp-receipt-label">Achievement</span>
                      <span className="lp-receipt-value is-gold">First Creation</span>
                    </div>
                    <span className="lp-receipt-arrow" aria-hidden="true">Unlocked</span>
                  </div>
                  <div className="lp-receipt-row">
                    <div>
                      <span className="lp-receipt-label">Reputation tier</span>
                      <span className="lp-receipt-value is-terra">Rising Voice</span>
                    </div>
                    <span className="lp-receipt-arrow" aria-hidden="true">Tier up</span>
                  </div>
                </div>

                <div className="lp-receipt-ledger" aria-label="Sample progression">
                  <div className="lp-ledger-step">
                    <span className="lp-ledger-num">01</span>
                    <span className="lp-ledger-text"><strong>Create.</strong> Publish work that can be seen and revisited.</span>
                    <span className="lp-ledger-delta">+XP</span>
                  </div>
                  <div className="lp-ledger-step">
                    <span className="lp-ledger-num">02</span>
                    <span className="lp-ledger-text"><strong>Contribute.</strong> Play, help, and take part in guild life.</span>
                    <span className="lp-ledger-delta">+XP</span>
                  </div>
                  <div className="lp-ledger-step">
                    <span className="lp-ledger-num">03</span>
                    <span className="lp-ledger-text"><strong>Earn reputation.</strong> Progress becomes a visible record.</span>
                    <span className="lp-ledger-delta">Tier</span>
                  </div>
                </div>

                <div className="lp-receipt-foot">
                  <p className="lp-receipt-note">
                    Sample demonstration only. No real user data is shown. Names, values, and progression are illustrative.
                  </p>
                  <span className="lp-receipt-sig">HoR / Ledger</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* VISION                                                              */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="vision" aria-labelledby="vision-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="01"
                kicker="Vision"
                id="vision-title"
                title={<>A platform built for <span className="lp-accent">contribution</span>, not extraction.</>}
                lead="Most social products reward attention spikes. House of Ravana is designed around work people can stand behind: creations, participation, and reputation that accumulates."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-vision-grid">
                <div className="lp-vision-col">
                  <p className="lp-kicker lp-vision-label"><span className="lp-kicker-index">A</span><span>The usual feed</span></p>
                  <ul className="lp-vision-list">
                    <li><Eye size={16} className="lp-vision-icon is-terra" aria-hidden="true" /><span>Attention is the product. The feed moves on before work has meaning.</span></li>
                    <li><Eye size={16} className="lp-vision-icon is-terra" aria-hidden="true" /><span>Status is noisy and hard to trust. Visibility is not the same as contribution.</span></li>
                    <li><Eye size={16} className="lp-vision-icon is-terra" aria-hidden="true" /><span>Creative effort gets buried under whatever performs next.</span></li>
                  </ul>
                </div>
                <div className="lp-vision-col">
                  <p className="lp-kicker lp-vision-label"><span className="lp-kicker-index">B</span><span>The Ravana ledger</span></p>
                  <ul className="lp-vision-list">
                    <li><Crown size={16} className="lp-vision-icon is-gold" aria-hidden="true" /><span>Actions become a record. Creations, play, and community work can build reputation.</span></li>
                    <li><Shield size={16} className="lp-vision-icon is-gold" aria-hidden="true" /><span>Identity is shaped by participation, not by ads or purchased status.</span></li>
                    <li><Compass size={16} className="lp-vision-icon is-gold" aria-hidden="true" /><span>Guilds give people a place to gather, make, and contribute with purpose.</span></li>
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* REPUTATION DEMONSTRATION                                            */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="reputation" aria-labelledby="reputation-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="02"
                kicker="Reputation"
                id="reputation-title"
                title={<>Every action leaves <span className="lp-accent">a mark</span>.</>}
                lead="This is a sample ledger. Pick an action to see how House of Ravana turns participation into visible progression. The values are illustrative, not live account data."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-ledger-demo">
                <div className="lp-ledger-controls">
                  <p className="lp-ledger-controls-title">Choose an action</p>
                  <p className="lp-ledger-controls-note">
                    Sample actions a member might take. Select one to inspect the resulting ledger entry.
                  </p>
                  <div className="lp-action-list" role="radiogroup" aria-label="Sample reputation actions">
                    {LEDGER_ACTIONS.map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        role="radio"
                        aria-checked={activeAction.id === action.id}
                        className={`lp-action-btn ${activeAction.id === action.id ? "is-active" : ""}`}
                        onClick={() => setActiveAction(action)}
                      >
                        <span className="lp-action-index">{action.index}</span>
                        <span className="lp-action-name">{action.name}</span>
                        <span className="lp-action-xp">{action.xp}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lp-ledger-outcome" aria-live="polite">
                  <div className="lp-outcome-head">
                    <div>
                      <p className="lp-meta">Ledger entry</p>
                      <p className="lp-artifact-title">{activeAction.name}</p>
                    </div>
                    <span className="lp-stamp">Sample</span>
                  </div>

                  <div className="lp-outcome-rows">
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Action</span>
                      <span className="lp-outcome-v">{activeAction.description}</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">XP gained</span>
                      <span className="lp-outcome-v is-gold">{activeAction.xp} (example)</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Unlock</span>
                      <span className="lp-outcome-v">{activeAction.unlock}</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Tier after</span>
                      <span className="lp-outcome-v is-terra">{activeAction.tierAfter} (example)</span>
                    </div>
                  </div>

                  <div className="lp-progress-track">
                    <div className="lp-progress-label">
                      <span>Example progress</span>
                      <span>{activeAction.progress}%</span>
                    </div>
                    <div className="lp-progress-bar" role="img" aria-label={`Example progress ${activeAction.progress} percent`}>
                      <div className="lp-progress-fill" style={{ width: `${activeAction.progress}%` }} />
                    </div>
                    <p className="lp-sample-note">{activeAction.note}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* CREATIONS                                                           */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="creations" aria-labelledby="creations-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="03"
                kicker="Creations"
                id="creations-title"
                title={<>Make work that <span className="lp-accent">can be found again</span>.</>}
                lead="Creations are the heart of the kingdom. Posts, art, writing, and projects are meant to be visible records of what you made, not disposable feed moments."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-split">
                <div>
                  <p className="lp-body">
                    The point is simple: when someone contributes something real, the platform should treat it like a creation with context, not just another card in a stream.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Feather size={18} className="lp-f-icon" aria-hidden="true" /><span>Publish creative work and ideas in a space built for identity and ownership.</span></li>
                    <li><BookOpen size={18} className="lp-f-icon" aria-hidden="true" /><span>Give creations a place to live beyond a single algorithmic moment.</span></li>
                    <li><Sparkles size={18} className="lp-f-icon" aria-hidden="true" /><span>Let contribution connect to reputation, guilds, and community response.</span></li>
                  </ul>
                  <div style={{ marginTop: "1.75rem" }}>
                    <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                      Sign in to create
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <article className="lp-artifact" aria-label="Sample creation preview">
                  <div className="lp-artifact-head">
                    <div>
                      <p className="lp-artifact-label">Sample creation / demo</p>
                      <h3 className="lp-artifact-title">The map is not the kingdom</h3>
                    </div>
                    <span className="lp-stamp">Example</span>
                  </div>
                  <p className="lp-artifact-body">
                    "A kingdom is not made by noise. It is made by people who leave useful things behind:
                    a story, a tool, a game score, a kind answer, a challenge others can join. The record matters
                    because it shows what was built."
                  </p>
                  <div className="lp-artifact-meta">
                    <span><Feather size={13} aria-hidden="true" /> Writing</span>
                    <span>Sample creator</span>
                    <span>Demo content</span>
                  </div>
                </article>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* GAMES                                                               */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="games" aria-labelledby="games-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="04"
                kicker="Games"
                id="games-title"
                title={<>Play with stakes. <span className="lp-accent">Earn the record</span>.</>}
                lead="Games are not filler. They are a way to participate, compete, and build reputation through skill and consistency."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-split lp-split--reverse">
                <div className="lp-game-list" aria-label="Available games">
                  <div className="lp-game-row">
                    <span className="lp-game-index">01</span>
                    <div>
                      <p className="lp-game-name">Snake</p>
                      <p className="lp-game-desc">A classic reflex game. Play for score, improve over time, and climb the board.</p>
                    </div>
                    <span className="lp-game-tag">Arcade</span>
                  </div>
                  <div className="lp-game-row">
                    <span className="lp-game-index">02</span>
                    <div>
                      <p className="lp-game-name">Tetris</p>
                      <p className="lp-game-desc">Pattern, speed, and control. A clean test of consistency under pressure.</p>
                    </div>
                    <span className="lp-game-tag">Puzzle</span>
                  </div>
                  <div className="lp-game-row">
                    <span className="lp-game-index">03</span>
                    <div>
                      <p className="lp-game-name">Mischief Goose</p>
                      <p className="lp-game-desc">A lighter challenge with personality. Play, experiment, and come back for better runs.</p>
                    </div>
                    <span className="lp-game-tag">Challenge</span>
                  </div>
                </div>

                <div>
                  <p className="lp-body">
                    The games section is designed to connect play with progression. A score is more meaningful when it sits inside a wider identity.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Gamepad2 size={18} className="lp-f-icon" aria-hidden="true" /><span>Short sessions that still count as participation.</span></li>
                    <li><Trophy size={18} className="lp-f-icon" aria-hidden="true" /><span>Scores can feed into leaderboards and personal progress.</span></li>
                    <li><Flame size={18} className="lp-f-icon" aria-hidden="true" /><span>Competition gives the kingdom energy without turning it into an ad machine.</span></li>
                  </ul>
                  <div style={{ marginTop: "1.75rem" }}>
                    <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                      Sign in to play
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* ACHIEVEMENTS                                                        */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="achievements" aria-labelledby="achievements-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="05"
                kicker="Achievements"
                id="achievements-title"
                title={<>Milestones, <span className="lp-accent">not vanity metrics</span>.</>}
                lead="Achievements mark meaningful actions. The sequence below is a sample illustration of how progress can become visible."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-split">
                <div>
                  <p className="lp-body">
                    A good achievement tells the truth about effort. It should be understandable, earned, and tied to real participation.
                  </p>
                  <ul className="lp-feature-list">
                    <li><ScrollText size={18} className="lp-f-icon" aria-hidden="true" /><span>Clear criteria. No mystery mechanics on the landing page.</span></li>
                    <li><Crown size={18} className="lp-f-icon" aria-hidden="true" /><span>Visible progression from first step to higher-standing contributions.</span></li>
                    <li><Users size={18} className="lp-f-icon" aria-hidden="true" /><span>Social and creative actions can matter as much as play.</span></li>
                  </ul>
                </div>

                <div className="lp-achievement-list" aria-label="Sample achievement sequence">
                  <div className="lp-achievement-row">
                    <div className="lp-achievement-mark" aria-hidden="true"><Feather size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">First Creation</p>
                      <p className="lp-achievement-desc">Publish your first creation. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state is-unlocked">Unlocked</span>
                  </div>
                  <div className="lp-achievement-row">
                    <div className="lp-achievement-mark" aria-hidden="true"><Gamepad2 size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">First Run</p>
                      <p className="lp-achievement-desc">Complete a game session and record a score. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state is-unlocked">Unlocked</span>
                  </div>
                  <div className="lp-achievement-row">
                    <div className="lp-achievement-mark" aria-hidden="true"><Users size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">Guild Voice</p>
                      <p className="lp-achievement-desc">Contribute to a guild discussion. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state">Locked</span>
                  </div>
                  <div className="lp-achievement-row">
                    <div className="lp-achievement-mark is-locked" aria-hidden="true"><Crown size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">Crown Bearer</p>
                      <p className="lp-achievement-desc">Reach a higher reputation tier through sustained contribution. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state">Locked</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* LEADERBOARD                                                         */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="leaderboard" aria-labelledby="leaderboard-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="06"
                kicker="Leaderboard"
                id="leaderboard-title"
                title={<>Standing should be <span className="lp-accent">earned</span>.</>}
                lead="Leaderboards make performance visible. The table below is a labeled example of how ranking can be presented. It is not live user data."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-split lp-split--reverse">
                <div className="lp-board-wrap">
                  <table className="lp-board">
                    <caption style={{ textAlign: "left", padding: "1rem", fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "hsl(var(--muted-foreground))", borderBottom: "1px solid hsl(var(--border))" }}>
                      Sample leaderboard / illustrative data
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Rank</th>
                        <th scope="col">Member</th>
                        <th scope="col">Tier</th>
                        <th scope="col" style={{ textAlign: "right" }}>XP</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="lp-rank">01</td>
                        <td>Sample Member A</td>
                        <td className="lp-tier">Trusted Vanguard</td>
                        <td className="lp-xp">1,240</td>
                      </tr>
                      <tr>
                        <td className="lp-rank">02</td>
                        <td>Sample Member B</td>
                        <td className="lp-tier">Eternal Contributor</td>
                        <td className="lp-xp">980</td>
                      </tr>
                      <tr>
                        <td className="lp-rank">03</td>
                        <td>Sample Member C</td>
                        <td className="lp-tier">Eternal Contributor</td>
                        <td className="lp-xp">860</td>
                      </tr>
                      <tr>
                        <td className="lp-rank">04</td>
                        <td>Sample Member D</td>
                        <td className="lp-tier">Rising Voice</td>
                        <td className="lp-xp">540</td>
                      </tr>
                      <tr>
                        <td className="lp-rank">05</td>
                        <td>Sample Member E</td>
                        <td className="lp-tier">Rising Voice</td>
                        <td className="lp-xp">410</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <p className="lp-body">
                    A ranking only means something when the rules are clear and the work behind it is real. The ledger concept keeps the focus on actions and progress.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Trophy size={18} className="lp-f-icon" aria-hidden="true" /><span>Rankings should be readable at a glance, including on mobile.</span></li>
                    <li><Swords size={18} className="lp-f-icon" aria-hidden="true" /><span>Competition can live alongside creation and community contribution.</span></li>
                    <li><ScrollText size={18} className="lp-f-icon" aria-hidden="true" /><span>Sample data is clearly labeled so the page does not pretend to show live standings.</span></li>
                  </ul>
                  <div style={{ marginTop: "1.75rem" }}>
                    <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                      Sign in to view leaderboards
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* GUILDS / GUILD ATLAS                                                */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="guilds" aria-labelledby="guilds-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="07"
                kicker="Guild Atlas"
                id="guilds-title"
                title={<>Find your <span className="lp-accent">circle</span>.</>}
                lead="Guilds are the social structure of the kingdom. Explore a sample atlas below to see how different guilds can feel. Joining requires sign-in."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-guild-atlas">
                <div className="lp-guild-list" role="tablist" aria-label="Guild atlas" aria-orientation="vertical">
                  {GUILDS.map((guild) => (
                    <button
                      key={guild.index}
                      type="button"
                      role="tab"
                      aria-selected={activeGuild.index === guild.index}
                      aria-controls={`guild-panel-${guild.index}`}
                      id={`guild-tab-${guild.index}`}
                      className={`lp-guild-tab ${activeGuild.index === guild.index ? "is-active" : ""}`}
                      onClick={() => setActiveGuild(guild)}
                    >
                      <span className="lp-guild-tab-index">{guild.index}</span>
                      <span>
                        <span className="lp-guild-tab-name">{guild.name}</span>
                        <span className="lp-guild-tab-type">{guild.type}</span>
                      </span>
                    </button>
                  ))}
                </div>

                <div
                  className="lp-guild-detail"
                  role="tabpanel"
                  id={`guild-panel-${activeGuild.index}`}
                  aria-labelledby={`guild-tab-${activeGuild.index}`}
                >
                  <p className="lp-meta">Guild preview / sample</p>
                  <h3 className="lp-guild-detail-name">{activeGuild.name}</h3>
                  <p className="lp-guild-detail-desc">{activeGuild.focus}</p>

                  <div className="lp-guild-meta">
                    <div className="lp-guild-meta-row">
                      <span className="lp-guild-meta-k">Type</span>
                      <span className="lp-guild-meta-v">{activeGuild.type}</span>
                    </div>
                    <div className="lp-guild-meta-row">
                      <span className="lp-guild-meta-k">Sample activity</span>
                      <span className="lp-guild-meta-v">{activeGuild.sampleActivity}</span>
                    </div>
                    <div className="lp-guild-meta-row">
                      <span className="lp-guild-meta-k">Entry</span>
                      <span className="lp-guild-meta-v">{activeGuild.entry}</span>
                    </div>
                    <div className="lp-guild-meta-row">
                      <span className="lp-guild-meta-k">Status</span>
                      <span className="lp-guild-meta-v">{activeGuild.status}</span>
                    </div>
                  </div>

                  <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                    Sign in to explore guilds
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* CASSIE                                                              */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="cassie" aria-labelledby="cassie-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="08"
                kicker="Cassie"
                id="cassie-title"
                title={<>A guide, <span className="lp-accent">not a gimmick</span>.</>}
                lead="Cassie is the AI companion inside House of Ravana. She can help people find their way, understand features, and get started. The conversation below is a demo."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-cassie-layout">
                <div>
                  <p className="lp-body">
                    A useful assistant should make the product easier to understand, not louder. Cassie is there to guide, explain, and help members move through the kingdom.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Compass size={18} className="lp-f-icon" aria-hidden="true" /><span>Help new members understand where to start.</span></li>
                    <li><MessageCircle size={18} className="lp-f-icon" aria-hidden="true" /><span>Answer product questions in plain language.</span></li>
                    <li><Shield size={18} className="lp-f-icon" aria-hidden="true" /><span>Stay within product boundaries. Cassie does not replace account or privacy controls.</span></li>
                  </ul>
                </div>

                <div className="lp-chat" aria-label="Sample Cassie conversation demo">
                  <div className="lp-chat-head">
                    <div className="lp-chat-avatar" aria-hidden="true">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <p className="lp-chat-name">Cassie</p>
                      <p className="lp-chat-status">Sample demo conversation</p>
                    </div>
                  </div>
                  <div className="lp-chat-body">
                    <div className="lp-chat-msg is-user">
                      <span className="lp-chat-msg-label">Member</span>
                      I just joined. Where should I start?
                    </div>
                    <div className="lp-chat-msg is-cassie">
                      <span className="lp-chat-msg-label">Cassie / example response</span>
                      Start with one action that fits you: publish a creation, play a game, or explore a guild.
                      Each path can build reputation. If you want, I can explain what each section means.
                    </div>
                    <div className="lp-chat-msg is-user">
                      <span className="lp-chat-msg-label">Member</span>
                      Can you change my account settings for me?
                    </div>
                    <div className="lp-chat-msg is-cassie">
                      <span className="lp-chat-msg-label">Cassie / example response</span>
                      I can guide you to the right place, but account and privacy settings are controlled by you inside the product.
                    </div>
                  </div>
                  <div className="lp-chat-foot">
                    Demo only. This is not a live AI response and does not represent a real user conversation.
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* PRIVACY & TRUST                                                     */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="privacy" aria-labelledby="privacy-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="09"
                kicker="Privacy & Trust"
                id="privacy-title"
                title={<>Trust needs <span className="lp-accent">clear terms</span>.</>}
                lead="House of Ravana presents privacy as a product value. Read the actual policies for details, and use account controls for your own settings."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-privacy-grid">
                <div>
                  <ul className="lp-trust-list">
                    <li>
                      <LockKeyhole size={18} className="lp-trust-icon" aria-hidden="true" />
                      <span>
                        <span className="lp-trust-title">No ad-driven pitch on this page</span>
                        <span className="lp-trust-desc">The product is presented around reputation and contribution, not advertising inventory.</span>
                      </span>
                    </li>
                    <li>
                      <Shield size={18} className="lp-trust-icon" aria-hidden="true" />
                      <span>
                        <span className="lp-trust-title">Account controls belong to the user</span>
                        <span className="lp-trust-desc">Product settings and account actions are handled inside the app, not by this landing page.</span>
                      </span>
                    </li>
                    <li>
                      <BookOpen size={18} className="lp-trust-icon" aria-hidden="true" />
                      <span>
                        <span className="lp-trust-title">Policies are public</span>
                        <span className="lp-trust-desc">Review the Privacy Policy and Terms to understand how the product describes its practices.</span>
                      </span>
                    </li>
                    <li>
                      <Eye size={18} className="lp-trust-icon" aria-hidden="true" />
                      <span>
                        <span className="lp-trust-title">Be careful with claims</span>
                        <span className="lp-trust-desc">This page avoids invented trust badges, fake reviews, and unverifiable security claims.</span>
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="lp-artifact">
                  <div className="lp-artifact-head">
                    <div>
                      <p className="lp-artifact-label">Policy links</p>
                      <h3 className="lp-artifact-title">Read the real terms</h3>
                    </div>
                  </div>
                  <p className="lp-artifact-body">
                    If you are evaluating House of Ravana, the right place to verify policy details is the policy pages themselves.
                    The landing page should point you there, not make vague promises.
                  </p>
                  <div style={{ display: "grid", gap: "0.75rem", marginTop: "1.5rem" }}>
                    <Link className="lp-link" to="/privacy-policy">
                      Read Privacy Policy <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link className="lp-link" to="/terms">
                      Read Terms <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link className="lp-link" to="/about">
                      About House of Ravana <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* COMMUNITY VALUES (replaces fake testimonials)                       */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="community" aria-labelledby="community-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="10"
                kicker="Community"
                id="community-title"
                title={<>Built for people who <span className="lp-accent">make things</span>.</>}
                lead="No fake testimonials. No invented activity. Just the values the product is meant to support."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-values-grid">
                <div className="lp-value-card">
                  <Feather size={22} className="lp-value-icon" aria-hidden="true" />
                  <h3 className="lp-value-title">Create with intent</h3>
                  <p className="lp-value-desc">Make work that can be revisited, credited, and connected to your identity.</p>
                </div>
                <div className="lp-value-card">
                  <Users size={22} className="lp-value-icon" aria-hidden="true" />
                  <h3 className="lp-value-title">Belong through guilds</h3>
                  <p className="lp-value-desc">Find people with shared interests and contribute to something smaller than a global feed.</p>
                </div>
                <div className="lp-value-card">
                  <Crown size={22} className="lp-value-icon" aria-hidden="true" />
                  <h3 className="lp-value-title">Earn visible reputation</h3>
                  <p className="lp-value-desc">Let actions add up to a record that reflects participation over time.</p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* FINAL CTA                                                           */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-final-cta" id="enter" aria-labelledby="final-cta-title">
          <div className="lp-container">
            <Reveal>
              <div className="lp-final-cta-inner">
                <div>
                  <p className="lp-kicker"><span className="lp-kicker-index">11</span><span>Enter the kingdom</span></p>
                  <h2 className="lp-title lp-title-lg" id="final-cta-title">
                    Start building <span className="lp-accent">your record</span>.
                  </h2>
                  <p className="lp-lead">
                    Create. Play. Join a guild. Let your contribution count for something you can point to.
                  </p>
                </div>
                <div className="lp-final-cta-actions">
                  <button type="button" className="lp-btn-primary" onClick={goSignup}>
                    Enter the Kingdom
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                    I already have an account
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* FAQ                                                                 */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section" id="faq" aria-labelledby="faq-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                index="12"
                kicker="FAQ"
                id="faq-title"
                title={<>Questions, <span className="lp-accent">answered plainly</span>.</>}
                lead="The essentials, without the marketing fog."
              />
            </Reveal>

            <Reveal delay={1}>
              <div className="lp-faq-list">
                {FAQ_ITEMS.map((item) => (
                  <FaqItem key={item.q} q={item.q} a={item.a} />
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* -------------------------------------------------------------------- */}
      {/* FOOTER                                                                */}
      {/* -------------------------------------------------------------------- */}
      <footer className="lp-footer" aria-label="Footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.25rem" }}>
                <span className="lp-brand-mark" aria-hidden="true"><Crown size={16} /></span>
                <p className="lp-footer-brand-name">House of Ravana</p>
              </div>
              <p className="lp-footer-tagline">
                A digital kingdom for creation, play, guilds, and reputation.
              </p>
            </div>

            <div>
              <p className="lp-footer-col-title">Kingdom</p>
              <ul className="lp-footer-links">
                <li><button type="button" className="lp-footer-link lp-footer-button" onClick={() => scrollTo("vision")}>Vision</button></li>
                <li><button type="button" className="lp-footer-link lp-footer-button" onClick={() => scrollTo("reputation")}>Reputation</button></li>
                <li><button type="button" className="lp-footer-link lp-footer-button" onClick={() => scrollTo("guilds")}>Guilds</button></li>
                <li><button type="button" className="lp-footer-link lp-footer-button" onClick={() => scrollTo("cassie")}>Cassie</button></li>
              </ul>
            </div>

            <div>
              <p className="lp-footer-col-title">Company</p>
              <ul className="lp-footer-links">
                <li><Link className="lp-footer-link" to="/about">About</Link></li>
                <li><Link className="lp-footer-link" to="/help">Help</Link></li>
                <li><Link className="lp-footer-link" to="/report">Report</Link></li>
              </ul>
            </div>

            <div>
              <p className="lp-footer-col-title">Legal</p>
              <ul className="lp-footer-links">
                <li><Link className="lp-footer-link" to="/privacy-policy">Privacy Policy</Link></li>
                <li><Link className="lp-footer-link" to="/terms">Terms</Link></li>
              </ul>
            </div>
          </div>

          <div className="lp-footer-bottom">
            <p>© {year} House of Ravana. Legacy over vanity.</p>
            <div className="lp-footer-bottom-links">
              <Link className="lp-footer-link" to="/privacy-policy">Privacy</Link>
              <Link className="lp-footer-link" to="/terms">Terms</Link>
              <Link className="lp-footer-link" to="/about">About</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
