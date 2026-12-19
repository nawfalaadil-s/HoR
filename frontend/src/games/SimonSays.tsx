// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";

const COLORS = [
  { name: "Gold", value: "bg-yellow-400", tone: 392 },
  { name: "Terracotta", value: "bg-orange-500", tone: 329 },
  { name: "Blue", value: "bg-blue-500", tone: 261 },
  { name: "Green", value: "bg-green-500", tone: 196 },
] as const;

export function nextSimonSequence(sequence: number[], _level: number): number[] {
  return [...sequence, Math.floor(Math.random() * COLORS.length)];
}

export default function SimonSays({ onScoreUpdate }: { onScoreUpdate: (points: number) => void }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"idle" | "playing" | "showing" | "over">("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const timers = useRef<number[]>([]);
  const sessionId = useRef(createGameSessionId());
  const [best, setBest] = useState(() => Number(localStorage.getItem("simon_best") ?? "0") || 0);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const playTone = useCallback((tone: number) => {
    if (muted || typeof window === "undefined" || !("AudioContext" in window)) return;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = tone;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18);
    oscillator.stop(context.currentTime + 0.2);
  }, [muted]);

  const showSequence = useCallback((nextSequence: number[]) => {
    setPhase("showing");
    setActive(null);
    setAnnouncement(`Watch level ${level}.`);
    clearTimers();
    nextSequence.forEach((value, index) => {
      const delay = 500 + index * Math.max(260, 650 - level * 35);
      timers.current.push(window.setTimeout(() => {
        setActive(value);
        playTone(COLORS[value].tone);
        timers.current.push(window.setTimeout(() => setActive(null), 260));
      }, delay));
    });
    timers.current.push(window.setTimeout(() => {
      setPhase("playing");
      setInputIndex(0);
      setAnnouncement("Your turn.");
    }, 650 + nextSequence.length * Math.max(260, 650 - level * 35)));
  }, [clearTimers, level, playTone]);

  const start = useCallback(() => {
    clearTimers();
    const first = [Math.floor(Math.random() * COLORS.length)];
    sessionId.current = createGameSessionId();
    setSequence(first);
    setInputIndex(0);
    setLevel(1);
    setLives(3);
    setScore(0);
    setXpResult(null);
    showSequence(first);
  }, [clearTimers, showSequence]);

  const finish = useCallback((finalScore: number) => {
    setPhase("over");
    setActive(null);
    setBest(prev => {
      const next = Math.max(prev, finalScore);
      try { localStorage.setItem("simon_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    setAnnouncement(`Game over. Score ${finalScore}.`);
    if (!user?.id || finalScore <= 0) return;
    setSaving(true);
    submitGameXp(user.id, "simon", finalScore, sessionId.current).then(result => {
      setXpResult(result);
      if (result.awardedXp > 0) onScoreUpdate(result.awardedXp);
      setSaving(false);
      setAnnouncement(result.message);
    });
  }, [onScoreUpdate, user?.id]);

  const choose = (value: number) => {
    if (phase !== "playing") return;
    setActive(value);
    playTone(COLORS[value].tone);
    window.setTimeout(() => setActive(null), 180);
    if (value !== sequence[inputIndex]) {
      const remaining = lives - 1;
      setLives(remaining);
      setAnnouncement(`Mistake. ${remaining} lives remain.`);
      if (remaining <= 0) finish(score);
      else {
        setInputIndex(0);
        timers.current.push(window.setTimeout(() => showSequence(sequence), 700));
      }
      return;
    }
    const nextIndex = inputIndex + 1;
    if (nextIndex === sequence.length) {
      const nextScore = score + level * 25;
      const nextLevel = level + 1;
      setScore(nextScore);
      setLevel(nextLevel);
      setAnnouncement(`Level ${level} complete.`);
      const nextSequence = [...sequence, Math.floor(Math.random() * COLORS.length)];
      setSequence(nextSequence);
      timers.current.push(window.setTimeout(() => showSequence(nextSequence), 900));
    } else {
      setInputIndex(nextIndex);
    }
  };

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold">Simon Says</div>
        <button type="button" onClick={() => setMuted(v => !v)} aria-label={muted ? "Unmute game sounds" : "Mute game sounds"} className="min-h-11 min-w-11 rounded-lg border border-border flex items-center justify-center">
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
      {phase === "idle" && (
        <div className="text-center">
          <p className="mb-4 text-sm text-muted-foreground">Repeat each growing color sequence. Three mistakes end the run.</p>
          <button type="button" onClick={start} className="min-h-11 rounded-xl bg-primary px-6 font-bold text-black">Start</button>
        </div>
      )}
      {phase !== "idle" && phase !== "over" && (
        <>
          <div className="mb-3 grid grid-cols-3 text-center text-xs">
            <span>Level {level}</span><span>Lives {lives}</span><span>{score} pts</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {COLORS.map((color, index) => (
              <button
                key={color.name}
                type="button"
                aria-label={`${color.name} pad`}
                disabled={phase !== "playing"}
                onClick={() => choose(index)}
                className={`min-h-24 rounded-2xl border border-border transition-transform ${color.value} ${active === index ? "scale-95 brightness-150" : "opacity-75"} disabled:cursor-not-allowed`}
              />
            ))}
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
          {xpResult?.status !== "awarded" && xpResult?.status !== "already_awarded" && xpResult && (
            <button type="button" onClick={() => submitGameXp(user?.id ?? "", "simon", score, sessionId.current).then(setXpResult)} className="mt-3 min-h-11 rounded-lg border border-primary/30 px-3 text-xs">Retry XP award</button>
          )}
          <button type="button" onClick={start} className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-bold text-black"><RefreshCw size={14} className="mr-2 inline" />Replay</button>
        </div>
      )}
    </div>
  );
}
