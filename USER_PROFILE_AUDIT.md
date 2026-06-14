# User Profile Audit

**Files audited:**
- `frontend/src/pages/Profile.tsx` — own profile / visited profile (dual-purpose)
- `frontend/src/pages/UserProfile.tsx` — public visited profile (separate implementation)
- `frontend/src/pages/ProfileSettings.tsx` — edit profile form
- `frontend/src/components/ReportModal.tsx` — report user modal
- `frontend/src/contexts/AuthContext.tsx` — profile data source + presence
- `frontend/src/hooks/index.ts` — `useProfile`, `useUserPosts`, `useFollow`
- `frontend/src/types/index.ts` — `Profile` type definition

No files were modified. Findings only.

---

## Architecture Note — Two Overlapping Profile Pages

There are **two separate files** that both render a user profile view:

| File | Route | Purpose |
|---|---|---|
| `Profile.tsx` | `/profile` and `/profile/:userId` | Handles own profile (no params) AND visited profiles (with `:userId`). Uses raw `supabase` calls directly, not hooks. |
| `UserProfile.tsx` | `/profile/:userId` | Only handles visited profiles. Uses `useProfile()`, `useUserPosts()`, `useFollow()` hooks. |

Both routes `/profile/:userId` in `App.tsx` map to `UserProfile.tsx`. The `Profile.tsx` file is used only for `/profile` (no param, own profile) and also accepts `:userId` in its own `useParams()` call — meaning `Profile.tsx` is effectively orphaned for the visited-profile use case since `App.tsx` routes `/profile/:userId` to `UserProfile.tsx` exclusively. Both files contain nearly identical `profileMedia` constants, duplicate cover images, and duplicate AI Guide GIF references.

---

## Existing Profile Fields

These are the fields defined in `types/index.ts → Profile` interface and their display status across the three files:

| Field | Type | Displayed | Editable | Notes |
|---|---|---|---|---|
| `user_id` | `string` | No (internal) | No | Used as key/param only |
| `username` | `string` | Yes — both pages | No | Shown as `@username`; no username change UI anywhere |
| `display_name` | `string \| null` | Yes — both pages | Yes — `ProfileSettings` | Falls back to `username` if null |
| `avatar_url` | `string \| null` | Yes — both pages | No | Read-only; no upload mechanism |
| `bio` | `string \| null` | Yes — both pages | Yes — `ProfileSettings` | `UserProfile.tsx` shows fallback text if null |
| `website` | `string \| null` | No — neither page renders it | Yes — `ProfileSettings` saves it | Field is in form and DB but never displayed on the profile view |
| `language` | `string` | No | No | Not shown on profile; managed elsewhere |
| `theme` | `string` | No | No | Not shown on profile; managed via `AuthContext.updateTheme` |
| `is_admin` | `boolean` | Yes — `Profile.tsx` shows "EDITOR" badge | No | Not shown in `UserProfile.tsx` |
| `is_verified` | `boolean` | Yes — both pages show "Verified" badge | No | `Profile.tsx` casts to `any` to access this field |
| `is_banned` | `boolean` | No — ban screen shown by `AuthContext`, not profile pages | No | |
| `ban_reason` | `string \| null` | No — shown in `AuthContext` ban screen only | No | |
| `followers_count` | `number` | Yes — both pages | No | Clickable in `Profile.tsx` → `/followers/:userId` |
| `following_count` | `number` | Yes — both pages | No | Clickable in `Profile.tsx` → `/following/:userId` |
| `posts_count` | `number` | Yes — both pages | No | Read from `profiles` table, not counted live |
| `created_at` | `string` | Yes — both pages show join date | No | |
| `updated_at` | `string` | No | No | Not surfaced anywhere |

---

## Existing Settings

### ProfileSettings (`/settings/profile`)

| Setting | Field saved | Input type | Validation | Notes |
|---|---|---|---|---|
| Display Name | `display_name` | text input | None — no min/max length, no character restrictions | Working |
| Bio | `bio` | textarea (3 rows) | None — no character limit enforced in UI | Working |
| Website | `website` | url input | HTML5 `type="url"` only — no JS validation | Saved to DB but never displayed on profile pages |

**What is NOT in ProfileSettings:**
- No username change field
- No avatar/photo upload
- No language preference (separate page)
- No theme preference (separate page via `/theme`)
- No password change
- No email change
- No notification preferences
- No privacy settings (button navigates to `/settings/security` but that page was not part of this audit scope)

