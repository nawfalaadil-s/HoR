// Developer: Nawfal Aadil S (Co-Founder)
import type { Page, Route } from "@playwright/test";

export interface E2EUserSession {
  userId: string;
  email: string;
  username: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
}

const SUPABASE_PROJECT_REF = "kfpbmtnsldcmciwfbygl";

function json(route: Route, status: number, body: unknown, extraHeaders: Record<string, string> = {}) {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers: {
      "access-control-allow-origin": "*",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}

function singleOrList(route: Route, rows: unknown[]) {
  const accept = route.request().headers()["accept"] || "";
  if (accept.includes("application/vnd.pgrst.object+json")) {
    if (!rows.length) {
      return json(route, 406, { code: "PGRST116", message: "The result contains 0 rows" });
    }
    return json(route, 200, rows[0]);
  }
  return json(route, 200, rows);
}

/**
 * Intercepts ONLY Supabase auth/REST calls during isolated E2E browser tests so
 * tests never touch real production social records, while FastAPI (`/api/cassie/*`)
 * runs 100% live against PostgreSQL 17.
 */
export async function attachSupabaseE2EMock(page: Page, user: E2EUserSession) {
  const peerId = "00000000-0000-4000-8000-000000000002";
  const nowIso = new Date().toISOString();

  const profiles = [
    {
      user_id: user.userId,
      username: user.username,
      display_name: user.displayName,
      bio: "Testing the digital sanctuary end-to-end.",
      website: "https://houseofravana.app",
      avatar_url: null,
      cover_url: null,
      xp: 180,
      level: 2,
      followers_count: 1,
      following_count: 1,
      posts_count: 1,
      is_verified: true,
      is_private: false,
      is_admin: false,
      is_moderator: false,
      is_banned: false,
      theme: "cosmic",
      language: "en",
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: peerId,
      username: "cosmic_companion",
      display_name: "Cosmic Companion",
      bio: "Fellow sanctuary traveler.",
      website: null,
      avatar_url: null,
      cover_url: null,
      xp: 420,
      level: 4,
      followers_count: 5,
      following_count: 3,
      posts_count: 2,
      is_verified: true,
      is_private: false,
      is_admin: false,
      is_moderator: false,
      is_banned: false,
      theme: "cosmic",
      language: "en",
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const posts: Array<Record<string, unknown>> = [
    {
      id: "10000000-0000-4000-8000-000000000001",
      user_id: peerId,
      content: "[story] Quiet Dawn Dispatch\nExploring calm digital spaces across House of Ravana.",
      media_urls: [],
      is_draft: false,
      is_archived: false,
      is_removed: false,
      likes_count: 2,
      comments_count: 1,
      shares_count: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const comments: Array<Record<string, unknown>> = [
    {
      id: "20000000-0000-4000-8000-000000000001",
      post_id: "10000000-0000-4000-8000-000000000001",
      user_id: peerId,
      parent_id: null,
      content: "Welcome to the Great Hall!",
      created_at: nowIso,
    },
  ];

  const likes: Array<{ post_id: string; user_id: string }> = [];
  const bookmarks: Array<{ post_id: string; user_id: string }> = [];
  const follows: Array<{ follower_id: string; following_id: string }> = [
    { follower_id: user.userId, following_id: peerId },
  ];
  const friendRequests: Array<Record<string, unknown>> = [];
  const blocks: Array<{ blocker_id: string; blocked_id: string }> = [];
  const conversations: Array<Record<string, unknown>> = [
    { id: "30000000-0000-4000-8000-000000000001", created_at: nowIso, updated_at: nowIso },
  ];
  const conversationParticipants: Array<Record<string, unknown>> = [
    { conversation_id: "30000000-0000-4000-8000-000000000001", user_id: user.userId, last_read_at: nowIso },
    { conversation_id: "30000000-0000-4000-8000-000000000001", user_id: peerId, last_read_at: nowIso },
  ];
  const messages: Array<Record<string, unknown>> = [
    {
      id: "40000000-0000-4000-8000-000000000001",
      conversation_id: "30000000-0000-4000-8000-000000000001",
      sender_id: peerId,
      content: "Greetings traveler — welcome to Direct Messaging.",
      is_read: false,
      created_at: nowIso,
    },
  ];
  const albums: Array<Record<string, unknown>> = [];
  const albumItems: Array<Record<string, unknown>> = [];
  const achievements = [
    {
      id: "50000000-0000-4000-8000-000000000001",
      name: "Sanctuary Pioneer",
      description: "Joined the Living Kingdom during beta",
      icon: "S",
      rarity: "rare",
      points: 100,
      category: "community",
    },
  ];
  const leaderboard = [{ user_id: user.userId, points: 180 }, { user_id: peerId, points: 420 }];

  const supabaseUserObj = {
    id: user.userId,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: nowIso,
    user_metadata: { username: user.username },
    app_metadata: { provider: "email" },
    created_at: nowIso,
  };

  const sessionPayload = {
    access_token: user.accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: user.refreshToken,
    user: supabaseUserObj,
  };

  await page.addInitScript(
    ({ key, session }) => {
      window.localStorage.setItem(key, JSON.stringify(session));
    },
    { key: `sb-${SUPABASE_PROJECT_REF}-auth-token`, session: sessionPayload }
  );

  await page.route(`https://${SUPABASE_PROJECT_REF}.supabase.co/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method().toUpperCase();

    // Auth endpoints
    if (pathname.startsWith("/auth/v1/")) {
      if (pathname === "/auth/v1/user") {
        return json(route, 200, supabaseUserObj);
      }
      if (pathname === "/auth/v1/token") {
        return json(route, 200, sessionPayload);
      }
      if (pathname === "/auth/v1/logout") {
        return json(route, 204, {});
      }
      return json(route, 200, { user: supabaseUserObj, session: sessionPayload });
    }

    // RPC endpoints
    if (pathname.startsWith("/rest/v1/rpc/")) {
      const fn = pathname.split("/rest/v1/rpc/")[1];
      let body: Record<string, unknown> = {};
      try {
        body = (req.postDataJSON() as Record<string, unknown>) || {};
      } catch {
        body = {};
      }
      if (fn === "get_my_profile") {
        return singleOrList(route, [profiles[0]]);
      }
      if (fn === "check_username_available") {
        const cand = String(body.p_username || "").toLowerCase();
        const taken = profiles.some((p) => p.username.toLowerCase() === cand);
        return json(route, 200, !taken);
      }
      if (fn === "create_direct_conversation") {
        return json(route, 200, conversations[0].id);
      }
      if (fn === "search_all") {
        const q = String(body.search_query || body.q || "").toLowerCase();
        const matchedProfiles = profiles
          .filter((p) => p.username.toLowerCase().includes(q) || p.display_name.toLowerCase().includes(q))
          .map((p) => ({
            id: p.user_id,
            result_type: "profile",
            title: p.display_name,
            subtitle: p.username,
            avatar_url: p.avatar_url,
          }));
        const matchedPosts = posts
          .filter((p) => String(p.content).toLowerCase().includes(q))
          .map((p) => ({
            id: p.id,
            result_type: "post",
            title: String(p.content).slice(0, 60),
            subtitle: profiles.find((pr) => pr.user_id === p.user_id)?.username || "member",
            avatar_url: null,
          }));
        return json(route, 200, [...matchedProfiles, ...matchedPosts]);
      }
      return json(route, 200, null);
    }

    // REST table handlers
    if (pathname.startsWith("/rest/v1/")) {
      const table = pathname.replace("/rest/v1/", "");
      const headers = req.headers();
      const prefer = headers["prefer"] || "";
      const isCount = method === "HEAD" || prefer.includes("count=exact");
      let payload: Record<string, unknown> = {};
      if (method === "POST" || method === "PATCH") {
        try {
          payload = (req.postDataJSON() as Record<string, unknown>) || {};
        } catch {
          payload = {};
        }
      }

      const eqFilter = (param: string) => {
        const val = url.searchParams.get(param);
        return val?.startsWith("eq.") ? val.slice(3) : null;
      };

      if (table === "profiles") {
        const uidFilter = eqFilter("user_id");
        if (method === "PATCH" && uidFilter) {
          const target = profiles.find((p) => p.user_id === uidFilter);
          if (target) Object.assign(target, payload, { updated_at: new Date().toISOString() });
          return singleOrList(route, target ? [target] : []);
        }
        const rows = uidFilter ? profiles.filter((p) => p.user_id === uidFilter) : profiles;
        if (isCount) {
          return route.fulfill({ status: 200, headers: { "content-range": `0-${rows.length - 1}/${rows.length}` }, body: "" });
        }
        return singleOrList(route, rows);
      }

      if (table === "posts") {
        if (method === "POST") {
          const created = {
            id: `10000000-0000-4000-8000-${String(posts.length + 1).padStart(12, "0")}`,
            user_id: user.userId,
            media_urls: [],
            is_draft: false,
            is_archived: false,
            is_removed: false,
            likes_count: 0,
            comments_count: 0,
            shares_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ...payload,
          };
          posts.unshift(created);
          return singleOrList(route, [created]);
        }
        if (method === "PATCH") {
          const idF = eqFilter("id");
          const row = posts.find((p) => p.id === idF);
          if (row) Object.assign(row, payload, { updated_at: new Date().toISOString() });
          return singleOrList(route, row ? [row] : []);
        }
        if (method === "DELETE") {
          const idF = eqFilter("id");
          const idx = posts.findIndex((p) => p.id === idF);
          if (idx >= 0) posts.splice(idx, 1);
          return json(route, 200, []);
        }
        const idF = eqFilter("id");
        const uidF = eqFilter("user_id");
        const draftF = eqFilter("is_draft");
        const filtered = posts
          .filter((p) => (!idF || p.id === idF) && (!uidF || p.user_id === uidF) && (!draftF || String(p.is_draft) === draftF))
          .map((p) => ({
            ...p,
            profiles: profiles.find((pr) => pr.user_id === p.user_id) || profiles[0],
          }));
        if (isCount) {
          return route.fulfill({ status: 200, headers: { "content-range": `0-0/${filtered.length}` }, body: "" });
        }
        return singleOrList(route, filtered);
      }

      if (table === "comments") {
        if (method === "POST") {
          const created = {
            id: `20000000-0000-4000-8000-${String(comments.length + 1).padStart(12, "0")}`,
            user_id: user.userId,
            parent_id: null,
            created_at: new Date().toISOString(),
            ...payload,
          };
          comments.push(created);
          return singleOrList(route, [{ ...created, profiles: profiles[0] }]);
        }
        const postF = eqFilter("post_id");
        const filtered = comments
          .filter((c) => !postF || c.post_id === postF)
          .map((c) => ({ ...c, profiles: profiles.find((p) => p.user_id === c.user_id) || profiles[0] }));
        return json(route, 200, filtered);
      }

      if (table === "likes") {
        if (method === "POST") {
          likes.push({ post_id: String(payload.post_id), user_id: user.userId });
          return json(route, 201, []);
        }
        if (method === "DELETE") {
          const pid = eqFilter("post_id");
          const idx = likes.findIndex((l) => l.post_id === pid && l.user_id === user.userId);
          if (idx >= 0) likes.splice(idx, 1);
          return json(route, 200, []);
        }
        const pid = eqFilter("post_id");
        const uid = eqFilter("user_id");
        const filtered = likes.filter((l) => (!pid || l.post_id === pid) && (!uid || l.user_id === uid));
        return singleOrList(route, filtered);
      }

      if (table === "bookmarks") {
        if (method === "POST") {
          bookmarks.push({ post_id: String(payload.post_id), user_id: user.userId });
          return json(route, 201, []);
        }
        if (method === "DELETE") {
          const pid = eqFilter("post_id");
          const idx = bookmarks.findIndex((b) => b.post_id === pid && b.user_id === user.userId);
          if (idx >= 0) bookmarks.splice(idx, 1);
          return json(route, 200, []);
        }
        const pid = eqFilter("post_id");
        const uid = eqFilter("user_id");
        const filtered = bookmarks
          .filter((b) => (!pid || b.post_id === pid) && (!uid || b.user_id === uid))
          .map((b) => ({
            ...b,
            posts: posts.find((p) => p.id === b.post_id),
          }));
        return singleOrList(route, filtered);
      }

      if (table === "follows") {
        const fid = eqFilter("follower_id");
        const tid = eqFilter("following_id");
        const rows = follows
          .filter((f) => (!fid || f.follower_id === fid) && (!tid || f.following_id === tid))
          .map((f) => ({
            ...f,
            follower: profiles.find((p) => p.user_id === f.follower_id),
            following: profiles.find((p) => p.user_id === f.following_id),
          }));
        return singleOrList(route, rows);
      }

      if (table === "friend_requests") {
        if (method === "POST") {
          const row = {
            id: `60000000-0000-4000-8000-${String(friendRequests.length + 1).padStart(12, "0")}`,
            sender_id: user.userId,
            receiver_id: payload.receiver_id,
            status: "pending",
            created_at: new Date().toISOString(),
          };
          friendRequests.push(row);
          return singleOrList(route, [row]);
        }
        return json(route, 200, friendRequests);
      }

      if (table === "blocks") {
        return json(route, 200, blocks);
      }

      if (table === "conversation_participants" || table === "conversation_members") {
        if (method === "PATCH") {
          return json(route, 200, []);
        }
        const eqUid = eqFilter("user_id");
        const uidParam = url.searchParams.get("user_id");
        const neqUid = uidParam?.startsWith("neq.") ? uidParam.slice(4) : null;
        const rows = conversationParticipants
          .filter((cm) => (!eqUid || cm.user_id === eqUid) && (!neqUid || cm.user_id !== neqUid))
          .map((cm) => ({
            ...cm,
            conversations: conversations.find((c) => c.id === cm.conversation_id),
            profile: profiles.find((p) => p.user_id === cm.user_id),
            profiles: profiles.find((p) => p.user_id === cm.user_id),
          }));
        return json(route, 200, rows);
      }

      if (table === "conversations") {
        return json(route, 200, conversations);
      }

      if (table === "messages") {
        if (method === "POST") {
          const msg = {
            id: `40000000-0000-4000-8000-${String(messages.length + 1).padStart(12, "0")}`,
            created_at: new Date().toISOString(),
            is_read: false,
            ...payload,
          };
          messages.push(msg);
          return singleOrList(route, [{ ...msg, sender: profiles.find((p) => p.user_id === msg.sender_id) || profiles[0] }]);
        }
        const cid = eqFilter("conversation_id");
        const rows = (cid ? messages.filter((m) => m.conversation_id === cid) : messages).map((m) => ({
          ...m,
          sender: profiles.find((p) => p.user_id === m.sender_id) || profiles[0],
        }));
        return json(route, 200, rows);
      }

      if (table === "albums" || table === "photo_albums") {
        if (method === "POST") {
          const row = {
            id: `70000000-0000-4000-8000-${String(albums.length + 1).padStart(12, "0")}`,
            user_id: user.userId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ...payload,
          };
          albums.unshift(row);
          return singleOrList(route, [row]);
        }
        return json(route, 200, albums);
      }

      if (table === "album_items") {
        return json(route, 200, albumItems);
      }

      if (table === "achievements") {
        return json(route, 200, achievements);
      }

      if (table === "leaderboard_entries") {
        if (isCount) {
          return route.fulfill({ status: 200, headers: { "content-range": `0-0/${leaderboard.length}` }, body: "" });
        }
        return json(
          route,
          200,
          leaderboard.map((e) => ({
            ...e,
            profiles: profiles.find((p) => p.user_id === e.user_id),
          }))
        );
      }

      if (table === "notifications" || table === "user_achievements" || table === "reports") {
        if (method === "POST") {
          return singleOrList(route, [{ id: `90000000-0000-4000-8000-000000000001`, ...payload }]);
        }
        return json(route, 200, []);
      }

      return json(route, 200, []);
    }

    return route.continue();
  });
}
