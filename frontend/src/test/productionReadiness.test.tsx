// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PUBLIC_PROFILE_COLUMNS, SELF_PROFILE_COLUMNS } from "@/utils/profileSelect";
import { LanguageProvider, useLanguage } from "@/context/LanguageContext";
import { AccessibilityProvider, useAccessibility } from "@/context/AccessibilityContext";
import { PrivacySecuritySettings } from "@/components/PrivacySecuritySettings";
import FollowersPage from "@/pages/FollowersPage";
import PublicInfoPage from "@/pages/PublicInfoPage";
import * as privacyApi from "@/services/privacyApi";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", email: "user1@example.com" },
    profile: null,
    loading: false,
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/services/privacyApi", async () => {
  const actual = await vi.importActual<typeof import("@/services/privacyApi")>("@/services/privacyApi");
  return {
    ...actual,
    fetchPrivacyPreferences: vi.fn().mockResolvedValue({
      is_private: true,
      allow_messages_from: "friends",
      cassie_memory_consent: false,
      cassie_retention_days: 30,
      ai_provider_disclosure_accepted: true,
      updated_at: null,
    }),
    updatePrivacyPreferences: vi.fn().mockImplementation(async (patch) => ({
      is_private: true,
      allow_messages_from: "friends",
      cassie_memory_consent: false,
      cassie_retention_days: 30,
      ai_provider_disclosure_accepted: true,
      updated_at: "2026-12-03T12:00:00Z",
      ...patch,
    })),
    exportMyData: vi.fn().mockResolvedValue({
      blob: new Blob(['{"ok":true}'], { type: "application/json" }),
      filename: "export.json",
      data: { ok: true },
    }),
    deleteMyAccount: vi.fn().mockResolvedValue({
      deleted: true,
      django_deleted: true,
      supabase_deleted: true,
      message: "Deleted",
    }),
  };
});

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function LanguageProbe() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="home-label">{t("home")}</span>
      <span data-testid="privacy-label">{t("privacy")}</span>
      <button onClick={() => setLang("hi")}>Switch Hindi</button>
    </div>
  );
}

function A11yProbe() {
  const { applyPreferences } = useAccessibility();
  return (
    <button
      onClick={() =>
        applyPreferences({
          high_contrast: true,
          reduced_motion: true,
          large_text: true,
          text_size: "extra_large",
          simplified_interface: true,
        })
      }
    >
      Enable A11y
    </button>
  );
}

describe("Production Readiness & Regression Checks", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    delete document.documentElement.dataset.textSize;
  });

  it("never includes moderation or admin escalation fields in PUBLIC_PROFILE_COLUMNS", () => {
    const publicCols = PUBLIC_PROFILE_COLUMNS.split(",").map((c) => c.trim());
    for (const forbidden of ["is_admin", "is_moderator", "is_banned", "ban_reason", "warning_count"]) {
      expect(publicCols).not.toContain(forbidden);
    }
    expect(SELF_PROFILE_COLUMNS).toContain("user_id");
  });

  it("switches UI translations cleanly between English and Hindi", async () => {
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(screen.getByTestId("home-label").textContent).toBe("Home");

    fireEvent.click(screen.getByText("Switch Hindi"));
    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("hi");
      expect(screen.getByTestId("home-label").textContent).toBe("होम");
      expect(screen.getByTestId("privacy-label").textContent).toBe("गोपनीयता");
    });
  });

  it("applies real DOM classes for accessibility preferences", () => {
    render(
      <AccessibilityProvider>
        <A11yProbe />
      </AccessibilityProvider>
    );

    fireEvent.click(screen.getByText("Enable A11y"));

    expect(document.documentElement.classList.contains("a11y-high-contrast")).toBe(true);
    expect(document.documentElement.classList.contains("a11y-reduced-motion")).toBe(true);
    expect(document.documentElement.classList.contains("a11y-large-text")).toBe(true);
    expect(document.documentElement.classList.contains("a11y-simplified")).toBe(true);
    expect(document.documentElement.dataset.textSize).toBe("extra_large");
  });

  it("enforces DELETE verification in PrivacySecuritySettings before account deletion", async () => {
    render(
      <MemoryRouter>
        <PrivacySecuritySettings mode="security" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Download My Data (JSON)")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Request Account Deletion"));
    const confirmInput = screen.getByLabelText(/Type DELETE to confirm/i);
    const submitBtn = screen.getByRole("button", { name: /Permanently Delete My Account/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(confirmInput, { target: { value: "DELETE" } });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(privacyApi.deleteMyAccount).toHaveBeenCalledWith({
        confirm_text: "DELETE",
        password: undefined,
      });
    });
  });

  it("selects following tab when FollowersPage is mounted on /following/:userId", () => {
    render(
      <QueryClientProvider client={createClient()}>
        <MemoryRouter initialEntries={["/following/user-42"]}>
          <Routes>
            <Route path="/following/:userId" element={<FollowersPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    const followingBtn = screen.getByRole("button", { name: "following" });
    expect(followingBtn.className).toContain("bg-card");
  });

  it("displays accurate OpenAI and privacy disclosures without false E2EE/Anthropic claims", () => {
    const { container } = render(
      <MemoryRouter>
        <PublicInfoPage section="help" />
      </MemoryRouter>
    );
    expect(container.textContent).toContain("OpenAI (gpt-4o-mini)");
    expect(container.textContent).not.toContain("Claude");
    expect(container.textContent).not.toContain("End-to-end encrypted");
  });

  it("handles invalid JSON export payloads gracefully without crashing", async () => {
    const { exportMyData } = await vi.importActual<typeof import("@/services/privacyApi")>("@/services/privacyApi");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<html>bad gateway</html>", { status: 200, headers: { "Content-Type": "text/html" } })
    );
    await expect(exportMyData()).rejects.toThrow("Server returned invalid JSON export data.");
    fetchSpy.mockRestore();
  });
});
