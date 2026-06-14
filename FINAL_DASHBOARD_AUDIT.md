# FINAL DASHBOARD AUDIT
## House of Ravana — Complete Assessment

**Sources:** `USER_DASHBOARD_AUDIT.md`, `ADMIN_DASHBOARD_AUDIT.md`, `USER_PROFILE_AUDIT.md`, `ADMIN_PROFILE_AUDIT.md`, `DATA_AUDIT.md`
**Pages assessed:** Dashboard · Admin · Profile · UserProfile · ProfileSettings · AdminLogin

---

## Scores

| Area | Score | Verdict |
|---|---|---|
| **User Dashboard** | **3.5 / 10** | Skeleton with real feed. 80% of visible widgets are fake data. |
| **Admin Dashboard** | **5.5 / 10** | Moderation works. Analytics are entirely fabricated. UX is raw. |
| **User Profile** | **4 / 10** | Core display works. Duplicate architecture, no editing power, broken interaction buttons throughout. |
| **Admin Profile** | **2 / 10** | Does not exist as a concept. One boolean, no dedicated page, no settings, no security. |
| **Mobile** | **3 / 10** | DashboardLayout has a bottom nav but Dashboard.tsx is a fixed 3-column grid with no mobile breakpoints. |
| **Security** | **3.5 / 10** | Auth and moderation logging are real. No 2FA, no session timeout, all destructive actions use `window.prompt()`, admin can ban themselves. |
| **Performance** | **4 / 10** | Lazy loading and React Query are set up correctly. Framer Motion (122KB gzipped), 110 DOM star nodes, duplicate Realtime channels, and no Realtime on the feed are active problems. |
| **AI Integration** | **1 / 10** | No AI integration exists anywhere. Every "AI" element in the codebase is a hardcoded static string. |

---

## 1. User Dashboard

### What Exists

| Feature | Status |
|---|---|
| Live feed of recent posts from `posts` table | ✅ Working |
| Profile stats counters (posts, followers, following) | ✅ Working — real DB values from `AuthContext` |
| Time-based greeting | ✅ Working |
| User avatar with fallback initial | ✅ Working |
| Navigation panel with 7 links + sign out | ✅ Working |
| Sign out | ✅ Working |
| Cassie AI widget (links to `/cassie`) | ✅ Working — navigation only |
| Write Dispatch / Explore CTAs | ✅ Working |
| Empty state when no posts exist | ✅ Working |
| Full-page spinner on load | ✅ Working |
| Author click → profile navigation | ✅ Working |

### What Is Missing

| Missing | Impact |
|---|---|
| Real notifications — `useNotifications()` hook fully built, never connected | High — users see fake placeholder names instead of real activity |
| Real unread badge counts — `useNotifications().unreadCount` available, not used | High — badges hardcoded as `3` and `5` forever |
| Real activity stats — no analytics table, no aggregation query | High — all 4 metric tiles show fabricated numbers |
| Real trending topics — no aggregation query exists | High — 4 fake hashtags with invented post counts |
| Feed Realtime subscription — new posts don't appear without page reload | High — feed goes stale silently |
| Feed post like action — `useLike()` hook built, not used | Medium — heart button renders but does nothing |
| Feed post bookmark — `useBookmark()` hook built, not used | Medium |
| Post image display — `image_url` fetched but never rendered in `MiniPost` | Medium |
| Author avatar in feed — fetched in query join but never shown | Medium |
| Active nav state from URL — `useLocation()` never called | Low |
| Achievements / Leaderboard widgets | Medium |
| Games widget or XP summary | Medium |
| Search bar | Low |
| Pagination or infinite scroll | Low |
| Error state on feed fetch failure | Medium — blank center column on Supabase error |
| Post comment action | Medium |
| Post share action | Low |

### What Is Broken

