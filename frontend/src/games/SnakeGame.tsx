// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect, useRef, useCallback, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { RefreshCw, Trophy, Zap, Pause, Play, Loader2, Volume2, VolumeX } from "lucide-react";
import { createGameSessionId, submitGameXp, type GameXpResult } from "./gameRewards";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

// ── Types ─────────────────────────────────────────────────────────────────────
interface Pos { x: number; y: number; }

// ── Constants ─────────────────────────────────────────────────────────────────
const COLS_DESKTOP = 30;
const COLS_MOBILE  = 20;
const CELL         = 18;          // px per cell (canvas scales to container)
const TICK_MS      = 140;         // base speed ms (~7 FPS base, max 15 FPS at 66ms)
const MIN_TICK     = 66;          // 66ms = 15 FPS cap
const SPEED_STEP   = 8;           // ms faster per 50 pts
const LS_KEY       = "snake_hs";

const UP:    Pos = { x:  0, y: -1 };
const DOWN:  Pos = { x:  0, y:  1 };
const LEFT:  Pos = { x: -1, y:  0 };
const RIGHT: Pos = { x:  1, y:  0 };

function isMobile() { return window.innerWidth < 768; }
function cols()     { return isMobile() ? COLS_MOBILE : COLS_DESKTOP; }

function randFood(snake: Pos[], gridCols: number): Pos {
  let p: Pos;
  do { p = { x: Math.floor(Math.random() * gridCols), y: Math.floor(Math.random() * gridCols) }; }
  while (snake.some(s => s.x === p.x && s.y === p.y));
  return p;
}

function opposite(a: Pos, b: Pos) { return a.x === -b.x && a.y === -b.y; }

export function getNextDirection(current: Pos, requested: Pos): Pos | null {
  return opposite(requested, current) ? null : requested;
}

