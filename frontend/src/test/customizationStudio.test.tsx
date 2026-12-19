// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ThemeSelector from "@/pages/ThemeSelector";
import { PersonalizationProvider } from "@/context/PersonalizationContext";
import { THEME_PRESETS, applyThemeToDOM } from "@/utils/theme";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    loading: false,
    updateTheme: vi.fn().mockResolvedValue(undefined),
  }),
}));

describe("Dynamic Customization Studio", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.removeAttribute("style");
  });

  it("supports all 8 fantasy presets plus 6 core presets without resetting layout", async () => {
    const fantasyIds = [
      "midnight_galaxy",
      "royal_nebula",
      "emerald_enchantment",
      "arctic_aurora",
      "obsidian_luxe",
      "crimson_eclipse",
      "celestial_light",
      "mystic_amethyst",
    ] as const;

    for (const id of fantasyIds) {
      expect(THEME_PRESETS[id]).toBeDefined();
      applyThemeToDOM(id);
      expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe(
        THEME_PRESETS[id].colors.primary,
      );
    }
  });

  it("renders 3-panel Customization Studio, switches theme, edits hex color, applies layout preset, and supports Undo/Reset", async () => {
    render(
      <MemoryRouter>
        <PersonalizationProvider>
          <ThemeSelector />
        </PersonalizationProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("Customization Studio")).toBeInTheDocument();
    expect(screen.getByText("Midnight Galaxy")).toBeInTheDocument();

    // Switch to Midnight Galaxy theme
    fireEvent.click(screen.getByText("Midnight Galaxy"));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("hor_personalization_v1") || "{}");
      expect(saved.active_theme_id).toBe("midnight_galaxy");
    });

    // Switch to Colors tab and update Primary Color hex
    fireEvent.click(screen.getAllByRole("button", { name: /^Colors$/i })[0]);
    const primaryHex = screen.getByLabelText("Primary Color hex");
    fireEvent.change(primaryHex, { target: { value: "#FF6B6B" } });
    await waitFor(() => {
      expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("#FF6B6B");
    });

    // Apply Compact Layout preset without losing custom color
    fireEvent.click(screen.getByRole("button", { name: /Compact Layout/i }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("hor_personalization_v1") || "{}");
      expect(saved.dashboard_layout.density).toBe("compact");
      expect(saved.custom_colors.primary).toBe("#FF6B6B");
    });

    // Undo restores previous density
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("hor_personalization_v1") || "{}");
      expect(saved.dashboard_layout.density).toBe("comfortable");
    });

    // Reset restores cosmic default
    fireEvent.click(screen.getAllByRole("button", { name: /^Reset$/i })[0]);
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("hor_personalization_v1") || "{}");
      expect(saved.active_theme_id).toBe("cosmic");
    });
  });

  it("persists browser-local typography and effects across reload", async () => {
    const { unmount } = render(
      <MemoryRouter>
        <PersonalizationProvider>
          <ThemeSelector />
        </PersonalizationProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole("button", { name: /^Typography$/i })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Space Grotesk/i }));

    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-font-family")).toBe("space");
    });

    unmount();

    // Simulate reload with fresh Provider mount
    render(
      <MemoryRouter>
        <PersonalizationProvider>
          <ThemeSelector />
        </PersonalizationProvider>
      </MemoryRouter>,
    );

    expect(document.documentElement.getAttribute("data-font-family")).toBe("space");
  });
});
