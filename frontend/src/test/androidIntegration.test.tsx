import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { MobileChromeProvider, useMobileChrome } from "@/context/MobileChromeContext";
import CassieGuide from "@/pages/CassieGuide";
import { normalizeApiBase } from "@/services/apiClient";
import { handleIncomingAppUrl } from "@/services/nativeAuth";
import * as cassieApi from "@/services/cassieApi";
import { supabase } from "@/services/supabaseClient";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", email: "traveler@example.com" },
    profile: { user_id: "user-1", username: "nova_traveler", display_name: "Nova" },
    loading: false,
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/hooks/useLivingEngine", () => ({
  useLivingDashboard: () => ({ data: undefined }),
  useUserQuests: () => ({ data: undefined }),
}));

vi.mock("@/services/cassieApi", () => ({
  sendCassieMessage: vi.fn(),
  fetchCassieHistory: vi.fn().mockResolvedValue({ history: [], memory_consent: false, retention_days: 30 }),
  deleteCassieHistory: vi.fn().mockResolvedValue(undefined),
}));

function BottomNavHarness({ hideOnMount = false }: { hideOnMount?: boolean }) {
  const { setHideBottomNav } = useMobileChrome();
  return (
    <div>
      {hideOnMount && (
        <button type="button" onClick={() => setHideBottomNav(true)}>
          Enter Fullscreen
        </button>
      )}
      <MobileBottomNav />
    </div>
  );
}

describe("Android & Mobile Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the 5 primary mobile destinations and hides in fullscreen mode", () => {
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <MobileChromeProvider>
          <BottomNavHarness hideOnMount />
        </MobileChromeProvider>
      </MemoryRouter>
    );

    const nav = screen.getByRole("navigation", { name: /Mobile navigation/i });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Explore" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quests" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cassie" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Enter Fullscreen/i }));
    expect(screen.queryByRole("navigation", { name: /Mobile navigation/i })).not.toBeInTheDocument();
  });

  it("supports retrying failed Cassie messages from the mobile chat UI", async () => {
    vi.mocked(cassieApi.sendCassieMessage)
      .mockRejectedValueOnce(new Error("Network timeout"))
      .mockResolvedValueOnce({
        reply: "Welcome back! Here are your active quests.",
        session_id: "sess-1",
      });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/cassie-guide"]}>
          <MobileChromeProvider>
            <CassieGuide />
          </MobileChromeProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    const composer = screen.getByLabelText("Message Cassie");
    fireEvent.change(composer, { target: { value: "Check my quests" } });
    fireEvent.click(screen.getByRole("button", { name: /Send message to Cassie/i }));

    await waitFor(() => {
      expect(screen.getByText("Network timeout")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Retry failed message/i }));

    await waitFor(() => {
      expect(screen.getByText("Welcome back! Here are your active quests.")).toBeInTheDocument();
    });
  });

  it("normalizes relative and full HTTPS Render backend API bases", () => {
    expect(normalizeApiBase("/api/cassie")).toBe("/api/cassie");
    expect(normalizeApiBase("https://hor-api.onrender.com")).toBe("https://hor-api.onrender.com/api/cassie");
    expect(normalizeApiBase("https://hor-api.onrender.com/api/v1/")).toBe("https://hor-api.onrender.com/api/v1");
  });

  it("handles PKCE OAuth callbacks and deep links while ignoring untrusted URLs", async () => {
    const untrusted = await handleIncomingAppUrl("https://evil.example.com/phish?code=123");
    expect(untrusted.handled).toBe(false);

    (supabase.auth as unknown as { exchangeCodeForSession?: ReturnType<typeof vi.fn> }).exchangeCodeForSession = vi
      .fn()
      .mockResolvedValue({ data: { session: {} }, error: null });

    const oauthResult = await handleIncomingAppUrl("com.houseofravana.app://auth/callback?code=pkce_test_code");
    expect(oauthResult.handled).toBe(true);
    expect(oauthResult.navigateTo).toBe("/home");

    const postLink = await handleIncomingAppUrl("com.houseofravana.app://post/abc-123");
    expect(postLink).toEqual({ handled: true, navigateTo: "/post/abc-123" });
  });
});
