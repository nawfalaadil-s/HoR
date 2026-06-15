import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { RefreshCw, Trophy, Sparkles } from "lucide-react";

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
  const [highScore, setHighScore] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);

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
  }, []);

  useEffect(() => {
    initCards();
    loadHighScore();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (startTime && !gameOver) {
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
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
      setMoves(prev => prev + 1);
      const [first, second] = newFlipped.map(fid => newCards.find(c => c.id === fid)!);
      
      if (first.emoji === second.emoji) {
        setTimeout(() => {
          setCards(prev => prev.map(c =>
            c.id === first.id || c.id === second.id ? { ...c, matched: true, flipped: true } : c
          ));
          setFlippedIds([]);
          setIsChecking(false);
          const newMatchedPairs = matchedPairs + 1;
          setMatchedPairs(newMatchedPairs);
      if (newMatchedPairs === 8) {
            setGameOver(true);
            saveScore(moves + 1, elapsed);
          }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  }, [cards, flippedIds, isChecking, gameOver, matchedPairs, moves, elapsed]);

  const saveScore = async (finalMoves: number, time: number) => {
    if (!user?.id) return;
    setSaving(true);
    const points = Math.max(10, 100 - finalMoves * 2 - time);
    try {
      await supabase.from("leaderboard_entries").upsert({
        user_id: user.id,
        points,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      onScoreUpdate(points);
    } catch (err) {
      console.error("Failed to save score:", err);
    } finally {
      setSaving(false);
    }
  };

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
        {saving && <p className="text-xs text-muted-foreground mt-2">Saving score...</p>}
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
                : "bg-muted/30 border border-border/30 hover:bg-muted/50 hover:scale-105"
            } ${card.matched ? "opacity-80" : ""}`}
          >
            {card.flipped || card.matched ? card.emoji : "?"}
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">
        Match all pairs to win! 🧠
      </p>
    </div>
  );
}