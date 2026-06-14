# Data Audit — All Dashboards & Profiles

**Pages covered:**
- `Dashboard.tsx` — User Dashboard (`/dashboard`)
- `Admin.tsx` — Admin Dashboard (`/admin`)
- `Profile.tsx` — Own/Visited Profile (`/profile`, `/profile/:userId`)
- `UserProfile.tsx` — Public Visited Profile (`/profile/:userId`)
- `ProfileSettings.tsx` — Profile Edit Form (`/settings/profile`)

**Legend:**
- ✅ **REAL** — live Supabase database query or Realtime subscription
- ⚠️ **DERIVED** — calculated client-side from real DB values using a formula; not stored in DB
- ❌ **MOCK** — hardcoded static string, array, or number in the source file; never changes
- 🔧 **STATIC** — intentional UI constant (labels, routes, dates from `new Date()`) — not a data concern

---

## 1. User Dashboard — `Dashboard.tsx`

### Header

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Greeting text | "Good Morning / Afternoon / Evening" | 🔧 STATIC | `new Date().getHours()` — computed from system time, no DB |
| Username / display name | Real name | ✅ REAL | `AuthContext.profile.display_name \|\| profile.username` — `profiles` table |
| Avatar image | Profile photo | ✅ REAL | `AuthContext.profile.avatar_url` — `profiles` table |
| Avatar fallback initial | First letter of username | ✅ REAL | Derived from `profile.username` |
| Online presence green dot | Always green, always pulsing | ❌ MOCK | Hardcoded `bg-green-500`. Not connected to `AuthContext.isOnline` or any presence state |
| Today's date | Current date | 🔧 STATIC | `new Date().toLocaleDateString()` — system clock |

---

### Left Sidebar

#### Navigation Panel

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Navigation links (Home, Explore, Messages, etc.) | Route labels | 🔧 STATIC | Hardcoded `navigationItems` array |
| Messages badge count | `3` | ❌ MOCK | Hardcoded `badge: 3` in `navigationItems` array. `useNotifications()` hook exists but is not used here |
| Notifications badge count | `5` | ❌ MOCK | Hardcoded `badge: 5` in `navigationItems` array |
| Active nav highlight | Tracks last-clicked item | 🔧 STATIC | Local `useState("home")` — not derived from current URL |

#### Your Stats Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Posts count | Animated count from 0 to real value | ✅ REAL | `AuthContext.profile.posts_count` — `profiles` table |
| Followers count | Animated count | ✅ REAL | `AuthContext.profile.followers_count` — `profiles` table |
| Following count | Animated count | ✅ REAL | `AuthContext.profile.following_count` — `profiles` table |

#### Quick Actions Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Write Post button | Label + route `/create` | 🔧 STATIC | Hardcoded |
| Upload Photo button | Label + route `/upload` | ❌ MOCK | Route `/upload` does not exist in `App.tsx` — dead button |
| Add Music button | Label + route `/music` | ❌ MOCK | Route `/music` does not exist in `App.tsx` — dead button |
| Invite Friends button | Label + route `/invite` | 🔧 STATIC | Route exists via `UserFlowPage` |

#### Cassie AI Widget

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Username in tagline | First segment of `profile.username` | ✅ REAL | `profile.username.split('_')[0]` from `AuthContext` |
| "Always online" label | Hardcoded string | ❌ MOCK | Static — not connected to any AI service status |
| "ACTIVE" badge | Hardcoded, always shown | ❌ MOCK | Static — Cassie has no real online state here |
| Typing dots | Animated CSS | 🔧 STATIC | Pure CSS animation, no data |

---

### Center Column

#### Welcome Banner

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Greeting + name | "Good Morning, [name]!" | ✅ REAL | Name from `AuthContext.profile`; greeting from system time |
| "N new dispatches today" count | `posts?.length \|\| 0` | ⚠️ DERIVED | Count of the last 30 posts by `created_at DESC` — **not filtered by today's date**. Label "today" is inaccurate |

