# User Dashboard Audit

**File:** `frontend/src/pages/Dashboard.tsx`
**Route:** `/dashboard`
**Guard:** `ProtectedRoute` → wrapped in `DashboardLayout`
**Layout:** 3-column grid — Left sidebar (col-span-3) / Center feed (col-span-6) / Right sidebar (col-span-3)

No files were modified. Findings only.

---

## Existing Features

| # | Feature | Location | Status |
|---|---|---|---|
| 1 | Time-based greeting (Good Morning / Afternoon / Evening) | Header + Welcome Banner | Working |
| 2 | User avatar display with fallback initial | Header top-right | Working |
| 3 | Online presence dot (green pulsing indicator) | Header avatar | Visual only — hardcoded green, not tied to real presence state |
| 4 | Animated post count counter on load | Left sidebar — Your Stats | Working — reads `profile.posts_count` from AuthContext |
| 5 | Animated followers counter on load | Left sidebar — Your Stats | Working — reads `profile.followers_count` |
| 6 | Animated following counter on load | Left sidebar — Your Stats | Working — reads `profile.following_count` |
| 7 | Live feed of recent posts (up to 5 shown) | Center column — Today's Dispatches | Working — real Supabase query |
| 8 | Post author click → navigate to `/profile/:userId` | Center feed post row | Working |
| 9 | "Top Dispatch" badge on the first feed post | Center feed | Working (visual only) |
| 10 | "Read more dispatches" link when feed > 5 posts | Center feed | Working — navigates to `/home` |
| 11 | Empty state when feed has zero posts | Center feed | Working |
| 12 | Sign Out button | Left sidebar nav | Working — calls `AuthContext.signOut()` then redirects to `/login` |
| 13 | Cassie AI widget click → navigate to `/cassie` | Left sidebar | Working |
| 14 | Write Dispatch CTA button | Welcome Banner + Compose CTA at feed bottom | Working — both navigate to `/create` |
| 15 | Explore button | Welcome Banner | Working — navigates to `/explore` |
| 16 | Full-page spinner on initial feed load | Page-level `isLoading` check | Working |
| 17 | Today's date display (Indian locale) | Header right + Footer | Working |

---

## Existing Widgets

### Left Sidebar

| Widget | Description |
|---|---|
| Navigation Panel | 7 nav links + Settings + Sign Out; built from `navigationItems` array |
| Your Stats | 3 animated counters: Posts, Followers, Following — sourced from `AuthContext.profile` |
| Quick Actions | 4 shortcut buttons: Write Post, Upload Photo, Add Music, Invite Friends |
| Cassie AI Widget | Clickable card with pulsing avatar, "Always online" label, username-aware tagline |

### Center Column

| Widget | Description |
|---|---|
| Welcome Banner | Greeting, post count line, Write Dispatch + Explore buttons |
| Today's Dispatches Feed | Renders up to 5 `MiniPost` rows from `useFeedPosts()`; includes Refresh icon button, Compose CTA at bottom |

### Right Sidebar

| Widget | Description |
|---|---|
| Activity Stats | 4 metric tiles: Engagement, New Followers, Comments, Shares |
| Trending Now | 4 hashtag rows with post counts and trend percentages |
| Notifications | 5 notification rows with read/unread state, "Mark all read" button, "View all notifications" link |
| Daily Quote | Static decorative quote card |

---

## Existing Cards

| Card | Column | Data Source |
|---|---|---|
| Navigation Panel card | Left | Static nav config array |
| Your Stats card | Left | `AuthContext.profile` (live) |
| Quick Actions card | Left | Static action config array |
| Cassie AI card | Left | `AuthContext.profile.username` (live), rest static |
| Welcome Banner card | Center | `AuthContext.profile` (live) + `useFeedPosts()` count |
| Today's Dispatches card | Center | `useFeedPosts()` — live Supabase query |
| Activity Stats card | Right | **Hardcoded mock data** |
| Trending Now card | Right | **Hardcoded mock data** |
| Notifications card | Right | **Hardcoded mock data** |
| Daily Quote card | Right | **Hardcoded static string** |
| Footer bar | Bottom | `today` date (live), version string (static) |

---

## Existing Charts

**None.** There are no charts on the User Dashboard. The Activity Stats widget uses flat numeric tiles (value + percentage change text), not charts or graphs. No bar charts, line charts, pie charts, or sparklines exist anywhere in this file.

---

## Existing API Calls

Only **one** Supabase query fires from this page directly:

### `useFeedPosts()` — `hooks/index.ts`

```
Table:   posts
Method:  SELECT
Join:    profiles (username, display_name, avatar_url, is_verified)
Filters: is_draft = false, is_archived = false
Order:   created_at DESC
Limit:   30
staleTime: 60,000ms (1 minute)
Enabled: only when user is authenticated
```

