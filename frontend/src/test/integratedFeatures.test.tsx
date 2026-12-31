// Developer: Nawfal Aadil S (Co-Founder)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GamesHub from "@/pages/GamesHub";
import Messages from "@/pages/Messages";
import Feed from "@/pages/Feed";
import * as gamesApi from "@/services/gamesApi";
import * as messagesApi from "@/services/messagesApi";
import * as feedApi from "@/services/feedApi";

const mockStartCall = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "00000000-0000-4000-8000-000000000001", email: "alice@example.com" },
    profile: { user_id: "00000000-0000-4000-8000-000000000001", username: "alice" },
    loading: false,
    onlineUserIds: [],
  }),
}));

vi.mock("@/context/CallContext", () => ({
  useCall: () => ({
    backendUserId: 1,
    phase: "idle",
    activeCall: null,
    remotePeer: null,
    muted: false,
    cameraOff: false,
    screenSharing: false,
    elapsedSeconds: 0,
    localStream: null,
    remoteStream: null,
    startCall: mockStartCall,
    acceptCall: vi.fn(),
    declineCall: vi.fn(),
    hangupCall: vi.fn(),
    toggleMute: vi.fn(),
    toggleCamera: vi.fn(),
    flipCamera: vi.fn(),
    toggleScreenShare: vi.fn(),
  }),
}));

vi.mock("@/services/supabaseClient", () => ({
  isSupabaseConfigured: false,
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ data: [], error: null })),
        order: vi.fn(() => ({ limit: vi.fn(() => Promise.resolve({ data: [], error: null })) })),
      })),
    })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
      send: vi.fn().mockResolvedValue("ok"),
    })),
    removeChannel: vi.fn(),
  },
}));

function wrapWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Integrated Features (Arcade Hub, Messaging + Calls, Feed + Stories)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => cleanup());

  it("renders all 8 playable games in GamesHub, launches a game, and opens Leaderboard Drawer", async () => {
    vi.spyOn(gamesApi, "listArcadeGames").mockResolvedValue([
      {
        id: "1",
        slug: "brick-breaker",
        title: "Brick Breaker",
        category: "Arcade",
        difficulty: "medium",
        description: "Deflect orbs",
        max_score: 50000,
        min_duration_seconds: 2,
        max_xp_per_session: 160,
        personal_best: 1200,
      },
    ]);
    vi.spyOn(gamesApi, "fetchArcadeLeaderboard").mockResolvedValue({
      game_slug: "all",
      scope: "global",
      period: "all",
      total: 1,
      limit: 25,
      offset: 0,
      entries: [
        {
          rank: 1,
          user: { id: 2, public_id: "hor_2", username: "top_player", display_name: "Top Player" },
          score: 3200,
          rounds_played: 4,
          last_played_at: new Date().toISOString(),
        },
      ],
      current_user_rank: { rank: 1, score: 3200, rounds_played: 4 },
    });

    render(wrapWithQuery(<GamesHub />));

    for (const title of [
      "Memory Match",
      "Snake",
      "Trivia",
      "Brick Breaker",
      "Tetris Stack",
      "Reaction Reflex",
      "Word Forge",
      "Minesweeper Grid",
    ]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByText("Brick Breaker"));
    const startBtn = await screen.findByRole("button", { name: /Start Brick Breaker/i }, { timeout: 5000 });
    expect(startBtn).toHaveClass("min-h-11");

    fireEvent.click(screen.getByRole("button", { name: /Leaderboard Drawer/i }));
    await waitFor(() => {
      expect(screen.getByText("Top Player")).toBeInTheDocument();
    });
  });

  it("renders Messages split-pane, sends a message, and triggers WebRTC audio call", async () => {
    const peer = {
      id: 2,
      public_id: "hor_bob",
      username: "bob",
      display_name: "Bob Traveler",
      is_online: true,
    };
    vi.spyOn(messagesApi, "listConversations").mockResolvedValue([
      {
        id: "conv-1",
        is_group: false,
        peer,
        participants: [peer],
        unread_count: 1,
        last_message: {
          id: "m-0",
          sender_id: 2,
          content: "Hey there!",
          status: "delivered",
          created_at: new Date().toISOString(),
        },
        last_message_at: new Date().toISOString(),
      },
    ]);
    vi.spyOn(messagesApi, "listConversationMessages").mockResolvedValue({
      messages: [
        {
          id: "m-0",
          conversation_id: "conv-1",
          sender_id: 2,
          sender: peer,
          content: "Hey there!",
          status: "read",
          reactions: [],
          created_at: new Date().toISOString(),
        },
      ],
      total: 1,
    });
    vi.spyOn(messagesApi, "markConversationRead").mockResolvedValue(undefined);
    const sendSpy = vi.spyOn(messagesApi, "sendChatMessage").mockResolvedValue({
      id: "m-1",
      conversation_id: "conv-1",
      sender_id: 1,
      content: "Ready for call!",
      status: "sent",
      reactions: [],
      created_at: new Date().toISOString(),
    });

    render(wrapWithQuery(<Messages />));

    const convBtn = await screen.findByText("Bob Traveler");
    fireEvent.click(convBtn);

    await screen.findByText("Hey there!");

    const input = screen.getByPlaceholderText("Type a message...");
    fireEvent.change(input, { target: { value: "Ready for call!" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledWith(
        "conv-1",
        expect.objectContaining({
          content: "Ready for call!",
          client_msg_id: expect.any(String),
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Start audio call" }));
    expect(mockStartCall).toHaveBeenCalledWith("conv-1", "audio", peer);
  });

  it("renders Stories & Feed, opens StoryViewer, replies to story, and creates/likes post", async () => {
    const peer = { id: 2, public_id: "hor_bob", username: "bob", display_name: "Bob" };
    vi.spyOn(feedApi, "listActiveStories").mockResolvedValue([
      {
        author_id: 2,
        author: peer,
        has_unviewed: true,
        is_self: false,
        latest_at: new Date().toISOString(),
        stories: [
          {
            id: "story-1",
            author_id: 2,
            media_type: "text",
            text_overlay: "Live Sanctuary Update",
            background_style: "royal-burgundy",
            viewed_by_me: false,
            expires_at: new Date(Date.now() + 86_400_000).toISOString(),
            created_at: new Date().toISOString(),
          },
        ],
      },
    ]);
    vi.spyOn(feedApi, "markStoryViewed").mockResolvedValue({ views_count: 1 });
    const replySpy = vi.spyOn(feedApi, "replyToStory").mockResolvedValue({
      conversation_id: "conv-1",
      message_id: "msg-99",
    });

    vi.spyOn(feedApi, "listFeedPosts").mockResolvedValue({
      posts: [
        {
          id: "post-1",
          author_id: 2,
          author: peer,
          caption: "First Citadel Sunset",
          media_urls: [],
          visibility: "public",
          likes_count: 3,
          comments_count: 0,
          liked_by_me: false,
          bookmarked_by_me: false,
          recent_comments: [],
          created_at: new Date().toISOString(),
        },
      ],
      total: 1,
    });
    const likeSpy = vi.spyOn(feedApi, "togglePostLike").mockResolvedValue({ liked: true, likes_count: 4 });
    const reportSpy = vi.spyOn(feedApi, "reportFeedPost").mockResolvedValue({
      case_id: "case-1",
      status: "pending",
      post_id: "post-1",
    });
    const postSpy = vi.spyOn(feedApi, "createFeedPost").mockResolvedValue({
      id: "post-2",
      author_id: 1,
      caption: "Hello Realm!",
      media_urls: [],
      visibility: "public",
      likes_count: 0,
      comments_count: 0,
      liked_by_me: false,
      bookmarked_by_me: false,
      recent_comments: [],
      created_at: new Date().toISOString(),
    });

    render(wrapWithQuery(<Feed />));

    await screen.findByText("First Citadel Sunset");

    // Like post & submit moderation report
    fireEvent.click(screen.getByRole("button", { name: "Like post" }));
    await waitFor(() => expect(likeSpy).toHaveBeenCalledWith("post-1"));
    fireEvent.click(screen.getByRole("button", { name: "Report post" }));
    fireEvent.click(screen.getByRole("button", { name: "Spam or scam" }));
    await waitFor(() => expect(reportSpy).toHaveBeenCalledWith("post-1", "Spam or scam"));

    // Create post
    fireEvent.change(screen.getByPlaceholderText(/Share a moment/i), {
      target: { value: "Hello Realm!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Share Post" }));
    await waitFor(() => expect(postSpy).toHaveBeenCalled());

    // Open StoryViewer and send story reply
    const storiesBar = screen.getByLabelText("Stories bar");
    fireEvent.click(within(storiesBar).getByText("Bob"));
    await screen.findByText("Live Sanctuary Update");
    fireEvent.change(screen.getByPlaceholderText("Reply to Bob..."), {
      target: { value: "Awesome story!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send story reply" }));
    await waitFor(() => expect(replySpy).toHaveBeenCalledWith("story-1", "Awesome story!"));
  });
});
