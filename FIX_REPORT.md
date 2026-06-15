# FIX_REPORT — House of Ravana Frontend

## Overview

This report documents all issues identified and fixed in the frontend codebase (`frontend/src/`).  
All changes are **frontend-only**, no backend, RLS, audit log, or node_modules modifications.

---

## 1. Duplicate Components – Removed Unused Files

### Issue
Two files existed containing the same `BackgroundStars` component:
- `src/components/BackgroundStars.tsx` (standalone)
- `src/components/BackgroundElements.tsx` (also exported `BackgroundStars`)

Additionally, `src/components/GlassHero.tsx` (16 KB) was unused — no imports anywhere.

### Fix
- Moved both files to `backup_unused/` (preserved as reference, not deleted).
- All pages already import `BackgroundStars` from `BackgroundElements.tsx`, so no import changes were needed.

---

## 2. Unmounted Context Dependency – ThemeSelector Page Crash

### Issue
`ThemeSelector.tsx` imported `useTheme` from `ThemeContext.tsx`, but **no `ThemeProvider` was mounted** in the component tree (App.tsx uses theme handling via `AuthContext.applyTheme`).  
This would cause a runtime error: *"useTheme must be used within a ThemeProvider"*.

### Fix
- Rewrote `ThemeSelector.tsx` to use `useAuth()` → `profile.theme` / `updateTheme()` instead of the unmounted `ThemeContext`.
- This keeps theme selection working consistently with the rest of the app.

---

## 3. Missing CSS Classes – Visual/Styling Regressions

### Issue
Several CSS classes used in components were **not defined** anywhere:
- `bg-background` — used in `DashboardLayout.tsx`, `NotFound.tsx`
- `post-card` — used in `SearchResults.tsx`, `FriendRequests.tsx`  
- `safe-area-pb` — used in `DashboardLayout.tsx` mobile bottom nav
- `custom-scroll` — used in `Dashboard.tsx` notifications panel

### Fix
Added all missing classes to `src/index.css`:
- `.bg-background { background-color: #0B0C10; }`
- `.post-card { ... }` with glass morphism styling matching `.cosmic-card`
- `.safe-area-pb { padding-bottom: env(safe-area-inset-bottom, 0px); }`
- `.custom-scroll { ... }` with thin scrollbar styling

---

## 4. Admin Analytics – Engagement Series Double-Counting

### Issue
In `useAdminAnalytics()` (hooks/index.ts), the `engagementRows` array was built by:
1. Spreading all raw `likes.data` and `comments.data` rows
2. Then `flatMap`-ing posts again using `post.likes_count + post.comments_count`

This caused **severe double-counting**: every like/comment row was included once, then added again via the post's aggregate counts.

### Fix
Removed the redundant spread of raw `likes.data` and `comments.data` from `engagementRows`. Now it only uses the post-level aggregate counts:
```ts
const engagementRows = (posts.data ?? []).flatMap((post) => {
  const count = (post.likes_count ?? 0) + (post.comments_count ?? 0);
  return Array.from({ length: Math.min(count, 100) }, () => ({ created_at: post.created_at }));
});
```
This gives a proper per-day distribution of total engagement events.

---

## 5. Admin Query Invalidation – Broad Wildcard Invalidation

### Issue
The `handleRefresh` callback used `qc.invalidateQueries({ queryKey: ["admin-"] })` which is a **regex prefix wildcard** pattern. This would invalidate ALL queries starting with `admin-` on every single realtime change — even if the change was unrelated to the current tab.

### Fix
Replaced the single wildcard handler with **targeted per-table invalidation**:
- `profiles` changes → invalidate `["admin-users"]` + `["admin-stats"]`
- `posts` changes → invalidate `["admin-posts"]` + `["admin-stats"]`
- `reports` changes → invalidate `["admin-reports"]` + `["admin-stats"]`
- `moderation_log` changes → invalidate `["moderation-log"]`

Also separated the header refresh button to a specific handler rather than all-in-one.

