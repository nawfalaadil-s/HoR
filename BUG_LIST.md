# 🐛 BUG LIST — House of Ravana

> Comprehensive audit of routes, pages, buttons, forms, database queries, Supabase integrations, API calls, auth, mobile, and loading states.
> Generated: June 17, 2026

---

## 1. 🔴 CRITICAL — Broken Flows

### 1.1 Most `UserFlowPage` sections are dead ("Coming Soon")
- **Files:** `UserFlowPage.tsx` lines 193–206, `App.tsx` routes
- **Affected routes:** `/friends`, `/groups`, `/events`, `/invite`, `/saved`, `/liked`, `/bookmarks`, `/albums`, `/achievements`, `/leaderboards`, `/activity`, `/recent`
- **Issue:** All render `<Soon title="..." />` which shows 🚧 emoji + "This feature is coming soon!" — **12 dead routes**
- **Impact:** User clicks nav links expecting real functionality; gets construction page
- **Fix:** Either implement the sections or remove the nav links

### 1.2 Explore page "Like" button uses local state only
- **File:** `Explore.tsx` lines 203–208
- **Issue:** `isLiked` is a local `useState`, the `onClick` toggles it locally but **never calls the API** (`useLike` or `supabase.from("likes")`)
- **Impact:** Likes on the explore page are lost on re-render / page refresh
- **Reproduce:** Click heart on any post in Explore → count increments locally → refresh page → count resets

### 1.3 Explore page "Follow" button does nothing
- **File:** `Explore.tsx` lines 139–143
- **Issue:** The `<GlassButton>` with label `Follow` has **no `onClick` handler** at all
- **Impact:** Users cannot follow from the Explore page; dead button
- **Reproduce:** Navigate to /explore → click Follow on any user card → nothing happens

### 1.4 Messages — "New Conversation" is a no-op
- **File:** `MessagesPage.tsx` line 280–282
- **Issue:** `startNewConversation` only does `console.log("Start new conversation")`
- **Impact:** Users cannot start new conversations; only existing conversations are usable
- **Note:** The "Find Friends" button in empty state navigates to Explore, but there's no way to message someone from there either

### 1.5 Messages — Phone/Video/Smile/Paperclip buttons are decorative
- **File:** `MessagesPage.tsx` lines 407–416, 446–462
- **Issue:** Phone, Video, MoreVertical, Paperclip, and Smile buttons have no handlers. Smile shows `window.alert('Emoji picker coming soon!')`
- **Impact:** Users expect functionality but get fake buttons

### 1.6 Messages — Search input is not wired
- **File:** `MessagesPage.tsx` lines 346–351
- **Issue:** Search input has no `onChange`, `value`, or filtering logic
- **Impact:** User types into search bar but no filtering occurs

### 1.7 Home feed comment button is dead
- **File:** `Home.tsx` lines 268–273
- **Issue:** The `MessageCircle` button on post cards has **no `onClick` handler**
- **Impact:** Users cannot comment on posts from the main feed
- **Note:** Comments are counted but interaction is impossible

### 1.8 Create Post — Image upload button has no functionality
- **File:** `Home.tsx` lines 335–339
- **Issue:** The `<Image>` button has no `onClick` handler or file picker
- **Impact:** Users cannot attach images to posts, despite the button existing

### 1.9 Cassie API endpoint has no real authentication
- **File:** `backend/cassie/views.py` lines 133–156
- **Issue:** Authentication check is `if not user_id or user_id == "anonymous"` — client sends `user_id` from frontend, no server-side token verification
- **Impact:** Any client can impersonate any user_id by sending it in the request body
- **Severity:** 🔴 SECURITY — No JWT/session verification on backend

### 1.10 Cassie Backend has CSRF disabled globally
- **File:** `backend/cassie/views.py` line 131: `@csrf_exempt`
- **Issue:** Entire chat endpoint has no CSRF protection
- **Impact:** Potential CSRF attacks on the endpoint

---

## 2. 🟠 AUTHENTICATION & SESSION ISSUES

### 2.1 AuthContext's ban screen renders children inside provider incorrectly
- **File:** `AuthContext.tsx` lines 267–296
- **Issue:** When banned, the component renders a ban screen but is outside `<AuthContext.Provider>`. However, the `children` are never rendered. This is fine visually but the `signOut` call inside the ban screen works because it's a closure reference. Children of AuthProvider that expect context (like `BrowserRouter` etc.) won't receive any updates.
- **Impact:** If ban status changes dynamically, children may not update

