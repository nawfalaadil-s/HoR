# House of Ravana (HoR) — Phase 1 Complete Project Audit & Implementation Roadmap

**Audit Date:** 2026-12-20  
**Repository:** `Source Code/HoR` (branch `main`, commit `f705017`)  
**Live Deployment Inspected:** `https://ho-r-kohl.vercel.app/`

---

## 1. Executive Summary

- **Architecture:** React 18 + Vite 7 + TypeScript + Tailwind + TanStack Query PWA (`frontend/`), FastAPI + SQLAlchemy + Alembic (`backend/`, 135 unique REST paths under `/api/v1` and `/api/cassie`), and Supabase (`PostgreSQL + GoTrue + PostgREST + Storage + Realtime`, migrations `01`–`28` in `House of Ravana/backend/supabase/`).
- **Live Vercel Production Deployment Findings (`https://ho-r-kohl.vercel.app/`):**
  - Frontend SPA loads HTTP `200` on `/`, `/login`, `/about`, `/privacy-policy`, `/terms`, `/help`, `/report` with zero horizontal overflow on desktop (`1280×800`) and mobile (`390×844`) and live Supabase `HEAD` counts (`profiles`, `leaderboard_entries`).
  - **Gap L-01 (CRITICAL INFRA):** `/api/v1/health` and `/api/health` return Vercel `404: NOT_FOUND` — FastAPI backend is NOT routed on this Vercel domain (`vercel.json` serves only SPA rewrites; `VITE_API_BASE` must point to a hosted FastAPI service or co-hosted serverless adapter).
  - **Gap L-02 (VISUAL/COPY):** Landing footer renders `? 2026 House of Ravana` instead of `© 2026` (`Index.tsx:1309`); `/about` copy renders `"India , House of Ravana"` extra whitespace.
  - **Gap L-03 (TEST REGRESSION ON PULLED MAIN):** Running Vitest on pulled commit `f705017` yields **6 failed tests** (`App.test.tsx` [2], `loginMagicLink.test.tsx` [1], `phase1.test.tsx` [3]) caused by pulled `Index.tsx` & `Login.tsx` changes drifting from existing assertions. Backend `pytest -q` passes **24/24**.
  - **Gap L-04 (HYGIENE):** Stray root patch script `_tmp_patch.js` exists in repository root.

---

## 2. Feature Classification Inventory

