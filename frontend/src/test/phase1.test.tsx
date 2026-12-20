// Developer: Nawfal Aadil S (Co-Founder)
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Index from "@/pages/Index";

const mockSupabaseFrom = vi.fn();

vi.mock("@/services/supabaseClient", () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: (table: string) => mockSupabaseFrom(table),
  },
}));

describe("Phase 1 landing page fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows verified live counts and no invented game statistics", async () => {
    mockSupabaseFrom.mockImplementation((table: string) => ({
      select: vi.fn().mockResolvedValue({
        count: table === "profiles" ? 42 : 7,
        error: null,
      }),
    }));

    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText("42").length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText("7").length).toBeGreaterThan(0);
    expect(screen.getByText("Leaderboard entries")).toBeInTheDocument();
  });

  it("shows an honest unavailable fallback and offers retry", async () => {
    mockSupabaseFrom.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        count: null,
        error: { message: "unavailable" },
      }),
    });

    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(0);
    }, { timeout: 8000 });
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  }, 20000);

  it("links FAQ triggers to stable panels and updates expanded state", () => {
    mockSupabaseFrom.mockReturnValue({
      select: vi.fn().mockResolvedValue({ count: 1, error: null }),
    });

    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>,
    );

    const trigger = screen.getByRole("button", {
      name: "What is House of Ravana?",
    });
    const panelId = trigger.getAttribute("aria-controls");

    expect(panelId).toBeTruthy();
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    const panel = document.getElementById(panelId!);
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("hidden");

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("hidden");
  });
});