### 2.2 Login doesn't clear form fields on mode switch
- **File:** `Login.tsx` lines 128–131
- **Issue:** Switching between login/signup/forgot clears error/success but NOT email/password/username
- **Impact:** Switching from login (where email/password entered) to signup leaves fields populated, which is confusing

### 2.3 Admin Route redirect loop potential
- **File:** `ProtectedRoute.tsx` lines 19–30
- **Issue:** If `profile` has not loaded yet, it shows `<Spinner />`. But if `profile` is null (not loading, not banned, just missing), it will redirect to `/admin/login`. However, `profile` being `null` could happen when profile fetch fails silently.
- **Impact:** Legitimate admin might get stuck in redirect loop if profile fetch fails

### 2.4 Loading state flash on login page
- **File:** `Login.tsx` lines 191–204, `AuthContext.tsx` line 31
- **Issue:** `loading` starts as `isSupabaseConfigured` which is `true` when configured. On initial hydration, the Login page renders its loading spinner briefly before auth session is verified.
- **Impact:** Brief flash of loading spinner on every page visit

---

## 3. 🟡 DATABASE & QUERY ISSUES

### 3.1 Trending posts cursor pagination is broken
- **File:** `hooks/index.ts` lines 81–89
- **Issue:** For "trending" filter, posts are ordered by `likes_count` (desc), `comments_count` (desc), `created_at` (desc) **BUT** cursor pagination uses `lt("created_at", cursor)` — cursor position is based on `created_at` not on the sort order
- **Impact:** Pagination will skip posts or return duplicates
- **Example:** If two posts have same `likes_count` but different `created_at`, the cursor boundary may miss posts

### 3.2 Trending topics computed client-side
- **File:** `hooks/index.ts` lines 310–353
- **Issue:** `useTrendingTopics` fetches 100 posts and extracts hashtags via regex client-side
- **Impact:** Not scalable; only works with small datasets; no server-side search/aggregation
- **Fix:** Use a database function or materialized view for hashtag extraction

### 3.3 Dashboard activity stats process 200 posts in JS
- **File:** `hooks/index.ts` lines 243–308
- **Issue:** `useDashboardActivityStats` fetches up to 200 posts, then computes engagement, followers, bookmarks by filtering in JS rather than using SQL aggregate queries
- **Impact:** Performance degrades as user's post count grows; data may be imprecise at scale

### 3.4 Posts RLS policy for moderated posts
- **File:** `backend/supabase/migrations/14_moderation.sql` lines 489–497
- **Issue:** The SELECT policy allows viewing non-removed posts, but uses `public.is_moderator(auth.uid())` which is a SECURITY DEFINER function — potential performance issue per query
- **Impact:** Every post SELECT query triggers two SECURITY DEFINER function calls (one for `is_moderator`, one potentially for `is_user_banned`)

---

## 4. 🔵 DUPLICATE / REDUNDANT CODE

### 4.1 Duplicate Supabase client files
- **Files:** `frontend/src/supabase.ts` and `frontend/src/integrations/supabase/client.ts`
- **Issue:** Two Supabase client files exist. App.tsx imports from `@/integrations/supabase/client` but `supabase.ts` may also be referenced elsewhere
- **Impact:** Potential confusion and maintenance issues

### 4.2 Duplicate presence channel subscriptions
- **Files:** `Explore.tsx` lines 17–40, `MessagesPage.tsx` lines 14–33, `Profile.tsx` lines 31–49, `AuthContext.tsx` lines 119–166
- **Issue:** Every page that checks online status creates its own `channel('online-users')` subscription
- **Impact:** Multiple WebSocket connections to same channel; wasted resources; potential memory leaks
- **Fix:** Use a shared hook or the one already managed in AuthContext

### 4.3 Duplicate theme application
- **Files:** `AuthContext.tsx` lines 70–97, `App.tsx` lines 58–101
- **Issue:** Both AuthContext's `applyTheme()` and App.tsx's `ThemeSync` component apply the same theme CSS variables
- **Impact:** Theme gets applied twice on load; potential flicker

