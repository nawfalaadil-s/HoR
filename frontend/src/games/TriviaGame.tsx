import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Brain, Loader2 } from "lucide-react";

interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  category: string;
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
];

interface TriviaGameProps {
  onScoreUpdate: (points: number) => void;
}

export default function TriviaGame({ onScoreUpdate }: TriviaGameProps) {
  const { user } = useAuth();
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [answerStart, setAnswerStart] = useState(0);

  // Shuffle questions on mount
  const [shuffled, setShuffled] = useState<Question[]>([]);

  // Refs to avoid stale closures
  const scoreRef = useRef(0);
  const saveScoreRef = useRef<() => void>(() => {});

  useEffect(() => {
    setShuffled([...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 5));
    loadHighScore();
    setAnswerStart(Date.now());
  }, []);

  const loadHighScore = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from("leaderboard_entries")
      .select("points")
      .eq("user_id", user.id)
      .single();
    if (data) setHighScore(data.points);
  };

  const saveScore = useCallback(async () => {
    const finalScore = scoreRef.current;
    if (!user?.id || finalScore <= 0) return;
    setSaving(true);
    setSaveError(null);
    try {
      const sessionId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : undefined;
      const { error } = await supabase.rpc("award_game_xp", {
        p_user_id:   user.id,
        p_game_name: "trivia",
        p_score:     finalScore,
        ...(sessionId ? { p_session_id: sessionId } : {}),
      });
      if (error) throw error;
      onScoreUpdate(finalScore);
    } catch (err: unknown) {
      console.error("Failed to save score:", err);
      setSaveError("Score could not be saved.");
    } finally {
      setSaving(false);
    }
  }, [user?.id, onScoreUpdate]);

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
      const speedBonus = Math.max(0, Math.floor(5 - answerTime / 3));
      const points = 10 + Math.min(5, speedBonus);
      const newScore = scoreRef.current + points;
      scoreRef.current = newScore;
      setScore(newScore);
    }
  }, [selected, showResult, shuffled, currentQ, answerStart]);

  const nextQuestion = useCallback(() => {
    if (currentQ < shuffled.length - 1) {
      setCurrentQ(prev => prev + 1);
      setSelected(null);
      setShowResult(false);
      setAnswerStart(Date.now());
    } else {
      setGameOver(true);
      // Use setTimeout to let React state settle, then save from ref
      setTimeout(() => saveScoreRef.current(), 0);
    }
  }, [currentQ, shuffled.length]);

  const restart = useCallback(() => {
    setCurrentQ(0);
    setScore(0);
    scoreRef.current = 0;
    setShowResult(false);
    setSelected(null);
    setGameOver(false);
    setSaveError(null);
    setShuffled([...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 5));
    setAnswerStart(Date.now());
  }, []);

  if (gameOver) {
    return (
      <div className="text-center py-8">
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
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-primary" />
          <span className="text-sm font-semibold">Trivia</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">Q{currentQ + 1}/{shuffled.length}</span>
          <span className="font-bold text-primary">{score} pts</span>
        </div>
      </div>

      <div className="bg-muted/30 rounded-xl p-4 mb-4">
        <span className="text-xs text-muted-foreground mb-1 block">{q.category}</span>
        <p className="text-base font-medium">{q.question}</p>
      </div>

      <div className="space-y-2">
        {q.options.map((opt, i) => {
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
              disabled={showResult}
              className={`w-full text-left p-3 rounded-xl transition-all ${style}`}
            >
              <span className="text-xs font-sans tabular-nums mr-2 opacity-50">{String.fromCharCode(65 + i)}.</span>
              {opt}
            </button>
          );
        })}
      </div>

      {showResult && (
        <div className="mt-4 flex items-center justify-between">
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