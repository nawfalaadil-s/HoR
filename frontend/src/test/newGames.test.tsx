// Developer: Nawfal Aadil S (Co-Founder)
import { describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import SimonSays, { nextSimonSequence } from "@/games/SimonSays";
import DrunkenRunner, { runnerBalanceStep } from "@/games/DrunkenRunner";
import CrazyGoat, { calculateGoatScore } from "@/games/CrazyGoat";
import MischiefGoose, { moveGoose } from "@/games/MischiefGoose";
import MemeBattle, { calculateMemeScore } from "@/games/MemeBattle";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    loading: false,
  }),
}));

const noop = vi.fn();

afterEach(() => cleanup());

describe("new mini-game mechanics", () => {
  it("builds Simon sequences and starts with four accessible pads", () => {
    const sequence = nextSimonSequence([0, 1], 3);
    expect(sequence).toHaveLength(3);
    expect(sequence.slice(0, 2)).toEqual([0, 1]);

    render(<SimonSays onScoreUpdate={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByRole("button", { name: "Gold pad" })).toBeInTheDocument();
  });

  it("calculates unstable runner balance and exposes touch controls", () => {
    expect(runnerBalanceStep(0, "left", 10)).toBe(-8);
    expect(runnerBalanceStep(0, "right", -10)).toBe(8);

    render(<DrunkenRunner onScoreUpdate={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Start run" }));
    expect(screen.getByRole("button", { name: "Lean left" })).toHaveClass("min-h-11");
    expect(screen.getByRole("button", { name: "Lean right" })).toHaveClass("min-h-11");
  });

  it("awards growing Crazy Goat combo points", () => {
    expect(calculateGoatScore(30, 0, true)).toBe(45);
    expect(calculateGoatScore(45, 2, true)).toBe(70);
    expect(calculateGoatScore(30, 4, false)).toBe(30);

    render(<CrazyGoat onScoreUpdate={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Start chaos" }));
    expect(screen.getByRole("button", { name: "Headbutt" })).toBeInTheDocument();
  });

  it("moves the goose within the 5x5 grid and supports distraction", () => {
    expect(moveGoose({ x: 0, y: 0 }, -1, 0)).toEqual({ x: 0, y: 0 });
    expect(moveGoose({ x: 4, y: 4 }, 1, 1)).toEqual({ x: 4, y: 4 });
    expect(moveGoose({ x: 2, y: 2 }, -1, 1)).toEqual({ x: 1, y: 3 });

    render(<MischiefGoose onScoreUpdate={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Start mission" }));
    expect(screen.getByRole("button", { name: "Move up" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Distract guard" })).toBeInTheDocument();
  });

  it("uses transparent deterministic Meme Battle scoring and replay", () => {
    expect(calculateMemeScore(5, 3, 10)).toBe(20);
    expect(calculateMemeScore(2, 5, 10)).toBe(2);

    render(<MemeBattle onScoreUpdate={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Start battle" }));
    expect(screen.getByText("Round 1/5")).toBeInTheDocument();
  });
});