#### Today's Dispatches Feed Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Feed posts (up to 5 shown) | Real post content, author, timestamps | ✅ REAL | `useFeedPosts()` → `posts` table, `is_draft=false`, `is_archived=false`, joined with `profiles`, `ORDER BY created_at DESC LIMIT 30` |
| Post author name | Real username / display name | ✅ REAL | `post.profiles.display_name \|\| post.profiles.username` |
| Post likes count | Real count | ✅ REAL | `post.likes_count` from `posts` table |
| Post comments count | Real count | ✅ REAL | `post.comments_count` from `posts` table |
| Relative timestamp | "2 min ago", "3 hours ago" | ✅ REAL | `formatRelativeTime(post.created_at)` — calculated from real `created_at` |
| "Top Dispatch" badge | On first post only | 🔧 STATIC | `index === 0` — no algorithmic ranking, just positional |
| Refresh button | Renders, has animation | ❌ MOCK | No `onClick` handler — pressing it does nothing |

---

### Right Sidebar

#### Activity Stats Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Engagement — `2,847` | `"2,847"` | ❌ MOCK | Hardcoded string in `activities` array |
| Engagement change — `+23%` | `"+23%"` | ❌ MOCK | Hardcoded string |
| New Followers — `156` | `"156"` | ❌ MOCK | Hardcoded string |
| New Followers change — `+12%` | `"+12%"` | ❌ MOCK | Hardcoded string |
| Comments — `892` | `"892"` | ❌ MOCK | Hardcoded string |
| Comments change — `+45%` | `"+45%"` | ❌ MOCK | Hardcoded string |
| Shares — `234` | `"234"` | ❌ MOCK | Hardcoded string |
| Shares change — `+8%` | `"+8%"` | ❌ MOCK | Hardcoded string |

**All 8 values in this card are hardcoded mock data. None are connected to any database table.**

#### Trending Now Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| #PrivacyMatters — 12.4K posts — +124% | All three values | ❌ MOCK | Hardcoded in `trendingTopics` array |
| #CosmicUpdate — 8.2K — +87% | All three values | ❌ MOCK | Hardcoded |
| #CassieAI — 5.1K — +56% | All three values | ❌ MOCK | Hardcoded |
| #HOUSEOFRAVANADaily — 3.8K — +32% | All three values | ❌ MOCK | Hardcoded |

**All 12 data points in this card are hardcoded mock data. There is no trending aggregation query anywhere in the codebase.**

#### Notifications Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| "Sarah started following you" | Static name + action | ❌ MOCK | Hardcoded in `notifications` array |
| "John liked your post" | Static name + action | ❌ MOCK | Hardcoded |
| "New message from Alex" | Static name + action | ❌ MOCK | Hardcoded |
| "You earned 'Top Writer' badge" | Static string | ❌ MOCK | Hardcoded |
| "Weekly digest available" | Static string | ❌ MOCK | Hardcoded |
| All 5 timestamps ("2 min ago", etc.) | Static strings | ❌ MOCK | Hardcoded |
| Unread/read state | 3 unread, 2 read | ❌ MOCK | Hardcoded `isRead` booleans |
| "Mark all read" button | Renders | ❌ MOCK | No `onClick` — does nothing. `useNotifications().markAllRead()` exists but is not used |
| "View all notifications →" button | Renders | ❌ MOCK | No `onClick` — does nothing |

**All 5 notifications are hardcoded placeholder data. The `useNotifications()` hook is fully built with live Supabase queries and Realtime subscriptions but is not used on this page.**

#### Daily Quote Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Quote text | "A free press is the guardian of a free people." | ❌ MOCK | Hardcoded string — same for every user, every session |
| Attribution | "— The HOUSE OF RAVANA Credo" | ❌ MOCK | Hardcoded string |

---

### Footer

| Element | Value shown | Data type | Source |
|---|---|---|---|
| Date | Current date | 🔧 STATIC | `new Date()` |
| Version string `v2.0.0` | Static | ❌ MOCK | Hardcoded string — not read from any config |
| Tagline text | Static | 🔧 STATIC | Hardcoded UI copy |

---

## 2. Admin Dashboard — `Admin.tsx`

### Hero Card

