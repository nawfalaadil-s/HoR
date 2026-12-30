/**
 * Landing Page
 * @route /, /landing
 * Public entry page introducing House of Ravana as a privacy-first social platform.
 * Preserves existing features, routes, interactions, and live stats integration.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Eye,
  Feather,
  Flame,
  Gamepad2,
  LockKeyhole,
  Menu,
  MessageCircle,
  Plus,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import heroSanctuary from "@/assets/landing/hero-sanctuary.webp";
import creationsStudio from "@/assets/landing/creations-studio.webp";
import gamesGeometry from "@/assets/landing/games-geometry.webp";
import { BrandLogo } from "@/components/BrandLogo";
import { VisionSection } from "@/components/vision/VisionSection";
import { isSupabaseConfigured, supabase } from "@/services/supabaseClient";
import "@/styles/landing.css";
import "@/styles/landing-redesign.css";

/* -------------------------------------------------------------------------- */
/* Types / verified existing product data                                     */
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
    description: "A member publishes an original creation to the community feed.",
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

const LEADERBOARD_ROWS = [
  { rank: "01", member: "Sample Member A", tier: "Trusted Vanguard", xp: "1,240" },
  { rank: "02", member: "Sample Member B", tier: "Eternal Contributor", xp: "980" },
  { rank: "03", member: "Sample Member C", tier: "Eternal Contributor", xp: "860" },
  { rank: "04", member: "Sample Member D", tier: "Rising Voice", xp: "540" },
  { rank: "05", member: "Sample Member E", tier: "Rising Voice", xp: "410" },
];