### 4.4 `useFeedPosts` (non-infinite) vs `useFeedPostsInfinite`
- **File:** `hooks/index.ts` lines 47–65 and 68–156
- **Issue:** Both hooks query the same posts table with similar filters. `useFeedPosts` is used by Dashboard while `useFeedPostsInfinite` is used by Home feed. The non-infinite version is redundant with the infinite one.
- **Impact:** Doubled code; dashboard could use infinite with a single page

---

## 5. 🟣 MOBILE ISSUES

### 5.1 Mobile bottom nav "Decree" links to broken create page
- **File:** `Dashboard.tsx` lines 697
- **Issue:** Mobile bottom nav's "Decree" button navigates to `/create` which renders `UserFlowPage` section "create" — a plain form without cosmic styling, no image upload, and different theme
- **Impact:** On mobile, the decree flow is broken/inconsistent

### 5.2 No responsive image handling
- **File:** Multiple pages use `<img>` tags without `sizes`, `srcSet`, or `loading="lazy"`
- **Issue:** Images from external CDNs (Unsplash, Giphy) load at full resolution on mobile
- **Impact:** Slow page loads on mobile connections

### 5.3 Custom scrollbar classes not defined
- **Files:** Multiple pages reference `custom-scroll` and `no-scrollbar` CSS classes
- **Issue:** These classes are not defined in the CSS files I've read (they may be in index.css or App.css)
- **Impact:** If missing, scrollable containers will show default scrollbars, breaking the design

### 5.4 Dashboard right column content burying
- **File:** `Dashboard.tsx` lines 315
- **Issue:** On mobile (< lg breakpoint), the 3-column layout stacks vertically. The right column (Cassie, Missives, Recent Dispatches) appears below the center column but above the left column (order-3 appears before order-2 due to grid ordering)
- **Impact:** Critical navigation (left column) appears below content on mobile

---

## 6. ⚠️ UI/UX BUGS

### 6.1 Feed empty state CTA tries to focus textarea that may not exist
- **File:** `Home.tsx` lines 115, 126
- **Issue:** `FeedEmpty` CTAs use `document.querySelector<HTMLTextAreaElement>("textarea")?.focus()`. This assumes a textarea exists on the page, but on the "all" filter, the CreatePost component is always rendered. However, on other feeds (following, latest), the textarea may not be visible.
- **Impact:** Clicking "Share your first post" or "Share something" may silently fail if textarea is not rendered

### 6.2 Dashboard "Pen Decree" navigates to wrong page
- **File:** `Dashboard.tsx` lines 440-442
- **Issue:** The "Pen Decree" button navigates to `/create` which renders the plain UserFlowPage form, not the inline CreatePost component from Home
- **Impact:** Inconsistent posting experience

### 6.3 FollowersPage and Notifications may not have proper data
- **File:** `App.tsx` routes
- **Issue:** `FollowersPage` is rendered for both `/followers/:userId` and `/following/:userId` without passing a `type` prop — the page doesn't know if it's showing followers or following
- **Impact:** Both routes will show the same data

### 6.4 PostCard in Explore uses fake "views" count
- **File:** `Explore.tsx` line 216
- **Issue:** The "views" metric is calculated as `Math.floor((post.likes_count || 0) * 2.5)` — it's completely fake
- **Impact:** Users see fabricated engagement metrics

### 6.5 Profile avatar upload not implemented
- **File:** `ProfileSettings.tsx` line 4 imports `Upload` icon but it's never used
- **Issue:** No avatar upload functionality exists, despite the Upload icon import
- **Impact:** Users cannot change their avatar

---

## 7. 🔧 FORMS

### 7.1 UserFlowPage create form uses old CSS theme
- **File:** `UserFlowPage.tsx` lines 59–78
- **Issue:** The CreateSection uses classes like `post-card`, `post-card p-5`, `bg-primary`, `text-muted-foreground` — these don't match the cosmic design system used elsewhere
- **Impact:** Visually broken form

### 7.2 ProfileSettings form has no validation
- **File:** `ProfileSettings.tsx` lines 34–49
- **Issue:** No input validation on display_name, bio, or website before saving
- **Impact:** Users could save invalid data (e.g., XSS in bio, malformed URLs)