| Element | Value shown | Data type | Source |
|---|---|---|---|
| "Real-time Executive Command" badge | Label | 🔧 STATIC | Hardcoded text |
| Today's date | Current date | 🔧 STATIC | `new Date().toLocaleDateString()` |
| Refresh button | Functional | ✅ REAL | `qc.invalidateQueries({})` — invalidates all React Query cache |
| "Admin Dashboard" title | Static text | 🔧 STATIC | Hardcoded |
| Live Signals total | Sum of 4 live counts | ✅ REAL | `stats.users + stats.posts + stats.notifs + stats.pendingReports` — all from Supabase COUNT queries |
| Pending reports alert strip | Count + warning text | ✅ REAL | `stats.pendingReports` — `reports` COUNT WHERE `status=pending` |

### KPI Stat Tiles (row of 4)

| Tile | Value | Delta badge | Data type |
|---|---|---|---|
| Correspondents count | Live user count | `"+12.8%"` delta | ✅ REAL count / ❌ MOCK delta |
| Dispatches count | Live post count | `"+8.4%"` delta | ✅ REAL count / ❌ MOCK delta |
| Unread Notifs count | Live unread count | `"Live"` label | ✅ REAL count / 🔧 STATIC label |
| Pending Reports count | Live pending count | `"Review"` or `"Clear"` | ✅ REAL count / ⚠️ DERIVED label |

**The 4 numeric values are all real. The two percentage deltas (`+12.8%`, `+8.4%`) are hardcoded strings with no previous-period comparison.**

### Growth Intelligence Card (bar charts)

| Chart | Values | Data type | Source |
|---|---|---|---|
| User Growth bar chart | `[34, 42, 39, 58, 64, 73, 88, 94]` | ❌ MOCK | Module-level constant array. Identical on every load for every admin |
| Activity bar chart | `[72, 61, 83, 69, 91, 77, 96, 89, 100, 84]` | ❌ MOCK | Module-level constant array |
| Engagement bar chart | `[52, 65, 61, 76, 82, 78, 90, 94]` | ❌ MOCK | Module-level constant array |

**All 3 charts are entirely hardcoded. There is no time-series table, no analytics query, and no historical data anywhere in the codebase. The bar heights never change.**

### Platform Posture Card (ring metrics)

| Metric | Formula | Data type | Notes |
|---|---|---|---|
| Safety % | `Math.max(72, 98 - pendingReports * 4)` | ⚠️ DERIVED | Uses live `pendingReports` count but has hardcoded floor of 72 and baseline of 98. Can never show below 72% |
| Engagement % | `Math.min(99, 68 + round((posts/users)*8))` | ⚠️ DERIVED | Uses live post and user counts but has hardcoded baseline of 68 and cap of 99. Does not measure actual engagement |
| Velocity % | `Math.min(99, 71 + round((notifs+pendingReports)*2))` | ⚠️ DERIVED | Uses live notif + report counts but has hardcoded baseline of 71. Adds unrelated signals together |

**All 3 ring metrics use real DB counts but embed hardcoded floors, baselines, and caps that prevent them from accurately reflecting actual platform state.**

### Feature Cards (row of 3)

| Card | Content | Data type | Source |
|---|---|---|---|
| Community Management — image | Unsplash stock photo | ❌ MOCK | Hardcoded URL — `adminMedia.community` |
| Community Management — description text | Static copy | ❌ MOCK | Hardcoded string |
| Security Monitoring — image | Unsplash stock photo | ❌ MOCK | Hardcoded URL — `adminMedia.security` |
| Security Monitoring — description text | Static copy | ❌ MOCK | Hardcoded string |
| AI Insights — GIF | Giphy GIF | ❌ MOCK | Hardcoded URL — `adminMedia.innovationGif` |
| AI Insights — recommendation 1 | "Prioritize creators with high replies…" | ❌ MOCK | Hardcoded string |
| AI Insights — recommendation 2 | "Review reports before they age…" | ❌ MOCK | Hardcoded string |
| AI Insights — recommendation 3 | "Monitor notification volume…" | ❌ MOCK | Hardcoded string |

**All 3 feature cards are entirely decorative mock content. None link to real features, data, or AI inference.**

### Correspondents Table

