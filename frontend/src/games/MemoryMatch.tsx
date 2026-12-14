import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Sparkles, Loader2 } from "lucide-react";

interface Card {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const EMOJIS = ["🌟", "🔥", "💎", "🚀", "🎯", "👑", "🌈", "🦋"];

interface MemoryMatchProps {
  onScoreUpdate: (points: number) => void;
}

export default function MemoryMatch({ onScoreUpdate }: MemoryMatchProps) {
  const { user } = useAuth();
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [moves, setMoves] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [highScore, setHighScore] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);

  // Refs to avoid stale closures inside callbacks
  const movesRef = useRef(0);
  const elapsedRef = useRef(0);
  const matchedPairsRef = useRef(0);
  const saveScoreRef = useRef<(movesFinal: number, elapsedFinal: number) => void>(() => {});

  const initCards = useCallback(() => {
    const pairs = [...EMOJIS, ...EMOJIS]
      .sort(() => Math.random() - 0.5)
      .map((emoji, i) => ({
        id: i,
        emoji,
        flipped: false,
        matched: false,
      }));
    setCards(pairs);
    setFlippedIds([]);
    setMatchedPairs(0);
    setMoves(0);
    setGameOver(false);
    setStartTime(Date.now());
    setElapsed(0);
    setSaveError(null);
    movesRef.current = 0;
    elapsedRef.current = 0;
    matchedPairsRef.current = 0;
  }, []);

  useEffect(() => {
    initCards();
    loadHighScore();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (startTime && !gameOver) {
      timerRef.current = setInterval(() => {
        elapsedRef.current = Math.floor((Date.now() - startTime) / 1000);
        setElapsed(elapsedRef.current);
      }, 1000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [startTime, gameOver]);

  const loadHighScore = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from("leaderboard_entries")
      .select("points")
      .eq("user_id", user.id)
      .single();
    if (data) setHighScore(data.points);
  };

  const saveScore = useCallback(async (finalMoves: number, time: number) => {
    if (!user?.id) return;
    setSaving(true);
    setSaveError(null);
    const points = Math.max(10, 100 - finalMoves * 2 - time);
    try {
      const sessionId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : undefined;
      const { error } = await supabase.rpc("award_game_xp", {
        p_user_id:   user.id,
        p_game_name: "memory",
        p_score:     points,
        ...(sessionId ? { p_session_id: sessionId } : {}),
      });
      if (error) throw error;
      onScoreUpdate(points);
    } catch (err: unknown) {
      console.error("Failed to save score:", err);
      setSaveError("Score could not be saved.");
    } finally {
      setSaving(false);
    }
  }, [user?.id, onScoreUpdate]);

  // Keep ref in sync
  saveScoreRef.current = saveScore;

  const flipCard = useCallback((id: number) => {
    if (isChecking || gameOver) return;
    const card = cards.find(c => c.id === id);
    if (!card || card.flipped || card.matched) return;

    const newCards = cards.map(c => c.id === id ? { ...c, flipped: true } : c);
    setCards(newCards);
    const newFlipped = [...flippedIds, id];
    setFlippedIds(newFlipped);

    if (newFlipped.length === 2) {
      setIsChecking(true);
      const newMoves = moves + 1;
      movesRef.current = newMoves;
      setMoves(newMoves);
      const [first, second] = newFlipped.map(fid => newCards.find(c => c.id === fid)!);
      
      if (first.emoji === second.emoji) {
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === first.id || c.id === second.id ? { ...c, matched: true, flipped: true } : c
          ));
          setFlippedIds([]);
          setIsChecking(false);
          const newMatched = matchedPairs + 1;
          matchedPairsRef.current = newMatched;
          setMatchedPairs(newMatched);
          if (newMatched === 8) {
            setGameOver(true);
            saveScoreRef.current(movesRef.current, elapsedRef.current);
          }
        }, 300);
      } else {
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === first.id || c.id === second.id ? { ...c, flipped: false } : c
          ));
          setFlippedIds([]);
          setIsChecking(false);
        }, 800);
      }
    }
  }, [cards, flippedIds, isChecking, gameOver, matchedPairs, moves]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  if (gameOver) {
    const points = Math.max(10, 100 - moves * 2 - elapsed);
    return (
      <div className="text-center py-6">
        <Trophy size={48} className="mx-auto text-yellow-400 mb-3" />
        <h3 className="text-xl font-bold mb-1">Memory Master!</h3>
        <p className="text-3xl font-bold text-primary mb-1">{points} pts</p>
        <p className="text-sm text-muted-foreground mb-1">{moves} moves · {formatTime(elapsed)}</p>
        <div className="flex gap-2 justify-center mt-3">
          <button onClick={initCards} className="px-4 py-2 rounded-lg bg-primary text-black hover:bg-primary/90 transition-colors flex items-center gap-2">
            <RefreshCw size={14} /> Play Again
          </button>
        </div>
        {saving && <p className="text-xs text-muted-foreground mt-3 flex items-center justify-center gap-1"><Loader2 size={12} className="animate-spin" /> Saving score...</p>}
        {saveError && <p className="text-xs text-red-400 mt-1">{saveError}</p>}
        {highScore > 0 && (
          <p className="text-xs text-muted-foreground mt-2">Best: {highScore} pts</p>
        )}
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-semibold">Memory Match</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">Moves: {moves}</span>
          <span className="text-muted-foreground">{formatTime(elapsed)}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
        {cards.map(card => (
          <button
            key={card.id}
            onClick={() => flipCard(card.id)}
            disabled={card.flipped || card.matched || isChecking}
            className={`aspect-square rounded-xl text-2xl flex items-center justify-center transition-all ${
              card.flipped || card.matched
                ? "bg-primary/20 border border-primary/30 scale-100"
                : "bg-muted/30 border border-border/30 hover:bg-muted/50 "
            } ${card.matched ? "opacity-80" : ""}`}
          >
            {card.flipped || card.matched ? card.emoji : "?"}
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">
        Match all pairs to win!
      </p>
    </div>
  );
}