### Indirect data via `AuthContext` (no call initiated by Dashboard)

The following are loaded by `AuthContext` before the Dashboard mounts. Dashboard only reads them:

| Data | Source |
|---|---|
| `profile.display_name` | `profiles` table, fetched in `AuthContext` |
| `profile.username` | `profiles` table, fetched in `AuthContext` |
| `profile.avatar_url` | `profiles` table, fetched in `AuthContext` |
| `profile.posts_count` | `profiles` table, fetched in `AuthContext` |
| `profile.followers_count` | `profiles` table, fetched in `AuthContext` |
| `profile.following_count` | `profiles` table, fetched in `AuthContext` |

### Hooks imported but NOT used in Dashboard.tsx

`useNotifications`, `useLike`, `useFollow`, `useBookmark`, `useSearch` — all exist in `hooks/index.ts` and are available but none are called from this page.

---

## Database Connections

| Table | Operation | Via | Purpose |
|---|---|---|---|
| `posts` | SELECT (read) | `useFeedPosts()` | Populate center feed |
| `profiles` | SELECT (read) | `AuthContext.fetchProfile()` | Populate header, greeting, stats counters |

No INSERT, UPDATE, DELETE, or RPC calls are made from the User Dashboard.

---

## Mock Data Usage

All mock data is defined as plain JavaScript arrays inside the component function body. It is re-created on every render.

### `trendingTopics` — hardcoded array
```
{ topic: "PrivacyMatters", posts: "12.4K", trend: "+124%" }
{ topic: "CosmicUpdate",   posts: "8.2K",  trend: "+87%"  }
{ topic: "CassieAI",       posts: "5.1K",  trend: "+56%"  }
{ topic: "HOUSE OF RAVANADaily", posts: "3.8K", trend: "+32%" }
```
No relationship to any database table. Post counts and trend percentages are fiction.

### `activities` — hardcoded array
```
{ label: "Engagement",    value: "2,847", change: "+23%" }
{ label: "New Followers", value: "156",   change: "+12%" }
{ label: "Comments",      value: "892",   change: "+45%" }
{ label: "Shares",        value: "234",   change: "+8%"  }
```
Values are static strings. They never change regardless of user or time. No analytics table or aggregation query backs these.

### `notifications` — hardcoded array
```
"Sarah started following you"       — 2 min ago  — unread
"John liked your post"              — 15 min ago — unread
"New message from Alex"             — 1 hour ago — unread
"You earned 'Top Writer' badge"     — 3 hours ago — read
"Weekly digest available"           — Yesterday   — read
```
"Sarah", "John", and "Alex" are placeholder names. The `notifications` table exists in the database and has a working `useNotifications()` hook, but neither is used here.

### Nav badge counts — hardcoded numbers
```
Messages badge:       3  (hardcoded in navigationItems array)
Notifications badge:  5  (hardcoded in navigationItems array)
```
The `useNotifications()` hook returns a live `unreadCount`. It is not connected here.

### Cassie tagline — partially dynamic
```
`"Your AI correspondent awaits your enquiries, ${profile?.username?.split('_')[0]}."`
```
The username prefix is real. The rest of the string is static.

### Welcome banner post count — misleading label
```
"Your community is active. {posts?.length || 0} new dispatches today."
```
`posts?.length` is the count of the last 30 posts by `created_at` DESC with no date filter. It does not represent posts created today. The label "today" is inaccurate.

### Daily Quote — fully static
```
"A free press is the guardian of a free people."
— The HOUSE OF RAVANA Credo
```
No rotation, no database source. Identical on every page load for every user.

### Footer version string — hardcoded
```
v2.0.0
```
Static string, not read from any config or environment variable.

---

## Dead Features

