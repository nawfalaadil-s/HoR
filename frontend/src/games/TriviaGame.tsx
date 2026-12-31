// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useCallback, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Brain, Loader2, Volume2, VolumeX, Sparkles, FastForward } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  category: string;
}

export function calculateTriviaPoints(answerTimeSeconds: number): number {
  if (answerTimeSeconds < 3) return 15;
  const speedBonus = Math.max(0, Math.floor(5 - answerTimeSeconds / 3));
  return 10 + Math.min(5, speedBonus);
}

export function getTriviaQuestionCount(): number {
  return QUESTIONS.length;
}

export function createTriviaRound(count = 5): Question[] {
  return [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count);
}

const QUESTIONS: Question[] = [
  { question: "What planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correctIndex: 1, category: "Science" },
  { question: "What is the capital of India?", options: ["Mumbai", "New Delhi", "Kolkata", "Chennai"], correctIndex: 1, category: "Geography" },
  { question: "Which language is primarily used for House of Ravana frontend?", options: ["Python", "Java", "TypeScript", "C++"], correctIndex: 2, category: "Tech" },
  { question: "What does 'PWA' stand for?", options: ["Private Web App", "Progressive Web App", "Public Web Access", "Personal Web Assistant"], correctIndex: 1, category: "Tech" },
  { question: "Who developed this platform?", options: ["Google", "Microsoft", "House of Ravana", "Meta"], correctIndex: 2, category: "House of Ravana" },
  { question: "What is Cassie?", options: ["A game", "An AI companion", "A database", "A CSS framework"], correctIndex: 1, category: "House of Ravana" },
  { question: "Which gas do plants absorb?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], correctIndex: 2, category: "Science" },
  { question: "What is the smallest continent?", options: ["Europe", "Australia", "Antarctica", "South America"], correctIndex: 1, category: "Geography" },
  { question: "What is Supabase?", options: ["A CSS library", "A backend-as-a-service", "A font", "A game engine"], correctIndex: 1, category: "Tech" },
  { question: "What does 'API' stand for?", options: ["Application Programming Interface", "Applied Program Integration", "Automatic Protocol Index", "Application Process Input"], correctIndex: 0, category: "Tech" },
  { question: "Which ocean is the largest?", options: ["Atlantic", "Indian", "Pacific", "Arctic"], correctIndex: 2, category: "Geography" },
  { question: "What is the hardest natural substance?", options: ["Gold", "Diamond", "Iron", "Quartz"], correctIndex: 1, category: "Science" },
  { question: "How many continents are commonly recognized?", options: ["5", "6", "7", "8"], correctIndex: 2, category: "Geography" },
  { question: "Which element has the symbol O?", options: ["Osmium", "Oxygen", "Gold", "Silver"], correctIndex: 1, category: "Science" },
  { question: "What does CSS primarily control?", options: ["Database queries", "Presentation and layout", "Server security", "Network routing"], correctIndex: 1, category: "Tech" },
  { question: "Which planet has the shortest day?", options: ["Mars", "Earth", "Jupiter", "Mercury"], correctIndex: 2, category: "Science" },
  { question: "Which city is known as the Pink City of India?", options: ["Jaipur", "Delhi", "Agra", "Varanasi"], correctIndex: 0, category: "Geography" },
  { question: "What is React primarily used for?", options: ["User interfaces", "SQL storage", "Network cables", "Image editing"], correctIndex: 0, category: "Tech" },
  { question: "Which organ pumps blood through the body?", options: ["Lungs", "Liver", "Heart", "Kidneys"], correctIndex: 2, category: "Science" },
  { question: "What is Cassie's role?", options: ["A payment processor", "An AI companion", "A file compressor", "A leaderboard"], correctIndex: 1, category: "House of Ravana" },
  { question: "What is reputation in House of Ravana?", options: ["Purchased status", "Visible contribution-based status", "Advertisement reach", "Private likes only"], correctIndex: 1, category: "House of Ravana" },
  { question: "Which language is used for Supabase SQL?", options: ["PostgreSQL", "Swift", "Ruby", "Kotlin"], correctIndex: 0, category: "Tech" },
  { question: "Which river is commonly associated with Varanasi?", options: ["Ganges", "Amazon", "Nile", "Thames"], correctIndex: 0, category: "Geography" },
  { question: "Which value is a programming boolean?", options: ["True", "\"hello\"", "42", "3.14"], correctIndex: 0, category: "Tech" },
  { question: "What type of energy comes from sunlight?", options: ["Solar", "Hydraulic", "Geothermal", "Nuclear"], correctIndex: 0, category: "Science" },
];

export default function TriviaGame({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const { user } = useAuth();
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;
  const roundStartRef = useRef(Date.now());
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [secsLeft, setSecsLeft] = useState(15);
  const [usedFifty, setUsedFifty] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [highScore, setHighScore] = useState(() => {
    try { return Number(localStorage.getItem("trivia_round_best") ?? "0") || 0; } catch { return 0; }
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [answerStart, setAnswerStart] = useState(0);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const [gameAnnouncement, setGameAnnouncement] = useState("");
  const sessionIdRef = useRef<string>(createGameSessionId());

  // Shuffle questions on mount
  const [shuffled, setShuffled] = useState<Question[]>([]);

  // Refs to avoid stale closures
  const scoreRef = useRef(0);
  const saveScoreRef = useRef<() => void>(() => {});

  useEffect(() => {
    void onStartSession?.();
    roundStartRef.current = Date.now();
    setShuffled(createTriviaRound(5));
    setAnswerStart(Date.now());
  }, [onStartSession]);

  const saveScore = useCallback(async () => {
    const finalScore = scoreRef.current;
    const durationSec = Math.max(1, Math.round((Date.now() - roundStartRef.current) / 1000));
    onGameOver?.(finalScore, durationSec);
    void onScoreSubmit?.({ score: finalScore, durationSeconds: durationSec });
    if (!user?.id) {
      setGameAnnouncement(finalScore > 0 ? "Sign in to save XP." : "Round complete. No XP was earned.");
      return;
    }
    if (finalScore <= 0) {
      setXpResult({
        attemptedXp: 0,
        awardedXp: 0,
        status: "unconfirmed",
        message: "Round complete. No XP was earned.",
      });
      setGameAnnouncement("Round complete. No XP was earned.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const result = await submitGameXp(user.id, "trivia", finalScore, sessionIdRef.current);
      setXpResult(result);
      if (result.awardedXp > 0) onScoreUpdate?.(result.awardedXp);
      setGameAnnouncement(result.message);
      if (result.status === "cooldown" || result.status === "daily_cap" || result.status === "unconfirmed") {
        setSaveError(result.message);
      }
    } catch (err: unknown) {
      console.error("Failed to save score:", err);
      setSaveError("Score could not be saved.");
    } finally {
      setSaving(false);
    }
  }, [user?.id, onScoreUpdate, onGameOver, onScoreSubmit]);

  saveScoreRef.current = saveScore;

  const handleAnswer = useCallback((index: number) => {
    if (selected !== null || showResult) return;
    setSelected(index);
    const correct = index === shuffled[currentQ]?.correctIndex;
    setIsCorrect(correct);
    setShowResult(true);

    if (correct) {
      // Time-based bonus: faster = more points (max +5 for <3s, down to +0 for >12s)
      const answerTime = (Date.now() - answerStart) / 1000;
      const points = calculateTriviaPoints(answerTime);
      const newScore = scoreRef.current + points;
      scoreRef.current = newScore;
      setScore(newScore);
      playRef.current(answerTime < 3 ? "combo" : "score");
      setGameAnnouncement(`Correct answer. ${points} points awarded for this question.`);
    } else {
      playRef.current("hit");
      setGameAnnouncement("Incorrect answer.");
    }
  }, [selected, showResult, shuffled, currentQ, answerStart]);

  const nextQuestion = useCallback(() => {
    if (currentQ < shuffled.length - 1) {
      setCurrentQ(prev => prev + 1);
      setSelected(null);
      setShowResult(false);
      setHiddenOptions([]);
      setSecsLeft(15);
      setAnswerStart(Date.now());
    } else {
      setGameOver(true);
      playRef.current("powerup");
      const finalRoundScore = scoreRef.current;
      setHighScore(prev => {
        const next = Math.max(prev, finalRoundScore);
        try { localStorage.setItem("trivia_round_best", String(next)); } catch { /* Best-effort local fallback. */ }
        return next;
      });
      // Use setTimeout to let React state settle, then save from ref
      setTimeout(() => saveScoreRef.current(), 0);
    }
  }, [currentQ, shuffled.length]);

  useEffect(() => {
    if (gameOver || showResult) return;
    if (secsLeft <= 0) {
      handleAnswer(-1);
      return;
    }
    const id = window.setTimeout(() => setSecsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [gameOver, showResult, secsLeft, handleAnswer]);

  const triggerFiftyFifty = () => {
    if (usedFifty || showResult) return;
    const qItem = shuffled[currentQ];
    if (!qItem) return;
    const wrongIndices = qItem.options
      .map((_, idx) => idx)
      .filter((idx) => idx !== qItem.correctIndex)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);
    setHiddenOptions(wrongIndices);
    setUsedFifty(true);
    playRef.current("flip");
  };

  const triggerSkip = () => {
    if (usedSkip || showResult) return;
    setUsedSkip(true);
    playRef.current("flip");
    nextQuestion();
  };

  const restart = useCallback(() => {
    void onStartSession?.();
    roundStartRef.current = Date.now();
    setCurrentQ(0);
    setScore(0);
    scoreRef.current = 0;
    setShowResult(false);
    setSelected(null);
    setHiddenOptions([]);
    setUsedFifty(false);
    setUsedSkip(false);
    setSecsLeft(15);
    setGameOver(false);
    setSaveError(null);
    setXpResult(null);
    sessionIdRef.current = createGameSessionId();
    setShuffled(createTriviaRound(5));
    setAnswerStart(Date.now());
  }, [onStartSession]);

  if (gameOver) {
    return (
      <div className="text-center py-8">
        <div className="sr-only" role="status" aria-live="polite">{gameAnnouncement}</div>
        <Trophy size={48} className="mx-auto text-yellow-400 mb-4" />
        <h3 className="text-xl font-bold mb-2">Game Over!</h3>
        <p className="text-3xl font-bold text-primary mb-2">{score} / {shuffled.length * 15}</p>
        <p className="text-sm text-muted-foreground mb-4">Points earned this round</p>
        <div className="flex gap-2 justify-center">
          <button onClick={restart} className="px-4 py-2 rounded-lg bg-primary text-black hover:bg-primary/90 transition-colors flex items-center gap-2">
            <RefreshCw size={14} /> Play Again
          </button>
        </div>
        {saving && <p className="text-xs text-muted-foreground mt-3 flex items-center justify-center gap-1"><Loader2 size={12} className="animate-spin" /> Saving score...</p>}
        {saveError && <p className="text-xs text-red-400 mt-1">{saveError}</p>}
        {saveError && xpResult && (
          <button
            type="button"
            onClick={() => saveScoreRef.current()}
            className="mt-2 rounded-lg border border-primary/30 px-3 py-2 text-xs font-medium text-primary"
          >
            Retry XP award
          </button>
        )}
        {highScore > 0 && (
          <p className="text-xs text-muted-foreground mt-2">Personal best: {highScore} pts</p>
        )}
      </div>
    );
  }

  const q = shuffled[currentQ];
  if (!q) return null;

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{gameAnnouncement}</div>
      <p className="mb-3 text-center text-xs text-muted-foreground">
        Scoring: 10 points per correct answer plus up to 5 speed points. Fast answers within 3 seconds earn the full bonus.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-primary" />
          <span className="text-sm font-semibold">Trivia</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Q{currentQ + 1}/{shuffled.length}</span>
          <span className={`font-mono text-xs px-2 py-0.5 rounded-full border ${secsLeft <= 4 ? "border-rose-500/40 text-rose-400" : "border-border text-muted-foreground"}`}>{secsLeft}s</span>
          <span className="font-bold text-primary">{score} pts</span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="min-h-10 min-w-10 p-1.5 rounded-lg border border-border inline-flex items-center justify-center"
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-3">
        <button
          type="button"
          onClick={triggerFiftyFifty}
          disabled={usedFifty || showResult}
          className="min-h-10 px-3 rounded-lg border border-border text-xs inline-flex items-center gap-1 disabled:opacity-40"
        >
          <Sparkles size={13} /> 50/50
        </button>
        <button
          type="button"
          onClick={triggerSkip}
          disabled={usedSkip || showResult}
          className="min-h-10 px-3 rounded-lg border border-border text-xs inline-flex items-center gap-1 disabled:opacity-40"
        >
          <FastForward size={13} /> Skip
        </button>
      </div>

      <div className="bg-muted/30 rounded-xl p-4 mb-4">
        <span className="text-xs text-muted-foreground mb-1 block">{q.category}</span>
        <p className="text-base font-medium">{q.question}</p>
      </div>

      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const eliminated = hiddenOptions.includes(i);
          let style = "bg-muted/20 hover:bg-muted/40 border border-border/30";
          if (showResult) {
            if (i === q.correctIndex) style = "bg-green-500/20 border-green-500/50 text-green-400";
            else if (selected === i) style = "bg-red-500/20 border-red-500/50 text-red-400";
          } else if (selected === i) {
            style = "bg-primary/20 border-primary/50";
          }

          return (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              disabled={showResult || eliminated}
              className={`w-full min-h-11 text-left p-3 rounded-xl transition-all ${style} ${eliminated ? "opacity-25 line-through" : ""}`}
            >
              <span className="text-xs font-sans tabular-nums mr-2 opacity-50">{String.fromCharCode(65 + i)}.</span>
              {opt}
            </button>
          );
        })}
      </div>

      {showResult && (
        <div className="mt-4 flex items-center justify-between" role="status" aria-live="polite">
          <span className={`text-sm ${isCorrect ? "text-green-400" : "text-red-400"}`}>
            {isCorrect ? " Correct!" : " Incorrect"}
          </span>
          <button
            onClick={nextQuestion}
            className="px-4 py-2 rounded-lg bg-primary text-black hover:bg-primary/90 transition-colors text-sm"
          >
            {currentQ < shuffled.length - 1 ? "Next →" : "See Results →"}
          </button>
        </div>
      )}
    </div>
  );
}