# Admin Dashboard Audit

**Files audited:**
- `frontend/src/pages/Admin.tsx` — main dashboard
- `frontend/src/pages/AdminLogin.tsx` — login gate
- `frontend/src/hooks/index.ts` — all admin hooks
- `frontend/src/types/index.ts` — data types
- `frontend/src/components/ProtectedRoute.tsx` — AdminRoute guard

**Route:** `/admin`
**Guard:** `AdminRoute` → requires authenticated user + `profiles.is_admin === true`
**Login gate:** `/admin/login` → `AdminLogin.tsx`

No files were modified. Findings only.

---

## Existing Features

| # | Feature | Location | Status |
|---|---|---|---|
| 1 | Admin-only route guard — redirects non-admins to `/admin/login` | `ProtectedRoute.tsx → AdminRoute` | Working |
| 2 | Admin login with email + password via Supabase Auth | `AdminLogin.tsx` | Working |
| 3 | Post-login `is_admin` check against `profiles` table before granting access | `AdminLogin.tsx` | Working — signs out and throws if `is_admin` is false |
| 4 | Auto-redirect if already logged in as admin | `AdminLogin.tsx → useEffect` | Working |
| 5 | Show/hide password toggle on login form | `AdminLogin.tsx` | Working |
| 6 | Descriptive auth error messages (invalid creds, unconfirmed email, rate limit) | `AdminLogin.tsx → getAuthErrorMessage()` | Working |
| 7 | Animated stat counters on page load for all 4 KPI tiles | `Admin.tsx → useCountUp()` | Working — counts up from 0 to live value |
| 8 | Live total signal counter (sum of all 4 stats) | Hero card | Working — derived from live `stats` query |
| 9 | Pending reports alert banner inside hero card | Hero card | Working — only renders if `pendingReports > 0` |
| 10 | Global refresh button — invalidates all React Query cache | Hero card top-right `<RefreshCw>` | Working — calls `qc.invalidateQueries({})` |
| 11 | Realtime subscriptions on 4 tables triggering cache invalidation | `useEffect` with Supabase channel | Working — listens to `profiles`, `posts`, `reports`, `moderation_log` |
| 12 | 5-tab navigation: Correspondents / Dispatches / Reports / Mod Log / Pressroom | Tab bar | Working |
| 13 | Pending report count badge on the Reports tab | Tab bar | Working — live from `stats.pendingReports` |
| 14 | User search with debounce via `useDeferredValue` | Correspondents tab | Working — `ilike` filter with ReDoS-safe sanitization |
| 15 | User table: display name, @handle, post count, follower count, join date, status, action | Correspondents tab | Working |
| 16 | User avatar with fallback initial | Correspondents tab | Working |
| 17 | Ban user — triggers `ban_user` RPC via `window.prompt()` for reason | Correspondents tab | Working functionally, poor UX |
| 18 | Unban user — triggers `unban_user` RPC | Correspondents tab | Working |
| 19 | Status badge per user: Banned / Editor / Correspondent | Correspondents tab | Working |
| 20 | Posts table: author, content preview, likes, status (Live/Draft/Removed), date, action | Dispatches tab | Working |
| 21 | Remove post — triggers `remove_post` RPC via `window.prompt()` | Dispatches tab | Working functionally, poor UX |
| 22 | Dispatches tab only fetches data when active (`enabled: tab==="dispatches"`) | Dispatches tab query | Working — lazy loading |
| 23 | Reports table with status filter: pending / reviewing / actioned / dismissed | Reports tab | Working |
| 24 | Report status color-coding (yellow/blue/red/grey) | Reports tab | Working |
| 25 | Mark report as "reviewing" | Reports tab → Review button | Working |
| 26 | Mark report as "actioned" | Reports tab → Action button | Working |
| 27 | Mark report as "dismissed" | Reports tab → Dismiss button | Working |
| 28 | Ban user directly from a report (only when `status=reviewing` + `reported_user_id` set) | Reports tab → Ban User button | Working |
| 29 | Remove post directly from a report (only when `status=reviewing` + `reported_post_id` set) | Reports tab → Remove Post button | Working |
| 30 | Reported comment target label (shows "Comment" text) | Reports tab | Partially working — shows text but no content |
| 31 | BANNED badge on reported user if already banned | Reports tab | Working |
| 32 | Moderation log table: timestamp, moderator username, action badge, target ID, reason | Mod Log tab | Working — live from `moderation_log` table |
| 33 | Action badge color-coding: ban = terracotta, remove = orange, other = green | Mod Log tab | Working |
| 34 | Empty state for mod log when no entries | Mod Log tab | Working |
| 35 | Empty state for reports when no entries match filter | Reports tab | Working |
| 36 | Pressroom — System Telegraph with live stat counts | Pressroom tab | Working — values injected from `stats` query |
| 37 | Pressroom — Moderation Directives static guidance panel | Pressroom tab | Working (static text) |
| 38 | Today's date in Indian locale (header + footer) | Page-level `today` const | Working |
| 39 | Footer live stat summary: "X correspondents · Y pending reports" | Page footer | Working — from `stats` query |

