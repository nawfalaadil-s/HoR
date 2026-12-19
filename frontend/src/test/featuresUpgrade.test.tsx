// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import UserFlowPage from "@/pages/UserFlowPage";
import MusicPage from "@/pages/MusicPage";
import PostDetailPage from "@/pages/PostDetailPage";
import Login from "@/pages/Login";
import DashboardLayout from "@/layouts/DashboardLayout";
import { LanguageProvider } from "@/context/LanguageContext";

const mockSingle = vi.fn();
const mockUpdate = vi.fn();
const mockInsert = vi.fn();
const mockAlbumRows: Array<Record<string, unknown>> = [];
const mockAuthState = {
  user: { id: "user-1", email: "alice@example.com" } as { id: string; email: string } | null,
  profile: { user_id: "user-1", username: "alice_hor", display_name: "Alice", language: "en" } as Record<string, unknown> | null,
  loading: false,
  signOut: vi.fn().mockResolvedValue(undefined),
};

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("@/services/supabaseClient", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }),
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({ error: null }),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: "https://example.com/photo.jpg" } })),
      })),
    },
    from: vi.fn((table: string) => {
      if (table === "albums") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({ data: mockAlbumRows, error: null }),
            }),
          }),
          insert: (payload: Record<string, unknown>) => {
            mockInsert(payload);
            const row = {
              id: "album-1",
              user_id: "user-1",
              title: payload.title,
              description: payload.description ?? null,
              cover_url: null,
              is_public: payload.is_public ?? true,
              created_at: "2026-12-07T00:00:00Z",
              updated_at: "2026-12-07T00:00:00Z",
            };
            mockAlbumRows.unshift(row);
            return {
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: row, error: null }),
              }),
            };
          },
          delete: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) }),
          }),
        };
      }
      if (table === "album_items") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({ data: [], error: null }),
              }),
            }),
          }),
        };
      }
      if (table === "posts") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  id: "post-draft-1",
                  user_id: "user-1",
                  content: "[story] Draft Title\nDraft body text",
                  image_url: null,
                  likes_count: 0,
                  comments_count: 0,
                  is_draft: true,
                  is_archived: false,
                  is_removed: false,
                  removed_reason: null,
                  created_at: "2026-12-07T00:00:00Z",
                  updated_at: "2026-12-07T00:00:00Z",
                  profiles: { username: "alice_hor", display_name: "Alice", avatar_url: null, is_verified: false },
                },
                error: null,
              }),
            }),
          }),
          update: (payload: Record<string, unknown>) => {
            mockUpdate(payload);
            return {
              eq: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: mockSingle.mockResolvedValue({
                    data: { id: "post-draft-1", is_draft: false, content: payload.content },
                    error: null,
                  }),
                }),
              }),
            };
          },
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({ data: [], error: null }),
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }),
        }),
      };
    }),
  },
}));

const createClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe("Expanded Features Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAlbumRows.length = 0;
    mockAuthState.user = { id: "user-1", email: "alice@example.com" };
    mockAuthState.profile = { user_id: "user-1", username: "alice_hor", display_name: "Alice", language: "en" };
  });

  it("renders working Invite Friends page with referral URL instead of Soon placeholder", () => {
    render(
      <QueryClientProvider client={createClient()}>
        <LanguageProvider>
          <MemoryRouter>
            <UserFlowPage section="invite" />
          </MemoryRouter>
        </LanguageProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText("Invite Friends")).toBeInTheDocument();
    expect(screen.queryByText(/not yet available/i)).not.toBeInTheDocument();
    const input = screen.getByLabelText("Personal invite link") as HTMLInputElement;
    expect(input.value).toContain("/login?mode=signup&ref=alice_hor");
  });

  it("creates and displays a real Photo Album on /albums", async () => {
    render(
      <QueryClientProvider client={createClient()}>
        <LanguageProvider>
          <MemoryRouter>
            <UserFlowPage section="albums" />
          </MemoryRouter>
        </LanguageProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText("Photo Albums")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /New Album/i }));
    fireEvent.change(screen.getByLabelText("Album title"), { target: { value: "Sanctuary Art" } });
    fireEvent.click(screen.getByRole("button", { name: /^Create$/i }));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: "user-1",
          title: "Sanctuary Art",
        })
      );
    });
  });

  it("publishes an owner draft directly from PostDetailPage", async () => {
    render(
      <QueryClientProvider client={createClient()}>
        <MemoryRouter initialEntries={["/post/post-draft-1"]}>
          <Routes>
            <Route path="/post/:postId" element={<PostDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Draft")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Publish$/i }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          is_draft: false,
        })
      );
    });
  });

  it("renders interactive Cosmic Radio channels & timer instead of Coming Soon", () => {
    render(
      <MemoryRouter>
        <MusicPage />
      </MemoryRouter>
    );

    expect(screen.getByText("Cosmic Radio")).toBeInTheDocument();
    expect(screen.queryByText("Coming Soon")).not.toBeInTheDocument();
    expect(screen.getByText("Cosmic Drone")).toBeInTheDocument();
    expect(screen.getByText("Deep Focus")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start Listening/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "25m" })).toBeInTheDocument();
  });

  it("shows invited-by banner on Signup when ?ref= is provided", () => {
    mockAuthState.user = null;
    mockAuthState.profile = null;
    render(
      <MemoryRouter initialEntries={["/login?mode=signup&ref=alice_hor"]}>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByText(/Invited by @alice_hor/i)).toBeInTheDocument();
  });

  it("renders mobile header & drawer navigation inside DashboardLayout", () => {
    render(
      <LanguageProvider>
        <MemoryRouter initialEntries={["/home"]}>
          <DashboardLayout>
            <div>Mobile body</div>
          </DashboardLayout>
        </MemoryRouter>
      </LanguageProvider>
    );

    const menuBtn = screen.getByRole("button", { name: /Open navigation menu/i });
    fireEvent.click(menuBtn);

    const drawer = screen.getByRole("dialog", { name: /Mobile navigation drawer/i });
    expect(drawer).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Photo Albums/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Cosmic Radio/i })).toBeInTheDocument();
  }, 10000);
});
