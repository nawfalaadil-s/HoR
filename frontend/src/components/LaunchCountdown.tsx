// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarPlus,
  Compass,
  Gamepad2,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import heroSanctuary from "@/assets/landing/hero-sanctuary.webp";
import { BrandLogo } from "@/components/BrandLogo";
import { playGameSfx } from "@/games/audioSfx";
import {
  downloadLaunchCalendarIcs,
  getCountdownBreakdown,
  getLaunchTargetMs,
  LAUNCH_TIMEZONE_LABEL,
  padTwoDigits,
} from "@/config/launchGate";

interface LaunchCountdownProps {
  targetMs?: number;
  onUnlocked?: () => void;
}

const REALM_PILLARS = [
  {
    icon: Compass,
    title: "Living Kingdom & Guilds",
    detail: "8 realm districts, seasonal chronicles, quests & reputation ledgers.",
  },
  {
    icon: Sparkles,
    title: "Cassie AI Sanctuary",
    detail: "Consent-first reflection with clear boundaries and memory controls.",
  },
  {
    icon: Gamepad2,
    title: "Arcade Hub · 8 Games",
    detail: "Server-verified high scores, live leaderboards & guild rankings.",
  },
  {
    icon: MessageCircle,
    title: "Stories, Feed & WebRTC",
    detail: "24h stories, direct messaging, plus encrypted peer audio/video calls.",
  },
] as const;

