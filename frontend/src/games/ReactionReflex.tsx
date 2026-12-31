// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Volume2, VolumeX, Zap } from "lucide-react";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

type Phase = "idle" | "waiting" | "ready" | "result" | "finished";
const TOTAL_ROUNDS = 5;

export default function ReactionReflex({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;

  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [message, setMessage] = useState("Tap Start to begin 5 precision millisecond rounds.");
  const startStampRef = useRef<number>(0);
  const sessionStartRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const clearWaitTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearWaitTimer(), []);

  const scheduleNextRound = useCallback(() => {
    clearWaitTimer();
    setPhase("waiting");
    setMessage("Hold steady... strike the moment the ring turns gold!");
    const delay = 850 + Math.floor(Math.random() * 1950);
    timerRef.current = window.setTimeout(() => {
      startStampRef.current = performance.now();
      setPhase("ready");
      setMessage("STRIKE NOW!");
      playRef.current("powerup");
    }, delay);
  }, []);

  const startGame = useCallback(async () => {
    await onStartSession?.();
    sessionStartRef.current = Date.now();
    setRound(1);
    setTimes([]);
    playRef.current("click");
    scheduleNextRound();
  }, [onStartSession, scheduleNextRound]);

  const finishAll = useCallback(
    (finalTimes: number[]) => {
      const avg = Math.round(finalTimes.reduce((a, b) => a + b, 0) / Math.max(1, finalTimes.length));
      const fastStreak = finalTimes.filter((t) => t <= 260).length;
      const score = Math.max(100, 1250 - avg + fastStreak * 30);
      const elapsed = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
      setPhase("finished");
      setMessage(`Average ${avg} ms (${fastStreak} fast strikes) — Score ${score}`);
      playRef.current("combo");
      onGameOver?.(score, elapsed);
      void onScoreSubmit?.({ score, durationSeconds: elapsed, metadata: { avg_ms: avg, rounds: finalTimes } });
      onScoreUpdate?.(score);
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

  const handlePadTap = useCallback(() => {
    if (phase === "idle" || phase === "finished" || phase === "result") return;
    if (phase === "waiting") {
      clearWaitTimer();
      setPhase("result");
      setMessage("False start! +600ms penalty.");
      playRef.current("gameover");
      const updated = [...times, 600];
      setTimes(updated);
      if (round >= TOTAL_ROUNDS) finishAll(updated);
      return;
    }
    if (phase === "ready") {
      const ms = Math.max(80, Math.round(performance.now() - startStampRef.current));
      const updated = [...times, ms];
      setTimes(updated);
      setPhase("result");
      setMessage(ms <= 260 ? `Lightning strike! ${ms} ms (+30 bonus)` : `Round ${round}: ${ms} ms`);
      playRef.current(ms <= 260 ? "combo" : "score");
      if (round >= TOTAL_ROUNDS) finishAll(updated);
    }
  }, [phase, times, round, finishAll]);

  const nextRound = useCallback(() => {
    setRound((r) => r + 1);
    scheduleNextRound();
  }, [scheduleNextRound]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        if (phase === "waiting" || phase === "ready") {
          e.preventDefault();
          handlePadTap();
        } else if (phase === "result" && round < TOTAL_ROUNDS) {
          e.preventDefault();
          nextRound();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, round, handlePadTap, nextRound]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground font-medium">
          Round {Math.min(round, TOTAL_ROUNDS)}/{TOTAL_ROUNDS}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="min-h-11 px-3 rounded-xl border border-border text-xs inline-flex items-center gap-1"
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button
            type="button"
            onClick={() => void startGame()}
            className="min-h-11 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> {phase === "idle" ? "Start Reflex" : "Restart"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handlePadTap}
        className={`relative w-full min-h-[210px] rounded-2xl border-2 flex flex-col items-center justify-center gap-3 p-6 transition-all cursor-pointer overflow-hidden ${
          phase === "ready"
            ? "bg-cosmic-gold text-[#1A121C] border-cosmic-gold scale-[1.01] shadow-[0_0_40px_rgba(198,161,91,0.45)]"
            : phase === "waiting"
              ? "bg-rose-950/50 border-rose-500/40 text-foreground"
              : "bg-card border-border text-foreground"
        }`}
      >
        <div
          className={`w-16 h-16 rounded-full border-2 flex items-center justify-center transition-transform ${
            phase === "ready"
              ? "border-[#1A121C] scale-110"
              : phase === "waiting"
                ? "border-rose-400/60 animate-ping"
                : "border-border"
          }`}
        >
          <Zap size={28} />
        </div>
        <span className="font-orbitron font-bold text-base sm:text-lg text-center">{message}</span>
        {phase === "waiting" && <span className="text-[11px] opacity-75">Tap or press Space on Gold</span>}
      </button>

      {phase === "result" && round < TOTAL_ROUNDS && (
        <button
          type="button"
          onClick={nextRound}
          className="w-full min-h-12 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
        >
          Next Round ({round + 1}/{TOTAL_ROUNDS})
        </button>
      )}

      {times.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Strike Latency</p>
          <div className="flex flex-wrap gap-2">
            {times.map((t, i) => (
              <span
                key={i}
                className={`px-2.5 py-1 rounded-full text-xs border ${
                  t <= 260
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : t >= 600
                      ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                      : "bg-muted border-border text-foreground"
                }`}
              >
                R{i + 1}: {t} ms
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