### Connect panel (own profile, bottom of `Profile.tsx`)

Three navigation buttons, no settings themselves:

| Button | Navigates to | Route exists |
|---|---|---|
| Edit Profile | `/settings/profile` | Yes |
| Privacy Settings | `/settings/security` | Yes — `UserFlowPage` section="security" |
| Theme Settings | `/theme` | Yes — `ThemeSelector` page |

---

## Existing Integrations

### Supabase — `Profile.tsx`

| Operation | Table/RPC | Method | Purpose |
|---|---|---|---|
| Fetch profile | `profiles` | `SELECT *` | Direct `supabase` call in `useEffect`, no hook |
| Check follow | `follows` | `SELECT id` + `.maybeSingle()` | Direct call in `useEffect` |
| Follow | `follows` | `INSERT` | Direct call in `handleFollow` |
| Unfollow | `follows` | `DELETE` | Direct call in `handleFollow` |
| Like post | RPC `increment_likes` | `rpc({ post_id })` | Direct call in `handleLike` — one-way only, no unlike |
| Fetch posts | `posts` + `profiles` join | via `useUserPosts()` hook | Only hook used in this file |
| Presence read | channel `online-users` | `presenceState()` | `OnlineStatus` component — second subscription to same channel as `AuthContext` |

### Supabase — `UserProfile.tsx`

| Operation | Table/RPC | Method | Purpose |
|---|---|---|---|
| Fetch profile | `profiles` | via `useProfile(userId)` hook | React Query, staleTime 60s |
| Fetch posts | `posts` + join | via `useUserPosts(userId)` hook | React Query |
| Check follow | `follows` | via `useFollow(userId)` hook | React Query, `.maybeSingle()` |
| Follow | `follows` | `INSERT` via `useFollow().toggle()` | Mutation with cache invalidation |
| Unfollow | `follows` | `DELETE` via `useFollow().toggle()` | Mutation with cache invalidation |
| Report user | `reports` | `INSERT` via `ReportModal` | Direct insert in modal |

### Supabase — `ProfileSettings.tsx`

| Operation | Table/RPC | Method | Purpose |
|---|---|---|---|
| Save profile | `profiles` | `UPDATE (display_name, bio, website)` | Direct `supabase` call; refreshes `AuthContext` on success |

### AuthContext (indirect — both profile pages read from it)

| Data consumed | How |
|---|---|
| `profile` (current user's full profile) | `useAuth().profile` |
| `user.id` | `useAuth().user` — used in `Profile.tsx` for ownership check |
| `refreshProfile()` | Called by `ProfileSettings` after save |
| `isOnline` | Available but **not read** by either profile page |

### Supabase Realtime — `Profile.tsx → OnlineStatus` component

- Opens a second `supabase.channel('online-users')` presence subscription
- `AuthContext` already holds the primary `online-users` channel with a 30-second heartbeat
- Both channels use the same channel name, creating a **duplicate subscription** on the same presence channel whenever `Profile.tsx` is mounted
- The `OnlineStatus` component does **not** track the current user — it only reads presence state. It will show `Offline` for any user who hasn't gone through `AuthContext.setupPresence()` (i.e., non-authenticated visitors can't be tracked)

---

## Profile Editing Functionality

### What can be edited — `ProfileSettings.tsx`

| Field | Behavior |
|---|---|
| `display_name` | Free-text input. Pre-populated from `profile.display_name`. Saved to `profiles` table. No length limit enforced in UI or validation. |
| `bio` | Textarea. Pre-populated from `profile.bio`. No character count, no limit UI. Saved to `profiles` table. |
| `website` | URL input. **Never pre-populated** — `website` field in the form initializer is hardcoded to `""`, overriding any existing value from the database. Saved to `profiles` table but never shown on profile. |

### What cannot be edited anywhere

| Field | Reason |
|---|---|
| `username` | No input field exists anywhere in the project |
| `avatar_url` | Label says "Avatar from profile photo" with no upload control. The avatar is display-only. |
| `language` | Separate page via `/language` route |
| `theme` | Separate page via `/theme` route, handled by `AuthContext.updateTheme()` |
| `email` | Not exposed — would require Supabase Auth email change flow |
| `password` | Not exposed — would require Supabase Auth password change flow |

### Save flow