| Module / Page | Classification | Findings & Required Action |
|---|---|---|
| **Public Landing (`/`, `Index.tsx`, `landing.css`)** | Partially Functional · Requires Redesign | `?` copyright bug (`Index.tsx:1309`), outdated `#0B0C10` Cosmic Ledger palette, breaks `App.test.tsx` & `phase1.test.tsx`. Transition to **Living Realm** palette + restore failing test expectations cleanly. |
| **Auth (`/login`, `/forgot-password`, `/reset-password`)** | Partially Functional · Requires Redesign | Pulled `Login.tsx` broke `loginMagicLink.test.tsx` button/label selectors; keep Email/Password, Magic Link/OTP, Google OAuth working while redesigning with Living Realm aesthetic. |
| **Admin Auth & Console (`/admin/login`, `/admin`)** | Functional (Needs Redesign & Split) | Real FastAPI `/admin/*` + Supabase RPC (`admin_list_profiles`, `moderation_log`, `reports`, AAL2 MFA) verified; refactor monolithic 978-line `Admin.tsx` into modular components under Living Realm design system and add backend API reachability banner. |
| **Dashboard & Sanctuary (`/home`, `/dashboard`, `/sanctuary`)** | Functional · Requires Redesign | `DashboardLayout`, `Dashboard.tsx`, `SanctuaryExperience.tsx`, `DashboardWidgets.tsx` use real hooks & personalization API; mixed legacy `.cosmic-bg` / `.glass-morphism` styling needs unified Living Realm system. |
| **Community Feed & Creations (`/creations`, `/post/:postId`, `/create`, `/drafts`, `/saved`, `/liked`, `/albums`)** | Fully Functional · Requires Redesign | Full CRUD (`posts`, `comments`, `likes`, `bookmarks`, `albums`, Storage uploads) works via Supabase + React Query; unify UI to Living Realm editorial cards and eliminate bright cyan/green/orange badges. |
| **Direct Messaging (`/messages`, `/friends`, `/friend-requests`, `/followers/:id`, `/following/:id`)** | Fully Functional · Requires Redesign | Realtime Supabase messaging via `create_direct_conversation()`, online presence, friend request lifecycle; upgrade styling to Living Realm. |
| **Profiles & Search (`/profile`, `/profile/:id`, `/settings/profile`, `/search`)** | Fully Functional · Requires Redesign | Scoped `PUBLIC_PROFILE_COLUMNS` / `SELF_PROFILE_COLUMNS`, `search_all` RPC, procedural `AnonymousAvatar` + cropping upload; inspect hardcoded Unsplash/Giphy external URLs (`Profile.tsx:29-37`) and refine fallback/aesthetics. |
| **Guilds (`/guilds`, `/guilds/:slug`)** | Functional · Requires Redesign | Backed by FastAPI `/api/v1/guilds*` (create, join, leave, leader edit); remove neon blue gradient banners, apply Living Realm design tokens. |
| **Great Hall (`/kingdom/great-hall` & `/events` target)** | **Placeholder / Fake Data** | Hardcodes `activeStories = 3`, `participants: 12/45/8/5/23`, and `activeStories + 88 members` (`GreatHall.tsx:165-271`) with zero API calls. Replace with live `getCommunityEvents()` + `getWorldEvents()` + `getWisdomTeachings()` + `getKingdomDashboard()`. |
| **Journey Garden (`/kingdom/journey-garden`)** | **Placeholder / Fake Data** | Hardcodes `progress: 68, 45, 82, 91, 56, 73`, `seasonalFlowers = 12`, and timer-looping `growthStage` (`JourneyGarden.tsx:18-298`). Wire to real `fetchPersonalLegacyOverview()` + `getLivingDashboard()` + `getWellbeingDashboard()`. |
| **Sanctuary Gate (`/kingdom/sanctuary-gate`)** | **UI-Only / Missing Integration** | Static blessings (`SanctuaryGate.tsx`) without backend call. Wire to `getLivingDashboard()` daily purpose + `getCurrentSeason()` + mood check-in shortcut. |
| **Other 5 Kingdom Locations (`CreationForge`, `CassiesLibrary`, `GuildDistrict`, `QuestGrounds`, `CelebrationSquare`)** | Functional · Requires Redesign | Wired to FastAPI (`getKingdomDashboard`, `getGuilds`, `getWorldEvents`, `useLeaderboard`), but cluttered with `Math.random()` particle loops and neon red/blue/yellow/confetti styles. Clean and unify into calm Living Realm surfaces. |
| **Cassie AI (`/cassie`, `/cassie-guide`, `CassieDigitalGuide`)** | Functional · Requires Redesign | Real OpenAI (`gpt-4o-mini`) via `/api/v1/chat`, opt-in `cassie_memory_consent`, retention limit, clear history, Tele-MANAS/Kiran boundaries; upgrade UI and clear error messaging when backend API URL is unconfigured. |
| **Personal Legacy, Impact, Wellbeing & Council (`/journey`, `/legacy`, `/impact`, `/time-well-spent`, `/community-council`, `/contribution-economy`)** | Functional · Requires Redesign | Wired to FastAPI endpoints (`legacy/overview`, `impacts`, `usage-sessions`, `daily-reflections`, `council-members`, `community-events`, `contributions`, `skills`); add interactive logging/reflection creation forms cleanly & apply Living Realm UI. |
| **Notifications (`/notifications` -> `CouncilMessages.tsx`)** | Functional · Requires Redesign | Wired to `useNotifications()` realtime + `markAllRead()`; restyle with Living Realm palette. |
| **Games & Cosmic Radio (`/games`, `/music`)** | Functional · Requires Redesign | 8 playable games (`award_game_xp` with `p_session_id`) + Web Audio focus radio; restyle cleanly without flashing neon styles. |
| **Settings, Privacy, Security, Theme, Accessibility, Language** | Functional · Requires Redesign | Export, deletion, privacy preferences, i18n (`en`/`hi`), high contrast, reduced motion, 3-panel Studio work via backend + `AccessibilityContext`/`LanguageContext`. Fix `"India ,"` typo (`PublicInfoPage.tsx`) & align tokens to **Living Realm**. |