export function hasCollision(snake: Pos[], head: Pos, gridCols: number): boolean {
  if (head.x < 0 || head.x >= gridCols || head.y < 0 || head.y >= gridCols) return true;
  return snake.some(seg => seg.x === head.x && seg.y === head.y);
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function SnakeGame({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const { user } = useAuth();
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;
  const gameStartedAtRef = useRef<number>(Date.now());
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const wrapRef    = useRef<HTMLDivElement>(null);
  const stateRef   = useRef({
    snake:    [{ x: 10, y: 10 }] as Pos[],
    food:     { x: 15, y: 15 }   as Pos,
    bonus:    null               as (Pos & { ttl: number }) | null,
    dir:      RIGHT               as Pos,
    nextDir:  RIGHT               as Pos,
    score:    0,
    running:  false,
    paused:   false,
    over:     false,
    gridCols: COLS_DESKTOP,
  });
  const timerRef  = useRef<number | null>(null);
  const tickMsRef = useRef(TICK_MS);

  // React state only for re-rendering UI overlays
  const [phase, setPhase]     = useState<"idle" | "playing" | "paused" | "over">("idle");
  const [score, setScore]     = useState(0);
  const [saving, setSaving]   = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [xpResult, setXpResult] = useState<GameXpResult | null>(null);
  const [gameAnnouncement, setGameAnnouncement] = useState("");
  const sessionIdRef = useRef<string | null>(null);
  const [highScore, setHighScore] = useState(() => {
    try { return parseInt(localStorage.getItem(LS_KEY) ?? "0", 10) || 0; } catch (_e) { return 0; }
  });

  // Refs for callbacks used inside tick (avoids stale closures)
  const endGameRef = useRef<(finalScore: number) => void>((_f: number) => {});

  // ── Canvas draw ─────────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { snake, food, bonus, gridCols } = stateRef.current;
    const size = gridCols * CELL;
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    // Resize canvas with devicePixelRatio for sharp mobile/retina rendering
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = "rgba(10,12,16,0.95)";
    ctx.fillRect(0, 0, size, size);

    // Grid dots
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < gridCols; x++)
      for (let y = 0; y < gridCols; y++)
        ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 2, 2);

    // Gold ember bonus orb
    if (bonus) {
      const bx = bonus.x * CELL + CELL / 2;
      const by = bonus.y * CELL + CELL / 2;
      ctx.beginPath();
      ctx.arc(bx, by, CELL / 2 - 1, 0, Math.PI * 2);
      ctx.fillStyle = "#C6A15B";
      ctx.shadowColor = "#C6A15B";
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Food
    const fx = food.x * CELL + CELL / 2;
    const fy = food.y * CELL + CELL / 2;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL / 2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Snake
    snake.forEach((seg, i) => {
      const r = Math.max(2, CELL / 2 - 1);
      const sx = seg.x * CELL + 1;
      const sy = seg.y * CELL + 1;
      const sw = CELL - 2;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sw, r);
      if (i === 0) {
        ctx.fillStyle = "hsl(var(--primary))";
        ctx.shadowColor = "hsl(var(--primary))";
        ctx.shadowBlur = 8;
      } else {
        ctx.fillStyle = `hsla(var(--primary) / ${Math.max(0.3, 1 - i * 0.04)})`;
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }, []);

  // ── End game ────────────────────────────────────────────────────────────────
  const endGame = useCallback((finalScore: number) => {
    setPhase("over");
    setScore(finalScore);
    setGameAnnouncement(`Game over. Score ${finalScore} points.`);
    draw();
    const durationSec = Math.max(1, Math.round((Date.now() - gameStartedAtRef.current) / 1000));
    onGameOver?.(finalScore, durationSec);
    void onScoreSubmit?.({ score: finalScore, durationSeconds: durationSec });

    // High score
    setHighScore(prev => {
      const hs = Math.max(prev, finalScore);
      try { localStorage.setItem(LS_KEY, String(hs)); } catch (_e) { /* non-fatal */ }
      return hs;
    });

    // Supabase — award XP via RPC
    if (user?.id && finalScore > 0) {
      setSaving(true);
      setSaveError(null);
      const sessionId = sessionIdRef.current ?? createGameSessionId();
      sessionIdRef.current = sessionId;
      submitGameXp(user.id, "snake", finalScore, sessionId).then((result) => {
        setXpResult(result);
        if (result.awardedXp > 0) onScoreUpdate?.(result.awardedXp);
        if (result.status === "cooldown" || result.status === "daily_cap" || result.status === "unconfirmed") {
          setSaveError(result.message);
        }
        setSaving(false);
        setGameAnnouncement(result.message);
      }).catch((err: unknown) => {
        console.error("Failed to save score:", err);
        setSaveError("XP award could not be confirmed.");
        setSaving(false);
      });
    } else if (!user?.id) {
      setGameAnnouncement("Game complete. Sign in to save XP.");
    }
  }, [draw, user?.id, onScoreUpdate, onGameOver, onScoreSubmit]);

  // Keep endGameRef in sync so tick always calls latest endGame
  endGameRef.current = endGame;

  // ── Game tick ────────────────────────────────────────────────────────────────
  const tick = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || s.paused || s.over) return;

    s.dir = s.nextDir;
    const head: Pos = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };

    if (hasCollision(s.snake, head, s.gridCols)) {
      s.over = true; s.running = false;
      playRef.current("gameover");
      endGameRef.current(s.score);
      return;
    }

    const ate = head.x === s.food.x && head.y === s.food.y;
    const ateBonus = Boolean(s.bonus && head.x === s.bonus.x && head.y === s.bonus.y);
    s.snake = [head, ...s.snake];
    if (ate) {
      s.score += 10;
      s.food = randFood(s.snake, s.gridCols);
      playRef.current("score");
      if (!s.bonus && s.score % 50 === 0) {
        const b = randFood([...s.snake, s.food], s.gridCols);
        s.bonus = { ...b, ttl: 42 };
      }
      setScore(s.score);
      // Speed up every 50 pts
      if (s.score % 50 === 0) {
        tickMsRef.current = Math.max(MIN_TICK, tickMsRef.current - SPEED_STEP);
      }
    } else {
      s.snake.pop();
    }

    if (ateBonus) {
      s.score += 30;
      s.bonus = null;
      setScore(s.score);
      playRef.current("powerup");
    } else if (s.bonus) {
      s.bonus.ttl -= 1;
      if (s.bonus.ttl <= 0) s.bonus = null;
    }

    draw();
    timerRef.current = window.setTimeout(tick, tickMsRef.current);
  }, [draw]);

  // ── Start / restart ──────────────────────────────────────────────────────────
  const startGame = useCallback(() => {
    void onStartSession?.();
    gameStartedAtRef.current = Date.now();
    if (timerRef.current) clearTimeout(timerRef.current);
    const gridCols = cols();
    const initSnake: Pos[] = [{ x: Math.floor(gridCols / 2), y: Math.floor(gridCols / 2) }];
    tickMsRef.current = TICK_MS;
    Object.assign(stateRef.current, {
      snake:    initSnake,
      food:     randFood(initSnake, gridCols),
      bonus:    null,
      dir:      RIGHT,
      nextDir:  RIGHT,
      score:    0,
      running:  true,
      paused:   false,
      over:     false,
      gridCols,
    });
    setScore(0);
    setPhase("playing");
    setSaveError(null);
    setXpResult(null);
    sessionIdRef.current = createGameSessionId();
    setGameAnnouncement("Game started.");

    // Size canvas container to grid
    const canvas = canvasRef.current;
    if (canvas) {
      const size = gridCols * CELL;
      canvas.width  = size;
      canvas.height = size;
    }
    draw();
    timerRef.current = window.setTimeout(tick, tickMsRef.current);
  }, [draw, tick]);

  // ── Pause / resume ───────────────────────────────────────────────────────────
  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (!s.running && !s.paused) return;
    if (s.paused) {
      s.paused = false;
      setPhase("playing");
      timerRef.current = window.setTimeout(tick, tickMsRef.current);
    } else {
      s.paused = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      setPhase("paused");
    }
  }, [tick]);

  // ── Keyboard ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === " " || e.key === "Escape") { e.preventDefault(); togglePause(); return; }
      if (e.key === "Enter") {
        e.preventDefault();
        if (s.over || !s.running) { startGame(); return; }
      }
      const map: Record<string, Pos> = {
        ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT,
        w: UP, s: DOWN, a: LEFT, d: RIGHT,
      };
      const d = map[e.key];
      if (d && (s.running || s.paused)) {
        e.preventDefault();
        const next = getNextDirection(s.dir, d);
        if (next) s.nextDir = next;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePause, startGame]);

  useEffect(() => {
    const recoverFromVisibilityOrFocus = () => {
      if (document.hidden) {
        const s = stateRef.current;
        if (s.running && !s.paused) togglePause();
        setGameAnnouncement("Game paused while the window was hidden.");
      }
    };
    document.addEventListener("visibilitychange", recoverFromVisibilityOrFocus);
    window.addEventListener("blur", recoverFromVisibilityOrFocus);
    return () => {
      document.removeEventListener("visibilitychange", recoverFromVisibilityOrFocus);
      window.removeEventListener("blur", recoverFromVisibilityOrFocus);
    };
  }, [togglePause]);

  // ── Touch / swipe ────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let tx = 0, ty = 0;
    const onStart = (e: TouchEvent) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
    const onEnd   = (e: TouchEvent) => {
      const s = stateRef.current;
      if (!s.running || s.paused) return;
      const dx = e.changedTouches[0].clientX - tx;
      const dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      let d: Pos;
      if (Math.abs(dx) > Math.abs(dy)) d = dx > 0 ? RIGHT : LEFT;
      else                              d = dy > 0 ? DOWN  : UP;
      if (!opposite(d, s.dir)) s.nextDir = d;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend",   onEnd,   { passive: true });
    return () => { el.removeEventListener("touchstart", onStart); el.removeEventListener("touchend", onEnd); };
  }, []);

  // ── Cleanup on unmount ───────────────────────────────────────────────────────
  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  // ── Initial idle draw ────────────────────────────────────────────────────────
  useEffect(() => {
    const gridCols = cols();
    stateRef.current.gridCols = gridCols;
    const canvas = canvasRef.current;
    if (canvas) { canvas.width = gridCols * CELL; canvas.height = gridCols * CELL; }
    draw();
  }, [draw]);

  // ── Canvas container: scales to fill available width ─────────────────────────
  const gridCols = stateRef.current.gridCols || cols();
  const canvasSize = gridCols * CELL;

  return (
    <div className="py-2 select-none">
      <div className="sr-only" role="status" aria-live="polite">{gameAnnouncement}</div>
      {/* Score bar */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <Zap size={16} className="text-primary" />
          <span className="text-sm font-semibold">Snake</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 text-sm">
          <span className="text-muted-foreground">Best <span className="font-bold text-foreground">{highScore}</span></span>
          <span className="font-bold text-primary">{score} pts</span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="min-h-10 min-w-10 p-1.5 rounded-lg bg-muted hover:bg-muted/70 transition-colors inline-flex items-center justify-center"
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          {(phase === "playing" || phase === "paused") && (
            <button
              onClick={togglePause}
              className="p-1.5 rounded-lg bg-muted hover:bg-muted/70 transition-colors"
              aria-label={phase === "paused" ? "Resume" : "Pause"}
            >
              {phase === "paused" ? <Play size={14} /> : <Pause size={14} />}
            </button>
          )}
          {(phase === "playing" || phase === "paused") && (
            <button
              onClick={startGame}
              className="p-1.5 rounded-lg bg-muted hover:bg-muted/70 transition-colors"
              aria-label="Restart"
            >
              <RefreshCw size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Canvas wrapper — scales to container width */}
      <div ref={wrapRef} className="relative w-full overflow-hidden rounded-xl border border-border/30">
        <canvas
          ref={canvasRef}
          width={canvasSize}
          height={canvasSize}
          className="w-full h-auto block touch-none"
          aria-label="Snake game grid"
          role="img"
        />

        {/* Overlays */}
        {phase === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80  rounded-xl gap-4 p-6 text-center">
            <div className="text-5xl"></div>
            <h3 className="text-xl font-bold">Snake</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Eat food to grow. Avoid walls and yourself!
            </p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>⌨ Arrow keys / WASD to move</li>
              <li> Swipe on mobile</li>
              <li>⏸ Space or ESC to pause</li>
              <li> +10 pts per food · speed increases every 50</li>
            </ul>
            <button
              onClick={startGame}
              className="px-8 py-3 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-colors"
            >
              Play
            </button>
            {highScore > 0 && <p className="text-xs text-muted-foreground">High score: {highScore}</p>}
          </div>
        )}

        {phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70  rounded-xl gap-3">
            <p className="text-2xl font-bold">⏸ Paused</p>
            <button onClick={togglePause} className="px-6 py-2 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-colors flex items-center gap-2">
              <Play size={16} /> Resume
            </button>
          </div>
        )}

        {phase === "over" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/85  rounded-xl gap-3 text-center p-6">
            <Trophy size={40} className="text-yellow-400" />
            <h3 className="text-xl font-bold">Game Over</h3>
            <p className="text-4xl font-bold text-primary">{score}</p>
            <p className="text-sm text-muted-foreground">
              {score >= highScore && score > 0 ? " New high score!" : `Best: ${highScore}`}
            </p>
            {saving && <p className="text-xs text-muted-foreground flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Saving score...</p>}
            {saveError && <p className="text-xs text-red-400">{saveError}</p>}
            {saveError && xpResult && (
              <button
                type="button"
                onClick={() => {
                  if (!user?.id || score <= 0 || !sessionIdRef.current) return;
                  setSaving(true);
                  setSaveError(null);
                  submitGameXp(user.id, "snake", score, sessionIdRef.current).then((result) => {
                    setXpResult(result);
                    if (result.awardedXp > 0) onScoreUpdate?.(result.awardedXp);
                    setSaveError(result.status === "awarded" || result.status === "already_awarded" ? null : result.message);
                    setGameAnnouncement(result.message);
                    setSaving(false);
                  });
                }}
                className="rounded-lg border border-primary/30 px-3 py-2 text-xs font-medium text-primary"
              >
                Retry XP award
              </button>
            )}
            <button
              onClick={startGame}
              className="px-8 py-3 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <RefreshCw size={16} /> Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile d-pad (shown only on touch devices when playing) */}
      {(phase === "playing" || phase === "paused") && (
        <div className="mt-4 grid grid-cols-3 gap-2 max-w-[180px] mx-auto md:hidden">
          <span />
          <button aria-label="Move up" onPointerDown={() => { const s = stateRef.current; if (!opposite(UP, s.dir)) s.nextDir = UP; }}
            className="p-3 rounded-xl bg-muted active:bg-primary/30 flex items-center justify-center min-h-[44px] min-w-[44px]">▲</button>
          <span />
          <button aria-label="Move left" onPointerDown={() => { const s = stateRef.current; if (!opposite(LEFT, s.dir)) s.nextDir = LEFT; }}
            className="p-3 rounded-xl bg-muted active:bg-primary/30 flex items-center justify-center min-h-[44px] min-w-[44px]">◀</button>
          <button aria-label={phase === "paused" ? "Resume game" : "Pause game"} onPointerDown={togglePause}
            className="p-3 rounded-xl bg-muted active:bg-primary/30 flex items-center justify-center text-xs min-h-[44px] min-w-[44px]">
            {phase === "paused" ? "▶" : "⏸"}
          </button>
          <button aria-label="Move right" onPointerDown={() => { const s = stateRef.current; if (!opposite(RIGHT, s.dir)) s.nextDir = RIGHT; }}
            className="p-3 rounded-xl bg-muted active:bg-primary/30 flex items-center justify-center min-h-[44px] min-w-[44px]">▶</button>
          <span />
          <button aria-label="Move down" onPointerDown={() => { const s = stateRef.current; if (!opposite(DOWN, s.dir)) s.nextDir = DOWN; }}
            className="p-3 rounded-xl bg-muted active:bg-primary/30 flex items-center justify-center min-h-[44px] min-w-[44px]">▼</button>
          <span />
        </div>
      )}
    </div>
  );
}