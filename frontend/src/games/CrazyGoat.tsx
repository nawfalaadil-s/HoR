// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";

export function calculateGoatScore(score: number, combo: number, obstacleHit: boolean): number {
  return score + (obstacleHit ? 15 + combo * 5 : 0);
}

export default function CrazyGoat({ onScoreUpdate }: { onScoreUpdate: (points: number) => void }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [obstacle, setObstacle] = useState(82);
  const [muted, setMuted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const timer = useRef<number | null>(null);
  const sessionId = useRef(createGameSessionId());
  const [best, setBest] = useState(() => Number(localStorage.getItem("goat_best") ?? "0") || 0);

  const finish = useCallback((finalScore: number) => {
    setPhase("over");
    setAnnouncement(`Goat chaos complete. ${finalScore} points.`);
    setBest(prev => {
      const next = Math.max(prev, finalScore);
      try { localStorage.setItem("goat_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    if (user?.id) {
      setSaving(true);
      submitGameXp(user.id, "goat", finalScore, sessionId.current).then(result => {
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
    setTimeLeft(30);
    setScore(0);
    setCombo(0);
    setObstacle(82);
    setJumping(false);
    setXpResult(null);
    setPhase("playing");
    setAnnouncement("Crazy Goat started.");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    timer.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          window.setTimeout(() => finish(score), 0);
          return 0;
        }
        return prev - 1;
      });
      setObstacle(prev => prev <= -8 ? 82 : prev - 7);
    }, 1000);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [phase, finish, score]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === " " || event.key === "ArrowUp") {
        event.preventDefault();
        headbutt();
      }
      if (event.key === "ArrowDown") setJumping(true);
    };
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [obstacle, combo, score]);

  const headbutt = useCallback(() => {
    if (phase !== "playing") return;
    setJumping(true);
    window.setTimeout(() => setJumping(false), 300);
    const hit = obstacle > 38 && obstacle < 58;
    if (hit) {
      setScore(prev => calculateGoatScore(prev, combo, true));
      setCombo(prev => prev + 1);
      setObstacle(82);
      setAnnouncement(`Creative destruction! Combo ${combo + 1}.`);
    } else {
      setCombo(0);
      setAnnouncement("Missed the obstacle.");
    }
  }, [phase, obstacle, combo]);

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold">Crazy Goat</div>
        <button type="button" onClick={() => setMuted(v => !v)} aria-label={muted ? "Unmute" : "Mute"} className="min-h-11 min-w-11 rounded-lg border border-border flex items-center justify-center">
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
      {phase === "idle" && (
        <div className="text-center">
          <p className="mb-4 text-sm text-muted-foreground">Jump and headbutt the props. Chain hits for a combo bonus.</p>
          <button type="button" onClick={start} className="min-h-11 rounded-xl bg-primary px-6 font-bold text-black">Start chaos</button>
        </div>
      )}
      {phase === "playing" && (
        <>
          <div className="mb-3 grid grid-cols-3 text-center text-xs"><span>{timeLeft}s</span><span>{score} pts</span><span>Combo x{combo}</span></div>
          <div className="relative h-44 overflow-hidden rounded-xl border border-border bg-muted/20">
            <div className="absolute bottom-5 left-16 text-5xl transition-transform" style={{ transform: jumping ? "translateY(-48px) rotate(-8deg)" : "translateY(0)" }}>🐐</div>
            <div className="absolute bottom-5 text-3xl transition-all" style={{ left: `${obstacle}%` }}>📦</div>
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" aria-label="Jump" onClick={() => setJumping(v => !v)} className="min-h-11 min-w-24 rounded-xl bg-muted">Jump</button>
            <button type="button" aria-label="Headbutt" onClick={headbutt} className="min-h-11 min-w-24 rounded-xl bg-primary font-bold text-black">Headbutt</button>
          </div>
        </>
      )}
      {phase === "over" && (
        <div className="text-center">
          <Trophy size={40} className="mx-auto mb-2 text-yellow-400" />
          <p className="text-2xl font-bold">{score} pts</p>
          <p className="text-xs text-muted-foreground">Personal best: {best}</p>
          {saving && <p className="mt-2 text-xs">Saving XP...</p>}
          {xpResult && <p className="mt-2 text-xs text-muted-foreground">{xpResult.message}</p>}
          {xpResult && xpResult.status !== "awarded" && xpResult.status !== "already_awarded" && (
            <button type="button" onClick={() => submitGameXp(user?.id ?? "", "goat", score, sessionId.current).then(setXpResult)} className="mt-2 min-h-11 rounded-lg border border-primary/30 px-3 text-xs">Retry XP award</button>
          )}
          <button type="button" onClick={start} className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-bold text-black"><RefreshCw size={14} className="mr-2 inline" />Replay</button>
        </div>
      )}
    </div>
  );
}