1. User edits form in `ProfileSettings`
2. Click "Save Changes" triggers `supabase.from("profiles").update(form).eq("user_id", profile.user_id)`
3. On success: calls `refreshProfile()` which re-fetches `profiles` row into `AuthContext`
4. Toast shown via `sonner`: "Profile updated!" on success, error message on failure
5. `busy` state disables the button during save

---

## Mock Data

### Both `Profile.tsx` and `UserProfile.tsx` — identical `profileMedia` object

```js
const profileMedia = {
  cover: "https://images.unsplash.com/photo-1451187580459-43490279c0fa...", // Earth from space
  community: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d...",
  leadership: "https://images.unsplash.com/photo-1556761175-b413da4baf72...",
  innovationGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
}
```
Every user on the platform sees the **same cover photo** (Earth from space Unsplash image). There is no per-user cover photo. The image is hardcoded in two separate files identically.

### `Profile.tsx` — Achievement Vault (4 tiles, hardcoded values)

| Tile | Value | Source |
|---|---|---|
| Reputation | `(followers * 7) + (posts * 18)` pts | Computed client-side formula, not from any achievements table |
| Creator Streak | `"Active"` | **Hardcoded string** — always shows "Active" for every user |
| Trust Layer | `"Verified"` or `"Building"` | Only real field used (`is_verified`) — but "Building" is a hardcoded placeholder |
| Network Rank | `"Rising"` | **Hardcoded string** — same for every user on every load |

### `Profile.tsx` — Ravana AI Guide (3 recommendations)

```
"Post a leadership prompt for your followers."
"Join Creator Innovation Lab this week."
"Highlight security and trust topics for stronger authority."
```
All 3 are **hardcoded static strings**. They are identical for every user, every session. No AI model, no personalization.

### `UserProfile.tsx` — `badgeBlueprints` (4 badges, always shown)

```js
const badgeBlueprints = [
  { label: "Verified Signal",  detail: "Trusted account"      },
  { label: "Community Spark",  detail: "High engagement"      },
  { label: "Streak Keeper",    detail: "Consistent activity"  },
  { label: "Idea Laureate",    detail: "Quality dispatches"   },
]
```
All 4 badges are displayed for **every profile** unconditionally. They are not earned, not gated, not checked against any database. Every user appears to have all 4 badges regardless of their actual activity.

### `UserProfile.tsx` — Ravana AI Guide

```
"{displayName} is strongest in community resonance. Recommend deeper threads, leadership 
prompts, and security-minded discussions to grow trust."

"Next best action: Invite to a high-signal innovation circle this week."
```
The `displayName` token is substituted with the real name, but the surrounding text is **static for every profile**. Not generated by AI.

### `UserProfile.tsx` — Recommended Rooms (3 entries)

```
"Leadership Council"       — 94% match
"Security Forum"           — 87% match
"Creator Innovation Lab"   — 80% match
```
All 3 rooms and their match percentages (`94 - index * 7`) are **hardcoded**. They are identical for every user. The rooms themselves do not exist as navigable pages or groups anywhere in the app.

### `UserProfile.tsx` — Community Highlights sidebar

Static text: `"Strong signal with creator circles"` and 3 hardcoded action items:
```
"Invite to innovation roundtables"
"Recommend for trusted discussions"
"Boost posts with high reply quality"
```
None are clickable. All are the same for every profile. Not backed by data.

### `UserProfile.tsx` — engagement metric

```js
const engagement = Math.min(100, Math.round(
  ((profile.followers_count || 0) / Math.max(1, profile.following_count || 1)) * 18 + 48
))
```
This is a **client-side formula** using the followers-to-following ratio with a hardcoded baseline of 48. It is not stored in the database, not calculated server-side, and does not reflect actual likes, comments, or interaction rates. The floor of 48 means every user shows at least 48% engagement regardless of actual activity.

### `UserProfile.tsx` — reputation score and tiers

```js
const score =
  (profile.followers_count || 0) * 7 +
  (profile.posts_count || 0) * 18 +
  (posts?.reduce(...likes + comments * 2) || 0)
```
Client-side formula. Not persisted. The tiers (Mythic Luminary / Royal Architect / Trusted Vanguard / Rising Voice) are hardcoded thresholds defined in `reputationTiers` array. Not from the `leaderboard_entries` or `achievements` tables.

### `UserProfile.tsx` — activity timeline "Entered the House" entry

```
body: "Joined the ecosystem and began building a visible reputation trail."
```
This sentence is hardcoded and appended to every user's timeline as their account creation event. The text itself is static marketing copy.

