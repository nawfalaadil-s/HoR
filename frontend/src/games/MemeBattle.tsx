// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";

const ROUNDS = [
  { situation: "The goose has become the team lead.", answers: ["We need a flock-first strategy.", "Mandatory nest inspection.", "I simply honk with confidence."], fit: [3, 5, 4] },
  { situation: "The goat clicked 'buy now' on 47 hay crates.", answers: ["It was a bulk headbutt.", "Returns are for cowards.", "The cart has no brakes."], fit: [4, 5, 3] },
  { situation: "The runner arrived three minutes before the finish.", answers: ["Technically, still in motion.", "Balance is optional.", "I brought my own plot twist."], fit: [3, 5, 4] },
  { situation: "The royal council asked for a silent meeting.", answers: ["Excellent. Prepare the squeaky chair.", "Nobody told the meme folder.", "A quiet plan is already leaking."], fit: [4, 3, 5] },
  { situation: "The kingdom's first fruit appeared in chat.", answers: ["It improved engagement immediately.", "Peers demand a second take.", "I award it ceremonial status."], fit: [5, 3, 4] },
] as const;

export function calculateMemeScore(answerFit: number, opponentFit: number, secondsLeft: number): number {
  const base = answerFit * 2;
  const speed = Math.max(0, secondsLeft);
  const result = answerFit >= opponentFit ? base + speed : Math.max(1, base - 2);
  return result;
}

export default function MemeBattle({ onScoreUpdate }: { onScoreUpdate: (points: number) => void }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(15);
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const timer = useRef<number | null>(null);
  const sessionId = useRef(createGameSessionId());
  const [best, setBest] = useState(() => Number(localStorage.getItem("meme_best") ?? "0") || 0);

  const finish = useCallback((finalScore: number) => {
    if (timer.current) window.clearInterval(timer.current);
    setPhase("over");
    setAnnouncement(`Battle complete. ${finalScore} points.`);
    setBest(prev => {
      const next = Math.max(prev, finalScore);
      try { localStorage.setItem("meme_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    if (user?.id) {
      setSaving(true);
      submitGameXp(user.id, "meme", finalScore, sessionId.current).then(result => {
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
    setRound(0); setSelected(null); setScore(0); setSeconds(15); setXpResult(null); setPhase("playing"); setAnnouncement("Round 1 started.");
  }, []);

  useEffect(() => {
    if (phase !== "playing" || selected !== null) return;
    timer.current = window.setInterval(() => {
      setSeconds(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [phase, selected, round]);

  const choose = (index: number) => {
    if (selected !== null) return;
    setSelected(index);
    const opponentFit = (round + index) % 5 + 1;
    const points = calculateMemeScore(ROUNDS[round].fit[index], opponentFit, seconds);
    const nextScore = score + points;
    setScore(nextScore);
    setAnnouncement(`Answer selected. ${points} points.`);
  };

  const nextRound = () => {
    if (round < ROUNDS.length - 1) {
      setRound(round + 1);
      setSelected(null);
      setSeconds(15);
      setAnnouncement(`Round ${round + 2} started.`);
    } else {
      finish(score);
    }
  };

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {phase === "idle" && (
        <div className="text-center">
          <p className="mb-4 text-sm text-muted-foreground">Choose the caption that best fits. Faster, stronger choices score more.</p>
          <button type="button" onClick={start} className="min-h-11 rounded-xl bg-primary px-6 font-bold text-black">Start battle</button>
        </div>
      )}
      {phase === "playing" && (
        <>
          <div className="mb-3 grid grid-cols-3 text-center text-xs"><span>Round {round + 1}/5</span><span>{seconds}s</span><span>{score} pts</span></div>
          <div className="mb-4 rounded-xl border border-border bg-muted/20 p-4 text-center">
            <p className="text-2xl" aria-hidden="true">🪿 + 🎭</p>
            <p className="mt-2 text-sm font-medium">{ROUNDS[round].situation}</p>
          </div>
          <div className="space-y-2">
            {ROUNDS[round].answers.map((answer, index) => (
              <button
                key={answer}
                type="button"
                onClick={() => choose(index)}
                disabled={selected !== null}
                className={`min-h-11 w-full rounded-xl border p-3 text-left text-sm ${selected === index ? "border-primary bg-primary/10" : "border-border bg-muted/20"}`}
              >
                {answer}
              </button>
            ))}
          </div>
          {selected !== null && (
            <button type="button" onClick={nextRound} className="mt-4 min-h-11 w-full rounded-xl bg-primary font-bold text-black">
              {round < ROUNDS.length - 1 ? "Next round" : "See results"}
            </button>
          )}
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
            <button type="button" onClick={() => submitGameXp(user?.id ?? "", "meme", score, sessionId.current).then(setXpResult)} className="mt-2 min-h-11 rounded-lg border border-primary/30 px-3 text-xs">Retry XP award</button>
          )}
          <button type="button" onClick={start} className="mt-3 min-h-11 rounded-xl bg-primary px-5 font-bold text-black"><RefreshCw size={14} className="mr-2 inline" />Replay</button>
        </div>
      )}
    </div>
  );
}
