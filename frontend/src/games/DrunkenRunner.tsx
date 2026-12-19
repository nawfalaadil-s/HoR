// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, ArrowRight, RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";

export function runnerBalanceStep(balance: number, direction: "left" | "right" | null, wobble: number): number {
  return balance + (direction === "left" ? -18 : direction === "right" ? 18 : 0) + wobble;
}

export default function DrunkenRunner({ onScoreUpdate }: { onScoreUpdate: (points: number) => void }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [distance, setDistance] = useState(0);
  const [balance, setBalance] = useState(0);
  const [falls, setFalls] = useState(0);
  const [muted, setMuted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const directionRef = useRef<"left" | "right" | null>(null);
  const sessionId = useRef(createGameSessionId());
  const timer = useRef<number | null>(null);
  const [best, setBest] = useState(() => Number(localStorage.getItem("runner_best") ?? "0") || 0);

  const finish = useCallback((finalDistance: number, finalFalls: number) => {
    const score = Math.max(10, Math.round(finalDistance * 2 - finalFalls * 20));
    setPhase("over");
    setAnnouncement(`Run finished. ${score} points.`);
    setBest(prev => {
      const next = Math.max(prev, score);
      try { localStorage.setItem("runner_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    if (user?.id) {
      setSaving(true);
      submitGameXp(user.id, "runner", score, sessionId.current).then(result => {
        setXpResult(result);
        if (result.awardedXp > 0) onScoreUpdate(result.awardedXp);
        setSaving(false);
        setAnnouncement(result.message);
      });
    }
  }, [onScoreUpdate, user?.id]);

  const start = useCallback(() => {
    if (timer.current) window.clearInterval(timer.current);
    sessionId.current = createGameSessionId();
    directionRef.current = null;
    setDistance(0);
    setBalance(0);
    setFalls(0);
    setXpResult(null);
    setPhase("playing");
    setAnnouncement("Run started.");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    timer.current = window.setInterval(() => {
      setDistance(prevDistance => {
        const wobble = Math.floor(Math.random() * 31) - 15;
        setBalance(prevBalance => {
          const next = runnerBalanceStep(prevBalance, directionRef.current, wobble);
          if (Math.abs(next) > 105) {
            setAnnouncement("Wobbly tumble!");
            setFalls(prevFalls => {
              const nextFalls = prevFalls + 1;
              if (nextFalls >= 3) {
                window.setTimeout(() => finish(prevDistance, 3), 0);
              }
              return nextFalls;
            });
            return 0;
          }
          return next;
        });
        const nextDistance = prevDistance + 1;
        if (nextDistance >= 50) window.setTimeout(() => finish(nextDistance, falls), 0);
        return Math.min(nextDistance, 50);
      });
    }, 180);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [phase, falls, finish]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") directionRef.current = "left";
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") directionRef.current = "right";
    };
    const keyUp = () => { directionRef.current = null; };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, []);

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold">Drunken Runner</div>
        <button type="button" onClick={() => setMuted(v => !v)} aria-label={muted ? "Unmute" : "Mute"} className="min-h-11 min-w-11 rounded-lg border border-border flex items-center justify-center">
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
      {phase === "idle" && (
        <div className="text-center">
          <p className="mb-4 text-sm text-muted-foreground">Hold left or right to counter the wobble and reach the finish.</p>
          <button type="button" onClick={start} className="min-h-11 rounded-xl bg-primary px-6 font-bold text-black">Start run</button>
        </div>
      )}
      {phase === "playing" && (
        <>
          <div className="mb-3 grid grid-cols-3 text-center text-xs"><span>{distance}/50 m</span><span>Balance {balance}</span><span>Falls {falls}</span></div>
          <div className="relative h-44 overflow-hidden rounded-xl border border-border bg-muted/20">
            <div className="absolute bottom-4 left-0 right-0 h-px bg-border" />
            <div className="absolute bottom-6 left-1/2 origin-bottom transition-transform" style={{ transform: `translateX(-50%) rotate(${balance / 4}deg)` }}>
              <div className="h-16 w-10 rounded-t-full bg-cosmic-terracotta text-center text-2xl">👣</div>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-4">
            <button type="button" aria-label="Lean left" onPointerDown={() => directionRef.current = "left"} onPointerUp={() => directionRef.current = null} onPointerLeave={() => directionRef.current = null} className="min-h-11 min-w-20 rounded-xl bg-muted"><ArrowLeft size={20} className="mx-auto" /></button>
            <button type="button" aria-label="Lean right" onPointerDown={() => directionRef.current = "right"} onPointerUp={() => directionRef.current = null} onPointerLeave={() => directionRef.current = null} className="min-h-11 min-w-20 rounded-xl bg-muted"><ArrowRight size={20} className="mx-auto" /></button>
          </div>
        </>
      )}
      {phase === "over" && (
        <div className="text-center">
          <Trophy size={40} className="mx-auto mb-2 text-yellow-400" />
          <p className="text-2xl font-bold">{Math.max(10, distance * 2 - falls * 20)} pts</p>
          <p className="text-xs text-muted-foreground">Personal best: {best}</p>
          {saving && <p className="mt-2 text-xs">Saving XP...</p>}
          {xpResult && <p className="mt-2 text-xs text-muted-foreground">{xpResult.message}</p>}
          {xpResult && xpResult.status !== "awarded" && xpResult.status !== "already_awarded" && (
            <button type="button" onClick={() => submitGameXp(user?.id ?? "", "runner", Math.max(10, distance * 2 - falls * 20), sessionId.current).then(setXpResult)} className="mt-2 min-h-11 rounded-lg border border-primary/30 px-3 text-xs">Retry XP award</button>
          )}
          <button type="button" onClick={start} className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-bold text-black"><RefreshCw size={14} className="mr-2 inline" />Replay</button>
        </div>
      )}
    </div>
  );
}