---

## Existing Widgets

### Hero / Command Card (top of page)
| Widget | Data Source |
|---|---|
| "Real-time Executive Command" badge with live pulse | Static label |
| Admin Dashboard title + description | Static |
| Live Signals total counter | Live — `stats.users + stats.posts + stats.notifs + stats.pendingReports` |
| Pending reports alert strip | Live — `stats.pendingReports` |
| Global Refresh button | Functional — invalidates entire React Query cache |
| Today's date | JavaScript `Date` |

### KPI Stat Tiles (row of 4)
| Tile | Value Source | Delta Badge |
|---|---|---|
| Correspondents | Live — `profiles` count query | **Hardcoded `"+12.8%"`** |
| Dispatches | Live — `posts` count query | **Hardcoded `"+8.4%"`** |
| Unread Notifs | Live — `notifications` count where `read=false` | Static `"Live"` label |
| Pending Reports | Live — `reports` count where `status=pending` | Dynamic `"Review"` or `"Clear"` |

### Growth Intelligence Card
| Element | Data Source |
|---|---|
| User Growth bar chart | **Hardcoded array `[34,42,39,58,64,73,88,94]`** |
| Activity bar chart | **Hardcoded array `[72,61,83,69,91,77,96,89,100,84]`** |
| Engagement bar chart | **Hardcoded array `[52,65,61,76,82,78,90,94]`** |

### Platform Posture Card
| Ring Metric | Calculation |
|---|---|
| Safety % | `Math.max(72, 98 - pendingReports * 4)` — derived formula, no DB |
| Engagement % | `Math.min(99, 68 + round((posts/users) * 8))` — derived formula |
| Velocity % | `Math.min(99, 71 + round((notifs + pendingReports) * 2))` — derived formula |

### Feature Cards (row of 3 below analytics)
| Card | Content |
|---|---|
| Community Management | Unsplash image + static description text |
| Security Monitoring | Unsplash image + static description text |
| AI Insights | Giphy GIF + **3 hardcoded recommendation strings** |

### Tab Panels
| Tab | Content | Data Source |
|---|---|---|
| Correspondents | User table with ban/unban actions | Live — `profiles` table |
| Dispatches | Post table with remove action | Live — `posts` table (lazy) |
| Reports | Report table with status actions | Live — `reports` table with joins |
| Mod Log | Audit log table | Live — `moderation_log` table |
| Pressroom | System Telegraph + Moderation Directives | Mixed — stats live, directives static |

---

## Existing Charts

### `MiniBarChart` component
- **Type:** Vertical bar chart rendered with plain CSS `div` height percentages
- **Instances:** 3 (User Growth, Activity, Engagement) inside the Growth Intelligence card
- **Data:** All 3 series are hardcoded constant arrays defined at module level — they never change
- **Interactivity:** None — no hover tooltips, no labels, no axis values, no time periods
- **Animation:** CSS `transition-all duration-700` on bar height; `animationDelay` is set via `style` but uses a CSS `transition` not an animation, so the delay has no effect
- **Time axis:** None — no period labels (days/weeks/months), bars have no meaning attached to them

