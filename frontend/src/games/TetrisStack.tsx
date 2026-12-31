// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play, RefreshCw, RotateCw, Shield, Trophy, Volume2, VolumeX } from "lucide-react";
import { useGameAudio } from "./audioSfx";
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
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;

  const [board, setBoard] = useState<number[][]>(emptyBoard);
  const [nextIdx, setNextIdx] = useState<number>(0);
  const [holdIdx, setHoldIdx] = useState<number | null>(null);
  const [flashRows, setFlashRows] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOverMsg, setGameOverMsg] = useState("");

  const activeRef = useRef({
    board: emptyBoard(),
    shape: SHAPES[0],
    shapeIdx: 0,
    nextIdx: 1,
    holdIdx: null as number | null,
    holdUsed: false,
    colorIdx: 1,
    x: 3,
    y: 0,
    score: 0,
    lines: 0,
    lockSteps: 0,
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

    // Compute ghost drop Y
    let ghostY = s.y;
    while (fits(s.board, s.shape, s.x, ghostY + 1)) {
      ghostY++;
    }
    if (ghostY !== s.y) {
      for (let r = 0; r < s.shape.length; r++) {
        for (let c = 0; c < s.shape[r].length; c++) {
          if (s.shape[r][c]) {
            const ny = ghostY + r;
            const nx = s.x + c;
            if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS && snap[ny][nx] === 0) {
              snap[ny][nx] = -1; // ghost marker
            }
          }
        }
      }
    }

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

  const spawnPieceByIndex = useCallback(
    (idx: number): boolean => {
      const s = activeRef.current;
      const shape = SHAPES[idx];
      const startX = Math.floor((COLS - shape[0].length) / 2);
      if (!fits(s.board, shape, startX, 0)) {
        if (!s.ended) {
          s.ended = true;
          setRunning(false);
          playRef.current("gameover");
          const elapsed = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
          setGameOverMsg(`Stack topped out — Final score ${s.score}`);
          onGameOver?.(s.score, elapsed);
          void onScoreSubmit?.({ score: s.score, durationSeconds: elapsed, metadata: { lines: s.lines } });
          onScoreUpdate?.(s.score);
        }
        return false;
      }
      s.shapeIdx = idx;
      s.shape = shape;
      s.colorIdx = idx + 1;
      s.x = startX;
      s.y = 0;
      s.lockSteps = 0;
      s.holdUsed = false;
      return true;
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

  const spawnNext = useCallback((): boolean => {
    const s = activeRef.current;
    const currentNext = s.nextIdx;
    const upcoming = Math.floor(Math.random() * SHAPES.length);
    s.nextIdx = upcoming;
    setNextIdx(upcoming);
    return spawnPieceByIndex(currentNext);
  }, [spawnPieceByIndex]);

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
    const clearedIndices: number[] = [];
    const remaining: number[][] = [];
    s.board.forEach((row, rIdx) => {
      if (row.every((v) => v > 0)) {
        clearedIndices.push(rIdx);
      } else {
        remaining.push(row);
      }
    });
    const cleared = clearedIndices.length;
    if (cleared > 0) {
      setFlashRows(clearedIndices);
      window.setTimeout(() => setFlashRows([]), 240);
      while (remaining.length < ROWS) {
        remaining.unshift(Array(COLS).fill(0));
      }
      s.board = remaining;
      const ptsTable = [0, 100, 260, 480, 800];
      const gained = ptsTable[Math.min(4, cleared)] + cleared * 25;
      s.score += gained;
      s.lines += cleared;
      setScore(s.score);
      setLines(s.lines);
      onScoreUpdate?.(gained);
      playRef.current(cleared >= 2 ? "combo" : "score");
    } else {
      s.score += 10;
      setScore(s.score);
      playRef.current("hit");
    }
    spawnNext();
    renderSnapshot();
  }, [onScoreUpdate, renderSnapshot, spawnNext]);

  const move = useCallback(
    (dx: number, dy: number) => {
      const s = activeRef.current;
      if (!running || paused || s.ended) return;
      if (fits(s.board, s.shape, s.x + dx, s.y + dy)) {
        s.x += dx;
        s.y += dy;
        s.lockSteps = 0;
        renderSnapshot();
      } else if (dy > 0) {
        // Lock delay tolerance (up to 1 extra tick before snapping)
        if (s.lockSteps < 1 && dx === 0) {
          s.lockSteps += 1;
        } else {
          lockPiece();
        }
      }
    },
    [running, paused, lockPiece, renderSnapshot],
  );

  const rotate = useCallback(() => {
    const s = activeRef.current;
    if (!running || paused || s.ended) return;
    const rot = rotateMatrix(s.shape);
    for (const kick of [0, -1, 1, -2]) {
      if (fits(s.board, rot, s.x + kick, s.y)) {
        s.shape = rot;
        s.x += kick;
        playRef.current("flip");
        renderSnapshot();
        return;
      }
    }
  }, [running, paused, renderSnapshot]);

  const hardDrop = useCallback(() => {
    const s = activeRef.current;
    if (!running || paused || s.ended) return;
    while (fits(s.board, s.shape, s.x, s.y + 1)) {
      s.y += 1;
    }
    s.lockSteps = 2;
    lockPiece();
  }, [running, paused, lockPiece]);

  const holdPiece = useCallback(() => {
    const s = activeRef.current;
    if (!running || paused || s.ended || s.holdUsed) return;
    const current = s.shapeIdx;
    if (s.holdIdx === null) {
      s.holdIdx = current;
      setHoldIdx(current);
      spawnNext();
    } else {
      const swapped = s.holdIdx;
      s.holdIdx = current;
      setHoldIdx(current);
      spawnPieceByIndex(swapped);
    }
    s.holdUsed = true;
    playRef.current("flip");
    renderSnapshot();
  }, [running, paused, spawnNext, spawnPieceByIndex, renderSnapshot]);

  const startGame = useCallback(async () => {
    await onStartSession?.();
    const first = Math.floor(Math.random() * SHAPES.length);
    const second = Math.floor(Math.random() * SHAPES.length);
    activeRef.current = {
      board: emptyBoard(),
      shape: SHAPES[first],
      shapeIdx: first,
      nextIdx: second,
      holdIdx: null,
      holdUsed: false,
      colorIdx: first + 1,
      x: 3,
      y: 0,
      score: 0,
      lines: 0,
      lockSteps: 0,
      startedAt: Date.now(),
      ended: false,
    };
    setHoldIdx(null);
    setNextIdx(second);
    setScore(0);
    setLines(0);
    setGameOverMsg("");
    setPaused(false);
    setRunning(true);
    playRef.current("click");
    renderSnapshot();
  }, [onStartSession, renderSnapshot]);

  useEffect(() => {
    if (!running || paused) return;
    const speedMs = Math.max(170, 480 - Math.min(260, activeRef.current.lines * 18));
    const timer = window.setInterval(() => move(0, 1), speedMs);
    return () => window.clearInterval(timer);
  }, [running, paused, move, lines]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!running || paused) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(-1, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        move(1, 0);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        move(0, 1);
      } else if (e.key === "ArrowUp" || e.key === "r") {
        e.preventDefault();
        rotate();
      } else if (e.key === " ") {
        e.preventDefault();
        hardDrop();
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        holdPiece();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, paused, move, rotate, hardDrop, holdPiece]);

  const renderMiniPreview = (idx: number | null, label: string) => (
    <div className="p-2.5 rounded-xl border border-border/60 bg-card/60 flex flex-col items-center gap-1.5 min-w-[74px]">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      {idx === null ? (
        <span className="text-[11px] text-muted-foreground/60 py-2">Empty</span>
      ) : (
        <div
          className="grid gap-0.5"
          style={{ gridTemplateColumns: `repeat(${SHAPES[idx][0].length}, 12px)` }}
        >
          {SHAPES[idx].flatMap((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className="w-3 h-3 rounded-[2px]"
                style={{ backgroundColor: cell ? PIECE_COLORS[idx] : "transparent" }}
              />
            )),
          )}
        </div>
      )}
    </div>
  );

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
              className="min-h-11 px-3 rounded-xl border border-border text-xs inline-flex items-center gap-1"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              {paused ? "Resume" : "Pause"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void startGame()}
            className="min-h-11 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> {running ? "Restart" : "Start Stack"}
          </button>
        </div>
      </div>

      {gameOverMsg && <p className="text-xs text-cosmic-gold font-medium">{gameOverMsg}</p>}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <div className="flex sm:flex-col gap-2">
          {renderMiniPreview(holdIdx, "Hold (C)")}
          {renderMiniPreview(nextIdx, "Next")}
        </div>

        <div
          className="grid gap-[2px] p-2 rounded-xl border border-border bg-[#120B16]"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          aria-label="Tetris Stack Board"
        >
          {board.map((row, r) =>
            row.map((val, c) => {
              const isFlashing = flashRows.includes(r);
              const isGhost = val === -1;
              return (
                <div
                  key={`${r}-${c}`}
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] transition-colors ${isFlashing ? "ring-2 ring-white brightness-150" : ""}`}
                  style={{
                    backgroundColor: val > 0 ? PIECE_COLORS[(val - 1) % PIECE_COLORS.length] : "rgba(255,255,255,0.03)",
                    border: isGhost ? "1px dashed rgba(198,161,91,0.55)" : "1px solid rgba(255,255,255,0.04)",
                  }}
                />
              );
            }),
          )}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
        <button type="button" onClick={() => move(-1, 0)} aria-label="Move left" className="min-h-11 rounded-xl border border-border bg-card flex items-center justify-center active:bg-primary/20">
          <ArrowLeft size={16} />
        </button>
        <button type="button" onClick={rotate} aria-label="Rotate piece" className="min-h-11 rounded-xl border border-border bg-card flex items-center justify-center active:bg-primary/20">
          <RotateCw size={16} />
        </button>
        <button type="button" onClick={holdPiece} aria-label="Hold piece" className="min-h-11 rounded-xl border border-border bg-card flex items-center justify-center text-[11px] font-semibold active:bg-primary/20">
          <Shield size={15} />
        </button>
        <button type="button" onClick={() => move(1, 0)} aria-label="Move right" className="min-h-11 rounded-xl border border-border bg-card flex items-center justify-center active:bg-primary/20">
          <ArrowRight size={16} />
        </button>
        <button type="button" onClick={hardDrop} aria-label="Hard drop" className="min-h-11 rounded-xl bg-cosmic-gold/15 border border-cosmic-gold/40 text-cosmic-gold flex items-center justify-center text-xs font-semibold active:bg-cosmic-gold/30">
          <ArrowDown size={15} />
        </button>
      </div>
    </div>
  );
}
