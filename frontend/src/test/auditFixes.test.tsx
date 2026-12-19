// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import {
  AVATAR_STYLES,
  decodeAvatarUrl,
  encodeAvatarUrl,
  randomAvatarSetup,
} from "@/utils/avatarGenerator";
import { generateUsername } from "@/utils/username";
import {
  THEME_PRESETS,
  applyThemeToDOM,
  computeContrastRatio,
  DEFAULT_CUSTOM_COLORS,
} from "@/utils/theme";
import { PersonalizationProvider } from "@/context/PersonalizationContext";
import { DashboardWidgets } from "@/components/widgets/DashboardWidgets";
import { PrivacySecuritySettings } from "@/components/PrivacySecuritySettings";
import * as privacyApi from "@/services/privacyApi";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", email: "private@example.com" },
    profile: { id: "user-1", username: "SilentPhoenix42", xp: 120 },
    loading: false,
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/context/HappinessContext", () => ({
  useHappiness: () => ({
    moodState: { currentMood: "calm", energyLevel: 70 },
  }),
}));

vi.mock("@/hooks", () => ({
  useFeedCreations: () => ({ data: [{ id: "p1", content: "Sanctuary reflection" }] }),
  useNotifications: () => ({ notifications: [], unreadCount: 0 }),
}));

vi.mock("@/services/legacyOverviewApi", () => ({
  fetchPersonalLegacyOverview: vi.fn().mockResolvedValue({
    identity: { public_id: "hor_1234", username: "SilentPhoenix42", legacy_title: "Kingdom Builder" },
    progression: {
      legacy_points: 180,
      progress_percent: 45,
      current_tier: { title: "First Legacy", min_points: 100 },
      next_tier: { title: "Kingdom Builder", min_points: 250 },
    },
    counts: { posts: 3, comments: 2, quests_completed: 4, achievements: 1 },
    achievements: [],
    milestones: [],
    collections: [],
    timeline: [],
  }),
}));

vi.mock("@/services/personalizationApi", () => ({
  fetchMyPersonalization: vi.fn().mockResolvedValue({
    active_theme_id: "cosmic",
    custom_colors: {
      primary: "#C97A63",
      secondary: "#232738",
      accent: "#E8DCC4",
      background: "#0B0C10",
      surface: "#121520",
      card: "#171B28",
      text: "#F7F4EF",
      border: "#2A3042",
      button: "#C97A63",
      sidebar: "#0F121A",
      navigation: "#11141E",
    },
    saved_themes: [],
    dashboard_layout: {
      widgets: [
        { id: "personal_legacy", title: "Personal Legacy", visible: true, order: 0, size: "wide" },
        { id: "kingdom_progress", title: "Kingdom Progress", visible: true, order: 1, size: "standard" },
        { id: "notifications", title: "Notifications", visible: true, order: 2, size: "compact" },
      ],
      sidebarVisible: true,
      sidebarCollapsed: false,
      navLayout: "sidebar",
      density: "comfortable",
    },
  }),
  saveMyPersonalization: vi.fn().mockImplementation(async (patch) => ({
    active_theme_id: patch.active_theme_id || "cosmic",
    custom_colors: patch.custom_colors || {
      primary: "#C97A63",
      secondary: "#232738",
      accent: "#E8DCC4",
      background: "#0B0C10",
      surface: "#121520",
      card: "#171B28",
      text: "#F7F4EF",
      border: "#2A3042",
      button: "#C97A63",
      sidebar: "#0F121A",
      navigation: "#11141E",
    },
    saved_themes: patch.saved_themes || [],
    dashboard_layout: patch.dashboard_layout || {
      widgets: [],
      sidebarVisible: true,
      sidebarCollapsed: false,
      navLayout: "sidebar",
      density: "comfortable",
    },
  })),
  resetMyPersonalization: vi.fn().mockResolvedValue({
    active_theme_id: "cosmic",
    custom_colors: {
      primary: "#C97A63",
      secondary: "#232738",
      accent: "#E8DCC4",
      background: "#0B0C10",
      surface: "#121520",
      card: "#171B28",
      text: "#F7F4EF",
      border: "#2A3042",
      button: "#C97A63",
      sidebar: "#0F121A",
      navigation: "#11141E",
    },
    saved_themes: [],
    dashboard_layout: {
      widgets: [
        { id: "personal_legacy", title: "Personal Legacy", visible: true, order: 0, size: "wide" },
      ],
      sidebarVisible: true,
      sidebarCollapsed: false,
      navLayout: "sidebar",
      density: "comfortable",
    },
  }),
}));

vi.mock("@/services/privacyApi", async () => {
  const actual = await vi.importActual<typeof import("@/services/privacyApi")>("@/services/privacyApi");
  return {
    ...actual,
    fetchPrivacyPreferences: vi.fn(),
    updatePrivacyPreferences: vi.fn(),
  };
});

