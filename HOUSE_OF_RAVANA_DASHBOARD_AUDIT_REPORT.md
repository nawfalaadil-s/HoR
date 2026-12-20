# HOUSE OF RAVANA — DASHBOARD AUDIT REPORT

## Scope / status
- Scope: **Admin Dashboard (`/admin`, `frontend/src/pages/Admin.tsx`)** and **logged-in User Dashboard (`/dashboard`, `frontend/src/pages/Dashboard.tsx`)** only.
- Status: **PARTIAL (evidence-based static audit + targeted frontend repairs applied; runtime browser QA BLOCKED by app Supabase-config gate / no Supabase access).**
- No Supabase access/modification. No backend/API/env/auth-infra changes. No landing/login redesign.

## 1) Project / working-tree confirmation (before edits)
- Project root: `D:\HG\HoR`
- Git branch: `main`
- Existing working-tree changes already present before this dashboard phase (left untouched): modified `frontend/src/pages/AdminLogin.tsx`, `frontend/src/pages/Login.tsx`; untracked `LANDING_PAGE_PHASE_1_1_QA_REPORT.md`, `LOGIN_EXPERIENCE_PHASE_REPORT.md`, `QA_EVIDENCE/`, `frontend/src/styles/admin-login.css`, `frontend/src/styles/user-login.css`.
- No files deleted/reset/reverted. No commits/push/deploy.

## 2) Actual routes / entry points (evidence)
Source: `frontend/src/routes/AppRouter.tsx`, `frontend/src/routes/ProtectedRoute.tsx`
- `/admin` -> `AdminRoute` guard -> `frontend/src/pages/Admin.tsx` (Admin Dashboard). Guard requires authenticated user + admin/moderator profile; also checks MFA AAL2 when available; fail-closed for admin/moderator.
- `/dashboard` -> `ProtectedRoute` -> `frontend/src/pages/Dashboard.tsx` (User Dashboard). Not wrapped by `DashboardLayout`.
- `/home` and `/sanctuary` -> `ProtectedLayoutPage` (`DashboardLayout` + auth) -> `frontend/src/pages/SanctuaryExperience.tsx` (member home/sanctuary, separate surface; not modified).

## 3) Actual files inspected
- Routes/guards: `frontend/src/routes/AppRouter.tsx`, `frontend/src/routes/ProtectedRoute.tsx`
- Admin dashboard: `frontend/src/pages/Admin.tsx`
- User dashboard: `frontend/src/pages/Dashboard.tsx`
- Shared dashboard layout shell (context): `frontend/src/layouts/DashboardLayout.tsx`
- Dashboard-specific components: `frontend/src/components/widgets/DashboardWidgets.tsx`, `frontend/src/components/admin/AdminAnalyticsOverview.tsx`
- Shared motion/wrappers: `frontend/src/components/MotionWrapper.tsx`
- Shared UI used by dashboards: `frontend/src/components/GlassCard.tsx` (referenced), `frontend/src/components/GlassButton.tsx` (referenced), `frontend/src/components/BackgroundElements.tsx` (referenced by prior code)
- Styles/context: `frontend/src/styles/index.css` (tokens/reduced-motion baseline), `frontend/src/context/PersonalizationContext.tsx` (referenced by widgets), `frontend/src/context/AuthContext.tsx` (referenced)
- Hooks/services/types used by dashboards (read by reference in code): `frontend/src/hooks/*`, `frontend/src/services/adminApi.ts`, `frontend/src/services/supabaseClient.ts`, `frontend/src/types/index.ts`
- Feature register: `PHASE_2_WEBSITE_FEATURE_REGISTER.md`

## 4) Feature / section inventory (Deliverable A)