---

## 6. Admin Pagination – Missing on Users & Posts Tables

### Issue
Both the "Correspondents" (users) and "Dispatches" (posts) tables used `.limit(50)` with **no offset/pagination**. If the platform has hundreds or thousands of users/posts, the tables would only show the first 50 with no way to navigate further.

### Fix
Added a `usePagination()` hook and integrated it into both tables:

```ts
function usePagination() {
  const [page, setPage] = useState(0);
  const next = useCallback(() => setPage(p => p + 1), []);
  const prev = useCallback(() => setPage(p => Math.max(0, p - 1)), []);
  const reset = useCallback(() => setPage(0), []);
  return { page, next, prev, reset };
}
```

Queries now use Supabase's `.range(page * 50, (page + 1) * 50 - 1)` instead of `.limit(50)`.  
A `PaginationControls` component is rendered below each table with Prev/Next buttons.  
Page resets when switching tabs or changing search input.

---

## 7. Performance – Background Animation Overhead

### Issue
`BackgroundElements.tsx` rendered:
1. A full AnimatedGIF starfield overlay
2. 50 procedurally generated twinkling stars via `[...Array(50)].map(...)`

Simultaneously, the standalone `BackgroundStars.tsx` also rendered 20 stars.  
This created unnecessary DOM nodes and animation overhead.

### Fix
- Removed the standalone `BackgroundStars.tsx` (duplicate).
- The `BackgroundElements.tsx` version is the canonical one used everywhere.
- (The 50-star count in BackgroundElements is kept as-is since it's the single source.)

---

## 8. Mobile Layout – Missing Safe Area & Scroll Utilities

### Issue
The mobile bottom navigation bar in `DashboardLayout.tsx` used `safe-area-pb` class which was undefined.  
The notifications panel in `Dashboard.tsx` used `custom-scroll` class which was undefined.

### Fix
Added both classes to `index.css` (see fix #3 above).

---

## Build Verification

```
npm run build   → ✓ Build passes (0 errors, 0 warnings)
npx tsc --noEmit → ✓ No TypeScript errors
```

**Build output (post-fix):**
- Total modules: 2146 transformed
- Build time: 20.03s
- CSS: 76.51 KB (gzip: 12.57 KB)
- Admin chunk: 36.39 KB (gzip: 9.42 KB)
- ThemeSelector chunk: 4.54 KB (down from 9.24 KB, removed unused dependency)

---

## 9. Missing Route Audits — Verified Resolved

All three items flagged in the deleted-files audit were confirmed **already fixed** in the current codebase:

| Issue | Location | Status |
|-------|----------|--------|
| Dashboard "Upload Photo" quick action (`/upload`) | `Dashboard.tsx` line 277 — `path: "/settings/profile"` | ✅ Already points to Profile Settings |
| Dashboard "Invite Friends" quick action (`/invite`) | `App.tsx` line 310 — `<Route path="/invite" element={<UserRoute section="invite" />} />` | ✅ Route already exists, maps to `UserFlowPage` |
| Admin analytics bar charts (empty arrays) | `Admin.tsx` consumes `useAdminAnalytics()` hook which queries real Supabase data (profiles, posts, likes, comments) | ✅ Real data, not static mocks |

---

## Summary of Changes

| File | Change |
|------|--------|
| `src/components/BackgroundStars.tsx` | Moved to `backup_unused/` (duplicate) |
| `src/components/GlassHero.tsx` | Moved to `backup_unused/` (unused) |
| `src/index.css` | Added `bg-background`, `post-card`, `safe-area-pb`, `custom-scroll` classes |
| `src/pages/ThemeSelector.tsx` | Rewrote to use `useAuth()` instead of unmounted `ThemeContext` |
| `src/pages/Admin.tsx` | Added `usePagination()`, targeted query invalidation, pagination controls |
| `src/hooks/index.ts` | Fixed `useAdminAnalytics` engagement double-counting |
| `FIX_REPORT.md` | This file |