| Bug | Severity |
|---|---|
| Refresh button (`<RefreshCw />`) has no `onClick` — does nothing | High |
| Heart, Comment, Share buttons on every post have no `onClick` | High |
| "Mark all read" button has no `onClick` | High |
| "View all notifications →" button has no `onClick` | High |
| Upload Photo navigates to `/upload` — route does not exist → 404 | High |
| Add Music navigates to `/music` — route does not exist → 404 | High |
| Active nav always resets to "Home" on load regardless of current URL | Medium |
| "N new dispatches today" count is last 30 posts total, not filtered by today | Medium |
| Online presence dot is hardcoded green — not connected to `AuthContext.isOnline` | Low |
| 7 icons imported but never rendered (`Bookmark`, `ThumbsUp`, `Clock`, `Globe`, `Shield`, `Mail`, `MoreHorizontal`) | Low |

### What Uses Fake Data

| Element | Fake Value |
|---|---|
| Activity Stats — Engagement | `"2,847"` / `"+23%"` — hardcoded |
| Activity Stats — New Followers | `"156"` / `"+12%"` — hardcoded |
| Activity Stats — Comments | `"892"` / `"+45%"` — hardcoded |
| Activity Stats — Shares | `"234"` / `"+8%"` — hardcoded |
| Trending Now — all 4 topics | Names, post counts, percentages all hardcoded |
| Notifications — all 5 entries | "Sarah", "John", "Alex" — placeholder names |
| Messages nav badge | `3` — hardcoded integer |
| Notifications nav badge | `5` — hardcoded integer |
| Cassie "Always online" / "ACTIVE" labels | Static strings, no real AI state |
| Daily Quote | Same string for every user, every load |
| Footer version `v2.0.0` | Not from any config |

**Data ratio: 9 real items / 22 mock items / 1 derived item out of 32 data-carrying elements.**

---

## 2. Admin Dashboard

### What Exists

| Feature | Status |
|---|---|
| Admin-only route guard (`AdminRoute`) | ✅ Working |
| Email + password login with `is_admin` post-auth check | ✅ Working |
| 4 live KPI tiles (users, posts, unread notifs, pending reports) | ✅ Working — real Supabase COUNT queries |
| Live Signals total in hero card | ✅ Working |
| Pending reports alert banner | ✅ Working |
| Global refresh button (invalidates all React Query cache) | ✅ Working |
| Realtime subscriptions on 4 tables | ✅ Working |
| Correspondents table with user search | ✅ Working |
| Ban user (`ban_user` RPC) | ✅ Working functionally |
| Unban user (`unban_user` RPC) | ✅ Working |
| Dispatches table (lazy-loaded) | ✅ Working |
| Remove post (`remove_post` RPC) | ✅ Working functionally |
| Reports table with status filter | ✅ Working |
| Report status workflow (pending → reviewing → actioned/dismissed) | ✅ Working |
| Ban/remove from within a report | ✅ Working |
| Moderation log table | ✅ Working — live from `moderation_log` |
| Pressroom tab with live stat counts | ✅ Partially working |
| `reviewed_by` + `reviewed_at` written on report update | ✅ Working |

### What Is Missing

| Missing | Impact |
|---|---|
| Loading states on all tab tables | High — empty table body during fetch, no visual feedback |
| Error states on all queries | High — Supabase failures render empty tables silently |
| Real analytics / time-series data | High — entire Growth Intelligence card is fake |
| Admin identity on dashboard (no avatar, no name, no greeting) | High — who is logged in is invisible |
| Link from admin dashboard back to main app `/home` | High — only exit is sign out |
| Permanent ban UI | Medium — hook supports it, no UI toggle |
| Promote / demote admin role via UI | Medium — requires direct DB edit |
| Grant / revoke verified badge | Medium |
| View user's profile from their row | Medium — name/handle shown, not linked |
| View user's posts from admin | Medium — no drill-down |
| Link from report to full post or user profile | Medium |
| Readable mod log targets (UUID → username lookup) | Medium |
| Reported comment content | Medium — shows "Comment" with no content |
| Pagination on all tables (hard-capped at 50) | Medium |
| Sort controls on any column | Low |
| Post search / filter by status | Low |
| Date range filter on reports and mod log | Low |
| Bulk actions (multi-select) | Low |
| Export data (CSV/JSON) | Low |
| Report resolution notes | Low |
| Admin notification inbox for new reports | Medium |
| Forgot password link on admin login page | High — no recovery path from UI |
| Multi-admin coordination / report locking | Low |

