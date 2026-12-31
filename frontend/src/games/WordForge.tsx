// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Shuffle, Trophy } from "lucide-react";
import type { GameProps } from "./types";

const WORDS = [
  "SANCTUARY",
  "CHRONICLE",
  "SOLSTICE",
  "LANTERN",
  "STARLIGHT",
  "OBSIDIAN",
  "VANGUARD",
  "CITADEL",
  "HARMONY",
  "HORIZON",
];

function scramble(word: string): string {
  const arr = word.split("");
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const joined = arr.join("");
  return joined === word ? arr.reverse().join("") : joined;
}

export default function WordForge({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState(WORDS[0]);
  const [scrambled, setScrambled] = useState(() => scramble(WORDS[0]));
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [feedback, setFeedback] = useState("Unscramble sanctuary words before time runs out.");
  const startRef = useRef(Date.now());
  const scoreRef = useRef(0);

  const pickNext = useCallback((exclude?: string) => {
    const pool = WORDS.filter((w) => w !== exclude);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setTarget(next);
    setScrambled(scramble(next));
    setGuess("");
  }, []);

  const startGame = useCallback(async () => {
    await onStartSession?.();
    startRef.current = Date.now();
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(45);
    setRunning(true);
    setFeedback("Forge as many words as possible!");
    pickNext();
  }, [onStartSession, pickNext]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      setFeedback(`Time up! Final score: ${scoreRef.current}`);
      onGameOver?.(scoreRef.current, elapsed);
      void onScoreSubmit?.({ score: scoreRef.current, durationSeconds: elapsed });
      onScoreUpdate?.(scoreRef.current);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft, onGameOver, onScoreSubmit, onScoreUpdate]);

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!running) return;
    if (guess.trim().toUpperCase() === target) {
      const gained = target.length * 25;
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setFeedback(`Forged ${target}! +${gained} pts`);
      pickNext(target);
    } else {
      setFeedback("Not quite — try shuffling or rearranging.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Time: {timeLeft}s</span>
        </div>
        <button
          type="button"
          onClick={() => void startGame()}
          className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw size={14} /> {running ? "Restart" : "Start Word Forge"}
        </button>
      </div>

      <div className="p-6 rounded-2xl border border-border bg-card text-center space-y-4">
        <div className="flex flex-wrap justify-center gap-2">
          {scrambled.split("").map((ch, idx) => (
            <button
              key={`${ch}-${idx}`}
              type="button"
              disabled={!running}
              onClick={() => setGuess((g) => g + ch)}
              className="w-10 h-11 rounded-lg border border-primary/40 bg-primary/10 font-orbitron font-bold text-foreground"
            >
              {ch}
            </button>
          ))}
        </div>

        <form onSubmit={submitGuess} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
          <input
            type="text"
            value={guess}
            disabled={!running}
            onChange={(e) => setGuess(e.target.value.toUpperCase())}
            placeholder="Type or tap letters..."
            className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm uppercase tracking-wider"
            aria-label="Word Forge guess"
          />
          <button
            type="submit"
            disabled={!running || !guess.trim()}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
          >
            Forge
          </button>
          <button
            type="button"
            disabled={!running}
            onClick={() => setScrambled(scramble(target))}
            className="px-3 py-2 rounded-lg border border-border text-xs inline-flex items-center justify-center gap-1"
            aria-label="Shuffle letters"
          >
            <Shuffle size={14} />
          </button>
        </form>

        <p className="text-xs text-muted-foreground">{feedback}</p>
      </div>
    </div>
  );
}