### 7.3 No CSRF protection on any form
- **Issue:** No CSRF tokens are used on any frontend form. Supabase RLS relies on auth JWT, but if a malicious site triggers authenticated requests, there's no CSRF protection
- **Impact:** Potential CSRF attacks on authenticated endpoints

---

## 8. 📊 LOADING STATE ISSUES

### 8.1 Dashboard loads all data simultaneously
- **File:** `Dashboard.tsx` lines 162–168
- **Issue:** Dashboard fires 7+ queries simultaneously on mount: feed posts, activity stats, trending topics, notifications, user achievements, all achievements, leaderboard
- **Impact:** Slow initial load; waterfall of network requests

### 8.2 No error boundaries anywhere
- **Issue:** No React Error Boundaries in the app. If any component throws during render, the entire page crashes
- **Impact:** Any runtime error in any page will crash the whole app

### 8.3 Lazy loading doesn't show errors
- **File:** `App.tsx` lines 23–40
- **Issue:** Lazy-loaded pages use `<Suspense fallback={<PageLoader />}>` but the lazy import failure (network error) would result in a blank page with no error message
- **Impact:** Silent failures on route transitions

---

## 9. 🗄️ BACKEND / API ISSUES

### 9.1 Cassie views.py uses urllib instead of requests
- **File:** `backend/cassie/views.py` lines 13–14, 108–126
- **Issue:** HTTP calls use raw `urllib` instead of `requests` library. Error handling is minimal (no timeout on OpenAI call beyond `timeout=30`)
- **Impact:** OpenAI API errors are caught as generic `Exception` and silently return "Cassie is thinking" — no error logged to user

### 9.2 Rate limiting is in-memory only
- **File:** `backend/cassie/views.py` lines 48–59
- **Issue:** Rate limiter (`_rate_store`) is an in-memory dict. Resets on server restart and doesn't work across multiple server processes
- **Impact:** Rate limiting is ineffective in production with multiple workers

### 9.3 No health check endpoint
- **File:** `backend/cassie/views.py` (entire file)
- **Issue:** Backend has no `/health` or `/ping` endpoint
- **Impact:** Can't monitor backend health

---

## 10. 📝 MISC / LOW SEVERITY

### 10.1 `openai` Python package not used
- **File:** `requirements.txt`
- **Issue:** Backend uses raw `urllib` for OpenAI calls instead of the official `openai` Python package (which provides retry logic, streaming, better error handling)
- **Impact:** Harder to maintain; no streaming support

### 10.2 Duplicate migration file
- **File:** `backend/supabase/migrations/15_moderation_Policies .sql` and `15_moderation_policies.sql`
- **Issue:** Two files with identical intent but different naming (one has a space before .sql)
- **Impact:** Confusion on migration order; potential double execution

### 10.3 Hardcoded SEO metadata
- **File:** `components/RouteMetadata.tsx` (inferred from App.tsx import)
- **Issue:** Route metadata component exists but likely has hardcoded descriptions rather than dynamic per-page metadata
- **Impact:** Poor SEO for shared links

### 10.4 Missing PWA manifest validation
- **Issue:** PWA is referenced in documentation but no `manifest.json` or service worker registration is visible in the codebase
- **Impact:** PWA features may not work

---

## Summary Count

| Severity | Count |
|----------|-------|
| 🔴 Critical | 10 |
| 🟠 High | 4 |
| 🟡 Medium | 4 |
| 🔵 Low | 4 |
| 🟣 Mobile | 4 |
| ⚠️ UX | 5 |
| 🔧 Forms | 3 |
| 📊 Loading | 3 |
| 🗄️ Backend | 3 |
| 📝 Misc | 4 |

**Total: 44 issues identified**

---

## Quick-Win Fixes (can be done in <30 min each)

1. Add `onClick` handler to Explore page like button (`useLike` from hooks)
2. Add `onClick` handler to Explore page follow button (`useFollow` from hooks)
3. Add `onClick` handler to Home feed comment button (navigate to post detail)
4. Wire search input in MessagesPage to filter conversations
5. Remove fake "views" metric from Explore PostCard
6. Mark UserFlowPage "Coming Soon" sections with proper badges in nav
7. Remove duplicate presence channel subscriptions (create shared hook)

---

*Generated by comprehensive code audit of frontend, backend, migrations, and configuration*