### What Is Broken

| Bug | Severity |
|---|---|
| All destructive actions use `window.prompt()` — inaccessible, unstyled, no validation | High |
| No ban confirmation step — ban fires immediately on `prompt()` OK | High |
| Admin can ban themselves — no `u.user_id !== currentAdminId` exclusion | Critical |
| A banned admin is locked out with no code-level recovery path | Critical |
| `minLength={8}` on login password field is dead — form uses `noValidate` which disables HTML5 validation | High |
| Reported comment shows "Comment" with no content or link | Medium |
| Mod log targets truncated to 8-char UUIDs — not clickable or navigable | Medium |
| `banReason` and `removeReason` state variables declared but never used | Low |
| Chart `animationDelay` inline style uses `transition` not `animation` — delay has no effect | Low |
| `target_report_id` in mod log type never displayed | Low |

### What Uses Fake Data

| Element | Fake Value |
|---|---|
| User Growth bar chart | `[34, 42, 39, 58, 64, 73, 88, 94]` — constant array |
| Activity bar chart | `[72, 61, 83, 69, 91, 77, 96, 89, 100, 84]` — constant array |
| Engagement bar chart | `[52, 65, 61, 76, 82, 78, 90, 94]` — constant array |
| Correspondents delta badge | `"+12.8%"` — hardcoded |
| Dispatches delta badge | `"+8.4%"` — hardcoded |
| Safety ring metric | Floor hardcoded at 72 — can never drop below 72% |
| Engagement ring metric | Baseline hardcoded at 68 — measures post/user ratio, not engagement |
| Velocity ring metric | Baseline hardcoded at 71 — mixes unrelated signals |
| AI Insights — 3 recommendations | Hardcoded strings, identical every session |
| Community Management card | Stock photo + static text, no action |
| Security Monitoring card | Stock photo + static text, no action |

**Data ratio: 35 real / 15 mock / 3 derived out of 53 data-carrying elements — best ratio of all pages, but the mock items are the most prominent visual features.**

---

## 3. User Profile

### What Exists

| Feature | Status |
|---|---|
| Profile display (avatar, name, bio, join date, badges) | ✅ Working |
| Verified badge from `profiles.is_verified` | ✅ Working |
| Admin / Editor badge from `profiles.is_admin` | ✅ Working (`Profile.tsx` only) |
| Posts, followers, following stat tiles | ✅ Working — real DB values |
| User's posts feed | ✅ Working — real query |
| Post image display | ✅ Working (`UserProfile.tsx` only) |
| Follow / Unfollow button | ✅ Working |
| Report user modal | ✅ Working (`UserProfile.tsx` only) — real `reports` INSERT |
| Online presence indicator | ⚠️ Works but creates duplicate Realtime channel |
| Edit Profile / Privacy / Theme navigation buttons (own profile) | ✅ Working |
| Display name and bio editing in `ProfileSettings` | ✅ Working |
| Activity Timeline (recent posts + join event) | ✅ Working — real post data |
| Reputation score and tier (computed) | ⚠️ Derived from real data, not stored |

### What Is Missing

