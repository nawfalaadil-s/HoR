# House of Ravana — Remediation Roadmap

> **Developer:** Nawfal Aadil S (Co-Founder)

**Status:** Phases 0–5 Remediated in Repository · Verified Against Isolated PostgreSQL 18 & Local Test Harness (Live Cloud Rollout Pending Owner Credentials)  
**Principle:** Controlled, incremental, test-verified phases. Complete and validate each phase before proceeding to the next. Preserve existing product identity, cosmic/royal design system, database relationships, and working functionality.

---

## Phase Overview

```
Phase 0 (Discovery) ✅ ──▶ Phase 1 (Critical Security) ✅ ──▶ Phase 2 (Privacy & Data Integrity) ✅
    ──▶ Phase 3 (Core Social Features) ✅ ──▶ Phase 4 (UI, i18n, A11y, Perf) ✅ ──▶ Phase 5 (QA, CI/CD, Deploy Prep) ✅
```

---

## PHASE 0 — Discovery ✅ (Completed)
- Inspected all 203 tracked repository files, git history, CI workflows, docs, frontend routes/pages/hooks/contexts, backend views/middleware/auth/models, and 27 SQL migration files.
- Verified all baseline findings in `Documents/HOR_PRODUCT_AUDIT_2026-12-03.docx` against actual code.
- Produced the 6 Phase 0 planning documents and Master Finding Tracker.

---

## PHASE 1 — Critical Security (P0 Blocker)
**Goal:** Eliminate all critical/high authorization, IDOR, ban bypass, admin MFA, rate-limiting, and SQL RLS gaps.
1. **Backend Centralized Authorization (`SEC-01`, `SEC-10`):**
   - Implement unified role/permission resolution in `cassie/auth.py` (`AuthorizationManager`) syncing Supabase `profiles.is_admin`/`is_moderator` claims/lookup with Django `User` groups/staff flags (separating `council`, `moderator`, `admin`, `superadmin`).
   - Protect all global mutation endpoints in `kingdom_views.py` and `living_engine_views.py` (`kingdom_update`, `seasons` POST, `world_events` POST, `world_event_detail`, `guilds` POST, `guild_detail` PATCH, `kingdom_achievements` POST, `kingdom_achievement_detail`, `world_states` POST, `evolve_kingdom`).
   - Fix `living_engine_views.py` quest completion (`transaction.atomic()`, `select_for_update()`, objective completion validation) and clamp/lock client-controlled counters (`onboarding_views.py`, `kingdom_views.py`, `memory_views.py`, `legacy_views.py`).
2. **IDOR & Ownership Protection (`SEC-02`):**
   - Fix `RECORD_OWNERS["relationship_detail"]` in `cassie/middleware.py` to `("Relationship", "relationship_id", ("user_a", "user_b"))`.
   - Enforce participant membership checks on `trust_levels`, `shared_quests`, `relationship_memories`, `relationship_milestones`, and `guilds` `founder_id` / `guild_join` `user_id`.
3. **Server-Side Ban Enforcement, Auth Hardening & Rate Limiting (`SEC-05`, `SEC-07`, `SEC-08`):**
   - Enforce `is_banned` check in `cassie/middleware.py` (`AuthenticationMiddleware`) and `cassie/auth.py` (with short-lived cache + instant invalidation on ban) so banned JWTs receive `403`.
   - Add password validation (`validate_password`) to `auth_register`, configurable local auth disablement in production (`ALLOW_LOCAL_DJANGO_AUTH`), login throttling, and suspicious login monitoring.
   - Replace `RateLimitMiddleware` / `_rate_store` per-process `defaultdict` with Django cache backend (`cache.get`/`set`/`incr`) and trusted proxy IP extraction (`TRUSTED_PROXY_COUNT`).
   - Add CSP header support in `SecurityMiddleware`.
4. **Admin MFA & Backend Admin Security (`SEC-06`):**
   - Replace the "Enable 2FA (Coming Soon)" placeholder in `AdminLogin.tsx` with real Supabase TOTP MFA enrollment & verification (`supabase.auth.mfa`), plus Django server-side admin verification & audit endpoints.