---

## 3. Execution Roadmap (Phases 2–12)

1. **Phase 3 & 5 Foundation (`styles/index.css`, `index.html`, `tailwind.config.ts`, `theme-init.js`, `theme.ts`, primitives):**
   - Implement **RAVANA — THE LIVING REALM DESIGN SYSTEM** (`#641E36` Royal Burgundy, `#251725` Deep Aubergine, `#C6A15B` Antique Gold, `#F5F0E6` Warm Ivory, `#A97883` Muted Rose, `#302832` Charcoal Plum), typography (`Cormorant Garamond` / `Cinzel` + `Plus Jakarta Sans` + `JetBrains Mono` keeping backward-compatible Tailwind font classes), clean surfaces (`GlassCard`, `GlassButton`, `primitives.tsx`, `BackgroundElements.tsx`), and `.light` Ivory Parchment palette.
2. **Phase 2 & 3 Core Surfaces Redesign & Test Restoration:**
   - Fix `Index.tsx` copyright (`©`) & restyle landing tokens; refine `Login.tsx`, `AdminLogin.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `PublicInfoPage.tsx`, `NotFound.tsx`.
   - Fix `DashboardLayout.tsx` (editorial rail + polished mobile bottom bar/drawer), `Dashboard.tsx`, `SanctuaryExperience.tsx`, `DashboardWidgets.tsx`.
   - Restore & fix `App.test.tsx`, `loginMagicLink.test.tsx`, `phase1.test.tsx`.
3. **Phase 2 & 4 Complete Functional Restoration & Page-by-Page Redesign:**
   - Replace placeholder/fake logic in `GreatHall.tsx`, `JourneyGarden.tsx`, `SanctuaryGate.tsx` with real backend & Supabase API queries, loading/empty/error states.
   - Remove noisy particle confetti & legacy neon classes across `CreationForge`, `CassiesLibrary`, `GuildDistrict`, `QuestGrounds`, `CelebrationSquare`, `Kingdom`, `LivingKingdom`.
   - Modularize `Admin.tsx` into cohesive panel components (`AdminUsersPanel`, `AdminReportsPanel`, `AdminAuditLogsPanel`, `AdminOverview` status) with unified Living Realm design.
   - Unify styling across all remaining routes (`Creations`, `PostDetailPage`, `MessagesPage`, `Profile`, `UserProfile`, `ProfileSettings`, `SearchResults`, `FollowersPage`, `FriendRequests`, `Relationships`, `CassiePage`, `CassieGuide`, `LivingJourney`, `Impact`, `TimeWellSpent`, `CommunityCouncil`, `ContributionEconomy`, `GamesPage`, `MusicPage`, `ThemeSelector`, `AccessibilitySettings`, `UserFlowPage`).
4. **Phase 5–10 Backend Verification, Security Re-Check, Deep Functional & E2E Testing, Performance & Deployment:**
   - Remove stray `_tmp_patch.js`; verify `apiClient.ts` graceful error handling when `/api/*` is unrouted on Vercel; inspect `backend/requirements.txt` & endpoint error responses/pagination.
   - Re-run complete `pytest` backend suite, PostgreSQL 18 RLS & Alembic check, frontend `tsc`, `eslint`, `vitest`, `vite build`, and live headless browser E2E checks against local dev stack (`uvicorn` + `vite`).
5. **Phase 12 Final Documentation (`docs/reports/`):**
   - Publish all 12 requested Phase 12 reports cleanly documenting measured checks, live Vercel deployment gaps, and exact environment actions needed.