| Missing | Impact |
|---|---|
| Avatar upload | Critical — field exists, UI shows it, no mechanism to change it |
| Username change | High — immutable via any UI |
| Custom cover photo | High — same Earth photo for every user on the platform |
| Website field displayed on profile | High — saved to DB, never rendered |
| Real achievements from DB | High — `Achievement` type defined, not queried |
| Real earned badges | High — all 4 badges shown unconditionally for every user |
| Leaderboard rank on profile | Medium |
| Unlike functionality | Medium — likes are one-way, accumulate across sessions |
| Comment thread access from profile | Medium |
| Share post | Low |
| Post deletion from own profile | Medium — `useDeletePost()` hook available, not used |
| Draft visibility on own profile | Medium |
| Pagination on posts | Low |
| Block user | Low |
| Send message from profile | Medium |
| 2FA / account security settings | High |
| Profile visit analytics | Low |
| Pinned post | Low |

### What Is Broken

| Bug | Severity |
|---|---|
| Following count click → `/following/:userId` — **route does not exist** → 404 | High |
| `website` field always initialises to `""` — saves over existing data silently | High |
| Profile not-found state never shown — two broken `if (!profileUser)` guards both return spinner forever | High |
| `likedPosts` local state resets on reload — duplicate likes possible across sessions | High |
| `isOwnProfile` race condition — Edit Profile button may never appear on own profile if fetch is slow | Medium |
| Comment, Share, MoreHorizontal buttons — all render with no `onClick` | High |
| `OnlineStatus` opens duplicate `online-users` Realtime channel | Medium |
| `(profileUser as any).is_verified` — unnecessary `any` cast suppresses TypeScript | Low |
| `isHovered` in `ProfilePostCard` declared but `onMouseEnter`/`onMouseLeave` never attached | Low |
| `Profile.tsx` and `UserProfile.tsx` both exist for overlapping route — duplicate architecture | Medium |
| Reputation progress bar full at score 4000 but max tier requires 5000 | Low |

### What Uses Fake Data

| Element | Fake Value |
|---|---|
| Cover photo | Hardcoded Unsplash Earth image — same for every user |
| Creator Streak | `"Active"` — hardcoded, same for everyone |
| Network Rank | `"Rising"` — hardcoded, same for everyone |
| All 4 `badgeBlueprints` | Shown unconditionally for every user, not earned |
| Ravana AI Guide — 3 recommendations | Identical static strings for every user |
| Recommended Rooms — 3 rooms + match % | `94 - index*7` formula — fabricated |
| Community Highlights actions | 3 hardcoded non-clickable items |
| Bio fallback text | "Building influence, signal…" hardcoded |
| Engagement % tile | Hardcoded floor of 48 — no user can appear below 48% |

---

## 4. Admin Profile

### What Exists

There is no dedicated admin profile page. The admin identity consists of:

| What exists | Detail |
|---|---|
| `profiles.is_admin` boolean | The only field that defines admin status |
| `DashboardLayout` sidebar mini-profile | Shows avatar, display name, @username — read-only |
| `moderation_log.moderator_id` / `moderator.username` | The only record linking an admin to their actions |
| Shared `ProfileSettings.tsx` | Edits display name, bio, website — no admin-specific settings |

### What Is Missing

| Missing | Severity |
|---|---|
| Dedicated admin profile page (`/admin/profile`) | Critical |
| Admin identity displayed on the dashboard (name, avatar, greeting) | High |
| Password change UI | High |
| Email change UI | High |
| 2FA / MFA enrollment | Critical |
| Session management (view / invalidate active sessions) | High |
| Admin login history / audit log | High |
| Self-ban protection | Critical |
| Role hierarchy (super admin, moderator, read-only) | High |
| Promote / demote admin via UI | High |
| Verify / unverify users via UI | Medium |
| Permanent ban control | Medium |
| Forgot password link on admin login | High |
| "Back to main app" link from admin dashboard | High |

### What Is Broken

| Bug | Severity |
|---|---|
| Admin can ban themselves — no self-exclusion in user table | Critical |
| A banned admin is permanently locked out — no code-level recovery | Critical |
| `minLength={8}` on login form is dead — `noValidate` disables HTML5 validation | High |
| `website` field initialises to `""` on settings open — overwrites saved data on next save | High |
| No forgot password on admin login page | High |