| Feature | Detail |
|---|---|
| `Bookmark` icon imported | `import { ..., Bookmark, ... }` is in the import list at line 14 but `Bookmark` is never rendered or used anywhere in the file |
| `ThumbsUp` icon imported | Same — imported but never used |
| `Clock` icon imported | Same — imported but never used |
| `Globe` icon imported | Same — imported but never used |
| `Shield` icon imported | Same — imported but never used |
| `Mail` icon imported | Same — imported but never used |
| `MoreHorizontal` icon imported | Same — imported but never used |
| Refresh button on feed header | The `<button>` with `<RefreshCw />` icon renders and has hover animation, but has **no `onClick` handler** — clicking it does nothing |
| `activeNav` state | Tracks which nav item is "active" via local state, but the active state is set `onClick` inside the same Dashboard page. Once the user navigates away, the state is destroyed. On return, it always resets to `"home"` regardless of the current URL. Never reads `useLocation()` |
| Activity Stats percentage changes (`+23%`, `+45%`) | Render as green/red colored text but are hardcoded strings and convey no real information |
| `NotificationItem` click handler | Each notification row has hover state and `cursor-pointer` styling but no `onClick` — clicking any notification does nothing |
| "Mark all read" button | Renders with hover color transition but has **no `onClick` handler** — does not call `useNotifications().markAllRead()` |
| "View all notifications →" button | Has no `onClick` handler — does not navigate to `/notifications` |
| `TrendingTopic` click handler | Each trending topic row has hover state and `cursor-pointer` styling but no `onClick` — clicking any topic does nothing |
| `ActivityCard` click state | Has `cursor-pointer` and hover border style but no `onClick` — clicking does nothing |

---

## Broken Buttons

| Button | Label / Icon | Problem |
|---|---|---|
| Refresh icon (feed header) | `<RefreshCw />` | No `onClick` — press does nothing; does not re-fetch `useFeedPosts()` |
| Heart button (per post in feed) | `<Heart size={10} />` + likes count | Renders and shows count but has no `onClick` — cannot like from the Dashboard feed |
| Comment button (per post in feed) | `<MessageSquare size={10} />` + comments count | Renders but has no `onClick` — non-functional |
| Share button (per post in feed) | `<Share2 size={10} />` | Renders but has no `onClick` — non-functional |
| Mark all read | text button | No `onClick` — does not call any handler |
| View all notifications → | text button | No `onClick` — does not navigate |
| Upload Photo (Quick Actions) | `<Camera />` | Navigates to `/upload` — **this route does not exist** in `App.tsx` |
| Add Music (Quick Actions) | `<Music />` | Navigates to `/music` — **this route does not exist** in `App.tsx` |
| Invite Friends (Quick Actions) | `<Users />` | Navigates to `/invite` — this route exists in `App.tsx` as `<UserRoute section="invite" />` but the `invite` section inside `UserFlowPage` needs verification |

---

## Missing Features

| Missing Feature | Evidence / Context |
|---|---|
| Real notifications | `useNotifications()` hook exists with live Supabase query + Realtime subscription. Not connected to the dashboard Notifications widget |
| Real unread badge counts | `useNotifications().unreadCount` is available. Nav badges are hardcoded `3` and `5` |
| Real trending topics | No trending aggregation query exists. The `posts` table has `likes_count` and `comments_count` that could power this |
| Real activity stats | No analytics or aggregation query for engagement, followers gained, comments received, or shares. The `posts`, `likes`, `follows`, and `notifications` tables could supply this |
| Feed post like action | `useLike(postId)` hook is available and fully implemented. Not used in `MiniPost` |
| Feed post comment action | `comments_count` is displayed but no comment thread navigation or inline compose |
| Feed post share action | Share button renders but no Web Share API call or copy-link behavior |
| Feed post bookmark action | `useBookmark()` hook exists. `Bookmark` icon is imported. Neither is used |
| Feed refresh on button click | Refresh button exists visually. `queryClient.invalidateQueries({ queryKey: ["posts", "feed"] })` is the fix needed |
| Real online presence dot | Header avatar has a hardcoded green dot. `AuthContext` exposes `isOnline` boolean that is not read here |
| Active nav state from URL | `useLocation()` is not used. Active nav item is tracked by local click state only, always resets to `"home"` on page load regardless of actual URL |
| Post image display | `Post.image_url` field exists in the type definition. `MiniPost` component never renders it |
| Author avatar in feed | `post.profiles.avatar_url` is fetched in the query (join includes it) but never rendered in `MiniPost` |
| Pagination or infinite scroll | Feed is capped at `slice(0, 5)` with a "Read more" link to `/home`. No load-more within the dashboard |
| Achievements widget | `Achievement` and `LeaderboardEntry` types exist. `UserFlowPage` has an achievements section. No widget on the dashboard |
| Leaderboard widget | `LeaderboardEntry` type exists. No widget on the dashboard |
| Games widget or shortcut | Games nav link exists but no games preview card or XP summary widget |
| Search bar | No search input on the dashboard. `useSearch()` hook and `/search` route both exist |
| Realtime feed updates | `useFeedPosts` has no Realtime subscription. New posts from other users don't appear without a manual refresh |
| Error state for failed feed fetch | `isLoading` is handled. `isError` from `useFeedPosts()` is not — a Supabase failure renders a blank center column |
| `today` date accuracy on "new dispatches" | Feed count uses `posts?.length` (last 30 posts total), not posts created today. No `created_at >= today` filter is applied |
