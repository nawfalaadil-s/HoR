import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Index from "@/pages/Index";

vi.mock("@/services/supabaseClient", () => ({
  isSupabaseConfigured: false,
  supabase: {
    from: vi.fn(),
  },
}));

describe("Landing page 6-section redesign interactions", () => {
  it("filters Discover lens, switches Cassie demo prompts, and filters FAQ", () => {
    render(
      <MemoryRouter>
        <Index />
      </MemoryRouter>
    );

    // Discover lens
    const playFilter = screen.getByRole("button", { name: /Play & Standing/i });
    fireEvent.click(playFilter);
    expect(playFilter).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Notes on leaving a useful record")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /All pillars/i }));
    expect(screen.getByText("Notes on leaving a useful record")).toBeInTheDocument();

    // Cassie demo prompt switcher
    const guildPrompt = screen.getByRole("button", { name: "How do guilds work?" });
    fireEvent.click(guildPrompt);
    expect(guildPrompt).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText(/Guilds are optional circles for shared interests/i)
    ).toBeInTheDocument();

    // FAQ search
    const searchInput = screen.getByRole("searchbox", {
      name: "Search frequently asked questions",
    });
    fireEvent.change(searchInput, { target: { value: "Cassie" } });
    expect(screen.getByText("Showing 1 of 6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "What is Cassie?" })).toBeInTheDocument();
  });
});
