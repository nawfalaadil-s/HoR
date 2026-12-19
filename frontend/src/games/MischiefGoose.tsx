// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";

export interface GoosePos { x: number; y: number }
export function moveGoose(pos: GoosePos, dx: number, dy: number, size = 5): GoosePos {
  return { x: Math.max(0, Math.min(size - 1, pos.x + dx)), y: Math.max(0, Math.min(size - 1, pos.y + dy)) };
}

export default function MischiefGoose({ onScoreUpdate }: { onScoreUpdate: (points: number) => void }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [level, setLevel] = useState(1);
  const [player, setPlayer] = useState<GoosePos>({ x: 0, y: 4 });
  const [object, setObject] = useState<GoosePos>({ x: 4, y: 0 });
  const [guard, setGuard] = useState<GoosePos>({ x: 4, y: 4 });
  const [carried, setCarried] = useState(false);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const timer = useRef<number | null>(null);
  const sessionId = useRef(createGameSessionId());
  const [best, setBest] = useState(() => Number(localStorage.getItem("goose_best") ?? "0") || 0);

  const finish = useCallback((finalScore: number) => {
    setPhase("over");
    setAnnouncement(`Mischief complete. ${finalScore} points.`);
    setBest(prev => {
      const next = Math.max(prev, finalScore);
      try { localStorage.setItem("goose_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    if (user?.id) {
      setSaving(true);
      submitGameXp(user.id, "goose", finalScore, sessionId.current).then(result => {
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
    setLevel(1); setPlayer({ x: 0, y: 4 }); setObject({ x: 4, y: 0 }); setGuard({ x: 4, y: 4 });
    setCarried(false); setLives(3); setScore(0); setXpResult(null); setPhase("playing"); setAnnouncement("Steal the golden sandwich.");
  }, []);

  const move = useCallback((dx: number, dy: number) => {
    if (phase !== "playing") return;
    setPlayer(prev => moveGoose(prev, dx, dy));
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    timer.current = window.setInterval(() => {
      setGuard(prev => ({
        x: Math.max(0, Math.min(4, prev.x + (player.x > prev.x ? 1 : player.x < prev.x ? -1 : 0))),
        y: Math.max(0, Math.min(4, prev.y + (player.y > prev.y ? 1 : player.y < prev.y ? -1 : 0))),
      }));
    }, Math.max(500, 1200 - level * 180));
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [phase, level, player.x, player.y]);

  useEffect(() => {
    if (!carried && player.x === object.x && player.y === object.y) {
      setCarried(true);
      setScore(prev => prev + 40);
      setAnnouncement("Object acquired! Reach the exit.");
    }
    if (carried && player.x === 0 && player.y === 4) {
      const nextScore = score + 100;
      setScore(nextScore);
      if (level < 3) {
        setLevel(prev => prev + 1);
        setPlayer({ x: 0, y: 4 });
        setObject({ x: level === 1 ? 3 : 4, y: level === 1 ? 2 : 0 });
        setGuard({ x: 4, y: 4 });
        setCarried(false);
        setAnnouncement(`Level ${level + 1}: the guards are alert.`);
      } else {
        finish(nextScore);
      }
    }
  }, [player, object, carried, level, score, finish]);

  useEffect(() => {
    if (phase === "playing" && player.x === guard.x && player.y === guard.y) {
      const remaining = lives - 1;
      setLives(remaining);
      setAnnouncement(remaining > 0 ? "Caught! Sneak back." : "The goose has been grounded.");
      setPlayer({ x: 0, y: 4 });
      setCarried(false);
      if (remaining <= 0) finish(score);
    }
  }, [guard, player, lives, phase, score, finish]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") move(0, -1);
      if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") move(0, 1);
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") move(-1, 0);
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") move(1, 0);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [move]);

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold">Mischief Goose</div>
        <button type="button" onClick={() => setMuted(v => !v)} aria-label={muted ? "Unmute" : "Mute"} className="min-h-11 min-w-11 rounded-lg border border-border flex items-center justify-center">
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
      {phase === "idle" && (
        <div className="text-center">
          <p className="mb-4 text-sm text-muted-foreground">Steal the requested object and return to the nest without touching a guard.</p>
          <button type="button" onClick={start} className="min-h-11 rounded-xl bg-primary px-6 font-bold text-black">Start mission</button>
        </div>
      )}
      {phase === "playing" && (
        <>
          <div className="mb-3 grid grid-cols-3 text-center text-xs"><span>Level {level}/3</span><span>{carried ? "Object carried" : "Find object"}</span><span>{lives} lives · {score}</span></div>
          <div className="mx-auto grid max-w-sm grid-cols-5 gap-1" aria-label="Mischief Goose game grid">
            {Array.from({ length: 25 }, (_, index) => {
              const x = index % 5, y = Math.floor(index / 5);
              return (
                <div key={index} className="flex aspect-square items-center justify-center rounded-md border border-border/30 bg-muted/20 text-lg" aria-label={`Row ${y + 1}, column ${x + 1}`}>
                  {player.x === x && player.y === y ? "🪿" : guard.x === x && guard.y === y ? "🧍" : object.x === x && object.y === y && !carried ? "🧺" : x === 0 && y === 4 ? "🏠" : ""}
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
            <span /><button aria-label="Move up" onClick={() => move(0, -1)} className="min-h-11 rounded-xl bg-muted">▲</button><span />
            <button aria-label="Move left" onClick={() => move(-1, 0)} className="min-h-11 rounded-xl bg-muted">◀</button>
            <button
              aria-label="Distract guard"
              onClick={() => {
                setGuard({ x: 4, y: 0 });
                setScore(prev => prev + 5);
                setAnnouncement("Honking! The guard is distracted for a moment.");
              }}
              className="min-h-11 rounded-xl bg-primary text-xs font-bold text-black"
            >
              HONK
            </button>
            <button aria-label="Move right" onClick={() => move(1, 0)} className="min-h-11 rounded-xl bg-muted">▶</button>
            <span /><button aria-label="Move down" onClick={() => move(0, 1)} className="min-h-11 rounded-xl bg-muted">▼</button><span />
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
            <button type="button" onClick={() => submitGameXp(user?.id ?? "", "goose", score, sessionId.current).then(setXpResult)} className="mt-2 min-h-11 rounded-lg border border-primary/30 px-3 text-xs">Retry XP award</button>
          )}
          <button type="button" onClick={start} className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-bold text-black"><RefreshCw size={14} className="mr-2 inline" />Replay</button>
        </div>
      )}
    </div>
  );
}
