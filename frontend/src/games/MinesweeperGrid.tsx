// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useRef, useState } from "react";
import { Flag, RefreshCw, Trophy } from "lucide-react";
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
    if ((r === safeR && c === safeC) || g[r][c].mine) continue;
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
  }, [onStartSession]);

  const finish = useCallback(
    (finalScore: number, won: boolean) => {
      const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      setScore(finalScore);
      setStatus(won ? "won" : "lost");
      onGameOver?.(finalScore, elapsed);
      void onScoreSubmit?.({ score: finalScore, durationSeconds: elapsed, metadata: { won } });
      onScoreUpdate?.(finalScore);
    },
    [onGameOver, onScoreSubmit, onScoreUpdate],
  );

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
        setGrid(working);
      }
      return;
    }

    if (!initializedMinesRef.current) {
      working = populateMines(r, c);
      initializedMinesRef.current = true;
    }

    if (working[r][c].flagged || working[r][c].revealed) return;

    if (working[r][c].mine) {
      working.forEach((row) => row.forEach((cell) => { if (cell.mine) cell.revealed = true; }));
      setGrid(working);
      const safeRevealed = working.flat().filter((x) => x.revealed && !x.mine).length;
      finish(safeRevealed * 15, false);
      return;
    }

    const queue: [number, number][] = [[r, c]];
    while (queue.length > 0) {
      const [cr, cc] = queue.shift()!;
      const target = working[cr][cc];
      if (target.revealed || target.mine || target.flagged) continue;
      target.revealed = true;
      if (target.adjacent === 0) {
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

    setGrid(working);
    const revealedSafe = working.flat().filter((x) => x.revealed && !x.mine).length;
    const nextScore = revealedSafe * 20;
    setScore(nextScore);
    if (revealedSafe === SIZE * SIZE - MINES) {
      finish(nextScore + 400, true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-cosmic-gold flex items-center gap-1.5">
            <Trophy size={15} /> Score: {score}
          </span>
          <span className="text-muted-foreground">Mines: {MINES}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFlagMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 ${
              flagMode ? "bg-cosmic-gold/20 border-cosmic-gold text-cosmic-gold" : "bg-card border-border"
            }`}
          >
            <Flag size={14} /> {flagMode ? "Flag Mode On" : "Flag"}
          </button>
          <button
            type="button"
            onClick={() => void startNewGame()}
            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} /> New Grid
          </button>
        </div>
      </div>

      <div
        className="mx-auto grid gap-1 w-fit p-2 rounded-xl border border-border bg-card"
        style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => revealCell(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                if (!cell.revealed && status === "playing") {
                  const next = grid.map((rw) => rw.map((cl) => ({ ...cl })));
                  next[r][c].flagged = !next[r][c].flagged;
                  setGrid(next);
                }
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md text-xs font-bold flex items-center justify-center border ${
                cell.revealed
                  ? cell.mine
                    ? "bg-destructive/30 border-destructive text-destructive"
                    : "bg-muted/40 border-border/50 text-foreground"
                  : "bg-secondary/50 border-border hover:border-primary/50"
              }`}
              aria-label={`Row ${r + 1} Col ${c + 1}`}
            >
              {cell.revealed ? (cell.mine ? "💣" : cell.adjacent > 0 ? cell.adjacent : "") : cell.flagged ? "🚩" : ""}
            </button>
          )),
        )}
      </div>

      {status === "won" && <p className="text-center text-xs text-green-400 font-semibold">Citadel grid cleared! Score: {score}</p>}
      {status === "lost" && <p className="text-center text-xs text-destructive font-semibold">Hazard triggered! Score: {score}</p>}
    </div>
  );
}