| Column | Data type | Source |
|---|---|---|
| Avatar / display name / username | ✅ REAL | `profiles` table — `SELECT * ORDER BY created_at DESC LIMIT 50`, with optional `ilike` on username |
| Posts count | ✅ REAL | `profiles.posts_count` |
| Followers count | ✅ REAL | `profiles.followers_count` |
| Joined date | ✅ REAL | `profiles.created_at` |
| Status (Banned / Editor / Correspondent) | ✅ REAL | `profiles.is_banned`, `profiles.is_admin` |
| Ban / Unban action | ✅ REAL | `ban_user` / `unban_user` RPCs |

### Dispatches Table

| Column | Data type | Source |
|---|---|---|
| Author @username | ✅ REAL | `posts` joined with `profiles(username)` |
| Content (truncated) | ✅ REAL | `posts.content` |
| Likes count | ✅ REAL | `posts.likes_count` |
| Status (Live / Draft / Removed) | ✅ REAL | `posts.is_removed`, `posts.is_draft` |
| Date | ✅ REAL | `posts.created_at` |
| Remove action | ✅ REAL | `remove_post` RPC |

### Reports Table

| Column | Data type | Source |
|---|---|---|
| Filed by @username | ✅ REAL | `reports` joined with `profiles!reporter_id` |
| Target (post content / user @handle / "Comment") | ✅ REAL | Joined `posts!reported_post_id` and `profiles!reported_user_id` — but comment content is not fetched |
| Reason | ✅ REAL | `reports.reason` |
| Description | ✅ REAL | `reports.description` |
| Status badge | ✅ REAL | `reports.status` |
| Review / Action / Dismiss buttons | ✅ REAL | `useUpdateReport()` — `reports` UPDATE |
| Ban User button | ✅ REAL | `ban_user` RPC |
| Remove Post button | ✅ REAL | `remove_post` RPC |
| Reports tab badge count | ✅ REAL | `stats.pendingReports` — live COUNT |

### Moderation Log Table

| Column | Data type | Source |
|---|---|---|
| Timestamp | ✅ REAL | `moderation_log.created_at` |
| Moderator @username | ✅ REAL | `moderation_log` joined with `profiles!moderator_id` |
| Action badge | ✅ REAL | `moderation_log.action` |
| Target (truncated UUID) | ✅ REAL | `moderation_log.target_user_id` / `target_post_id` — first 8 chars only |
| Reason | ✅ REAL | `moderation_log.reason` |

### Pressroom Tab

| Element | Data type | Source |
|---|---|---|
| System Telegraph — "Editorial console accessed" | ❌ MOCK | Hardcoded string — fires on every page load regardless |
| System Telegraph — total correspondents | ✅ REAL | `stats.users` |
| System Telegraph — total dispatches | ✅ REAL | `stats.posts` |
| System Telegraph — pending reports | ✅ REAL | `stats.pendingReports` |
| Moderation Directives (6 items) | ❌ MOCK | Hardcoded static guidance strings |

### Admin Footer

| Element | Data type | Source |
|---|---|---|
| Correspondents count | ✅ REAL | `stats.users` |
| Pending reports count | ✅ REAL | `stats.pendingReports` |
| Date | 🔧 STATIC | `new Date()` |

### Realtime Subscriptions (Admin)

| Channel | Tables watched | Data type |
|---|---|---|
| `admin-command-center` | `profiles`, `posts`, `reports`, `moderation_log` — all events | ✅ REAL — triggers `qc.invalidateQueries({})` on any change to any of these 4 tables |

---

## 3. User Profile — `Profile.tsx`

### Profile Header / Cover Card