### `RingMetric` component (conic-gradient rings)
- **Type:** CSS `conic-gradient` ring showing a percentage fill
- **Instances:** 3 (Safety, Engagement, Velocity) inside Platform Posture card
- **Data:** Computed formulas from live stat counts — not pulled from a dedicated analytics table
- **Interactivity:** None — static display only
- **Accuracy:** Safety score has a hardcoded floor of 72 (can never show below 72% regardless of report volume); Engagement and Velocity are capped at 99 and have hardcoded baselines (68 and 71) so they will never realistically reflect true platform state

---

## User Management Functions

All user management actions are real — they call Supabase RPCs and invalidate the relevant query caches on success.

| Function | Trigger | RPC / Table | Cache Invalidated | Condition |
|---|---|---|---|---|
| Ban user | "Ban" button in Correspondents tab | `ban_user(p_user_id, p_reason, p_permanent)` | `admin-users`, `admin-reports`, `moderation-log` | User is not currently banned |
| Unban user | "Unban" button in Correspondents tab | `unban_user(p_user_id)` | `admin-users`, `moderation-log` | User is currently banned |
| Remove post | "Remove" button in Dispatches tab | `remove_post(p_post_id, p_reason)` | `posts`, `admin-reports`, `moderation-log` | Post is not already removed |
| Ban user from report | "Ban User" button in Reports tab | `ban_user(p_user_id, p_reason, p_permanent)` | `admin-users`, `admin-reports`, `moderation-log` | `status=reviewing` + has `reported_user_id` + user not already banned |
| Remove post from report | "Remove Post" button in Reports tab | `remove_post(p_post_id, p_reason)` | `posts`, `admin-reports`, `moderation-log` | `status=reviewing` + has `reported_post_id` |
| Update report status | Review / Action / Dismiss buttons | `reports` UPDATE (status, reviewed_by, reviewed_at) | `admin-reports` | `status=pending` only |

**Functional gaps in user management:**

- No way to view a user's full profile from the admin table — name/handle are displayed but not linked
- No way to view the posts of a specific user from within the admin panel
- No way to navigate from a report directly to the reported post or user's profile
- `permanent` parameter on `ban_user` RPC exists in the hook signature but is never exposed in the UI — all bans are issued with `permanent=false` (the default) and there is no toggle to make a ban permanent
- No edit or role management — admins cannot promote/demote other users to/from admin via the UI
- No verified badge toggle — `is_verified` field exists on `Profile` type but there is no UI control to grant or revoke verification

---

## Analytics

### What is live and real
| Metric | Source | Update Mechanism |
|---|---|---|
| Total registered users | `profiles` COUNT query | Realtime subscription → cache invalidation |
| Total posts | `posts` COUNT query | Realtime subscription → cache invalidation |
| Unread notifications platform-wide | `notifications` COUNT where `read=false` | Realtime subscription → cache invalidation |
| Pending reports | `reports` COUNT where `status=pending` | Realtime subscription → cache invalidation |

### What is fake or derived
| Metric | How it's produced | Problem |
|---|---|---|
| Correspondents delta `"+12.8%"` | Hardcoded string | Never changes; conveys no real information |
| Dispatches delta `"+8.4%"` | Hardcoded string | Never changes |
| User Growth bar chart | `[34,42,39,58,64,73,88,94]` hardcoded | Not connected to any time-series or signup data |
| Activity bar chart | `[72,61,83,69,91,77,96,89,100,84]` hardcoded | Not connected to post/event volume over time |
| Engagement bar chart | `[52,65,61,76,82,78,90,94]` hardcoded | Not connected to likes/comments/shares |
| Safety % | `Math.max(72, 98 - pendingReports * 4)` | Floored at 72; only loosely reflects moderation backlog |
| Engagement % | `68 + round((posts/users) * 8)` | Measures posts-per-user ratio, not actual engagement |
| Velocity % | `71 + round((notifs + pendingReports) * 2)` | Adds unread notifications and reports together — meaningless signal |
| AI Insights recommendations | 3 hardcoded strings | Not AI-generated; static copy regardless of platform state |

