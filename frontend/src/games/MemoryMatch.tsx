// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useCallback, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Sparkles, Loader2, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

interface Card {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const EMOJIS = ["🌟", "🔥", "💎", "🚀", "🎯", "👑", "🌈", "🦋"];

export function calculateMemoryPoints(moves: number, elapsedSeconds: number): number {
  return Math.max(10, 100 - moves * 2 - elapsedSeconds);
}

export default function MemoryMatch({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const { user } = useAuth();
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [combo, setCombo] = useState(0);
  const [moves, setMoves] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [highScore, setHighScore] = useState(() => {
    try { return Number(localStorage.getItem("memory_match_best") ?? "0") || 0; } catch { return 0; }
  });
  const [isChecking, setIsChecking] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);
  const revealTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const sessionIdRef = useRef<string>(createGameSessionId());
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const [gameAnnouncement, setGameAnnouncement] = useState("");

  // Refs to avoid stale closures inside callbacks
  const movesRef = useRef(0);
  const elapsedRef = useRef(0);
  const matchedPairsRef = useRef(0);
  const saveScoreRef = useRef<(movesFinal: number, elapsedFinal: number) => void>(() => {});

  const initCards = useCallback(() => {
    void onStartSession?.();
    revealTimersRef.current.forEach(timer => clearTimeout(timer));
    revealTimersRef.current.clear();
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
    setXpResult(null);
    sessionIdRef.current = createGameSessionId();
    setGameAnnouncement("New Memory Match game started.");
    movesRef.current = 0;
    elapsedRef.current = 0;
    matchedPairsRef.current = 0;
  }, []);

  useEffect(() => {
    initCards();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      revealTimersRef.current.forEach(timer => clearTimeout(timer));
      revealTimersRef.current.clear();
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

  const saveScore = useCallback(async (finalMoves: number, time: number) => {
    const points = calculateMemoryPoints(finalMoves, time);
    onGameOver?.(points, Math.max(1, time));
    void onScoreSubmit?.({ score: points, durationSeconds: Math.max(1, time), metadata: { moves: finalMoves } });
    if (!user?.id) return;
    setSaving(true);
    setSaveError(null);
    setHighScore(prev => {
      const next = Math.max(prev, points);
      try { localStorage.setItem("memory_match_best", String(next)); } catch { /* Best-effort local fallback. */ }
      return next;
    });
    try {
      const result = await submitGameXp(user.id, "memory", points, sessionIdRef.current);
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

  // Keep ref in sync
  saveScoreRef.current = saveScore;

  const flipCard = useCallback((id: number) => {
    if (isChecking || gameOver) return;
    const card = cards.find(c => c.id === id);
    if (!card || card.flipped || card.matched) return;
    playRef.current("flip");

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
        const timer = setTimeout(() => {
          revealTimersRef.current.delete(timer);
          setCards(prev => prev.map(c =>
            c.id === first.id || c.id === second.id ? { ...c, matched: true, flipped: true } : c
          ));
          setFlippedIds([]);
          setIsChecking(false);
          const nextCombo = combo + 1;
          setCombo(nextCombo);
          playRef.current(nextCombo > 1 ? "combo" : "score");
          const newMatched = matchedPairs + 1;
          matchedPairsRef.current = newMatched;
          setMatchedPairs(newMatched);
          setGameAnnouncement(`Matched pair ${newMatched} of 8.`);
          if (newMatched === 8) {
            setGameOver(true);
            const finalElapsed = elapsedRef.current;
            setElapsed(finalElapsed);
            playRef.current("powerup");
            saveScoreRef.current(movesRef.current, finalElapsed);
          }
        }, 280);
        revealTimersRef.current.add(timer);
      } else {
        const timer = setTimeout(() => {
          revealTimersRef.current.delete(timer);
          setCards(prev => prev.map(c =>
            c.id === first.id || c.id === second.id ? { ...c, flipped: false } : c
          ));
          setFlippedIds([]);
          setIsChecking(false);
          setCombo(0);
          playRef.current("hit");
          setGameAnnouncement("Cards did not match.");
        }, 760);
        revealTimersRef.current.add(timer);
      }
    }
  }, [cards, flippedIds, isChecking, gameOver, matchedPairs, moves, combo]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  if (gameOver) {
    const points = calculateMemoryPoints(moves, elapsed);
    return (
      <div className="text-center py-6">
        <div className="sr-only" role="status" aria-live="polite">{gameAnnouncement}</div>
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
        {saveError && xpResult && (
          <button
            type="button"
            onClick={() => saveScoreRef.current(moves, elapsed)}
            className="mt-2 rounded-lg border border-primary/30 px-3 py-2 text-xs font-medium text-primary"
          >
            Retry XP award
          </button>
        )}
        {highScore > 0 && (
          <p className="text-xs text-muted-foreground mt-2">Best: {highScore} pts</p>
        )}
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="sr-only" role="status" aria-live="polite">{gameAnnouncement}</div>
      <p className="mb-3 text-center text-xs text-muted-foreground">
        Scoring: 100 minus 2 points per move and 1 point per elapsed second, minimum 10.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-semibold">Memory Match</span>
          {combo > 1 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-cosmic-gold/15 text-cosmic-gold border border-cosmic-gold/30">
              {combo}x Combo
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">Moves: {moves}</span>
          <span className="text-muted-foreground">{formatTime(elapsed)}</span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="min-h-10 min-w-10 px-2 rounded-lg border border-border inline-flex items-center justify-center"
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
        {cards.map(card => (
          <button
            key={card.id}
            onClick={() => flipCard(card.id)}
            disabled={card.flipped || card.matched || isChecking}
            aria-label={card.matched ? `Matched card ${card.emoji}` : card.flipped ? `Face up card ${card.emoji}` : `Hidden card ${card.id + 1}`}
            aria-pressed={card.flipped || card.matched}
            className={`aspect-square min-h-[60px] rounded-xl text-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
              card.flipped || card.matched
                ? "bg-primary/20 border border-primary/40 scale-100"
                : "bg-muted/30 border border-border/40 hover:bg-muted/50"
            } ${card.matched ? "opacity-80 ring-1 ring-cosmic-gold/30" : ""}`}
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