---

## Missing Features

| Missing Feature | Evidence / Context |
|---|---|
| Avatar upload | `avatar_url` field exists on `Profile` type and is displayed everywhere. `ProfileSettings` shows the avatar read-only with the caption "Avatar from profile photo". No `<input type="file">`, no Supabase Storage upload, no URL-based avatar input. |
| Username change | `username` is in the `Profile` type and shown everywhere as `@username`. No input field in `ProfileSettings` or anywhere else. |
| Custom cover photo | Every user has the same hardcoded Unsplash Earth photo as their cover. No cover upload, no cover URL field in the `Profile` type. |
| `website` field display | `website` is in the `Profile` type, in `ProfileSettings`, and is saved to the database. It is **never rendered** on either profile page — not as a link, not as text. |
| Bio character limit / counter | `ProfileSettings` bio textarea has no `maxLength` and no character counter. No limit is communicated to the user. |
| Display name validation | No minimum length, no maximum length, no special character restriction on `display_name`. |
| Real achievements | `Achievement` type is fully defined (`id`, `slug`, `name`, `description`, `icon`, `points`, `rarity`). `achievements` table presumably exists. Neither profile page queries it — all achievement display is hardcoded. |
| Real badges tied to earned achievements | All 4 `badgeBlueprints` in `UserProfile.tsx` are shown unconditionally for every user. |
| Leaderboard rank on profile | `LeaderboardEntry` type exists with `points` and `rank`. Neither is shown on any profile page. |
| Unlike / remove like | `Profile.tsx → handleLike()` calls `increment_likes` RPC (one-way add). There is no unlike. `likedPosts` is local-only state — on page reload all likes reset and the user can like the same post again. |
| Comment thread | `comments_count` is displayed on posts in both profile pages. Clicking the comment button/icon does nothing — no thread opens. |
| Share post | Share button/icon rendered in `Profile.tsx → ProfilePostCard` with no `onClick`. |
| Post options menu | `MoreHorizontal` icon renders in `ProfilePostCard` on hover. It has no `onClick` handler — the menu never opens. |
| Own post deletion from profile | `useDeletePost()` hook is available and fully implemented. Not used on any profile page. Users cannot delete their own posts from their profile view. |
| Own post edit | No edit functionality exists anywhere. |
| Draft posts on own profile | `useUserPosts()` accepts `includeDrafts` boolean (default `false`). Neither profile page passes `true`. Users cannot see their own drafts from their profile. |
| Pagination on posts | `useUserPosts()` has no `limit` — fetches all posts ordered by `created_at` desc. No pagination, infinite scroll, or load-more on either profile page. |
| Block user | No block feature anywhere. `follows` and `reports` tables exist but no `blocks` table or concept. |
| Send message from profile | `MessageCircle`/`Mail` icons are imported in `Profile.tsx` but messaging is not initiated from the profile view. No "Send Message" button on visited profiles. |
| Following list navigation | `Profile.tsx` clicking "FOLLOWING" stat navigates to `/following/:userId`. This route is **not defined** in `App.tsx` — it 404s with `NotFound`. |
| Followers list navigation | `Profile.tsx` clicking "FOLLOWERS" stat navigates to `/followers/:userId`. This route **is** defined (`FollowersPage`). Following is broken, followers works. |
| Real online status | `AuthContext` exposes `isOnline` boolean tracked by the primary presence channel. Neither profile page reads `isOnline` from context. `Profile.tsx` opens a **second** presence channel via `OnlineStatus` component — creating a duplicate subscription. `UserProfile.tsx` has no online indicator at all. |
| Profile URL sharing / copy link | No share or copy-profile-link button on any profile page. |
| Pinned post | No concept of pinning a post to the top of a profile. |
| Profile visit count / analytics | No view tracking on profile pages. |
| Two-factor authentication | No 2FA settings on any profile or settings page. |

---

## Broken Functionality

### `Profile.tsx`

