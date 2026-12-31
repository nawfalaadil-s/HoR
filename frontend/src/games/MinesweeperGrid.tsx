// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useRef, useState } from "react";
import { Flag, RefreshCw, Trophy, Volume2, VolumeX } from "lucide-react";
import { useGameAudio } from "./audioSfx";
import type { GameProps } from "./types";

const SIZE = 8;
const MINES = 10;

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

function createEmptyGrid(): Cell[][] {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 })),
  );
}

function populateMines(safeR: number, safeC: number): Cell[][] {
  const g = createEmptyGrid();
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * SIZE);
    const c = Math.floor(Math.random() * SIZE);
    // Guarantee first-click cell + immediate 3x3 zone is safe when possible
    if ((Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) || g[r][c].mine) continue;
    g[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (g[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && g[nr][nc].mine) count++;
        }
      }
      g[r][c].adjacent = count;
    }
  }
  return g;
}

export default function MinesweeperGrid({ onStartSession, onGameOver, onScoreSubmit, onScoreUpdate }: GameProps) {
  const { muted, toggleMute, play } = useGameAudio();
  const playRef = useRef(play);
  playRef.current = play;

  const [grid, setGrid] = useState<Cell[][]>(createEmptyGrid);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<"idle" | "playing" | "won" | "lost">("idle");
  const [score, setScore] = useState(0);
  const initializedMinesRef = useRef(false);
  const startRef = useRef(Date.now());

  const startNewGame = useCallback(async () => {
    await onStartSession?.();
    initializedMinesRef.current = false;
    startRef.current = Date.now();
    setGrid(createEmptyGrid());
    setScore(0);
    setStatus("playing");
    playRef.current("click");
  }, [onStartSession]);

  const finish = useCallback(
    (finalScore: number, won: boolean) => {
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      setScore(finalScore);
      setStatus(won ? "won" : "lost");
      playRef.current(won ? "powerup" : "gameover");
      onGameOver?.(finalScore, elapsed);
      void onScoreSubmit?.({ score: finalScore, durationSeconds: elapsed, metadata: { won } });
      onScoreUpdate?.(finalScore);
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

  const toggleFlagAt = (r: number, c: number) => {
    if (status === "won" || status === "lost") return;
    const working = grid.map((row) => row.map((cell) => ({ ...cell })));
    if (!working[r][c].revealed) {
      working[r][c].flagged = !working[r][c].flagged;
      playRef.current("flip");
      setGrid(working);
    }
  };

  const revealCell = (r: number, c: number) => {
    if (status === "won" || status === "lost") return;
    let working = grid.map((row) => row.map((cell) => ({ ...cell })));
    if (status === "idle") {
      void onStartSession?.();
      startRef.current = Date.now();
      setStatus("playing");
    }

    if (flagMode) {
      if (!working[r][c].revealed) {
        working[r][c].flagged = !working[r][c].flagged;
        playRef.current("flip");
        setGrid(working);
      }
      return;
    }

    if (!initializedMinesRef.current) {
      working = populateMines(r, c);
      initializedMinesRef.current = true;
    }

    if (working[r][c].flagged) return;

    // Chord reveal: clicking an already revealed number whose adjacent flags match adjacent mines reveals neighbors
    const targets: [number, number][] = [];
    if (working[r][c].revealed && working[r][c].adjacent > 0) {
      let adjFlags = 0;
      const unflaggedNeighbors: [number, number][] = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && (dr !== 0 || dc !== 0)) {
            if (working[nr][nc].flagged) adjFlags++;
            else if (!working[nr][nc].revealed) unflaggedNeighbors.push([nr, nc]);
          }
        }
      }
      if (adjFlags === working[r][c].adjacent) {
        targets.push(...unflaggedNeighbors);
      } else {
        return;
      }
    } else if (!working[r][c].revealed) {
      targets.push([r, c]);
    } else {
      return;
    }

    for (const [tr, tc] of targets) {
      if (working[tr][tc].mine) {
        working.forEach((row) =>
          row.forEach((cell) => {
            if (cell.mine) cell.revealed = true;
          }),
        );
        setGrid(working);
        finish(score, false);
        return;
      }
    }

    const queue: [number, number][] = [...targets];
    while (queue.length > 0) {
      const [cr, cc] = queue.shift()!;
      if (working[cr][cc].revealed || working[cr][cc].flagged || working[cr][cc].mine) continue;
      working[cr][cc].revealed = true;
      if (working[cr][cc].adjacent === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !working[nr][nc].revealed) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    const revealedCount = working.flat().filter((cell) => cell.revealed && !cell.mine).length;
    const totalSafe = SIZE * SIZE - MINES;
    const nextScore = revealedCount * 15;
    setScore(nextScore);
    setGrid(working);
    playRef.current("hit");

    if (revealedCount >= totalSafe) {
      finish(nextScore + 250, true);
    }
  };

  const flaggedCount = grid.flat().filter((c) => c.flagged).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Mines left: {Math.max(0, MINES - flaggedCount)}</span>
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
          <button
            type="button"
            onClick={() => setFlagMode((v) => !v)}
            className={`min-h-11 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 ${
              flagMode ? "bg-cosmic-gold/20 border-cosmic-gold text-cosmic-gold" : "border-border text-muted-foreground"
            }`}
          >
            <Flag size={13} /> {flagMode ? "Flag On" : "Reveal"}
          </button>
          <button
            type="button"
            onClick={() => void startNewGame()}
            className="min-h-11 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> New Grid
          </button>
        </div>
      </div>

      {status === "won" && <p className="text-xs text-emerald-400 font-medium">All hazards cleared! Bonus +250 pts.</p>}
      {status === "lost" && <p className="text-xs text-rose-400 font-medium">Detonated hazard! Tap New Grid to retry.</p>}

      <div className="grid grid-cols-8 gap-1 sm:gap-1.5 max-w-[340px] mx-auto">
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => revealCell(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleFlagAt(r, c);
              }}
              aria-label={`Cell ${r + 1},${c + 1}`}
              className={`aspect-square min-h-[38px] rounded-md text-xs font-bold flex items-center justify-center border transition-colors ${
                cell.revealed
                  ? cell.mine
                    ? "bg-rose-600/80 border-rose-400 text-white"
                    : "bg-background/60 border-border/40 text-cosmic-gold"
                  : "bg-card hover:bg-muted border-border text-muted-foreground"
              }`}
            >
              {cell.revealed ? (cell.mine ? "💣" : cell.adjacent > 0 ? cell.adjacent : "") : cell.flagged ? "⚑" : ""}
            </button>
          )),
        )}
      </div>
    </div>
  );
}
