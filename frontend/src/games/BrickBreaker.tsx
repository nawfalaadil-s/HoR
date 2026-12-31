// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RefreshCw, ArrowLeft, ArrowRight, Trophy } from "lucide-react";
import type { GameProps } from "./types";

const W = 420;
const H = 360;
const PADDLE_W = 84;
const PADDLE_H = 12;
const BALL_R = 7;
const ROWS = 4;
const COLS = 7;

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  points: number;
  color: string;
}

function buildBricks(): Brick[] {
  const colors = ["#C6A15B", "#D4886A", "#A97883", "#641E36"];
  const gap = 8;
  const padX = 16;
  const bw = Math.floor((W - padX * 2 - gap * (COLS - 1)) / COLS);
  const bricks: Brick[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: padX + c * (bw + gap),
        y: 34 + r * 24,
        w: bw,
        h: 16,
        alive: true,
        points: (ROWS - r) * 25,
        color: colors[r % colors.length],
      });
    }
  }
  return bricks;
}

export default function BrickBreaker({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [statusMsg, setStatusMsg] = useState("Break all citadel bricks to clear waves.");

  const stateRef = useRef({
    paddleX: W / 2 - PADDLE_W / 2,
    ballX: W / 2,
    ballY: H - 48,
    vx: 3.1,
    vy: -3.2,
    bricks: buildBricks(),
    score: 0,
    lives: 3,
    startedAt: 0,
    moveLeft: false,
    moveRight: false,
    ended: false,
  });

  const finishGame = useCallback(
    (finalScore: number, won: boolean) => {
      const s = stateRef.current;
      if (s.ended) return;
      s.ended = true;
      setRunning(false);
      setPaused(false);
      const elapsed = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
      setStatusMsg(won ? `Wave cleared! Score ${finalScore}` : `Game Over — Score ${finalScore}`);
      onGameOver?.(finalScore, elapsed);
      void onScoreSubmit?.({ score: finalScore, durationSeconds: elapsed, metadata: { won } });
      onScoreUpdate?.(finalScore);
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

  const startNewGame = useCallback(async () => {
    await onStartSession?.();
    stateRef.current = {
      paddleX: W / 2 - PADDLE_W / 2,
      ballX: W / 2,
      ballY: H - 48,
      vx: 3.1,
      vy: -3.2,
      bricks: buildBricks(),
      score: 0,
      lives: 3,
      startedAt: Date.now(),
      moveLeft: false,
      moveRight: false,
      ended: false,
    };
    setScore(0);
    setLives(3);
    setPaused(false);
    setRunning(true);
    setStatusMsg("Active round");
  }, [onStartSession]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;

    ctx.fillStyle = "#160d19";
    ctx.fillRect(0, 0, W, H);

    for (const b of s.bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }

    ctx.fillStyle = "#E8DCC4";
    ctx.fillRect(s.paddleX, H - 24, PADDLE_W, PADDLE_H);

    ctx.beginPath();
    ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = "#F7F4EF";
    ctx.fill();
  }, []);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") stateRef.current.moveLeft = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") stateRef.current.moveRight = true;
      if (e.key === " " && running) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") stateRef.current.moveLeft = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") stateRef.current.moveRight = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [running]);

  useEffect(() => {
    if (!running || paused) return;
    let raf = 0;
    const step = () => {
      const s = stateRef.current;
      if (s.moveLeft) s.paddleX = Math.max(8, s.paddleX - 6);
      if (s.moveRight) s.paddleX = Math.min(W - PADDLE_W - 8, s.paddleX + 6);

      s.ballX += s.vx;
      s.ballY += s.vy;

      if (s.ballX - BALL_R <= 0 || s.ballX + BALL_R >= W) s.vx *= -1;
      if (s.ballY - BALL_R <= 0) s.vy = Math.abs(s.vy);

      // Paddle bounce
      if (
        s.vy > 0 &&
        s.ballY + BALL_R >= H - 24 &&
        s.ballY - BALL_R <= H - 24 + PADDLE_H &&
        s.ballX >= s.paddleX &&
        s.ballX <= s.paddleX + PADDLE_W
      ) {
        const hitOffset = (s.ballX - (s.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
        s.vx = Math.max(-5, Math.min(5, hitOffset * 4.5));
        s.vy = -Math.abs(s.vy);
      }

      // Bricks collision
      for (const b of s.bricks) {
        if (!b.alive) continue;
        if (
          s.ballX + BALL_R >= b.x &&
          s.ballX - BALL_R <= b.x + b.w &&
          s.ballY + BALL_R >= b.y &&
          s.ballY - BALL_R <= b.y + b.h
        ) {
          b.alive = false;
          s.vy *= -1;
          s.score += b.points;
          setScore(s.score);
          break;
        }
      }

      if (s.bricks.every((b) => !b.alive)) {
        drawFrame();
        finishGame(s.score + 200, true);
        return;
      }

      if (s.ballY - BALL_R > H) {
        s.lives -= 1;
        setLives(s.lives);
        if (s.lives <= 0) {
          drawFrame();
          finishGame(s.score, false);
          return;
        }
        s.ballX = W / 2;
        s.ballY = H - 48;
        s.vx = 3.1;
        s.vy = -3.2;
      }

      drawFrame();
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [running, paused, drawFrame, finishGame]);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    stateRef.current.paddleX = Math.max(8, Math.min(W - PADDLE_W - 8, relX - PADDLE_W / 2));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Lives: {lives}</span>
        </div>
        <div className="flex items-center gap-2">
          {running && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium inline-flex items-center gap-1.5"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              {paused ? "Resume" : "Pause"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void startNewGame()}
            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} />
            {running ? "Restart" : "Start Brick Breaker"}
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerMove={(e) => handlePointerMove(e.clientX)}
        className="w-full max-w-[440px] mx-auto rounded-xl border border-border touch-none block bg-[#160d19]"
        aria-label="Brick Breaker game board"
      />

      <div className="flex justify-center gap-3 md:hidden">
        <button
          type="button"
          onPointerDown={() => { stateRef.current.moveLeft = true; }}
          onPointerUp={() => { stateRef.current.moveLeft = false; }}
          onPointerLeave={() => { stateRef.current.moveLeft = false; }}
          className="min-h-11 px-6 rounded-xl border border-border bg-card flex items-center gap-2 text-xs font-medium"
          aria-label="Move paddle left"
        >
          <ArrowLeft size={16} /> Left
        </button>
        <button
          type="button"
          onPointerDown={() => { stateRef.current.moveRight = true; }}
          onPointerUp={() => { stateRef.current.moveRight = false; }}
          onPointerLeave={() => { stateRef.current.moveRight = false; }}
          className="min-h-11 px-6 rounded-xl border border-border bg-card flex items-center gap-2 text-xs font-medium"
          aria-label="Move paddle right"
        >
          Right <ArrowRight size={16} />
        </button>
      </div>

      <p className="text-center text-xs text-muted-foreground">{statusMsg} · Arrow keys / A-D or drag/tap to move.</p>
    </div>
  );
}