| Feature/section | Actual file | Current behaviour | Status | Defect / note |
|---|---|---|---|---|
| Admin route guard (auth + role + MFA AAL2) | `frontend/src/routes/ProtectedRoute.tsx` | Redirects unauthenticated to `/admin/login`; blocks non-admin/mod; waits for MFA check; fail-closed when AAL2 not satisfied | Implemented | Runtime unverified (no Supabase). Logic not modified. |
| Admin session timeout warning + force logout | `frontend/src/pages/Admin.tsx`, `frontend/src/hooks/useAdminSession.ts` | Shows expiry modal, stay-active/reset timer, sign out | Implemented | Modal had no dialog semantics/Escape handling (fixed). Runtime unverified. |
| Admin platform health/overview metrics | `frontend/src/pages/Admin.tsx`, `frontend/src/components/admin/AdminAnalyticsOverview.tsx` | Loads backend overview metrics/health/trends + Supabase counts; renders KPI cards/charts/rings | Implemented (data-dependent) | Uses heuristic derived scores (safety/engagement/velocity) from real counts; clearly labeled as real DB/derived in UI but still approximations. Runtime unverified. |
| Admin tabbed IA (overview/users/posts/reports/audit) | `frontend/src/pages/Admin.tsx` | Tab buttons switch sections, reset pagination, reset session timer | Implemented | Missing tablist/tab/aria-selected semantics (fixed). |
| Admin anonymous user management (Supabase + backend fallback) | `frontend/src/pages/Admin.tsx`, `frontend/src/services/adminApi.ts` | Lists users, search, pagination, suspend/reactivate actions | Partially implemented / data-dependent | Search input lacked explicit label (fixed). Mixed Supabase+backend identity models increase complexity; runtime unverified. |
| Admin suspend/reactivate/remove actions | `frontend/src/pages/Admin.tsx` | Confirm modal with reason; calls ban/unban/remove or backend suspend/reactivate APIs | Implemented (data-dependent) | Confirm modal lacked dialog semantics/label/Escape and textarea label (fixed). Destructive action safety relies on modal but no focus trap (partial). |
| Admin published posts moderation list | `frontend/src/pages/Admin.tsx` | Loads posts, shows removed/published, remove action | Implemented (data-dependent) | Runtime unverified. |
| Admin moderation queue (reports + backend cases) | `frontend/src/pages/Admin.tsx`, `hooks/useAdminReports.ts` | Filter tabs, review/action/dismiss/appeal handling | Implemented (data-dependent) | Runtime unverified; appeal/review flows depend on backend data. |
| Admin audit/moderation logs | `frontend/src/pages/Admin.tsx` | Shows backend admin logs + Supabase moderation log | Implemented (data-dependent) | Runtime unverified. |
| Admin visual system | `frontend/src/pages/Admin.tsx` | Cosmic dark theme, glass cards, charts, sticky header | Implemented | Decorative background orbs/stars created AI-looking noise (removed). Text mojibake (`A�`, `�?"`, `�?�`) corrupted UI copy (fixed). |
| User dashboard route/guard | `frontend/src/routes/AppRouter.tsx` | `/dashboard` protected by auth only | Implemented | Separate from `/home` sanctuary experience; potential product IA duplication (outside this repair). |
| User dashboard header + identity | `frontend/src/pages/Dashboard.tsx` | Greeting/date/avatar/online indicator, mobile menu toggle | Implemented | Decorative pulsing/glow layers and mojibake present (fixed). Avatar alt was generic (fixed). Mobile toggle lacked aria-expanded/controls (fixed). |
| User dashboard local navigation | `frontend/src/pages/Dashboard.tsx` | Left nav + mobile drawer + bottom nav | Implemented | Inconsistent naming: side nav used "Home" for `/home` while page is dashboard (renamed to Sanctuary). Bottom nav used "Home" for `/dashboard` (renamed to Dashboard). Drawer overlay not keyboard-operable; no Escape handling (fixed). |
| User dashboard activity stats / trending / notifications | `frontend/src/pages/Dashboard.tsx`, `frontend/src/hooks/*` | Renders stats, trending topics, notification preview, mark all read | Implemented (data-dependent) | Runtime unverified. Empty/loading states exist. Trending/topics can be empty. |
| User dashboard feed | `frontend/src/pages/Dashboard.tsx`, `frontend/src/hooks/*` | Recent creations feed, refresh, like/share/open, author link | Implemented (data-dependent) | Refresh label had broken text/mojibake (fixed). Feed error/empty states exist. |
| User dashboard widgets/customization | `frontend/src/components/widgets/DashboardWidgets.tsx` | Drag/drop reorder, visibility, size, presets, persistence, reflection/legacy/notifications widgets | Implemented (data-dependent) | Runtime unverified; drag-drop accessibility depends on also-available button controls (present). No code change in this pass. |
| User dashboard quick actions / getting started / featured / quote | `frontend/src/pages/Dashboard.tsx` | CTA cards, setup checklist, featured post, quote card | Implemented | Quote/copy had off-brand "free press" + mojibake (fixed to House of Ravana-aligned copy). "Upload Photo" points to profile settings (minor but understandable). |
| Responsive layout | both dashboard files | Grid/flex responsive classes, mobile drawer/bottom nav | Partially implemented | Static only; runtime breakpoints not verified. Admin tables rely on horizontal scroll. |
| Reduced motion | `frontend/src/components/MotionWrapper.tsx`, global CSS | MotionWrapper is no-op; global reduced-motion baseline exists in `index.css` | Partial | No dashboard-specific motion beyond CSS transitions/spinners; runtime reduced-motion not verified. |

## 5) Defect register (evidence-backed)