| Element | Data type | Source |
|---|---|---|
| Cover photo | ❌ MOCK | Hardcoded Unsplash URL `profileMedia.cover` — identical for every user |
| Avatar image | ✅ REAL | `profileUser.avatar_url` — `profiles` table |
| Avatar fallback initial | ✅ REAL | `profileUser.username[0]` |
| Display name | ✅ REAL | `profileUser.display_name \|\| profileUser.username` |
| @username | ✅ REAL | `profileUser.username` |
| Bio | ✅ REAL | `profileUser.bio` — shows nothing if null |
| "Editor" badge | ✅ REAL | `profileUser.is_admin` — `profiles` table |
| "Verified" badge | ✅ REAL | `profileUser.is_verified` — `profiles` table (cast to `any`) |
| Join date | ✅ REAL | `profileUser.created_at` — formatted |
| Online status dot | ⚠️ DERIVED | `OnlineStatus` component subscribes to `supabase.channel('online-users')` presence — real Realtime data but opens a **duplicate channel** to the one already held by `AuthContext` |
| Follow / Unfollow button | ✅ REAL | `follows` table INSERT/DELETE + check via `maybeSingle()` |

### Stats Row (3 tiles)

| Tile | Data type | Source |
|---|---|---|
| Posts | ✅ REAL | `profileUser.posts_count` — `profiles` table |
| Followers | ✅ REAL | `profileUser.followers_count` — `profiles` table |
| Following | ✅ REAL | `profileUser.following_count` — `profiles` table |

### Achievement Vault Card (4 tiles)

| Tile | Value shown | Data type | Source |
|---|---|---|---|
| Reputation | `(followers*7 + posts*18)` pts | ⚠️ DERIVED | Client-side formula using real follower/post counts — not stored in DB |
| Creator Streak | `"Active"` | ❌ MOCK | Hardcoded string — same for every user |
| Trust Layer | `"Verified"` or `"Building"` | ⚠️ DERIVED | Uses real `profileUser.is_verified` — but "Building" is a static placeholder for all non-verified users |
| Network Rank | `"Rising"` | ❌ MOCK | Hardcoded string — same for every user |

### Ravana AI Guide Card (Profile.tsx)

| Element | Data type | Source |
|---|---|---|
| GIF animation | ❌ MOCK | Hardcoded Giphy URL `profileMedia.innovationGif` |
| Recommendation 1 | "Post a leadership prompt for your followers." | ❌ MOCK | Hardcoded string |
| Recommendation 2 | "Join Creator Innovation Lab this week." | ❌ MOCK | Hardcoded string |
| Recommendation 3 | "Highlight security and trust topics…" | ❌ MOCK | Hardcoded string |

**All 3 AI recommendations are identical for every user on every load.**

### Posts Feed (Profile.tsx)

| Element | Data type | Source |
|---|---|---|
| Post content | ✅ REAL | `useUserPosts(targetUserId)` → `posts` table, `is_draft=false`, `ORDER BY created_at DESC` |
| Likes count display | ✅ REAL | `post.likes_count` from DB |
| Comments count display | ✅ REAL | `post.comments_count` from DB |
| Relative timestamp | ✅ REAL | `formatRelativeTime(post.created_at)` |
| Like action | ⚠️ DERIVED | `increment_likes` RPC — increments DB count but `likedPosts` state is local-only; resets on reload; no deduplication |
| Comment button | ❌ MOCK | Renders with count but no `onClick` — non-functional |
| Share button | ❌ MOCK | Renders but no `onClick` — non-functional |
| MoreHorizontal (options) button | ❌ MOCK | Renders on hover but no `onClick` — non-functional |

---

## 4. Public Profile — `UserProfile.tsx`

### Profile Hero Card

| Element | Data type | Source |
|---|---|---|
| Cover photo | ❌ MOCK | Same hardcoded Unsplash URL `profileMedia.cover` — identical for every user |
| Avatar | ✅ REAL | `profile.avatar_url` via `useProfile(userId)` |
| Display name | ✅ REAL | `profile.display_name \|\| profile.username` |
| @username | ✅ REAL | `profile.username` |
| Bio | ✅ REAL | `profile.bio` — fallback static string if null |
| Bio fallback text | "Building influence, signal…" | ❌ MOCK | Hardcoded fallback string |
| Verified badge | ✅ REAL | `profile.is_verified` |
| Follow / Unfollow button | ✅ REAL | `useFollow(userId)` — `follows` table INSERT/DELETE |
| Report user button | ✅ REAL | Opens `ReportModal` → `reports` table INSERT |

### Reputation Card

