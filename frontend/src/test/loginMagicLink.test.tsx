// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "@/pages/Login";
import { supabase } from "@/services/supabaseClient";

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    loading: false,
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/services/supabaseClient", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signInWithOAuth: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      resend: vi.fn(),
    },
  },
}));

describe("Login Google OAuth & Password Auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/login");
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: "google", url: "https://accounts.google.com/o/oauth2/v2/auth" },
      error: null,
    } as never);
  });

  it("renders Google OAuth without Apple or Magic Link and triggers signInWithOAuth to /login", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
      </MemoryRouter>
    );

    const googleBtn = screen.getByRole("button", { name: /Continue with Google/i });
    expect(googleBtn).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Apple/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Magic link/i })).not.toBeInTheDocument();

    // Non-email identifier triggers explicit Supabase-bridged email guidance
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: "just_a_username" },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "Pass1234!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Sign in$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Local password login is not supported for Supabase-bridged accounts/i)).toBeInTheDocument();
    });

    fireEvent.click(googleBtn);
    await waitFor(() => {
      expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
          queryParams: { prompt: "select_account" },
        },
      });
    });
  }, 10000);

  it("displays clean Google OAuth cancellation error from query params without expired-link UI", async () => {
    window.history.replaceState(null, "", "/login?error=access_denied&error_description=User+denied+access");
    render(
      <MemoryRouter initialEntries={["/login?error=access_denied&error_description=User+denied+access"]}>
        <Login />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Google sign-in was cancelled/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Request new verification link/i)).not.toBeInTheDocument();
  });
});