5. **Supabase SQL & RLS Reconciliation (`SEC-03`, `SEC-04`):**
   - Create `27_remediation_rls_and_security.sql` (and rollback script) fixing:
     - `26`'s dropped `admin_role_log` insert in `update_user_role()`.
     - `26`'s broken conversation creation (add `create_direct_conversation(p_other_user_id)` RPC + creator-participant trigger).
     - `profiles` moderation column exposure (`is_admin`, `is_moderator`, `is_banned`, `ban_reason`, `warning_count`, etc.) via restricted SELECT/view/RPC.
     - Server-side `is_banned` enforcement in RLS policies across social tables.
   - Test the full `01`–`27` SQL migration chain + RLS policies against a local PostgreSQL 18 test database simulating `anon`/`authenticated`/`service_role` roles.
6. **Validation Gate:** Run Django test suite proving 403 on unauthorized mutations, cross-account IDOR 403s, banned JWT rejection, and PostgreSQL RLS verification tests.

---

## PHASE 2 — Privacy & Data Integrity
**Goal:** Ensure every privacy statement matches actual behavior and deliver real user data rights.
1. **Self-Service Account Deletion (`PRV-01`):**
   - Implement Django endpoint `DELETE /api/cassie/account` (requires password/re-auth confirmation phrase): deletes/anonymizes Django records across all user-owned models (`SupabaseIdentity`, memories, quests, wellbeing, onboarding, legacy) inside `transaction.atomic()`, deletes Supabase user data & `auth.users` via `SUPABASE_SERVICE_ROLE_KEY` Admin API, revokes tokens, and handles partial-failure logging cleanly.
   - Wire UI confirmation flow in Settings → Security/Privacy.
2. **Self-Service Data Export (`PRV-01`):**
   - Implement `GET /api/cassie/account/export` exporting user's Django records + Supabase profile/posts/comments/likes/bookmarks/follows/notifications/cassie_chats (strictly scoped to `auth.uid`, never leaking other users' private messages/data) as downloadable JSON.
3. **Privacy-by-Default & Settings (`PRV-01`):**
   - Add `is_private` (and `show_activity_status`, `allow_messages_from`) support in SQL migration `27` + `ProfileSettings`/`PrivacySettings` UI, or ensure default privacy matches the published policy.
4. **Cassie AI Privacy & Safety (`PRV-01`):**
   - Add explicit consent toggle for persistent Cassie memory, conversation history deletion (`DELETE /api/cassie/chat`), configurable retention, daily/per-user token/request budgets, safety/crisis non-clinical boundaries, and clear OpenAI disclosure.
5. **Truthful Copy Audit (`PRV-01`):**
   - Remove false E2EE claims (unless full audited client-side E2EE is built; document at-rest/TLS encryption honestly), replace "Claude (by Anthropic)" with OpenAI, remove unsupported "24/7 human staffing" / "optional subscription" claims until implemented, and update `Index.tsx`, `UserFlowPage.tsx`, `PublicInfoPage.tsx`.
6. **Validation Gate:** Integration tests for data export, cross-store account deletion, Cassie deletion/consent, and copy audit grep.

---

## PHASE 3 — Core Social Product Completion
**Goal:** Complete every broken core social workflow end-to-end with real persistence and error handling.
1. **Feed, Posts, Comments, Shares, Bookmarks (`SOC-01`):**
   - Add `/post/:postId` route & `PostDetailPage.tsx` with real comment list, comment composer, reply support, edit/delete own posts/comments.
   - Wire `useBookmark` into feed cards and build real `/bookmarks` and `/liked` views.
   - Wire share (copy permalink + Web Share API) and fix `/home?post=` navigation from `SearchResults.tsx`.
   - Fix `useLike` / `useFollow` / `useBookmark` error handling (never ignore Supabase `{ error }`).
2. **Direct Messaging (`SOC-02`):**
   - Build New Conversation user-search modal on `MessagesPage.tsx` using `create_direct_conversation` RPC + "Message" button on `UserProfile.tsx`.
   - Eliminate N+1 participant loop in `MessagesPage.tsx` (single batched `.in("conversation_id", ...)` query) and add unread message badge counts.
3. **Friends, Relationships & Blocking (`SOC-03`):**
   - Add Send / Cancel / Remove Friend Request & Block User actions on `UserProfile.tsx` and `FriendRequests.tsx` (using `friend_requests` + `user_blocks` table/RLS).
   - Build real `/friends` list page replacing `<Soon title="Friends" />`.
   - Fix `FollowersPage.tsx` initial tab based on `/following/:userId` vs `/followers/:userId`.
