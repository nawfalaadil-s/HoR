// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { Delete, RefreshCw, Shuffle, Trophy, Volume2, VolumeX } from "lucide-react";
import { useGameAudio } from "./audioSfx";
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
  "MONARCH",
  "EMERALD",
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
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;

  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState(WORDS[0]);
  const [scrambled, setScrambled] = useState(() => scramble(WORDS[0]));
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [feedback, setFeedback] = useState("Tap tiles or type to unscramble sanctuary words.");
  const startRef = useRef(Date.now());
  const scoreRef = useRef(0);

  const pickNext = useCallback((exclude?: string) => {
    const pool = WORDS.filter((w) => w !== exclude);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setTarget(next);
    setScrambled(scramble(next));
    setUsedIndices([]);
    setGuess("");
  }, []);

  const startGame = useCallback(async () => {
    await onStartSession?.();
    startRef.current = Date.now();
    scoreRef.current = 0;
    setScore(0);
    setStreak(0);
    setTimeLeft(45);
    setRunning(true);
    setFeedback("Forge as many words as possible!");
    playRef.current("click");
    pickNext();
  }, [onStartSession, pickNext]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      playRef.current("gameover");
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      setFeedback(`Time up! Final score: ${scoreRef.current}`);
      onGameOver?.(scoreRef.current, elapsed);
      void onScoreSubmit?.({ score: scoreRef.current, durationSeconds: elapsed, metadata: { streak } });
      onScoreUpdate?.(scoreRef.current);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft, streak, onGameOver, onScoreSubmit, onScoreUpdate]);

  const handleTileTap = (idx: number, ch: string) => {
    if (!running || usedIndices.includes(idx)) return;
    playRef.current("flip");
    setUsedIndices((prev) => [...prev, idx]);
    setGuess((prev) => prev + ch);
  };

  const handleBackspace = () => {
    if (!running || guess.length === 0) return;
    setUsedIndices((prev) => prev.slice(0, -1));
    setGuess((prev) => prev.slice(0, -1));
  };

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!running) return;
    if (guess.trim().toUpperCase() === target) {
      const nextStreak = streak + 1;
      const gained = target.length * 25 + nextStreak * 15;
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setStreak(nextStreak);
      setFeedback(`Forged ${target}! +${gained} pts (x${nextStreak} streak)`);
      playRef.current(nextStreak > 1 ? "combo" : "score");
      pickNext(target);
    } else {
      setStreak(0);
      playRef.current("hit");
      setFeedback("Not quite — try shuffling tiles or clearing.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Time: {timeLeft}s</span>
          {streak > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-cosmic-gold/15 text-cosmic-gold border border-cosmic-gold/30">
              {streak}x Streak
            </span>
          )}
        </div>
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
            <RefreshCw size={14} /> {running ? "Restart" : "Start Word Forge"}
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{feedback}</p>

      <div className="p-4 sm:p-6 rounded-2xl border border-border bg-card text-center space-y-4">
        <div className="flex flex-wrap justify-center gap-2">
          {scrambled.split("").map((ch, idx) => {
            const isUsed = usedIndices.includes(idx);
            return (
              <button
                key={`${ch}-${idx}`}
                type="button"
                disabled={!running || isUsed}
                onClick={() => handleTileTap(idx, ch)}
                className={`min-w-11 min-h-11 px-3 rounded-xl border font-orbitron font-bold text-base sm:text-lg transition-all ${
                  isUsed
                    ? "bg-muted/40 border-border/30 text-muted-foreground/40 scale-95"
                    : "bg-background border-cosmic-gold/40 text-cosmic-gold hover:border-cosmic-gold active:scale-95"
                }`}
              >
                {ch}
              </button>
            );
          })}
        </div>

        <form onSubmit={submitGuess} className="flex flex-wrap gap-2 max-w-md mx-auto">
          <input
            type="text"
            value={guess}
            onChange={(e) => setGuess(e.target.value.toUpperCase())}
            disabled={!running}
            placeholder="Tap tiles or type..."
            aria-label="Word guess"
            className="flex-1 min-w-[140px] min-h-11 px-3 py-2 rounded-xl border border-border bg-background text-sm uppercase tracking-widest"
          />
          <button
            type="button"
            disabled={!running || guess.length === 0}
            onClick={handleBackspace}
            aria-label="Remove last letter"
            className="min-h-11 px-3 rounded-xl border border-border hover:bg-muted disabled:opacity-40"
          >
            <Delete size={16} />
          </button>
          <button
            type="button"
            disabled={!running}
            onClick={() => {
              setUsedIndices([]);
              setGuess("");
              setScrambled(scramble(target));
            }}
            aria-label="Shuffle letters"
            className="min-h-11 px-3 rounded-xl border border-border hover:bg-muted disabled:opacity-40"
          >
            <Shuffle size={16} />
          </button>
          <button
            type="submit"
            disabled={!running}
            className="min-h-11 px-4 rounded-xl bg-cosmic-gold text-[#1A121C] font-semibold text-xs disabled:opacity-40"
          >
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}
