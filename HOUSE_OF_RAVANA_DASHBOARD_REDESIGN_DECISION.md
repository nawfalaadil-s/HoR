# HOUSE OF RAVANA — DASHBOARD REDESIGN DECISION

## Decision summary

| Dashboard | Decision | Why |
|---|---|---|
| Admin Dashboard (`/admin`, `frontend/src/pages/Admin.tsx`) | **B. TARGETED REDESIGN REQUIRED** | The information architecture is fundamentally usable (health metrics, tabs, moderation queue, audit log, confirmation actions), but the UI had quality/clarity defects: corrupted mojibake copy, decorative AI-looking background effects, and accessibility gaps in modal/tab/search semantics. A full redesign would risk data/behavior regressions without runtime verification or backend access. |
| User Dashboard (`/dashboard`, `frontend/src/pages/Dashboard.tsx`) | **B. TARGETED REDESIGN REQUIRED** | The page already contains the core member-dashboard functions (identity, activity, feed, notifications, quick actions, widgets), but it suffered from AI-looking decorative noise, corrupted copy, inconsistent navigation naming/destinations, and accessibility gaps in the mobile drawer. A full structural redesign is not justified without runtime verification and would risk breaking existing data-driven widgets/feed flows. |

No full redesign was performed.

## 1) Admin Dashboard decision (B — Targeted)

### Evidence supporting keep/refine (not full redesign)
- `frontend/src/pages/Admin.tsx` already provides a clear operations IA: privacy-preserving header, overview metrics, health/feature cards, session indicator, and task tabs (`overview`, `correspondents`, `dispatches`, `reports`, `moderation_log`).
- Real actions exist with safeguards: suspend/reactivate/remove flows use a confirmation modal requiring a reason; report moderation has status filters and action buttons.
- Data states exist: loading/error/empty handling for users, posts, reports, and logs (e.g. `AdminState`, "No accounts found", "No posts found", "No ... cases in queue").
- Tables/lists use overflow handling (`overflow-x-auto`) and pagination controls.

### Evidence requiring targeted redesign/repair
- **Content integrity defect:** mojibake text in table separators, dates, arrows, and report/log punctuation (`A�`, `�?""`, `�+?`, `�+'`, `�?"`, `�?�`) made the admin console look broken/untrustworthy.
- **AI-looking visual noise:** `BackgroundStars` and `FloatingOrbs` were decorative and not functional for operations; they conflicted with the requested "precise, controlled, architectural, restrained" admin direction.
- **Accessibility/interaction defects:** confirm/session modals lacked dialog semantics and Escape handling; reason textarea lacked an explicit label; tabs lacked tablist/tab/aria-selected semantics; search lacked an explicit label.
- **Operational clarity risk (not changed):** dual-source data (Supabase + backend) can produce mixed rows/counts. This needs product/backend alignment; changing it now would risk hiding real records.

### Targeted design direction applied
- **Royal Operations Motion / tone:** restrained, no decorative animated backgrounds, no fake counters, no continuous motion. Existing CSS transitions retained.
- **Clarity:** clean text separators/punctuation, explicit modal labels, clearer tab/search semantics.
- **Trust:** preserve confirmation-reason flow and audit/log visibility; do not fake data or success.

## 2) User Dashboard decision (B — Targeted)

### Evidence supporting keep/refine (not full redesign)
- `frontend/src/pages/Dashboard.tsx` already has member-dashboard building blocks: greeting/profile context, navigation, activity stats, trending topics, setup checklist, featured creation, feed, quick actions, notifications, and customizable widgets (`DashboardWidgets`).
- Data/empty/error states are present: loading state, feed error retry, empty feed CTA, empty trending/notifications messages.
- Existing behavior is wired to real hooks/services (`useFeedCreations`, `useNotifications`, `useDashboardActivityStats`, `useTrendingTopics`, `useLike`) and should be preserved.

### Evidence requiring targeted redesign/repair
- **Content integrity defect:** widespread mojibake in labels/comments/separators/quote (`�?�`, `A�`, `dY?+`, `�?"`, broken "Refreshing…" line) harmed credibility.
- **AI-looking visual noise:** `BackgroundStars` and `FloatingOrbs` plus decorative pulsing/glow layers produced generic "cosmic" AI-dashboard aesthetics; this conflicts with "distinctive, coherent, premium" and "avoid AI-looking visual patterns".
- **Navigation inconsistency:** side nav labeled "Home" -> `/home` while the page is `/dashboard`; bottom nav labeled "Home" -> `/dashboard`. This makes orientation ambiguous.
- **Accessibility defects:** mobile menu toggle missing `aria-expanded`/`aria-controls`; drawer overlay was a non-keyboard `div`; no Escape close handler.
- **Brand mismatch:** quote card used an off-brand "free press" credo instead of House of Ravana kingdom/reputation language.

### Targeted design direction applied
- **Living Kingdom direction (restrained):** keep warm/cosmic House of Ravana palette but remove decorative noise and keep motion functional (hover/focus/refresh/spinner only).
- **Personal clarity:** consistent "Dashboard" vs "Sanctuary" naming; preserved feed/actions/widgets; improved quote copy to reputation/legacy theme without inventing user stats.
- **Accessibility:** keyboard-operable drawer overlay, Escape close, dialog/toggle semantics.

## 3) Why not full redesign
- No runtime browser verification was possible because the app has an existing Supabase-config gate and Supabase access is prohibited; full redesign would create high regression risk.
- Both dashboards have active data wiring to existing hooks/services/Supabase-facing flows; structural rewrites could break unseen states.
- The defects found were solvable by targeted repairs (copy integrity, semantics, navigation clarity, decorative-noise removal) while preserving working features.

## 4) Research-informed original direction (applied as constraints)
- **Admin (Royal Operations):** calm surface hierarchy, obvious section tabs, visible status/empty/error states, destructive actions behind explicit confirmation, minimal motion, no decorative loops.
- **User (Living Kingdom):** personal greeting and clear next actions, readable feed cards, calm notifications, consistent navigation labels, warm brand language, no fake achievements/XP/activity.
- **Common:** transform/opacity-friendly transitions only, no new dependencies, no fake success/data animations, reduced-motion compatible by default.

## 5) Remaining design gaps (not implemented)
- Unify `/dashboard` and `/home` information architecture (product decision; outside safe defect-only scope).
- Improve dashboard widget drag/drop keyboard announcements and focus return (needs runtime testing).
- Add focus trap/focus restore for admin destructive modal (needs careful implementation + runtime test).
- Runtime responsive QA at required breakpoints and real data-state QA remain BLOCKED.