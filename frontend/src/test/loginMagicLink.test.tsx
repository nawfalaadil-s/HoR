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
      signInWithOtp: vi.fn(),
      verifyOtp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      resend: vi.fn(),
    },
  },
}));

describe("Login Magic Link & Email OTP", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(supabase.auth.signInWithOtp).mockResolvedValue({ data: { user: null, session: null }, error: null } as never);
    vi.mocked(supabase.auth.verifyOtp).mockResolvedValue({ data: { user: null, session: null }, error: null } as never);
  });

  it("renders Google login without Apple and supports passwordless Magic Link / OTP", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /Google/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Apple/i })).not.toBeInTheDocument();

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

    fireEvent.click(screen.getByRole("tab", { name: /Magic link/i }));
    expect(screen.getByRole("heading", { name: /Sign in with a link/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Password$/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: "Reader@Example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send magic link & code/i }));

    await waitFor(() => {
      expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({
        email: "reader@example.com",
        options: {
          emailRedirectTo: window.location.origin,
          shouldCreateUser: true,
        },
      });
    });

    const otpInput = await screen.findByLabelText(/Email code/i);
    fireEvent.change(otpInput, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /Verify code/i }));

    await waitFor(() => {
      expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
        email: "reader@example.com",
        token: "123456",
        type: "email",
      });
    });
  }, 10000);
});