### What Uses Fake Data

All mock data on the admin surface is the dashboard analytics (bar charts, ring metrics, AI recommendations, delta badges) — documented in Admin Dashboard section above. The admin's own profile identity fields read real data from `AuthContext`.

---

## 5. Mobile Issues

The project has a mobile bottom navigation bar in `DashboardLayout` and responsive classes on many pages, but has significant mobile-specific gaps.

### Critical Mobile Problems

| Issue | Page | Detail |
|---|---|---|
| User Dashboard is a fixed 3-column `lg:grid-cols-12` grid | `Dashboard.tsx` | On mobile, all three columns stack vertically. The left and right sidebars load full-width before and after the feed. The right sidebar (fake activity stats, fake notifications) loads below the fold and wastes significant screen space with hardcoded data. |
| Admin Dashboard tables have `min-w-[800px]` / `min-w-[900px]` | `Admin.tsx` | All 4 data tables require horizontal scrolling on mobile. The table itself is contained in `overflow-x-auto`, so scrolling works, but the experience is poor for moderation actions on small screens. |
| Admin hero card `min-h-[390px]` with full-bleed background image | `Admin.tsx` | On small screens this is a very tall hero. Padding is responsive (`p-6 lg:p-9`) but the overall height is fixed. |
| Profile cover photo `h-44` fixed height | `Profile.tsx` / `UserProfile.tsx` | Fixed cover height is fine, but the avatar overlaps the cover with `-mt-12` — on narrow viewports this can clip. |
| `Dashboard.tsx` navigation panel is a sidebar card on mobile | `Dashboard.tsx` | On mobile, the left sidebar renders as a full-width card at the top. Navigation is duplicated — `DashboardLayout` already provides a mobile bottom nav with 5 items. The dashboard sidebar nav is a redundant second nav on mobile. |
| Admin Dashboard has no mobile navigation | `Admin.tsx` | The admin dashboard does not use `DashboardLayout`. On mobile there is no sidebar, no bottom nav, no way to navigate except the 5-tab bar and manual URL editing. No "Back" button, no app link. |
| `BackgroundStars` renders 50–60 absolute-positioned DOM nodes | `BackgroundElements.tsx` | On every page using this component, 50–60 `<div>` star elements are placed. On mobile these consume layout cycles with no meaningful visual return. |

### Mobile Missing Features

| Missing | Impact |
|---|---|
| No mobile-optimised dashboard — right sidebar widgets are below the fold | High |
| No swipe gestures on feed or profile tabs | Low |
| No pull-to-refresh on mobile feed | Medium |
| Post images not lazy-loaded on mobile | Medium |
| Admin moderation actions (`window.prompt()`) are especially poor on mobile browsers | High — some mobile browsers block or auto-dismiss `prompt()` |
| No touch-friendly confirmation dialogs for ban/remove | High |

---

## 6. Performance Issues

### Bundle & Load

| Issue | Detail |
|---|---|
| `MotionWrapper` / Framer Motion — **122KB gzipped** | The largest single JS chunk in the build. Used only for page entry animations in `Dashboard.tsx` and `Admin.tsx`. Framer Motion is ~40KB of a ~93KB main bundle — disproportionate to its usage. |
| `BackgroundStars` renders 50–60 absolute DOM nodes per page | Every page using `BackgroundElements` creates 50–60 `<div class="star absolute bg-white rounded-full animate-twinkle">` nodes. These trigger layout and paint on every animation frame. |
| `BackgroundElements.tsx` and `BackgroundStars.tsx` are both imported separately and do the same thing | Duplicate components — 110 DOM star nodes when both are used together. |
| `FloatingOrbs` renders 5 large blur elements in a `fixed` container | These trigger GPU compositing. Not harmful individually, but combined with the star DOM nodes creates a heavy background layer. |
| `GlassHero.tsx` is a full duplicate of `Index.tsx` — ~8KB in the bundle | Dead file still compiled into the production bundle. |

