// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

const W = 420;
const H = 360;
const BASE_PADDLE_W = 84;
const PADDLE_H = 12;
const BALL_R = 7;
const ROWS = 4;
const COLS = 7;

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  points: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  size: number;
}

interface PowerUp {
  x: number;
  y: number;
  vy: number;
  kind: "expand" | "life";
}

function buildBricks(): Brick[] {
  const colors = ["#C6A15B", "#D4886A", "#A97883", "#641E36"];
  const gap = 8;
  const padX = 16;
  const bw = Math.floor((W - padX * 2 - gap * (COLS - 1)) / COLS);
  const bricks: Brick[] = [];
  for (let r = 0; r < ROWS; r++) {
    const isArmored = r === 0;
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: padX + c * (bw + gap),
        y: 34 + r * 24,
        w: bw,
        h: 16,
        hp: isArmored ? 2 : 1,
        maxHp: isArmored ? 2 : 1,
        points: (ROWS - r) * 25,
        color: colors[r % colors.length],
      });
    }
  }
  return bricks;
}

export default function BrickBreaker({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;

  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [statusMsg, setStatusMsg] = useState("Break all bricks — top row is 2-hit armored!");

  const stateRef = useRef({
    paddleX: W / 2 - BASE_PADDLE_W / 2,
    paddleW: BASE_PADDLE_W,
    expandTimer: 0,
    ballX: W / 2,
    ballY: H - 48,
    vx: 195,
    vy: -205,
    bricks: buildBricks(),
    particles: [] as Particle[],
    powerUps: [] as PowerUp[],
    trail: [] as { x: number; y: number }[],
    shake: 0,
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
      playRef.current(won ? "powerup" : "gameover");
      const elapsed = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
      setStatusMsg(won ? `Wave cleared! Score ${finalScore}` : `Game Over — Score ${finalScore}`);
      onGameOver?.(finalScore, elapsed);
      void onScoreSubmit?.({ score: finalScore, durationSeconds: elapsed, metadata: { won } });
      onScoreUpdate?.(finalScore);
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = stateRef.current;
    ctx.save();
    if (s.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
    }

    ctx.fillStyle = "#120B16";
    ctx.fillRect(0, 0, W, H);

    // Subtle cosmic backdrop lines
    ctx.strokeStyle = "rgba(198,161,91,0.06)";
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Bricks
    for (const b of s.bricks) {
      if (b.hp <= 0) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      if (b.hp > 1) {
        ctx.strokeStyle = "#F5F0E6";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Power-ups
    for (const pu of s.powerUps) {
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = pu.kind === "expand" ? "#5BA385" : "#E11D48";
      ctx.fill();
      ctx.fillStyle = "#F5F0E6";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pu.kind === "expand" ? "W" : "+", pu.x, pu.y + 0.5);
    }

    // Particles
    for (const p of s.particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Paddle
    ctx.fillStyle = s.expandTimer > 0 ? "#5BA385" : "#C6A15B";
    ctx.beginPath();
    ctx.roundRect(s.paddleX, H - 26, s.paddleW, PADDLE_H, 6);
    ctx.fill();

    // Ball motion trail
    s.trail.forEach((pt, idx) => {
      const ratio = (idx + 1) / (s.trail.length + 1);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, BALL_R * ratio * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(198,161,91,${ratio * 0.35})`;
      ctx.fill();
    });

    // Ball
    ctx.beginPath();
    ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = "#F5F0E6";
    ctx.shadowColor = "#C6A15B";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }, []);

  const startNewGame = useCallback(async () => {
    await onStartSession?.();
    stateRef.current = {
      paddleX: W / 2 - BASE_PADDLE_W / 2,
      paddleW: BASE_PADDLE_W,
      expandTimer: 0,
      ballX: W / 2,
      ballY: H - 48,
      vx: 195 * (Math.random() > 0.5 ? 1 : -1),
      vy: -205,
      bricks: buildBricks(),
      particles: [],
      powerUps: [],
      trail: [],
      shake: 0,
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
    setStatusMsg("Active wave — slide or use arrows to deflect!");
    playRef.current("click");
    drawScene();
  }, [onStartSession, drawScene]);

  useEffect(() => {
    drawScene();
  }, [drawScene]);

  useEffect(() => {
    if (!running || paused) return;

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;

      if (s.expandTimer > 0) {
        s.expandTimer -= dt;
        if (s.expandTimer <= 0) {
          s.paddleW = BASE_PADDLE_W;
        }
      }
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 24);

      const paddleSpeed = 340;
      if (s.moveLeft) s.paddleX = Math.max(8, s.paddleX - paddleSpeed * dt);
      if (s.moveRight) s.paddleX = Math.min(W - s.paddleW - 8, s.paddleX + paddleSpeed * dt);

      s.trail.push({ x: s.ballX, y: s.ballY });
      if (s.trail.length > 7) s.trail.shift();

      s.ballX += s.vx * dt;
      s.ballY += s.vy * dt;

      if (s.ballX <= BALL_R) {
        s.ballX = BALL_R;
        s.vx = Math.abs(s.vx);
        playRef.current("hit");
      } else if (s.ballX >= W - BALL_R) {
        s.ballX = W - BALL_R;
        s.vx = -Math.abs(s.vx);
        playRef.current("hit");
      }
      if (s.ballY <= BALL_R) {
        s.ballY = BALL_R;
        s.vy = Math.abs(s.vy);
        playRef.current("hit");
      }

      // Paddle bounce
      const paddleTop = H - 26;
      if (
        s.vy > 0 &&
        s.ballY + BALL_R >= paddleTop &&
        s.ballY - BALL_R <= paddleTop + PADDLE_H &&
        s.ballX >= s.paddleX - 4 &&
        s.ballX <= s.paddleX + s.paddleW + 4
      ) {
        const hitRatio = (s.ballX - (s.paddleX + s.paddleW / 2)) / (s.paddleW / 2);
        const speed = Math.min(390, Math.hypot(s.vx, s.vy) * 1.02);
        const angle = hitRatio * (Math.PI / 3);
        s.vx = speed * Math.sin(angle);
        s.vy = -Math.abs(speed * Math.cos(angle));
        s.ballY = paddleTop - BALL_R;
        playRef.current("hit");
      }

      // Brick collision
      for (const b of s.bricks) {
        if (b.hp <= 0) continue;
        if (s.ballX + BALL_R > b.x && s.ballX - BALL_R < b.x + b.w && s.ballY + BALL_R > b.y && s.ballY - BALL_R < b.y + b.h) {
          b.hp -= 1;
          s.vy = -s.vy;
          s.shake = b.hp === 0 ? 5 : 2.5;
          if (b.hp === 0) {
            s.score += b.points;
            setScore(s.score);
            onScoreUpdate?.(b.points);
            playRef.current("score");
            for (let i = 0; i < 8; i++) {
              const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
              const spd = 60 + Math.random() * 110;
              s.particles.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                alpha: 1,
                color: b.color,
                size: 4,
              });
            }
            if (Math.random() < 0.22) {
              s.powerUps.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                vy: 115,
                kind: Math.random() < 0.65 ? "expand" : "life",
              });
            }
          } else {
            playRef.current("hit");
          }
          break;
        }
      }

      // Update power-ups
      s.powerUps = s.powerUps.filter((pu) => {
        pu.y += pu.vy * dt;
        const caught =
          pu.y + 9 >= paddleTop &&
          pu.y - 9 <= paddleTop + PADDLE_H &&
          pu.x >= s.paddleX - 6 &&
          pu.x <= s.paddleX + s.paddleW + 6;
        if (caught) {
          playRef.current("powerup");
          if (pu.kind === "expand") {
            s.paddleW = Math.min(132, BASE_PADDLE_W + 38);
            s.expandTimer = 8;
          } else {
            s.lives = Math.min(5, s.lives + 1);
            setLives(s.lives);
          }
          return false;
        }
        return pu.y < H + 16;
      });

      // Update particles
      s.particles = s.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 2.2;
        return p.alpha > 0;
      });

      if (s.bricks.every((b) => b.hp <= 0)) {
        finishGame(s.score + s.lives * 50, true);
        drawScene();
        return;
      }

      if (s.ballY > H + BALL_R) {
        s.lives -= 1;
        setLives(s.lives);
        s.shake = 7;
        if (s.lives <= 0) {
          finishGame(s.score, false);
          drawScene();
          return;
        }
        playRef.current("hit");
        s.ballX = W / 2;
        s.ballY = H - 48;
        s.trail = [];
        s.vx = 195 * (Math.random() > 0.5 ? 1 : -1);
        s.vy = -205;
      }

      drawScene();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [running, paused, finishGame, onScoreUpdate, drawScene]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") stateRef.current.moveLeft = true;
      if (e.key === "ArrowRight" || e.key === "d") stateRef.current.moveRight = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") stateRef.current.moveLeft = false;
      if (e.key === "ArrowRight" || e.key === "d") stateRef.current.moveRight = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / Math.max(1, rect.width);
    const localX = (clientX - rect.left) * scaleX;
    stateRef.current.paddleX = Math.max(
      8,
      Math.min(W - stateRef.current.paddleW - 8, localX - stateRef.current.paddleW / 2),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Lives: {"♥".repeat(Math.max(0, lives))}</span>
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
          {running && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="min-h-11 px-3 rounded-xl border border-border text-xs inline-flex items-center gap-1.5"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              {paused ? "Resume" : "Pause"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void startNewGame()}
            className="min-h-11 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> {running ? "Restart" : "Start Brick Breaker"}
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{statusMsg}</p>

      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          className="rounded-xl border border-border/70 max-w-full aspect-[7/6] bg-[#120B16] touch-none"
          aria-label="Brick Breaker game canvas"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:hidden">
        <button
          type="button"
          onTouchStart={() => {
            stateRef.current.moveLeft = true;
          }}
          onTouchEnd={() => {
            stateRef.current.moveLeft = false;
          }}
          onMouseDown={() => {
            stateRef.current.moveLeft = true;
          }}
          onMouseUp={() => {
            stateRef.current.moveLeft = false;
          }}
          className="min-h-12 py-3 rounded-xl border border-border bg-card flex items-center justify-center gap-2 text-sm active:bg-primary/20"
        >
          <ArrowLeft size={18} /> Left
        </button>
        <button
          type="button"
          onTouchStart={() => {
            stateRef.current.moveRight = true;
          }}
          onTouchEnd={() => {
            stateRef.current.moveRight = false;
          }}
          onMouseDown={() => {
            stateRef.current.moveRight = true;
          }}
          onMouseUp={() => {
            stateRef.current.moveRight = false;
          }}
          className="min-h-12 py-3 rounded-xl border border-border bg-card flex items-center justify-center gap-2 text-sm active:bg-primary/20"
        >
          Right <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
