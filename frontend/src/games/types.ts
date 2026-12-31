// Developer: Nawfal Aadil S (Co-Founder)
export interface GameScorePayload {
  score: number;
  durationSeconds: number;
  metadata?: Record<string, unknown>;
}

export interface GameProps {
  onStartSession?: () => Promise<void> | void;
  onGameOver?: (score: number, durationSeconds: number) => void;
  onScoreSubmit?: (payload: GameScorePayload) => Promise<void> | void;
  /** Legacy compatibility callback used by older pages & unit tests */
  onScoreUpdate?: (points: number) => void;
}