There is no analytics database table, no time-series data, no aggregation queries, and no historical data of any kind. All charts and percentage scores are cosmetic.

---

## Mock Data

### Hardcoded at module level (persists across renders, never changes)
```js
const growthSeries   = [34, 42, 39, 58, 64, 73, 88, 94];
const activitySeries = [72, 61, 83, 69, 91, 77, 96, 89, 100, 84];
const engagementSeries = [52, 65, 61, 76, 82, 78, 90, 94];
```
These 3 arrays power all 3 bar charts. They are constant — the same values appear for every admin on every load.

### Hardcoded delta badges on KPI tiles
```
Correspondents:  "+12.8%"
Dispatches:      "+8.4%"
Unread Notifs:   "Live"
```
The first two are static percentage strings that imply growth over a previous period. No previous period data exists.

### AI Insights — hardcoded recommendation strings
```
"Prioritize creators with high replies but low follower conversion."
"Review reports before they age past the trust window."
"Monitor notification volume for engagement fatigue."
```
These are static strings rendered identically for every admin session. No AI model, no inference, no dynamic generation.

### Pressroom — Moderation Directives panel
All 6 directives are hardcoded strings. They are informational guidance and not meant to be dynamic, but they contain no live platform data.

### AdminLogin sidebar — "Admin Benefits"
```
"Content Moderation" / "Analytics & Insights" / "System Health"
```
All 3 entries are static marketing copy on the login page sidebar. "Analytics & Insights" promises access to "engagement data and growth reports" that don't exist as described on the actual dashboard.

### Community Management and Security Monitoring feature cards
Both cards contain Unsplash stock photo images and static description text. Neither links to any real feature, drill-down, or data view.

---

## Dead Features

| Item | Detail |
|---|---|
| `Flame` icon imported | `import { ..., Flame, ... }` at line 15 — never used anywhere in the file |
| `banReason` state | `const [banReason, setBanReason] = useState("")` declared at line ~110 — never read or set anywhere; ban reason is collected via `window.prompt()` instead |
| `removeReason` state | `const [removeReason, setRemoveReason] = useState("")` declared at line ~111 — never read or set anywhere; remove reason is collected via `window.prompt()` instead |
| Community Management card | Renders an Unsplash image and static text — has no button, link, or action of any kind |
| Security Monitoring card | Same — Unsplash image and static text, no action |
| `adminMedia.leadership` | `leadership: "https://images.unsplash.com/photo-1556761175-b413da4baf72..."` defined in `adminMedia` object but never referenced in the JSX |
| `permanent` ban parameter | `useBanUser()` hook accepts `permanent?: boolean` defaulting to `false`. No UI exposes this — all bans are temporary by default with no way to make them permanent from the admin panel |
| Chart `animationDelay` | `animationDelay: ${index * 70}ms` is set as an inline style on bar `<div>` elements, but the element uses CSS `transition`, not `animation` — delay has no effect |
| `target_report_id` in moderation log | `ModerationLog` type includes `target_report_id: string | null` but the mod log table UI never displays or links this field |

---

## Broken Functionality