4. **Guilds & Events (`SOC-04`):**
   - Fix slug vs UUID mismatch between `GuildDetailPage.tsx` and `cassie/urls.py` (`guild_detail`).
   - Fix `guild_detail` HTTP methods (`GET`, `PATCH`) and enforce guild founder/admin authorization.
   - Implement Create Guild modal and Join/Leave Guild handlers with server feedback.
5. **Validation Gate:** Integration & UI tests for posting, commenting, bookmarking, liking, messaging, friend requests, and guilds.

---

## PHASE 4 — UI/UX Engineering, i18n, Accessibility & Performance
**Goal:** Eliminate dead ends, fake data, accessibility theater, and i18n gaps while optimizing performance.
1. **Remove Mock Data & Dead Ends (`UX-01`):**
   - Fix `/settings/security` broken link in `Profile.tsx`; fix null-profile infinite spinner; replace hardcoded `47/23/15` stats on `Profile.tsx` and `LivingJourney.tsx` with real counts; replace hardcoded `+12.8%/+8.4%` in `Admin.tsx` with real period calculations or remove fake deltas; point Dashboard Cassie link to `/cassie-guide` and turn `/cassie` into a redirect or full chat wrapper; remove or clearly mark incomplete `Soon` / mocked `/kingdom/*` location pages without fake success toasts.
   - Modularize `Admin.tsx` (1,158 lines) into focused sub-components.
2. **Real Multilingual Support (`I18N-01`):**
   - Expand `en.ts` and `hi.ts` (with extensible locale loader for additional Indian languages) and wire `useLanguage().t()` across navigation, auth, feed, messaging, friends, guilds, profile, settings, validation errors, and empty states.
   - Align `AccessibilitySettings.tsx` language dropdown with supported locales.
3. **Real Accessibility (`A11Y-01`):**
   - Apply saved preferences (`reduced_motion`, `high_contrast`, `large_text`, `text_size`, `focus_indicators`, `simplified_interface`, `reading_guide`) globally via CSS classes + Framer Motion `<MotionConfig>`.
   - Add accessible dialog semantics (`role="dialog"`, `aria-modal="true"`, Escape & focus management), keyboard activation on interactive cards, meaningful `alt` text on avatars, and `aria-label` on icon-only buttons.
4. **Performance, PWA & SEO (`PERF-01`):**
   - Paginate all 21 `.objects.all()` backend list endpoints and add `select_related`/`prefetch_related` + DB indexes.
   - Fix `vite.config.ts` `navigateFallback: "/index.html"` for SPA deep links; clean `sitemap.xml` and `robots.txt` to exclude private routes; add `og-image.svg` / social preview asset; add `loading="lazy"` and dimensions to remote images.
5. **Validation Gate:** `tsc --noEmit`, `npm run lint`, `npm run build`, bundle inspection, and UI component tests.

---

## PHASE 5 — Testing, Observability, CI/CD & Deployment Readiness
**Goal:** Prove end-to-end readiness with automated tests, monitoring, hardened CI/CD gates, and operational docs.
1. **Testing (`QA-01`):**
   - Comprehensive backend unit & integration tests (auth, RBAC, IDOR, bans, quests, deletion, export, pagination).
   - PostgreSQL SQL/RLS test suite verifying migrations `01`–`27` and cross-user isolation.
   - Frontend Vitest suite covering routing, auth, feed, messaging, friends, guilds, privacy, i18n, accessibility.
   - Browser E2E tests for critical user journeys.
2. **Observability & Error Handling:**
   - Structured JSON logging, request ID correlation, optional Sentry DSN hook (`SENTRY_DSN`), health/readiness probes, and request timeouts.
3. **CI/CD Hardening:**
   - Fail CI on `migrate --check`, make `npm audit --audit-level=high` blocking, run `vite build` on PRs, add SQL migration syntax/order checks, and expand secret scanning across the entire repo.
4. **Final Audit Comparison & Sign-Off:**
   - Re-verify all acceptance criteria in `DEPLOYMENT_CHECKLIST.md` and update `PRODUCTION_READINESS_REPORT.md` with actual test/build evidence.