| Element | Data type | Source |
|---|---|---|
| Reputation score | ⚠️ DERIVED | `(followers*7) + (posts*18) + (sum of likes + comments*2)` — computed from real `profile` + `posts` data, not stored in DB |
| Reputation tier label (Mythic Luminary / Royal Architect / etc.) | ⚠️ DERIVED | Derived from computed score against hardcoded `reputationTiers` thresholds |
| Progress bar fill | ⚠️ DERIVED | `Math.min(100, score/40)%` — formula not aligned with tier thresholds |

### KPI Stat Tiles (4 tiles)

| Tile | Data type | Source |
|---|---|---|
| Posts | ✅ REAL | `profile.posts_count` |
| Followers | ✅ REAL | `profile.followers_count` |
| Following | ✅ REAL | `profile.following_count` |
| Engagement % | ⚠️ DERIVED | `Math.min(100, round((followers/following)*18 + 48))` — client-side formula with hardcoded baseline of 48; always ≥ 48% regardless of real activity |

### Achievement Vault Card (UserProfile.tsx)

| Element | Data type | Source |
|---|---|---|
| "Verified Signal" badge | ❌ MOCK | Hardcoded `badgeBlueprints` array — shown for **every user unconditionally** |
| "Community Spark" badge | ❌ MOCK | Same — hardcoded, shown unconditionally |
| "Streak Keeper" badge | ❌ MOCK | Same — hardcoded, shown unconditionally |
| "Idea Laureate" badge | ❌ MOCK | Same — hardcoded, shown unconditionally |

**All 4 badges display for every user regardless of activity. No check against any `achievements` table.**

### Activity Timeline Card

| Element | Data type | Source |
|---|---|---|
| "Published a new dispatch" events (up to 4) | ✅ REAL | `posts.slice(0, 4)` — real post content, timestamps, and `is_removed` status |
| Removed post tombstone | ✅ REAL | `post.is_removed` condition |
| Removed post body text | ❌ MOCK | "This moment is retained for transparency…" — hardcoded string |
| "Entered the House" join event | ⚠️ DERIVED | Date from `profile.created_at` is real; body text "Joined the ecosystem…" is hardcoded |

### Dispatches Feed (UserProfile.tsx)

| Element | Data type | Source |
|---|---|---|
| Post content | ✅ REAL | `useUserPosts(userId)` → `posts` table |
| Post image | ✅ REAL | `post.image_url` — rendered only in this version |
| Likes count | ✅ REAL | `post.likes_count` |
| Comments count | ✅ REAL | `post.comments_count` |
| Timestamp | ✅ REAL | `formatRelativeTime(post.created_at)` |

### Community Highlights Sidebar Card

| Element | Data type | Source |
|---|---|---|
| Card image | ❌ MOCK | Hardcoded Unsplash URL `profileMedia.community` |
| "Strong signal with creator circles" heading | ❌ MOCK | Hardcoded static text |
| "Invite to innovation roundtables" action | ❌ MOCK | Hardcoded — no `onClick` |
| "Recommend for trusted discussions" action | ❌ MOCK | Hardcoded — no `onClick` |
| "Boost posts with high reply quality" action | ❌ MOCK | Hardcoded — no `onClick` |

### Ravana AI Guide Card (UserProfile.tsx)

| Element | Data type | Source |
|---|---|---|
| GIF animation | ❌ MOCK | Hardcoded Giphy URL `profileMedia.innovationGif` |
| Body text | ⚠️ DERIVED | Uses real `displayName` in template, but surrounding text is hardcoded static copy |
| "Next best action" text | ❌ MOCK | "Invite to a high-signal innovation circle this week." — hardcoded, identical for every user |

### Recommended Rooms Card

| Element | Data type | Source |
|---|---|---|
| "Leadership Council" — 94% match | ❌ MOCK | Hardcoded string + `94 - 0*7 = 94` |
| "Security Forum" — 87% match | ❌ MOCK | Hardcoded string + `94 - 1*7 = 87` |
| "Creator Innovation Lab" — 80% match | ❌ MOCK | Hardcoded string + `94 - 2*7 = 80` |
| Card background image | ❌ MOCK | Hardcoded Unsplash URL `profileMedia.leadership` |