### Data & Queries

| Issue | Detail |
|---|---|
| Feed has no Realtime subscription | `useFeedPosts()` caches for 60 seconds. New posts from other users never appear without a manual page refresh or cache expiry. |
| `useUserPosts()` has no `limit` | Fetches all of a user's posts on every profile load. A prolific user could return thousands of rows. |
| `useProfile()` has `staleTime: 60_000` — profile changes take up to 1 minute to reflect | Acceptable for most cases, but follow/unfollow and profile edits may show stale counts. |
| `admin-users` query `staleTime: 60_000` | Multi-admin setups: bans are not visible to other admins for up to 60 seconds. |
| `handleRefresh` in Admin triggers `qc.invalidateQueries({})` — invalidates **all** cached queries | This includes user feed data, profile data, and hooks from other pages. If an admin has any other page's data cached, it is all cleared. Should be scoped to admin-specific query keys. |
| `OnlineStatus` in `Profile.tsx` opens a second `online-users` Realtime channel | `AuthContext` already holds the primary channel. Each profile page visit creates a redundant subscription that consumes a Realtime connection slot. |
| 3 Giphy GIFs loaded on profile pages | Giphy GIFs are external, uncompressed, autoplay. No `loading="lazy"` on the `<img>` tags inside `AnimatedGIF`. |
| `BackgroundElements` GIF backgrounds on earlier pages | `BackgroundElements.tsx` loaded `AnimatedGIF` components with Giphy URLs as fixed background layers (now removed from landing page, but still in Dashboard and Profile pages). |

### Rendering

| Issue | Detail |
|---|---|
| `useCountUp()` in `Dashboard.tsx` uses `setInterval` at 16ms (60fps) | Runs for the full duration of the animation. No `requestAnimationFrame` — interval timing is not tied to the display refresh rate. |
| Star nodes use CSS `animation-delay` via random inline styles | 50–60 nodes each with a unique `animationDelay` style string — these inline styles prevent the browser from batching style recalculations. |
| `Profile.tsx` uses raw `useEffect` + direct `supabase` calls instead of React Query | No caching, no deduplication, no automatic retry. Every mount re-fetches the profile from scratch. |

---

## 7. Security Issues

### Critical

| Issue | Detail |
|---|---|
| No 2FA / MFA anywhere | Admin login is email + password only. There is no second factor, no TOTP, no hardware key support. This is the highest-risk gap for an admin account. |
| Admin can ban themselves | The Ban button renders for the logged-in admin's own row in the Correspondents table. No `u.user_id !== currentAdmin.user_id` check. A banned admin is locked out by `AuthContext`'s ban screen with no code-level recovery. |
| All admin auth enforcement is client-side only | `AdminRoute` checks `profile.is_admin` in React state. RLS policies on Supabase must independently enforce this — if RLS is misconfigured or absent, a non-admin user who bypasses the client-side guard can read any table the queries access. |

### High

| Issue | Detail |
|---|---|
| `window.prompt()` for all destructive actions | Reason strings typed into `prompt()` are passed directly to RPCs without sanitization. `prompt()` is blocked by some browsers and extensions, inaccessible to screen readers, and provides no cancel feedback. |
| No session timeout | `persistSession: true` in the Supabase client. Admin sessions persist indefinitely unless explicitly signed out. |
| No ban confirmation modal | After entering a reason in `prompt()`, the ban fires immediately. One accidental Enter keystroke bans a user with no undo. |
| `minLength={8}` on admin password input is dead | Form uses `noValidate`. HTML5 validation is disabled. An empty password passes client-side validation and only fails at the Supabase auth API level. |
| Admin login has no forgot-password link | Admins have no self-service password recovery path from the UI. |
| No admin login audit trail | `moderation_log` records moderation actions. No table records admin logins, session starts, dashboard access, or data reads. |