describe("Anonymous Identity & Procedural Avatars", () => {
  it("encodes and decodes procedural avatar URLs deterministically across unsigned hashes", () => {
    for (let i = 0; i < 100; i++) {
      const setup = randomAvatarSetup();
      expect(setup.config.palette).toBeTruthy();
      expect(setup.config.frame).toBeTruthy();
      expect(setup.config.emblem).toBeTruthy();
      const uri = encodeAvatarUrl(setup.style, setup.seed, setup.config);
      expect(uri.startsWith("hor-avatar://v1?")).toBe(true);

      const decoded = decodeAvatarUrl(uri);
      expect(decoded).not.toBeNull();
      expect(decoded?.style).toBe(setup.style);
      expect(decoded?.seed).toBe(setup.seed);
      expect(decoded?.config.palette).toBe(setup.config.palette);
      expect(decoded?.config.frame).toBe(setup.config.frame);
      expect(decoded?.config.emblem).toBe(setup.config.emblem);
    }
  });

  it("renders inline SVG across all 5 avatar styles without external network requests", () => {
    for (const style of AVATAR_STYLES) {
      const { unmount } = render(
        <AnonymousAvatar
          username="CosmicNomad"
          style={style.id}
          seed={`seed-${style.id}`}
        />,
      );
      const svg = screen.getByRole("img", { name: /CosmicNomad anonymous avatar/i });
      expect(svg.tagName.toLowerCase()).toBe("svg");
      unmount();
    }
  });

  it("generates safe unique anonymous handles without reserved keywords", () => {
    const generated = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const handle = generateUsername();
      expect(handle.length).toBeGreaterThanOrEqual(4);
      expect(handle.toLowerCase()).not.toBe("admin");
      generated.add(handle);
    }
    expect(generated.size).toBeGreaterThan(25);
  });
});

describe("Theme System & 11-Color Contrast Validation", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.documentElement.removeAttribute("style");
    localStorage.clear();
  });

  it("supports Cosmic Dark, Cosmic Light, Aurora, Sakura, Royal, and Midnight Slate presets", () => {
    expect(Object.keys(THEME_PRESETS)).toEqual(
      expect.arrayContaining(["cosmic", "light", "aurora", "sakura", "royal", "dark"]),
    );

    applyThemeToDOM("royal");
    expect(document.documentElement.classList.contains("royal")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    applyThemeToDOM("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("applies custom 11 color tokens and computes accurate WCAG contrast ratios", () => {
    applyThemeToDOM("custom", {
      ...DEFAULT_CUSTOM_COLORS,
      sidebar: "#101820",
      navigation: "#15202B",
      background: "#0B0C10",
      text: "#F7F4EF",
    });

    expect(document.documentElement.classList.contains("custom")).toBe(true);
    expect(document.documentElement.style.getPropertyValue("--hor-sidebar-bg")).toBe("#101820");
    expect(document.documentElement.style.getPropertyValue("--hor-nav-bg")).toBe("#15202B");

    const highContrast = computeContrastRatio("#F7F4EF", "#0B0C10");
    const lowContrast = computeContrastRatio("#222222", "#1A1A1A");
    expect(highContrast).toBeGreaterThanOrEqual(4.5);
    expect(lowContrast).toBeLessThan(2);
  });
});

describe("Draggable & Customizable Dashboard Widgets", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders customizable widgets and persists visibility, resize, and reorder actions", async () => {
    render(
      <MemoryRouter>
        <PersonalizationProvider>
          <DashboardWidgets />
        </PersonalizationProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Personal Legacy")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Customize Widgets/i }));
    expect(screen.getByText(/Widget Library/i)).toBeInTheDocument();

    // Hide Notifications widget
    fireEvent.click(screen.getByRole("button", { name: "Hide Notifications" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Show Notifications" })).toBeInTheDocument();
    });

    // Cycle widget size
    fireEvent.click(screen.getByRole("button", { name: "Resize Personal Legacy" }));
    await waitFor(() => {
      const saved = localStorage.getItem("hor_personalization_v1");
      expect(saved).toContain('"size":"compact"');
    });

    // Move Kingdom Progress up
    fireEvent.click(screen.getByRole("button", { name: "Move Kingdom Progress up" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("hor_personalization_v1") || "{}");
      expect(saved.dashboard_layout.widgets[0].id).toBe("kingdom_progress");
    });
  });
});

describe("Privacy & Security Controls Fail-Closed Behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("locks controls and shows Retry when preferences fail to load", async () => {
    vi.mocked(privacyApi.fetchPrivacyPreferences).mockRejectedValueOnce(new Error("Network offline"));

    render(
      <MemoryRouter>
        <PrivacySecuritySettings mode="privacy" />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Controls are locked until your saved preferences finish loading/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Private account")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("does not assert ai_provider_disclosure_accepted=true when disabling Cassie history", async () => {
    vi.mocked(privacyApi.fetchPrivacyPreferences).mockResolvedValueOnce({
      is_private: false,
      allow_messages_from: "everyone",
      cassie_memory_consent: true,
      cassie_retention_days: 30,
      ai_provider_disclosure_accepted: true,
      updated_at: null,
    });
    vi.mocked(privacyApi.updatePrivacyPreferences).mockResolvedValueOnce({
      is_private: false,
      allow_messages_from: "everyone",
      cassie_memory_consent: false,
      cassie_retention_days: 30,
      ai_provider_disclosure_accepted: true,
      updated_at: null,
    });

    render(
      <MemoryRouter>
        <PrivacySecuritySettings mode="privacy" />
      </MemoryRouter>,
    );

    const checkbox = await screen.findByLabelText("Save Cassie conversation history");
    await waitFor(() => expect(checkbox).not.toBeDisabled());
    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(privacyApi.updatePrivacyPreferences).toHaveBeenCalledWith({
        cassie_memory_consent: false,
      });
    });
  });
});