export default function LaunchCountdown({ targetMs: propTargetMs, onUnlocked }: LaunchCountdownProps) {
  const targetMs = propTargetMs ?? getLaunchTargetMs();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [unlocking, setUnlocking] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [calendarSaved, setCalendarSaved] = useState(false);

  const countdown = useMemo(() => getCountdownBreakdown(nowMs, targetMs), [nowMs, targetMs]);

  const currentIstFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(nowMs));
    } catch {
      return new Date(nowMs).toUTCString();
    }
  }, [nowMs]);

  const localLaunchFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(targetMs));
    } catch {
      return LAUNCH_TIMEZONE_LABEL;
    }
  }, [targetMs]);

  // Live 1-second launch clock + automatic opening celebration when clock hits 01.01.2027 00:00 IST
  useEffect(() => {
    if (countdown.isOpen) {
      setUnlocking(true);
      if (soundEnabled) playGameSfx("powerup", false);
      const openTimer = window.setTimeout(() => {
        onUnlocked?.();
      }, 950);
      return () => window.clearTimeout(openTimer);
    }

    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [countdown.isOpen, onUnlocked, soundEnabled]);

  // Subtle Canvas 2D starfield & rising antique-gold citadel embers (respects prefers-reduced-motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars = Array.from({ length: 68 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.2,
    }));

    const embers = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 14 + Math.random() * 24,
      vx: (Math.random() - 0.5) * 10,
      size: 1.4 + Math.random() * 2.4,
      alpha: 0.2 + Math.random() * 0.5,
    }));

    const drawFrame = (tSec: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.x % Math.max(1, width), s.y % Math.max(1, height), s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 240, 230, ${twinkle.toFixed(3)})`;
        ctx.fill();
      }

      for (const e of embers) {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(198, 161, 91, ${e.alpha.toFixed(3)})`;
        ctx.shadowColor = "rgba(198, 161, 91, 0.7)";
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    if (reduceMotion) {
      drawFrame(0);
      window.addEventListener("resize", resize);
      return () => window.removeEventListener("resize", resize);
    }

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      for (const e of embers) {
        e.y -= e.vy * dt;
        e.x += e.vx * dt;
        if (e.y < -12) {
          e.y = height + 12;
          e.x = Math.random() * width;
        }
        if (e.x < -12) e.x = width + 12;
        if (e.x > width + 12) e.x = -12;
      }

      drawFrame(now / 1000);
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const units = [
    { label: "Days", value: padTwoDigits(countdown.days) },
    { label: "Hours", value: padTwoDigits(countdown.hours) },
    { label: "Minutes", value: padTwoDigits(countdown.minutes) },
    { label: "Seconds", value: padTwoDigits(countdown.seconds) },
  ];

  // Astrolabe SVG ring circumference for 24h launch progress arc
  const ringRadius = 114;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - countdown.finalDayProgressPercent / 100);

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#1A0E1B] text-[#F5F0E6] flex flex-col justify-between"
      data-testid="launch-countdown-gate"
    >
      {/* Layered Living Realm backdrop gradients & artwork vignette */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url(${heroSanctuary})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 22%, rgba(100, 30, 54, 0.56) 0%, rgba(37, 23, 37, 0.92) 56%, #140A15 100%)",
          }}
        />
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #C6A15B 0%, transparent 68%)" }}
        />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />
      </div>

      {/* Top Sacred Header Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#C6A15B]/35 bg-[#251725]/80 backdrop-blur-md text-[11px] font-medium tracking-[0.16em] uppercase text-[#C6A15B]">
          <span className="w-2 h-2 rounded-full bg-[#C6A15B] animate-pulse" aria-hidden="true" />
          <span>Grand Opening · 01 · 01 · 2027 · 6:00 PM IST</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? "Mute launch chime" : "Enable launch chime"}
            className="min-h-11 px-3 rounded-xl border border-[#C6A15B]/30 bg-[#251725]/75 hover:border-[#C6A15B]/70 text-xs text-[#F5F0E6]/85 inline-flex items-center gap-1.5 transition-colors"
          >
            {soundEnabled ? <Volume2 size={14} className="text-[#C6A15B]" /> : <VolumeX size={14} />}
            <span className="hidden sm:inline">{soundEnabled ? "Chime On" : "Chime Muted"}</span>
          </button>
          <span className="min-h-11 px-3.5 rounded-xl border border-[#A97883]/35 bg-[#302832]/80 text-[11px] text-[#F5F0E6]/80 inline-flex items-center gap-1.5">
            <LockKeyhole size={13} className="text-[#C6A15B]" /> Gate Sealed Until Launch
          </span>
        </div>
      </header>

      {/* Main Centered Sanctuary Countdown Stage */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col items-center justify-center text-center">
        {/* Sacred Geometric Astrolabe Emblem */}
        <div className="relative w-60 h-60 sm:w-64 sm:h-64 flex items-center justify-center mb-5">
          <svg
            viewBox="0 0 260 260"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="horGoldArc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5F0E6" />
                <stop offset="50%" stopColor="#C6A15B" />
                <stop offset="100%" stopColor="#A97883" />
              </linearGradient>
            </defs>

            {/* Outer dashed constellation track */}
            <circle
              cx="130"
              cy="130"
              r="124"
              fill="none"
              stroke="rgba(198,161,91,0.22)"
              strokeWidth="1"
              strokeDasharray="3 7"
              className="origin-center animate-[spin_55s_linear_infinite]"
            />

            {/* Progress track */}
            <circle
              cx="130"
              cy="130"
              r={ringRadius}
              fill="none"
              stroke="rgba(198,161,91,0.14)"
              strokeWidth="3.5"
            />
            <circle
              cx="130"
              cy="130"
              r={ringRadius}
              fill="none"
              stroke="url(#horGoldArc)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 130 130)"
              style={{ transition: "stroke-dashoffset 0.7s ease" }}
            />

            {/* Inner diamond mandala ring */}
            <circle
              cx="130"
              cy="130"
              r="96"
              fill="none"
              stroke="rgba(169,120,131,0.28)"
              strokeWidth="1"
              strokeDasharray="10 6"
              className="origin-center animate-[spin_38s_linear_infinite_reverse]"
            />

            {/* 4 cardinal diamond glyphs */}
            {[0, 90, 180, 270].map((deg) => (
              <rect
                key={deg}
                x="127"
                y="3"
                width="6"
                height="6"
                transform={`rotate(${deg} 130 130) rotate(45 130 6)`}
                fill="#C6A15B"
              />
            ))}
          </svg>

          <div className="relative w-40 sm:w-44 p-2 rounded-full bg-[#1C0F1D]/85 border border-[#C6A15B]/30 shadow-[0_0_50px_rgba(198,161,91,0.22)]">
            <BrandLogo variant="primary" surface="dark" className="w-full" />
          </div>
        </div>

        <p className="text-xs sm:text-sm uppercase tracking-[0.26em] text-[#C6A15B] font-semibold mb-2">
          House of Ravana &amp; Cassie
        </p>

        <h1
          className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#F5F0E6] max-w-3xl leading-[1.08]"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          {unlocking ? "The Sanctuary Doors Are Opening" : "The Living Realm Opens at 6:00 PM IST"}
        </h1>

        <p
          className="mt-3 sm:mt-4 text-base sm:text-xl text-[#F5F0E6]/80 max-w-2xl leading-relaxed"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Privacy-first community, Living Kingdom guilds, Arcade Hub, live messaging &amp; calls, and opt-in Cassie AI.
          Every door unlocks simultaneously when the 01.01.2027 · 6:00 PM IST countdown reaches zero.
        </p>

        {/* Live 4-Unit Countdown Matrix */}
        <section
          aria-label="Launch countdown timer"
          className="mt-7 sm:mt-8 w-full max-w-2xl grid grid-cols-4 gap-2.5 sm:gap-4"
        >
          {units.map((u) => (
            <div
              key={u.label}
              className="relative overflow-hidden rounded-2xl border border-[#C6A15B]/35 bg-gradient-to-b from-[#302832]/90 via-[#251725]/95 to-[#1A0E1B] px-2 py-4 sm:py-6 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.7)]"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C6A15B]/80 to-transparent"
                aria-hidden="true"
              />
              <div
                className="font-mono tabular-nums text-3xl sm:text-5xl md:text-6xl font-bold text-[#F5F0E6] tracking-tight"
                data-testid={`countdown-${u.label.toLowerCase()}`}
              >
                {u.value}
              </div>
              <div className="mt-1.5 text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#C6A15B] font-semibold">
                {u.label}
              </div>
            </div>
          ))}
        </section>

        {/* Launch Timestamp Bar & Live IST Sync */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-[#F5F0E6]/75">
          <span className="px-3.5 py-2 rounded-full border border-[#C6A15B]/35 bg-[#251725]/85">
            Official Launch: <strong className="text-[#C6A15B]">{LAUNCH_TIMEZONE_LABEL}</strong>
          </span>
          <span className="px-3.5 py-2 rounded-full border border-white/10 bg-[#251725]/60 font-mono text-[11px]">
            Current IST: <strong className="text-[#F5F0E6]">{currentIstFormatted}</strong>
          </span>
          <span className="px-3.5 py-2 rounded-full border border-white/10 bg-[#251725]/60">
            Your Local Time: <strong>{localLaunchFormatted}</strong>
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              downloadLaunchCalendarIcs();
              setCalendarSaved(true);
            }}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C6A15B] to-[#D4AF6A] text-[#1A0E1B] font-semibold text-sm shadow-[0_8px_28px_rgba(198,161,91,0.35)] hover:brightness-105 transition-all inline-flex items-center gap-2"
          >
            <CalendarPlus size={16} />
            {calendarSaved ? "Calendar Invite Downloaded" : "Add Opening to Calendar (.ics)"}
          </button>

          <div className="min-h-11 px-4 py-2.5 rounded-xl border border-[#C6A15B]/30 bg-[#302832]/70 text-xs text-[#F5F0E6]/90 inline-flex items-center gap-2">
            <ShieldCheck size={15} className="text-emerald-400" />
            <span>Auto-opens at 06:00 PM IST</span>
          </div>
        </div>

        {/* 4 Realm Preview Pillars */}
        <section
          aria-label="Opening features preview"
          className="mt-9 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left"
        >
          {REALM_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[#C6A15B]/20 bg-[#251725]/75 backdrop-blur-md p-4 space-y-2 hover:border-[#C6A15B]/45 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-[#641E36]/60 border border-[#C6A15B]/30 flex items-center justify-center text-[#C6A15B]">
                  <Icon size={18} />
                </div>
                <h2 className="text-sm font-semibold text-[#F5F0E6]" style={{ fontFamily: "'Cinzel', serif" }}>
                  {pillar.title}
                </h2>
                <p className="text-xs text-[#F5F0E6]/70 leading-relaxed">{pillar.detail}</p>
              </div>
            );
          })}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 border-t border-[#C6A15B]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#F5F0E6]/60">
        <span>HOUSE OF RAVANA · Inaugural Release 01.01.2027</span>
        <a
          href="mailto:support@houseofravana.com"
          className="text-[#C6A15B] hover:underline"
        >
          support@houseofravana.com
        </a>
      </footer>
    </div>
  );
}
