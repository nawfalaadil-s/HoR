// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Zap } from "lucide-react";
import type { GameProps } from "./types";

type Phase = "idle" | "waiting" | "ready" | "result" | "finished";
const TOTAL_ROUNDS = 5;

export default function ReactionReflex({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [message, setMessage] = useState("Tap Start to begin 5 reflex rounds.");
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
    setMessage("Wait for gold signal...");
    const delay = 900 + Math.floor(Math.random() * 1900);
    timerRef.current = window.setTimeout(() => {
      startStampRef.current = performance.now();
      setPhase("ready");
      setMessage("STRIKE NOW!");
    }, delay);
  }, []);

  const startGame = useCallback(async () => {
    await onStartSession?.();
    sessionStartRef.current = Date.now();
    setRound(1);
    setTimes([]);
    scheduleNextRound();
  }, [onStartSession, scheduleNextRound]);

  const handlePadTap = () => {
    if (phase === "idle" || phase === "finished") return;
    if (phase === "waiting") {
      clearWaitTimer();
      setPhase("result");
      setMessage("Too early! +600ms penalty.");
      const updated = [...times, 600];
      setTimes(updated);
      if (round >= TOTAL_ROUNDS) {
        finishAll(updated);
      }
      return;
    }
    if (phase === "ready") {
      const ms = Math.max(80, Math.round(performance.now() - startStampRef.current));
      const updated = [...times, ms];
      setTimes(updated);
      setPhase("result");
      setMessage(`Round ${round}: ${ms} ms`);
      if (round >= TOTAL_ROUNDS) {
        finishAll(updated);
      }
    }
  };

  const finishAll = (finalTimes: number[]) => {
    const avg = Math.round(finalTimes.reduce((a, b) => a + b, 0) / Math.max(1, finalTimes.length));
    const score = Math.max(100, 1200 - avg);
    const elapsed = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
    setPhase("finished");
    setMessage(`Average ${avg} ms — Score ${score}`);
    onGameOver?.(score, elapsed);
    void onScoreSubmit?.({ score, durationSeconds: elapsed, metadata: { avg_ms: avg, rounds: finalTimes } });
    onScoreUpdate?.(score);
  };

  const nextRound = () => {
    setRound((r) => r + 1);
    scheduleNextRound();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          Round {Math.min(round, TOTAL_ROUNDS)}/{TOTAL_ROUNDS}
        </span>
        <button
          type="button"
          onClick={() => void startGame()}
          className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw size={14} /> {phase === "idle" ? "Start Reflex" : "Restart"}
        </button>
      </div>

      <button
        type="button"
        onClick={handlePadTap}
        className={`w-full min-h-[210px] rounded-2xl border-2 transition-colors flex flex-col items-center justify-center gap-2 p-6 ${
          phase === "ready"
            ? "bg-cosmic-gold text-[#140c18] border-cosmic-gold"
            : phase === "waiting"
              ? "bg-destructive/20 border-destructive/50 text-foreground"
              : "bg-card border-border text-foreground"
        }`}
      >
        <Zap size={28} />
        <p className="font-orbitron text-lg font-bold">{message}</p>
        {phase === "result" && round < TOTAL_ROUNDS && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              nextRound();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                nextRound();
              }
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
          >
            Next Round
          </span>
        )}
      </button>

      {times.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center text-xs text-muted-foreground">
          {times.map((t, i) => (
            <span key={i} className="px-2.5 py-1 rounded-md bg-muted">
              R{i + 1}: {t} ms
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
