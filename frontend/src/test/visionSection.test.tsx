import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { VisionSection } from "@/components/vision/VisionSection";
import {
  INITIAL_VISION_STATE,
  areAllActionsCompleted,
  visionReducer,
} from "@/components/vision/visionState";

describe("visionState reducer", () => {
  it("transitions from ambient to ready on EXPLORE", () => {
    const next = visionReducer(INITIAL_VISION_STATE, { type: "EXPLORE" });
    expect(next.phase).toBe("ready");
    expect(next.statusMessage).toBe("Choose an object to begin.");
  });

  it("ignores actions while still in ambient state", () => {
    const s1 = visionReducer(INITIAL_VISION_STATE, { type: "COMPLETE_CREATE" });
    const s2 = visionReducer(INITIAL_VISION_STATE, { type: "TRIGGER_DISCOVER" });
    expect(s1).toEqual(INITIAL_VISION_STATE);
    expect(s2).toEqual(INITIAL_VISION_STATE);
  });

  it("completes all three actions in any order and only combines after all three", () => {
    let state = visionReducer(INITIAL_VISION_STATE, { type: "EXPLORE" });

    state = visionReducer(state, { type: "TRIGGER_DISCOVER" });
    expect(state.completedActions.discover).toBe(true);
    expect(state.phase).toBe("ready");

    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "resonance" });
    expect(state.phase).toBe("connecting");
    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "origin" });
    expect(state.completedActions.connect).toBe(true);
    expect(state.phase).toBe("ready");

    state = visionReducer(state, { type: "COMPLETE_CREATE" });
    expect(areAllActionsCompleted(state.completedActions)).toBe(true);
    expect(state.phase).toBe("combining");

    state = visionReducer(state, { type: "FINISH_COMBINING" });
    expect(state.phase).toBe("completed");
  });

  it("cancels invalid same-conduit selection cleanly", () => {
    let state = visionReducer(INITIAL_VISION_STATE, { type: "EXPLORE" });
    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "origin" });
    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "origin" });

    expect(state.phase).toBe("ready");
    expect(state.selectedConduit).toBeNull();
    expect(state.completedActions.connect).toBe(false);
    expect(state.feedbackKind).toBe("invalid");
  });

  it("resets all interaction states on REPLAY", () => {
    let state = visionReducer(INITIAL_VISION_STATE, { type: "EXPLORE" });
    state = visionReducer(state, { type: "COMPLETE_CREATE" });
    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "origin" });
    state = visionReducer(state, { type: "SELECT_CONDUIT", conduit: "resonance" });
    state = visionReducer(state, { type: "TRIGGER_DISCOVER" });
    state = visionReducer(state, { type: "FINISH_COMBINING" });

    const replayed = visionReducer(state, { type: "REPLAY" });
    expect(replayed.phase).toBe("ready");
    expect(replayed.completedActions).toEqual({
      create: false,
      connect: false,
      discover: false,
    });
  });
});

describe("VisionSection component (non-3D dimensional SVG + canvas)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders Zone A intro, group-role SVG, and activates interactive controls on Explore", () => {
    render(
      <MemoryRouter>
        <VisionSection />
      </MemoryRouter>
    );

    expect(screen.getByText("VISION")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The world responds." })).toBeInTheDocument();
    expect(screen.getByText("What will you leave behind?")).toBeInTheDocument();
    expect(screen.getByText("Move. Explore. Make something happen.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Explore/i }));

    expect(screen.getByText(/Choose an object to begin\./)).toBeInTheDocument();
    expect(screen.getByTestId("vision-fragment")).toHaveAttribute("tabindex", "0");

    const sculptureGroup = screen.getByRole("group", {
      name: /Interactive Monolith and Sandalwood architectural composition/i,
    });
    expect(sculptureGroup.tagName.toLowerCase()).toBe("svg");
  });

  it("completes Create, Connect, Discover, shows verified CTA, and replays cleanly", () => {
    render(
      <MemoryRouter>
        <VisionSection />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /Explore/i }));

    // 1. Discover
    fireEvent.click(screen.getByTestId("vision-seal"));
    expect(screen.getByTestId("revealed-seal-core")).toBeInTheDocument();
    expect(screen.getByRole("note", { name: "Discovered inscription" })).toBeInTheDocument();

    // 2. Connect (invalid self-cancel then valid bridge)
    const origin = screen.getByTestId("conduit-origin");
    const resonance = screen.getByTestId("conduit-resonance");
    fireEvent.click(origin);
    fireEvent.click(origin);
    expect(screen.queryByTestId("conduit-bridge")).not.toBeInTheDocument();

    fireEvent.click(origin);
    fireEvent.click(resonance);
    expect(screen.getByTestId("conduit-bridge")).toBeInTheDocument();

    // 3. Create via keyboard Enter
    fireEvent.keyDown(screen.getByTestId("vision-fragment"), { key: "Enter" });
    expect(screen.getByTestId("seated-keystone")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(700);
    });

    const completedPanel = screen.getByTestId("vision-completed-panel");
    expect(completedPanel).toBeInTheDocument();
    expect(completedPanel).toHaveTextContent("You changed the shape of this world.");

    const cta = screen.getByRole("link", {
      name: /Explore what you can create at House of Ravana\./i,
    });
    expect(cta).toHaveAttribute("href", "/login?mode=signup");

    // Replay resets everything
    fireEvent.click(screen.getByRole("button", { name: /Replay/i }));
    expect(screen.queryByTestId("vision-completed-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("seated-keystone")).not.toBeInTheDocument();
    expect(screen.queryByTestId("conduit-bridge")).not.toBeInTheDocument();
    expect(screen.queryByTestId("revealed-seal-core")).not.toBeInTheDocument();
  });
});