### Medium

| Issue | Detail |
|---|---|
| `likedPosts` state in `Profile.tsx` is local-only | Users can like the same post multiple times across sessions. `increment_likes` RPC is called each time with no duplicate check client-side. |
| `OnlineStatus` duplicate Realtime channel | The same `online-users` presence channel is opened twice when visiting a profile. Potential for conflicting presence state. |
| `is_verified` accessed via `(profileUser as any)` cast | TypeScript safety is suppressed on this field access. If the field name changes or is renamed server-side, the cast will silently fail at runtime. |
| Report reason strings passed to RPCs without validation | `window.prompt()` return value is passed directly to `banUser.mutate({ userId, reason: r })`. No length limit, no character validation. |
| No CSRF protection beyond Supabase JWT | Standard for Supabase-based apps, but worth noting. |

### Low

| Issue | Detail |
|---|---|
| Hardcoded Giphy and Unsplash URLs | External media loaded from third-party CDNs. If Giphy or Unsplash changes URL structure or discontinues the URLs, images break silently. No fallback. |
| `BackgroundStars.tsx` inlines random values via `style` | Uses `Math.random()` at render time for star positions/sizes/delays. These cause hydration mismatches if SSR is ever added. Not an issue in the current CSR setup. |

---

## 8. AI Integration

### Current State

**There is no AI integration in this codebase.**

Every element labeled "AI" is a hardcoded static string:

| "AI" element | Reality |
|---|---|
| Cassie AI widget (User Dashboard) | Navigation button to `/cassie`. "Always online" and "ACTIVE" labels are hardcoded. |
| Ravana AI Guide — 3 recommendations (Profile.tsx) | 3 identical static strings for every user, every session |
| Ravana AI Guide — body text (UserProfile.tsx) | Template with `displayName` substituted; surrounding text is hardcoded |
| AI Insights — 3 recommendations (Admin.tsx) | 3 identical static strings for every admin session |
| "Personalized momentum and recommendations" label | Hardcoded subtitle on the AI guide card; no personalization exists |
| "Executive alerts and recommendations" label | Hardcoded subtitle on admin AI Insights card; no alerts are generated |

The `CassiePage` exists as a page (`/cassie`) and is referenced by navigation, but was not audited in scope. The existence of the page does not confirm AI functionality within it.

### What Is Needed

| Feature | Description |
|---|---|
| Real Cassie AI backend | An actual LLM API call (OpenAI, Anthropic, Gemini, or Supabase Edge Function with AI) — currently absent |
| Personalized dashboard recommendations | Replace hardcoded activity stats and trending topics with user-specific signals from the DB |
| Profile AI recommendations | Replace hardcoded "Post a leadership prompt" strings with prompts derived from the user's actual post history and engagement patterns |
| Admin AI insights | Replace hardcoded "Prioritize creators with high replies" strings with real queries against `posts`, `likes`, `follows`, and `reports` |
| Achievement suggestions | Connect the `Achievement` and `leaderboard_entries` tables to display real earned badges and suggest next actions |

---

## Summary of All Issues by Priority

### P0 — Fix Immediately

| # | Issue | Surface |
|---|---|---|
| 1 | Admin can ban themselves — no self-exclusion | Admin |
| 2 | Banned admin is locked out permanently with no recovery | Admin |
| 3 | No 2FA on admin login | Admin Security |
| 4 | Upload Photo + Add Music navigate to non-existent routes (404) | User Dashboard |
| 5 | `/following/:userId` route missing — Following count click is a 404 | User Profile |
| 6 | `website` field initialises to `""` — silently overwrites saved data | Profile Settings |
| 7 | Feed refresh button has no `onClick` — does nothing | User Dashboard |

### P1 — High Priority