### Admin Dashboard
- **P1 (Visual/content integrity):** Mojibake/corrupted text in UI strings (`A·` separators rendered as `A�`, em dashes as `�?"`, ellipses as `�?�`, arrows as `�+? / �+'`) in `frontend/src/pages/Admin.tsx` (users/posts/logs/reports/pagination). Evidence: source strings before fix; repaired.
- **P2 (Accessibility):** Confirm modal missing dialog semantics (`role="dialog"`, `aria-modal`, label), missing Escape handling, textarea missing explicit label. Evidence: modal block in `Admin.tsx`; repaired.
- **P2 (Accessibility):** Session warning modal missing dialog semantics. Evidence: modal block in `Admin.tsx`; repaired.
- **P2 (Accessibility/semantics):** Tab controls lacked tablist/tab/aria-selected semantics; search input lacked explicit label. Evidence: tab/search block in `Admin.tsx`; repaired.
- **P2 (Visual quality / AI-looking noise):** Decorative `BackgroundStars` and `FloatingOrbs` imported/rendered in admin dashboard, adding generic decorative noise with no operational value. Evidence: imports/render in `Admin.tsx`; removed.
- **P3 (UX clarity):** Mixed Supabase + backend admin datasets in one screen (two sources can show different rows/counts) is understandable but cognitively heavy. Evidence: dual queries/render paths. Not changed (would risk behavior/data assumptions).
- **BLOCKED (runtime):** Real data states, modal keyboard trap/focus return, table usability at breakpoints, and live admin actions not runtime-verified due Supabase/app-gate and no Supabase access.

### User Dashboard
- **P1 (Visual/content integrity):** Widespread mojibake/corrupted separators/comments/labels (`�?�`, `A�`, `dY?+`, `�?"`, broken arrows/quote). Evidence: `Dashboard.tsx` source before fix; repaired.
- **P1 (Navigation clarity):** Inconsistent nav naming/destination model: side nav labeled "Home" but pointed to `/home` while page is `/dashboard`; bottom nav labeled "Home" but pointed to `/dashboard`. Evidence: `navigationItems` and bottom nav config; repaired by renaming to "Sanctuary" (`/home`) and "Dashboard" (`/dashboard`).
- **P2 (Accessibility):** Mobile menu toggle lacked `aria-expanded`/`aria-controls`; drawer overlay was a clickable `div` (not keyboard operable) and no Escape handler. Evidence: mobile drawer code; repaired (button overlay, dialog attrs, Escape handler).
- **P2 (Visual quality / AI-looking noise):** Decorative `BackgroundStars`/`FloatingOrbs` and pulsing/glow decorative layers in header created generic "cosmic AI dashboard" noise. Evidence: imports/render/header markup; removed/reduced.
- **P2 (Brand/content fit):** Off-brand quote "A free press is the guardian of a free people" and "The HOUSE OF RAVANA Credo" mismatched House of Ravana kingdom/reputation product. Evidence: quote card; replaced with brand-consistent, non-fake copy.
- **P3 (Motion/consistency):** Several hover/transition classes were inconsistent/mangled by corruption; refresh/loading states remain functional. Evidence: class strings; partially cleaned.
- **P3 (Structure):** Dashboard duplicates global nav patterns instead of using `DashboardLayout` and coexists with `/home` sanctuary. Evidence: router + page structure. Not changed (structural/routing impact beyond safe defect repair).
- **BLOCKED (runtime):** Actual responsive behavior, keyboard traversal, scroll/overflow, notification/feed real states, and widget drag/drop runtime behavior not verified.

## 6) Accessibility / responsive audit (static)
- **Admin:** tabs now expose tablist/tab/aria-selected; search has label; modals expose dialog/aria-modal/labels; destructive action still requires explicit confirm reason. Missing full focus trap/focus return (not added to avoid risky custom focus code without runtime verification).
- **User:** mobile menu button exposes aria-expanded/controls; drawer has dialog attrs and Escape close; overlay is a button. Bottom nav has labels and 44px+ targets.
- **Reduced motion:** `MotionWrapper` is no-op; global reduced-motion CSS exists in `frontend/src/styles/index.css`. No new nonessential animation loops added. Spinner/transition behavior should be rechecked at runtime.
- **Responsive:** Tailwind responsive classes present (grid collapses, overflow-x-auto tables, mobile drawer/bottom nav). Runtime unverified at required breakpoints.

## 7) Performance / motion notes
- Removed decorative star/orb background components from both dashboards (less DOM/canvas/visual noise).
- No new dependencies. No continuous JS animation loops added. No layout-property animation introduced.
- Existing data polling/query behavior unchanged.

## 8) Supabase / boundary confirmation
- Supabase was **not accessed** (no dashboard/CLI/client/DB/SQL/storage/realtime/auth admin/config/env reads/writes).
- No auth infrastructure/security boundaries changed.
- No backend/API contract/env/deploy changes.
- Landing and login pages not modified in this phase.
