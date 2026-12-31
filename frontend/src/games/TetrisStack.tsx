// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play, RefreshCw, RotateCw, Trophy } from "lucide-react";
import type { GameProps } from "./types";

const COLS = 10;
const ROWS = 18;
const SHAPES: number[][][] = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
];
const PIECE_COLORS = ["#C6A15B", "#A81830", "#5BA385", "#9BB8D3", "#D4886A", "#B68A48", "#8C4A68"];

function emptyBoard(): number[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function rotateMatrix(mat: number[][]): number[][] {
  return mat[0].map((_, c) => mat.map((row) => row[c]).reverse());
}

export default function TetrisStack({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const [board, setBoard] = useState<number[][]>(emptyBoard);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOverMsg, setGameOverMsg] = useState("");

  const activeRef = useRef({
    board: emptyBoard(),
    shape: SHAPES[0],
    colorIdx: 1,
    x: 3,
    y: 0,
    score: 0,
    lines: 0,
    startedAt: 0,
    ended: false,
  });

  const fits = (b: number[][], shape: number[][], px: number, py: number) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && b[ny][nx] !== 0) return false;
      }
    }
    return true;
  };

  const renderSnapshot = useCallback(() => {
    const s = activeRef.current;
    const snap = s.board.map((row) => [...row]);
    for (let r = 0; r < s.shape.length; r++) {
      for (let c = 0; c < s.shape[r].length; c++) {
        if (s.shape[r][c]) {
          const ny = s.y + r;
          const nx = s.x + c;
          if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
            snap[ny][nx] = s.colorIdx;
          }
        }
      }
    }
    setBoard(snap);
  }, []);

  const spawnNext = useCallback((): boolean => {
    const s = activeRef.current;
    const idx = Math.floor(Math.random() * SHAPES.length);
    const shape = SHAPES[idx];
    const startX = Math.floor((COLS - shape[0].length) / 2);
    if (!fits(s.board, shape, startX, 0)) {
      if (!s.ended) {
        s.ended = true;
        setRunning(false);
        const elapsed = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
        setGameOverMsg(`Stack topped out — Final score ${s.score}`);
        onGameOver?.(s.score, elapsed);
        void onScoreSubmit?.({ score: s.score, durationSeconds: elapsed, metadata: { lines: s.lines } });
        onScoreUpdate?.(s.score);
      }
      return false;
    }
    s.shape = shape;
    s.colorIdx = idx + 1;
    s.x = startX;
    s.y = 0;
    return true;
  }, [onGameOver, onScoreSubmit, onScoreUpdate]);

  const lockPiece = useCallback(() => {
    const s = activeRef.current;
    for (let r = 0; r < s.shape.length; r++) {
      for (let c = 0; c < s.shape[r].length; c++) {
        if (s.shape[r][c]) {
          const ny = s.y + r;
          const nx = s.x + c;
          if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
            s.board[ny][nx] = s.colorIdx;
          }
        }
      }
    }
    const kept = s.board.filter((row) => row.some((v) => v === 0));
    const cleared = ROWS - kept.length;
    while (kept.length < ROWS) kept.unshift(Array(COLS).fill(0));
    s.board = kept;
    if (cleared > 0) {
      s.lines += cleared;
      s.score += [0, 100, 300, 500, 800][cleared] ?? cleared * 200;
    } else {
      s.score += 10;
    }
    setScore(s.score);
    setLines(s.lines);
    if (spawnNext()) renderSnapshot();
  }, [renderSnapshot, spawnNext]);

  const move = useCallback(
    (dx: number, dy: number) => {
      if (!running || paused) return;
      const s = activeRef.current;
      if (fits(s.board, s.shape, s.x + dx, s.y + dy)) {
        s.x += dx;
        s.y += dy;
        renderSnapshot();
      } else if (dy === 1) {
        lockPiece();
      }
    },
    [running, paused, lockPiece, renderSnapshot],
  );

  const rotate = useCallback(() => {
    if (!running || paused) return;
    const s = activeRef.current;
    const rotated = rotateMatrix(s.shape);
    if (fits(s.board, rotated, s.x, s.y)) {
      s.shape = rotated;
      renderSnapshot();
    }
  }, [running, paused, renderSnapshot]);

  const hardDrop = useCallback(() => {
    if (!running || paused) return;
    const s = activeRef.current;
    while (fits(s.board, s.shape, s.x, s.y + 1)) s.y += 1;
    lockPiece();
  }, [running, paused, lockPiece]);

  const startNewGame = useCallback(async () => {
    await onStartSession?.();
    activeRef.current = {
      board: emptyBoard(),
      shape: SHAPES[0],
      colorIdx: 1,
      x: 3,
      y: 0,
      score: 0,
      lines: 0,
      startedAt: Date.now(),
      ended: false,
    };
    setScore(0);
    setLines(0);
    setGameOverMsg("");
    setPaused(false);
    setRunning(true);
    spawnNext();
    renderSnapshot();
  }, [onStartSession, renderSnapshot, spawnNext]);

  useEffect(() => {
    if (!running || paused) return;
    const speed = Math.max(160, 520 - Math.floor(lines / 5) * 40);
    const id = window.setInterval(() => move(0, 1), speed);
    return () => window.clearInterval(id);
  }, [running, paused, lines, move]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!running) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); move(-1, 0); }
      else if (e.key === "ArrowRight") { e.preventDefault(); move(1, 0); }
      else if (e.key === "ArrowDown") { e.preventDefault(); move(0, 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); rotate(); }
      else if (e.key === " ") { e.preventDefault(); hardDrop(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, move, rotate, hardDrop]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Lines: {lines}</span>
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
            <RefreshCw size={14} /> {running ? "Restart" : "Start Tetris Stack"}
          </button>
        </div>
      </div>

      <div
        className="mx-auto grid gap-0.5 p-2 rounded-xl border border-border bg-[#140d18] w-fit"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Tetris Stack board"
      >
        {board.flatMap((row, rIdx) =>
          row.map((cell, cIdx) => (
            <div
              key={`${rIdx}-${cIdx}`}
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-[3px] border border-white/5"
              style={{ backgroundColor: cell > 0 ? PIECE_COLORS[(cell - 1) % PIECE_COLORS.length] : "#1f1524" }}
            />
          )),
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => move(-1, 0)} className="min-h-11 px-3.5 rounded-xl border border-border bg-card" aria-label="Move piece left">
          <ArrowLeft size={16} />
        </button>
        <button type="button" onClick={() => rotate()} className="min-h-11 px-3.5 rounded-xl border border-border bg-card" aria-label="Rotate piece">
          <RotateCw size={16} />
        </button>
        <button type="button" onClick={() => move(0, 1)} className="min-h-11 px-3.5 rounded-xl border border-border bg-card" aria-label="Soft drop">
          <ArrowDown size={16} />
        </button>
        <button type="button" onClick={() => move(1, 0)} className="min-h-11 px-3.5 rounded-xl border border-border bg-card" aria-label="Move piece right">
          <ArrowRight size={16} />
        </button>
        <button type="button" onClick={() => hardDrop()} className="min-h-11 px-3.5 rounded-xl bg-primary/20 border border-primary/40 text-xs font-semibold">
          Drop
        </button>
      </div>

      {gameOverMsg && <p className="text-center text-xs text-cosmic-gold font-medium">{gameOverMsg}</p>}
    </div>
  );
}