| # | Issue | Surface |
|---|---|---|
| 8 | Entire notifications panel is fake — 5 placeholder names never replaced | User Dashboard |
| 9 | All activity stats are hardcoded — no analytics data | User Dashboard |
| 10 | All trending topics are hardcoded — no real query | User Dashboard |
| 11 | All 3 bar charts in admin are constant arrays — never change | Admin Dashboard |
| 12 | No loading or error states on any admin tab table | Admin Dashboard |
| 13 | All destructive admin actions use `window.prompt()` | Admin Security / UX |
| 14 | No forgot password on admin login | Admin |
| 15 | No link from admin dashboard back to main app | Admin UX |
| 16 | All 4 achievement badges show for every user unconditionally | User Profile |
| 17 | No avatar upload mechanism | User / Admin Profile |
| 18 | `minLength={8}` on admin login is dead — no effective password length validation | Admin Security |

### P2 — Medium Priority

| # | Issue | Surface |
|---|---|---|
| 19 | Like, Comment, Share buttons on dashboard feed have no handlers | User Dashboard |
| 20 | Feed has no Realtime subscription — goes stale | User Dashboard |
| 21 | Duplicate `Profile.tsx` / `UserProfile.tsx` architecture | User Profile |
| 22 | `OnlineStatus` opens duplicate Realtime channel | User Profile |
| 23 | Comment, Share, MoreHorizontal on profile posts have no handlers | User Profile |
| 24 | Reputation progress bar inconsistent with tier thresholds | User Profile |
| 25 | Admin mod log shows truncated UUIDs — not navigable | Admin Dashboard |
| 26 | Reported comment content never shown | Admin Dashboard |
| 27 | No session timeout on admin | Admin Security |
| 28 | No admin login audit log | Admin Security |
| 29 | `useUserPosts()` has no limit — unbounded query on profile | Performance |
| 30 | Framer Motion 122KB gzipped for entry animations only | Performance |

### P3 — Low Priority / Improvements

| # | Issue | Surface |
|---|---|---|
| 31 | `BackgroundStars` renders 50–60 DOM nodes | Performance |
| 32 | Duplicate `BackgroundStars.tsx` / `BackgroundElements.tsx` | Performance |
| 33 | 7 unused icon imports in Dashboard.tsx | Code quality |
| 34 | `(profileUser as any).is_verified` unnecessary cast | Code quality |
| 35 | `banReason` + `removeReason` state variables declared but never used | Code quality |
| 36 | Chart `animationDelay` uses `transition` not `animation` — delay is dead | Code quality |
| 37 | Daily quote is the same string for every user | UX |
| 38 | Cover photo is the same Unsplash image for every user | UX |
| 39 | Active nav never derived from URL | UX |
| 40 | `GlassHero.tsx` is a dead duplicate of `Index.tsx` — still in bundle | Performance |

---

## Data Integrity Summary

| Surface | Real DB | Derived | Mock / Fake | Total elements |
|---|---|---|---|---|
| User Dashboard | 9 (28%) | 1 (3%) | 22 (69%) | 32 |
| Admin Dashboard | 35 (66%) | 3 (6%) | 15 (28%) | 53 |
| Profile.tsx | 18 (58%) | 3 (10%) | 10 (32%) | 31 |
| UserProfile.tsx | 18 (49%) | 5 (14%) | 16 (43%) | 37 |
| ProfileSettings | 5 (71%) | 0 | 1 (14%) | 7 |
| **Totals** | **85 (49%)** | **12 (7%)** | **64 (36%)** | **175** |

**36% of all data-carrying elements across the platform display hardcoded, fabricated values.**

The User Dashboard is the worst offender at 69% fake data. A user opening the dashboard for the first time sees notifications from "Sarah", "John", and "Alex", activity stats showing 2,847 engagements and +45% comments growth, and trending hashtags with invented post counts — none of which have any relationship to their real account or the real platform state.