| Issue | Detail |
|---|---|
| Duplicate loading spinner states | Two consecutive `if (!profileUser)` guards both return identical spinners — one checks `!profileUser && !postsLoading`, the next checks `!profileUser`. The first condition is logically unreachable in the case where `profileUser` is null and `postsLoading` is also false (profile not found), so both guards render the same spinner when the profile genuinely doesn't exist — there is no "not found" state, only a forever-spinning loader. |
| `isOwnProfile` race condition | `setIsOwnProfile()` is called inside `fetchProfile`'s `useEffect` callback only when data returns without error. If the profile fetch fails silently, `isOwnProfile` stays `false` permanently — the Edit Profile button never appears even on the user's own profile. |
| Follow state not loaded on mount for own profile | `checkFollowStatus` skips if `isOwnProfile` is true, but `isOwnProfile` is derived asynchronously. If the effect runs before `isOwnProfile` is set, it may incorrectly check follow status on your own profile. |
| `likedPosts` resets on every page load | Like state is local React state (`useState<Set<string>>`). On reload the set is empty. A user can like the same post multiple times across sessions — each time `increment_likes` RPC is called and the count increments. No DB check prevents duplicate likes in `Profile.tsx`. |
| Comment button — no `onClick` | `ProfilePostCard` renders `<button><MessageCircle /></button>` with no handler. Clicking does nothing. |
| Share button — no `onClick` | `ProfilePostCard` renders `<button><Share2 /></button>` with no handler. Clicking does nothing. |
| MoreHorizontal button — no `onClick` | `ProfilePostCard` renders `<button><MoreHorizontal /></button>` with no handler. Clicking does nothing. |
| `isHovered` state declared but never set in `ProfilePostCard` | `const [isHovered, setIsHovered] = useState(false)` is declared. No `onMouseEnter`/`onMouseLeave` is attached to the outer div in `ProfilePostCard`. The variable is read (`${isHovered ? 'text-cosmic-text' : ''}`) but always stays `false`. |
| `OnlineStatus` duplicate Supabase channel | Opens `supabase.channel('online-users')` — the exact same channel name used by `AuthContext`. Supabase Realtime will create two subscriptions. The component's channel does not call `.track()` so it only reads presence, but the duplicate subscription consumes a Realtime connection slot and may interfere with the AuthContext channel's presence sync events. |
| `Profile.tsx` `is_verified` cast to `any` | `(profileUser as any).is_verified` — the `Profile` type already declares `is_verified: boolean`, making the `as any` cast unnecessary and suppressing TypeScript's type checking on this field access. |
| `website` saved but never shown | `ProfileSettings` saves `website` to `profiles`. Neither profile page renders the `website` field. Users have no way to see or confirm their saved website. |
| `website` initial value always `""` | `ProfileSettings` form initializer sets `website: ""` regardless of the saved DB value. Opening ProfileSettings when a website is already saved will overwrite it with an empty string on the next save unless the user re-enters it. |
| `follow` count StatCard navigates to `/following/:userId` | Route `/following/:userId` is not registered in `App.tsx`. Clicking the Following count on `Profile.tsx` results in a 404 / `NotFound` page. |

### `UserProfile.tsx`

| Issue | Detail |
|---|---|
| Reputation progress bar overflows | `Math.min(100, reputation.score / 40)` — a score of 4000 fills the bar 100%. A score of 4001 would be capped but any score between 0–4000 will be shown as a partial fill. The max tier (Mythic Luminary) requires 5000 points but the bar is full at 4000. The bar scale and tier thresholds are inconsistent. |
| `badgeBlueprints` shown for all users unconditionally | All 4 badges render regardless of whether the user has earned them. There is no conditional check against any earned achievement. A brand-new user with 0 posts shows all 4 badges identical to a power user. |
| "Recommended Rooms" are not navigable | 3 room names render with match percentages. None are clickable. None correspond to real community groups or routes in the app. They are cosmetic. |
| Community Highlights sidebar items are not actionable | 3 action items ("Invite to innovation roundtables", etc.) render with `ChevronRight` icons but have no `onClick`. Clicking does nothing. |
| No error state on `useProfile` | If `useProfile(userId)` throws (e.g. network error), the page is stuck in a permanent loading skeleton because `isLoading` stays `true` and the error is not handled. |
| `isSelf` check uses `user?.id !== userId` | `user?.id` is the Supabase Auth UID. `userId` is the route param (also the `user_id` in `profiles`). These should be the same, but if a user visits their own `/profile/:userId` URL directly, the Follow and Report buttons correctly hide. However the page never shows an "Edit Profile" button for own-profile visits via this route — the `isSelf` branch has no edit affordance. |
| No loading state on `useUserPosts` | `useUserPosts(userId)` loading state is not checked. The posts section renders immediately with `!posts?.length` empty state while posts are still fetching, then switches to the list when data arrives — causing a flash of empty state. |
