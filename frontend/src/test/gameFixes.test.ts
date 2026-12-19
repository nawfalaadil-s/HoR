// Developer: Nawfal Aadil S (Co-Founder)
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getNextDirection, hasCollision } from "@/games/SnakeGame";
import { calculateMemoryPoints } from "@/games/MemoryMatch";
import { calculateTriviaPoints, getTriviaQuestionCount, createTriviaRound } from "@/games/TriviaGame";
import { submitGameXp } from "@/games/gameRewards";

const { rpcMock, transactionQueryMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  transactionQueryMock: vi.fn(),
}));

vi.mock("@/services/supabaseClient", () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: (...args: unknown[]) => transactionQueryMock(...args),
            })),
          })),
        })),
      })),
    })),
  },
}));

describe("game correctness helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks reverse snake directions", () => {
    expect(getNextDirection({ x: 1, y: 0 }, { x: -1, y: 0 })).toBeNull();
    expect(getNextDirection({ x: 1, y: 0 }, { x: 0, y: 1 })).toEqual({ x: 0, y: 1 });
  });

  it("detects wall and self collisions", () => {
    expect(hasCollision([{ x: 5, y: 5 }], { x: 5, y: 5 }, 20)).toBe(true);
    expect(hasCollision([{ x: 5, y: 5 }], { x: -1, y: 5 }, 20)).toBe(true);
    expect(hasCollision([{ x: 5, y: 5 }], { x: 6, y: 5 }, 20)).toBe(false);
  });

  it("calculates memory and trivia scores consistently", () => {
    expect(calculateMemoryPoints(8, 20)).toBe(64);
    expect(calculateMemoryPoints(100, 500)).toBe(10);
    expect(calculateTriviaPoints(1)).toBe(15);
    expect(calculateTriviaPoints(20)).toBe(10);
    expect(getTriviaQuestionCount()).toBeGreaterThanOrEqual(20);
    expect(createTriviaRound()).toHaveLength(5);
  });

  it("confirms XP awarded for a session", async () => {
    rpcMock.mockResolvedValue({ error: null });
    transactionQueryMock.mockResolvedValue({
      data: { xp_awarded: 40 },
      error: null,
    });

    const result = await submitGameXp("user-1", "snake", 40, "session-1");
    expect(result).toMatchObject({
      attemptedXp: 40,
      awardedXp: 40,
      status: "awarded",
    });
  });

  it("reports session idempotency as already awarded", async () => {
    rpcMock.mockResolvedValue({ error: { message: "duplicate request" } });
    transactionQueryMock.mockResolvedValue({
      data: { xp_awarded: 25 },
      error: null,
    });

    const result = await submitGameXp("user-1", "memory", 25, "session-2");
    expect(result.status).toBe("already_awarded");
    expect(result.awardedXp).toBe(25);
  });

  it("reports cooldown rejection without claiming XP", async () => {
    rpcMock.mockResolvedValue({ error: { message: "Game XP cooldown active" } });
    transactionQueryMock.mockResolvedValue({ data: null, error: null });

    const result = await submitGameXp("user-1", "trivia", 50, "session-3");
    expect(result.status).toBe("cooldown");
    expect(result.attemptedXp).toBe(50);
    expect(result.awardedXp).toBe(0);
  });

  it("reports the daily XP cap and zero awarded XP", async () => {
    rpcMock.mockResolvedValue({ error: null });
    transactionQueryMock.mockResolvedValue({ data: null, error: null });

    const result = await submitGameXp("user-1", "trivia", 75, "session-4");
    expect(result.status).toBe("daily_cap");
    expect(result.awardedXp).toBe(0);
  });

  it("does not award zero XP for a zero-score Trivia round", async () => {
    rpcMock.mockClear();
    const result = await submitGameXp("user-1", "trivia", 0, "session-zero");
    expect(rpcMock).not.toHaveBeenCalled();
    expect(result.attemptedXp).toBe(0);
    expect(result.awardedXp).toBe(0);
  });

  it("maps new games to supported XP categories and preserves session idempotency", async () => {
    rpcMock.mockResolvedValue({ error: null });
    transactionQueryMock.mockResolvedValue({
      data: { xp_awarded: 50 },
      error: null,
    });

    await submitGameXp("user-1", "simon", 50, "simon-session");
    expect(rpcMock).toHaveBeenCalledWith("award_game_xp", expect.objectContaining({
      p_game_name: "memory",
      p_session_id: "simon-session",
    }));

    await submitGameXp("user-1", "runner", 50, "runner-session");
    expect(rpcMock).toHaveBeenCalledWith("award_game_xp", expect.objectContaining({
      p_game_name: "snake",
      p_session_id: "runner-session",
    }));

    await submitGameXp("user-1", "goose", 50, "goose-session");
    expect(rpcMock).toHaveBeenCalledWith("award_game_xp", expect.objectContaining({
      p_game_name: "trivia",
      p_session_id: "goose-session",
    }));
  });
});