const CASSIE_DEMOS = [
  {
    id: "start",
    label: "Where should I start?",
    user: "I just joined. Where should I start?",
    cassie:
      "Start with one action that fits you: publish a creation, play a game, or explore a guild. Each path can build reputation. If you want, I can explain what each section means.",
  },
  {
    id: "privacy",
    label: "Can you change my settings?",
    user: "Can you change my account settings for me?",
    cassie:
      "I can guide you to the right place, but account and privacy settings are controlled by you inside the product.",
  },
  {
    id: "guilds",
    label: "How do guilds work?",
    user: "Do I have to join a guild right away?",
    cassie:
      "No. Guilds are optional circles for shared interests like writing, building, or games. You can browse them first and join after signing in.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "What is House of Ravana?",
    a: "House of Ravana is a privacy-first digital platform where people create, play, join guilds, and build reputation through participation. It is designed around contribution and identity rather than ad-driven feeds.",
  },
  {
    q: "How does reputation work?",
    a: "The sample reputation ledger on this page illustrates how actions can earn XP, unlock achievements, and move a member toward a higher tier. Exact progression rules depend on the live product configuration.",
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
    a: "House of Ravana is built as a privacy-first platform. Review the Privacy Policy and Terms for exact product terms, and use account controls inside the app after sign-in.",
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers (fail-open visibility — content never trapped at opacity: 0)       */
/* -------------------------------------------------------------------------- */

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K+`;
  return String(n);
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-reduced-motion");
}

function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<"idle" | "pre" | "visible">("idle");

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || !("IntersectionObserver" in window)) {
      setState("visible");
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.05) {
      setState("visible");
      return;
    }

    setState("pre");

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("visible");
          obs.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 120px 0px" }
    );
    obs.observe(node);

    const onHash = () => setState("visible");
    window.addEventListener("hashchange", onHash);
    const fallbackTimer = window.setTimeout(() => setState("visible"), 1800);

    return () => {
      obs.disconnect();
      window.removeEventListener("hashchange", onHash);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const stateClass = state === "pre" ? "is-pre-enter" : state === "visible" ? "is-visible" : "";
  return (
    <div ref={ref} className={`lp-reveal ${stateClass} ${className}`.trim()}>
      {children}
    </div>
  );
}

function SectionHead({
  label,
  title,
  lead,
  id,
  stacked = false,
}: {
  label?: string;
  title: string;
  lead: string;
  id?: string;
  stacked?: boolean;
}) {
  return (
    <div className={`lp-section-head ${stacked ? "lp-section-head--stack" : ""}`}>
      <div>
        {label ? <p className="lp-meta">{label}</p> : null}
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
      <div id={contentId} className={`lp-faq-panel ${open ? "is-open" : ""}`} role="region" hidden={!open} aria-hidden={!open}>
        <div className="lp-faq-answer">
          <p>{a}</p>
        </div>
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
  const [scrolled, setScrolled] = useState(false);
  const [activeAction, setActiveAction] = useState<LedgerAction>(LEDGER_ACTIONS[0]);
  const [activeGuild, setActiveGuild] = useState<Guild>(GUILDS[0]);
  const [activeSection, setActiveSection] = useState<string>("");
  const [discoverLens, setDiscoverLens] = useState<"all" | "creations" | "play">("all");
  const [activeCassieDemo, setActiveCassieDemo] = useState<string>(CASSIE_DEMOS[0].id);
  const [faqQuery, setFaqQuery] = useState("");
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<{ members: number | null; games: number | null; state: "loading" | "ready" | "error" }>(
    { members: null, games: null, state: "loading" }
  );

  const year = new Date().getFullYear();

  /* Preserve existing live stats integration without changing backend logic */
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

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      if (progressBarRef.current) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        progressBarRef.current.style.setProperty("--scroll-progress", ratio.toFixed(4));
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Section-aware active navigation indicator */
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids = ["vision", "reputation", "creations", "guilds", "cassie", "faq"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { threshold: [0.18, 0.45], rootMargin: "-15% 0px -45% 0px" }
    );

    elements.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  /* Align initial deep-link hash targets cleanly below fixed header */
  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, "");
    if (!rawHash) return;
    const alignToHash = () => {
      const target = document.getElementById(rawHash);
      if (target) {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      }
    };
    const t1 = window.setTimeout(alignToHash, 80);
    const t2 = window.setTimeout(alignToHash, 450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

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
      el.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      window.history.pushState(null, "", `#${id}`);
    }
  }, []);

  const navItems = useMemo(
    () => [
      { label: "Vision", id: "vision" },
      { label: "Reputation", id: "reputation" },
      { label: "Discover", id: "creations" },
      { label: "Guilds", id: "guilds" },
      { label: "Cassie", id: "cassie" },
      { label: "FAQ", id: "faq" },
    ],
    []
  );

  return (
    <div className="landing">
      <a className="lp-skip-link" href="#main-content">Skip to content</a>

      {/* Header */}
      <header className={`lp-header ${scrolled ? "is-scrolled" : ""} ${mobileNavOpen ? "is-menu-open" : ""}`}>
        <div className="lp-header-inner">
          <button
            type="button"
            className="lp-brand"
            onClick={() => {
              setMobileNavOpen(false);
              window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
            }}
            aria-label="House of Ravana home"
          >
            <BrandLogo variant="secondary" surface="dark" className="h-9" alt="" />
            <span className="lp-brand-name">House of Ravana</span>
          </button>

          <nav className="lp-nav" aria-label="Primary">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`lp-nav-link ${activeSection === item.id ? "is-active" : ""}`}
                onClick={() => scrollTo(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="lp-header-cta">
            <button type="button" className="lp-header-signin" onClick={goLogin}>
              Sign in
            </button>
            <button type="button" className="lp-btn-primary lp-header-join" onClick={goSignup}>
              <span className="lp-label-full">Join free</span>
              <span className="lp-label-short">Join</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="lp-mobile-toggle"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              aria-controls="lp-mobile-nav"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div ref={progressBarRef} className="lp-scroll-progress" aria-hidden="true" />

        {mobileNavOpen && (
          <div className="lp-mobile-nav" id="lp-mobile-nav">
            <div className="lp-mobile-nav-inner">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`lp-nav-link ${activeSection === item.id ? "is-active" : ""}`}
                  onClick={() => scrollTo(item.id)}
                >
                  <span>{item.label}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                className="lp-nav-link"
                onClick={() => {
                  setMobileNavOpen(false);
                  goLogin();
                }}
              >
                <span>Sign in</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* ------------------------------------------------------------------ */}
        {/* 1. IDENTITY / FULL-SCREEN HERO                                     */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-hero" aria-label="Introduction">
          <div className="lp-hero-media" aria-hidden="true">
            <img
              src={heroSanctuary}
              alt=""
              width={1344}
              height={756}
              decoding="sync"
              className="lp-hero-img"
              {...({ fetchpriority: "high" } as Record<string, string>)}
            />
          </div>
          <div className="lp-hero-scrim" aria-hidden="true" />

          <div className="lp-hero-content">
            <h1 className="lp-title lp-title-xl lp-hero-title">
              Build a name that holds.
            </h1>
            <p className="lp-hero-lead">
              House of Ravana is a privacy-first social platform where creations, games, guilds, and community work become visible reputation — not a feed built to disappear.
            </p>
            <div className="lp-actions lp-hero-actions">
              <button type="button" className="lp-btn-primary" onClick={goSignup}>
                Create free account
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" className="lp-btn-secondary" onClick={() => scrollTo("reputation")}>
                See how reputation works
                <ArrowDown size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="lp-hero-indicator"
            onClick={() => scrollTo("vision")}
            aria-label="Scroll to vision section"
          >
            <span>Explore platform</span>
            <ArrowDown size={14} aria-hidden="true" />
          </button>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 2. PRODUCT PURPOSE (Vision)                                        */}
        {/* ------------------------------------------------------------------ */}
        <VisionSection />

        {/* ------------------------------------------------------------------ */}
        {/* 3. IDENTITY & REPUTATION (Interactive Ledger + Achievements)       */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-stone lp-section--reputation" id="reputation" aria-labelledby="reputation-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="reputation-title"
                label="Sample ledger preview"
                title="Every action leaves a mark."
                lead="Pick an action below to see how participation translates into visible progression. These values are illustrative examples, not live account data."
              />
            </Reveal>

            <Reveal>
              <div className="lp-ledger-demo">
                <div className="lp-ledger-controls">
                  <h3 className="lp-panel-heading">Choose an action</h3>
                  <p className="lp-panel-note">
                    Select a sample member action to inspect the resulting ledger entry.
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

                <div className="lp-ledger-outcome lp-swap" key={activeAction.id} aria-live="polite">
                  <div className="lp-outcome-head">
                    <div className="lp-rep-meter-wrap">
                      <svg className="lp-rep-ring" viewBox="0 0 60 60" aria-hidden="true">
                        <circle className="lp-rep-ring-track" cx="30" cy="30" r="24" />
                        <circle
                          className="lp-rep-ring-fill"
                          cx="30"
                          cy="30"
                          r="24"
                          strokeDasharray={150.8}
                          strokeDashoffset={150.8 - (150.8 * activeAction.progress) / 100}
                          transform="rotate(-90 30 30)"
                        />
                      </svg>
                      <div>
                        <p className="lp-meta">Ledger entry</p>
                        <h3 className="lp-title lp-title-md">{activeAction.name}</h3>
                      </div>
                    </div>
                    <span className="lp-tag">Sample</span>
                  </div>

                  <div className="lp-outcome-rows">
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Action</span>
                      <span className="lp-outcome-v">{activeAction.description}</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">XP gained</span>
                      <span className="lp-outcome-v is-strong">{activeAction.xp} (example)</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Unlock</span>
                      <span className="lp-outcome-v">{activeAction.unlock}</span>
                    </div>
                    <div className="lp-outcome-row">
                      <span className="lp-outcome-k">Tier after</span>
                      <span className="lp-outcome-v is-strong">{activeAction.tierAfter} (example)</span>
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
                    <p className="lp-note">{activeAction.note}</p>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Achievements integrated cleanly inside Reputation */}
            <div className="lp-subband" id="achievements">
              <Reveal>
                <SectionHead
                  label="Sample milestones"
                  title="Milestones, not vanity metrics."
                  lead="Achievements mark clear participation across creations, play, and community discussions."
                  stacked
                />
                <div className="lp-achievement-grid" aria-label="Sample achievement sequence">
                  <div className="lp-achievement-card">
                    <div className="lp-achievement-mark" aria-hidden="true"><Feather size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">First Creation</p>
                      <p className="lp-achievement-desc">Publish your first creation. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state is-unlocked">Unlocked</span>
                  </div>
                  <div className="lp-achievement-card">
                    <div className="lp-achievement-mark" aria-hidden="true"><Gamepad2 size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">First Run</p>
                      <p className="lp-achievement-desc">Complete a game session and record a score. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state is-unlocked">Unlocked</span>
                  </div>
                  <div className="lp-achievement-card">
                    <div className="lp-achievement-mark" aria-hidden="true"><Users size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">Guild Voice</p>
                      <p className="lp-achievement-desc">Contribute to a guild discussion. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state">Locked</span>
                  </div>
                  <div className="lp-achievement-card">
                    <div className="lp-achievement-mark is-locked" aria-hidden="true"><Award size={18} /></div>
                    <div>
                      <p className="lp-achievement-name">Sustained Contributor</p>
                      <p className="lp-achievement-desc">Reach a higher reputation tier through steady contribution. (Sample achievement)</p>
                    </div>
                    <span className="lp-achievement-state">Locked</span>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 4A. DISCOVER & PARTICIPATE — Creations (Full-width image band)     */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-paper lp-section--discover" id="creations" aria-labelledby="creations-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="creations-title"
                title="Make work that can be found again."
                lead="Posts, art, writing, and projects are meant to live as lasting records of what you made, not disposable feed moments."
              />
              <div className="lp-discover-lens" role="group" aria-label="Filter discovery showcase">
                <button
                  type="button"
                  className={`lp-discover-tab ${discoverLens === "all" ? "is-active" : ""}`}
                  aria-pressed={discoverLens === "all"}
                  onClick={() => setDiscoverLens("all")}
                >
                  All pillars
                </button>
                <button
                  type="button"
                  className={`lp-discover-tab ${discoverLens === "creations" ? "is-active" : ""}`}
                  aria-pressed={discoverLens === "creations"}
                  onClick={() => setDiscoverLens("creations")}
                >
                  Creations
                </button>
                <button
                  type="button"
                  className={`lp-discover-tab ${discoverLens === "play" ? "is-active" : ""}`}
                  aria-pressed={discoverLens === "play"}
                  onClick={() => {
                    setDiscoverLens("play");
                    scrollTo("games");
                  }}
                >
                  Play &amp; Standing
                </button>
              </div>
            </Reveal>

            {discoverLens !== "play" && (
              <>
                <Reveal>
                  <figure className="lp-media-band">
                <img
                  src={creationsStudio}
                  alt="Four miniature sculptural worlds displayed side-by-side on a travertine plinth: folded ivory paper architecture, burgundy monoliths, amber glass and wood kinetic forms, and layered stone topography."
                  width={1344}
                  height={756}
                  decoding="async"
                  className="lp-media-band-img"
                  loading="lazy"
                />
              </figure>
            </Reveal>

            <Reveal>
              <div className="lp-split">
                <div>
                  <p className="lp-body">
                    When someone contributes something real, the platform should treat it like a creation with context — not just another card passing through a stream.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Feather size={18} className="lp-icon" aria-hidden="true" /><span>Publish creative work and ideas in a space built for identity and ownership.</span></li>
                    <li><BookOpen size={18} className="lp-icon" aria-hidden="true" /><span>Give creations a place to live beyond a single algorithmic moment.</span></li>
                    <li><Sparkles size={18} className="lp-icon" aria-hidden="true" /><span>Connect contribution to reputation, guilds, and community response.</span></li>
                  </ul>
                  <div style={{ marginTop: "24px" }}>
                    <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                      Sign in to create
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <article className="lp-artifact" aria-label="Sample creation preview">
                  <div className="lp-artifact-head">
                    <div>
                      <p className="lp-meta">Sample creation</p>
                      <h3 className="lp-artifact-title">Notes on leaving a useful record</h3>
                    </div>
                    <span className="lp-tag">Demo</span>
                  </div>
                  <p className="lp-artifact-body">
                    “A community is not built by noise. It is built by people who leave useful things behind: a story, a tool, a game score, a thoughtful answer, a challenge others can join.”
                  </p>
                  <div className="lp-artifact-meta">
                    <span><Feather size={14} aria-hidden="true" /> Writing</span>
                    <span>Sample creator</span>
                    <span>Demo content</span>
                  </div>
                </article>
              </div>
            </Reveal>
              </>
            )}
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 4B. DISCOVER & PARTICIPATE — Games & Leaderboard                   */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-aubergine lp-section--discover" id="games" aria-labelledby="games-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="games-title"
                title="Play with stakes. Earn the record."
                lead="Short sessions that feed into personal progress and friendly competition — without turning the platform into an ad machine."
              />
            </Reveal>

            <Reveal>
              <div className="lp-split">
                <div className="lp-media-frame">
                  <img
                    src={gamesGeometry}
                    alt="Multi-level stepped slate puzzle labyrinths connected by stone bridges with interlocking muted ochre wood and deep burgundy geometric blocks over deep plum mist."
                    width={1344}
                    height={756}
                    decoding="async"
                    className="lp-media-frame-img"
                    loading="lazy"
                  />
                </div>

                <div>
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
                  <div style={{ marginTop: "24px" }}>
                    <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                      Sign in to play
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Sample Leaderboard — stacked cards on mobile, zero horizontal scroll */}
            <div className="lp-subband" id="leaderboard">
              <Reveal>
                <div className="lp-split lp-split--reverse">
                  <div className="lp-board-wrap">
                    <table className="lp-board">
                      <caption>Sample leaderboard — illustrative data, not live standings</caption>
                      <thead>
                        <tr>
                          <th scope="col">Rank</th>
                          <th scope="col">Member</th>
                          <th scope="col">Tier</th>
                          <th scope="col" style={{ textAlign: "right" }}>XP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {LEADERBOARD_ROWS.map((row) => (
                          <tr key={row.rank}>
                            <td className="lp-rank">{row.rank}</td>
                            <td className="lp-member">{row.member}</td>
                            <td className="lp-tier">{row.tier}</td>
                            <td className="lp-xp">{row.xp}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h3 className="lp-title lp-title-md" id="leaderboard-title">Standing should be earned.</h3>
                    <p className="lp-body" style={{ marginTop: "12px" }}>
                      A ranking only means something when rules are clear and the work behind it is real. Rankings stay legible on desktop and mobile alike.
                    </p>
                    <ul className="lp-feature-list">
                      <li><Trophy size={18} className="lp-icon" aria-hidden="true" /><span>Readable at a glance on phones with stacked rows.</span></li>
                      <li><Swords size={18} className="lp-icon" aria-hidden="true" /><span>Competition lives alongside creation and community help.</span></li>
                      <li><ScrollText size={18} className="lp-icon" aria-hidden="true" /><span>Illustrative data is clearly labeled.</span></li>
                    </ul>
                    <div style={{ marginTop: "24px" }}>
                      <button type="button" className="lp-btn-secondary" onClick={goLogin}>
                        Sign in to view leaderboards
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 5. GUILDS & COMMUNITY                                              */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-paper lp-section--guilds" id="guilds" aria-labelledby="guilds-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="guilds-title"
                label="Guild atlas preview"
                title="Find your circle."
                lead="Guilds give members smaller communities shaped around shared interests. Explore the sample atlas below; joining requires sign-in."
              />
            </Reveal>

            <Reveal>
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
                  className="lp-guild-detail lp-swap"
                  key={activeGuild.index}
                  role="tabpanel"
                  id={`guild-panel-${activeGuild.index}`}
                  aria-labelledby={`guild-tab-${activeGuild.index}`}
                >
                  <p className="lp-meta">Guild preview</p>
                  <h3 className="lp-title lp-title-md">{activeGuild.name}</h3>
                  <p className="lp-body" style={{ marginTop: "8px" }}>{activeGuild.focus}</p>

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

            <div className="lp-subband" id="community">
              <Reveal>
                <SectionHead
                  id="community-title"
                  title="Built for people who make things."
                  lead="No fake testimonials and no invented activity — just the values the platform is designed around."
                  stacked
                />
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
                    <Award size={22} className="lp-value-icon" aria-hidden="true" />
                    <h3 className="lp-value-title">Earn visible reputation</h3>
                    <p className="lp-value-desc">Let actions add up to a record that reflects participation over time.</p>
                  </div>
                </div>
                {stats.state === "ready" && (
                  <p className="lp-note" aria-live="polite">
                    Live community count:{" "}
                    {stats.members !== null ? (
                      <>
                        <span>{formatCount(stats.members)}</span> registered members
                      </>
                    ) : null}
                    {stats.members !== null && stats.games !== null ? " · " : ""}
                    {stats.games !== null ? (
                      <>
                        <span>{formatCount(stats.games)}</span> <span>Leaderboard entries</span>
                      </>
                    ) : null}
                    .
                  </p>
                )}
                {stats.state === "error" && (
                  <p className="lp-note" role="status">
                    Live community ledger: <span>Unavailable</span>{" "}
                    <button
                      type="button"
                      onClick={() => void loadLiveStats()}
                      className="underline underline-offset-4 cursor-pointer ml-1"
                    >
                      Retry
                    </button>
                  </p>
                )}
              </Reveal>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 6. CASSIE (Existing AI Guide)                                      */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-stone lp-section--cassie" id="cassie" aria-labelledby="cassie-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="cassie-title"
                label="Demo conversation"
                title="A guide, not a gimmick."
                lead="Cassie is the AI companion inside House of Ravana. She helps members find their way and understand features without replacing user control."
              />
            </Reveal>

            <Reveal>
              <div className="lp-split">
                <div>
                  <p className="lp-body">
                    A useful assistant should make the product easier to understand, not louder. Cassie explains where to start and stays within clear boundaries.
                  </p>
                  <ul className="lp-feature-list">
                    <li><Compass size={18} className="lp-icon" aria-hidden="true" /><span>Help new members understand where to start.</span></li>
                    <li><MessageCircle size={18} className="lp-icon" aria-hidden="true" /><span>Answer product questions in plain language.</span></li>
                    <li><Shield size={18} className="lp-icon" aria-hidden="true" /><span>Stay within product boundaries. Cassie does not replace account or privacy controls.</span></li>
                  </ul>
                  <div className="lp-cassie-prompts" role="group" aria-label="Sample Cassie questions">
                    {CASSIE_DEMOS.map((demo) => (
                      <button
                        key={demo.id}
                        type="button"
                        className={`lp-cassie-prompt-btn ${activeCassieDemo === demo.id ? "is-active" : ""}`}
                        aria-pressed={activeCassieDemo === demo.id}
                        onClick={() => setActiveCassieDemo(demo.id)}
                      >
                        {demo.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const selectedDemo = CASSIE_DEMOS.find((d) => d.id === activeCassieDemo) ?? CASSIE_DEMOS[0];
                  return (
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
                      <div className="lp-chat-body" aria-live="polite">
                        <div className="lp-chat-msg is-user">
                          <span className="lp-chat-msg-label">Member</span>
                          {selectedDemo.user}
                        </div>
                        <div className="lp-chat-msg is-cassie">
                          <span className="lp-chat-msg-label">Cassie (example response)</span>
                          {selectedDemo.cassie}
                        </div>
                      </div>
                      <div className="lp-chat-foot">
                        Demo only. This is not a live AI response and does not represent a real user conversation.
                      </div>
                    </div>
                  );
                })()}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 7. PRIVACY & TRUST (High-contrast Deep Burgundy band)              */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-burgundy" id="privacy" aria-labelledby="privacy-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="privacy-title"
                title="Trust needs clear terms."
                lead="House of Ravana is built around privacy as a core product value. Review the public policies for exact details and manage settings inside your account."
              />
            </Reveal>

            <Reveal>
              <div className="lp-split">
                <ul className="lp-trust-list">
                  <li>
                    <LockKeyhole size={18} className="lp-icon" aria-hidden="true" />
                    <span>
                      <span className="lp-trust-title">No ad-driven feed</span>
                      <span className="lp-trust-desc">The platform is built around contribution and reputation, not advertising inventory.</span>
                    </span>
                  </li>
                  <li>
                    <Shield size={18} className="lp-icon" aria-hidden="true" />
                    <span>
                      <span className="lp-trust-title">Account controls belong to you</span>
                      <span className="lp-trust-desc">Product settings and account actions are managed inside the app, not from this landing page.</span>
                    </span>
                  </li>
                  <li>
                    <BookOpen size={18} className="lp-icon" aria-hidden="true" />
                    <span>
                      <span className="lp-trust-title">Policies are public</span>
                      <span className="lp-trust-desc">Read the Privacy Policy and Terms to see exactly how the platform operates.</span>
                    </span>
                  </li>
                  <li>
                    <Eye size={18} className="lp-icon" aria-hidden="true" />
                    <span>
                      <span className="lp-trust-title">Straightforward claims</span>
                      <span className="lp-trust-desc">No invented trust badges, fake reviews, or unverified security promises.</span>
                    </span>
                  </li>
                </ul>

                <div className="lp-artifact">
                  <p className="lp-meta">Public documentation</p>
                  <h3 className="lp-artifact-title">Read the real terms</h3>
                  <p className="lp-artifact-body" style={{ marginTop: "12px" }}>
                    The right place to verify privacy, moderation, and product practices is the policy pages themselves.
                  </p>
                  <div className="lp-policy-links">
                    <Link className="lp-link" to="/privacy-policy">
                      Read Privacy Policy <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link className="lp-link" to="/terms">
                      Read Terms <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link className="lp-link" to="/about">
                      About House of Ravana <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* 8. JOIN / FINAL CTA                                                */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-final-cta" id="enter" aria-labelledby="final-cta-title">
          <div className="lp-container">
            <Reveal>
              <div className="lp-final-cta-inner">
                <div>
                  <h2 className="lp-title lp-title-lg" id="final-cta-title">
                    Start building your record.
                  </h2>
                  <p className="lp-lead">
                    Create, play, join a guild, and let your participation count for something you can point to.
                  </p>
                </div>
                <div className="lp-final-cta-actions">
                  <button type="button" className="lp-btn-primary" onClick={goSignup}>
                    Create free account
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
        {/* 9. FAQ                                                             */}
        {/* ------------------------------------------------------------------ */}
        <section className="lp-section lp-theme-aubergine lp-section--faq" id="faq" aria-labelledby="faq-title">
          <div className="lp-container">
            <Reveal>
              <SectionHead
                id="faq-title"
                title="Questions, answered plainly."
                lead="The essentials, without marketing fog."
                stacked
              />
              {(() => {
                const qNorm = faqQuery.trim().toLowerCase();
                const filteredFaq = qNorm
                  ? FAQ_ITEMS.filter(
                      (item) =>
                        item.q.toLowerCase().includes(qNorm) ||
                        item.a.toLowerCase().includes(qNorm)
                    )
                  : FAQ_ITEMS;

                return (
                  <>
                    <div className="lp-faq-toolbar">
                      <div className="lp-faq-search-wrap">
                        <Search size={16} className="lp-faq-search-icon" aria-hidden="true" />
                        <input
                          type="search"
                          className="lp-faq-search"
                          value={faqQuery}
                          onChange={(e) => setFaqQuery(e.target.value)}
                          placeholder="Search questions..."
                          aria-label="Search frequently asked questions"
                        />
                      </div>
                      <p className="lp-faq-count" aria-live="polite">
                        Showing {filteredFaq.length} of {FAQ_ITEMS.length}
                      </p>
                    </div>
                    <div className="lp-faq-list">
                      {filteredFaq.length > 0 ? (
                        filteredFaq.map((item) => (
                          <FaqItem key={item.q} q={item.q} a={item.a} />
                        ))
                      ) : (
                        <p className="lp-body">No matching questions found. Try another keyword.</p>
                      )}
                    </div>
                  </>
                );
              })()}
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="lp-footer" aria-label="Footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <div className="mb-3">
                <BrandLogo variant="primary" surface="dark" className="w-[210px] sm:w-[230px]" />
              </div>
              <p className="lp-footer-tagline">
                A privacy-first social platform for creations, games, guilds, and visible reputation.
              </p>
            </div>

            <div>
              <p className="lp-footer-col-title">Platform</p>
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