| Issue | Location | Detail |
|---|---|---|
| `window.prompt()` for ban reason | Correspondents tab — Ban button | Uses native browser `prompt()` dialog. Blocked in some browsers, inaccessible to screen readers, not styled, no validation, and the reason string is passed directly. Cancelling returns `null` and the ban does not fire (correct), but there's no cancel feedback |
| `window.prompt()` for remove reason | Dispatches tab — Remove button | Same problem as above |
| `window.prompt()` for ban-from-report | Reports tab — Ban User button | Same |
| `window.prompt()` for remove-post-from-report | Reports tab — Remove Post button | Same |
| Reported comment target | Reports tab — Target column | When `reported_comment_id` is set, the cell renders the text "Comment" with no content, no comment ID, and no link. The admin cannot see what comment was reported |
| Mod log target column — truncated UUIDs | Mod Log tab | Target IDs are truncated to 8 characters (`user:abc12345…`). No link, no username lookup, no way to navigate to the affected user or post from the log |
| No loading state on tab tables | Correspondents, Dispatches, Reports, Mod Log | `useQuery` loading state is not handled — tab content area renders nothing (empty table body) while queries are in-flight with no spinner or skeleton |
| No error state on any query | All tabs | If any Supabase query throws (network error, RLS failure), the `error` from `useQuery` is silently ignored — the UI renders an empty table with no message |
| Dispatches tab — comments count not shown | Dispatches tab | `Post` type includes `comments_count`. The table shows Likes but not Comments |
| Dispatches tab — `image_url` not shown | Dispatches tab | Posts with images show only the text content, no image indicator |
| `useCountUp` bug when target is 0 | `useCountUp()` helper | `if (!target) return;` — when a stat is genuinely 0 (e.g. 0 pending reports), the hook returns early and `val` stays 0. The fallback `val || target` then returns `0 || 0 = 0`. This happens to be correct but the early return means the interval is never started even if target later changes from 0 to a positive number, because the effect depends on `[target]` — it will re-run correctly. Minor logic smell but not a visible bug |
| Realtime `handleRefresh` in `useEffect` deps | `useEffect` with Supabase channel | `handleRefresh` is wrapped in `useCallback` with `[qc]` as its dependency. `qc` (QueryClient) is a stable singleton. However `handleRefresh` being in the `useEffect` dependency array means the channel is re-subscribed every time `handleRefresh` changes identity — if `qc` ever changes (unlikely in practice), this would cause a channel leak |
| `staleTime: 60_000` on user list | `admin-users` query | The user list caches for 60 seconds. If one admin bans a user while another admin is viewing the same 60-second-old cache, the second admin will not see the ban until their cache expires or they manually refresh |

---

## Missing Features

| Missing Feature | Evidence / Context |
|---|---|
| Loading states on all tab tables | `isLoading` from every `useQuery` call is available but unused — no spinners, no skeletons |
| Error states on all queries | `isError` / `error` from every `useQuery` is available but unused — failures are silent |
| Permanent ban UI | `ban_user` RPC accepts `p_permanent: boolean`. The hook signature supports it. No UI toggle exists |
| Promote / demote admin | `profiles.is_admin` field exists. No UI to grant or revoke admin status |
| Verify / unverify user | `profiles.is_verified` field exists. No UI to grant or revoke verification |
| View user profile from admin table | User rows show name and handle only — no link to `/profile/:userId` |
| View user's posts from admin panel | No drill-down from a user row to that user's posts |
| View reported content in context | Reports tab shows 40-char truncated content; no link to the full post or user profile |
| Click-through on mod log targets | Truncated UUIDs are not clickable; no navigation to the affected resource |
| Reported comment content | When `reported_comment_id` is set, only the word "Comment" renders — no text content, no link |
| Post filter by status | Dispatches tab shows all posts (live, draft, removed) in one list with no filter controls |
| Post search | No search input on the Dispatches tab (only Correspondents tab has search) |
| Pagination on all tables | All tables are hard-limited to 50 rows with no pagination, infinite scroll, or "load more" |
| Sort controls on tables | No column is sortable — all tables are fixed `ORDER BY created_at DESC` |
| Real analytics time-series | No signup trends, post volume over time, DAU/MAU, retention, or any time-bucketed data |
| Real AI insights | The "AI Insights" card is 3 hardcoded strings — no integration with any AI/ML service |
| Admin role audit | No record of which admin performed which login or session — only moderation actions are logged, not admin access events |
| Bulk actions | No ability to select multiple users or posts and act on them at once |
| Export data | No CSV/JSON export for users, reports, or mod log |
| Date range filter on reports | Reports are filtered only by status — no date range, no reporter filter, no reason filter |
| Date range filter on mod log | Mod log shows last 50 entries only, ordered by date desc — no date filter |
| Report resolution notes | `useUpdateReport` sets `reviewed_by` and `reviewed_at` but there is no field or UI for an admin to add a resolution note explaining why a report was actioned or dismissed |
| Notification management | The stats tile shows total unread notification count but there is no tab or view to browse, inspect, or manage notifications as an admin |
| Dashboard navigation back to app | No link from the Admin Dashboard back to the main platform (`/home`) — the only exit is sign-out or manually changing the URL |