**All room names, match percentages, and the card image are hardcoded. The rooms do not exist as navigable features.**

---

## 5. Profile Settings — `ProfileSettings.tsx`

| Element | Data type | Source |
|---|---|---|
| Avatar preview | ✅ REAL | `profile.avatar_url` from `AuthContext` |
| @username label | ✅ REAL | `profile.username` from `AuthContext` |
| Display name field (pre-populated) | ✅ REAL | `profile.display_name` from `AuthContext` |
| Bio field (pre-populated) | ✅ REAL | `profile.bio` from `AuthContext` |
| Website field (pre-populated) | ❌ MOCK | **Always initialised to `""`** — `website: ""` hardcoded in `useEffect`. Real saved value is never loaded into the form |
| Save action | ✅ REAL | `supabase.from("profiles").update(form).eq("user_id", ...)` |
| "Avatar from profile photo" caption | 🔧 STATIC | Hardcoded label — no upload mechanism |

---

## Summary Table — Data Classification by Surface

| Surface | Real DB items | Derived items | Mock / Hardcoded items | Static UI items |
|---|---|---|---|---|
| User Dashboard | 9 | 1 | 22 | 6 |
| Admin Dashboard | 35 | 3 | 15 | 4 |
| Profile.tsx | 18 | 3 | 10 | 2 |
| UserProfile.tsx | 18 | 5 | 16 | 1 |
| ProfileSettings | 5 | 0 | 1 | 1 |
| **Total** | **85** | **12** | **64** | **14** |

---

## Critical Mock Data — Highest Priority to Replace

The following items are the most misleading because they display fabricated numbers and percentages as if they are real analytics:

| # | Item | Page | Hardcoded value | Real alternative available |
|---|---|---|---|---|
| 1 | Activity Stats card — all 4 metrics | User Dashboard | `"2,847"`, `"156"`, `"892"`, `"234"` | No — no analytics table or aggregation query exists |
| 2 | Activity Stats card — all 4 percentage changes | User Dashboard | `"+23%"`, `"+12%"`, `"+45%"`, `"+8%"` | No — no previous-period data exists |
| 3 | Trending Now card — all 4 hashtags, post counts, trend percentages | User Dashboard | 12 hardcoded values | No — no trending aggregation query exists |
| 4 | Notifications panel — 5 placeholder notifications | User Dashboard | "Sarah", "John", "Alex" | Yes — `useNotifications()` hook is fully built, not connected |
| 5 | Messages badge `3` + Notifications badge `5` | User Dashboard | Hardcoded integers | Yes — `useNotifications().unreadCount` is available |
| 6 | Growth Intelligence — 3 bar charts | Admin Dashboard | 3 constant arrays, 26 values total | No — no time-series or analytics table exists |
| 7 | Correspondents delta `"+12.8%"` + Dispatches delta `"+8.4%"` | Admin Dashboard | Hardcoded percentage strings | No — no previous-period snapshot exists |
| 8 | Safety / Engagement / Velocity ring metrics | Admin Dashboard | Formulas with hardcoded floors (72, 68, 71) | Partial — uses real counts but formulas are not meaningful |
| 9 | 4 achievement badges (shown for every user) | UserProfile.tsx | `badgeBlueprints` array | Yes — `Achievement` type and `achievements` table schema exist |
| 10 | Engagement % stat tile | UserProfile.tsx | `(followers/following)*18 + 48` with hardcoded 48 floor | No — no engagement tracking table |
| 11 | Recommended Rooms (3 rooms, match %) | UserProfile.tsx | `94 - index*7` formula | No — no rooms or recommendation system exists |
| 12 | Ravana AI Guide recommendations | Profile.tsx + UserProfile.tsx | 3–4 identical static strings | No — no AI integration exists |
| 13 | Cover photo (all profiles) | Profile.tsx + UserProfile.tsx | Same Unsplash Earth image for every user | Yes — `cover_url` field needs adding to `profiles` schema |
| 14 | Creator Streak `"Active"` + Network Rank `"Rising"` | Profile.tsx | Hardcoded strings | Yes — `leaderboard_entries` table exists |
