# LIVE USER ACCEPTANCE TEST — PROMPT 2/2 (FINAL)

**Date:** 2026-09-08
**Frontend:** `http://localhost:4173` (vite preview/dev server, SPA)
**Backend:** `http://localhost:8000` (Django + Supabase ES256/JWKS Bearer auth)
**Scope:** Read-only acceptance testing. No code, `.env`, DB, migration, RLS, or configuration changes were made. Only normal user-level actions were performed (signup/login/logout, reads, small self-owned create/delete of test data, all cleaned up).
**Method note:** No browser automation (Playwright/Puppeteer) is available in this environment. All UI checks are HTTP-level (SPA route shells) + full REST-layer verification of the exact endpoints the frontend calls. Visual/console/responsive checks are UNVERIFIED.

---

## STATUS: PARTIAL

All P0 prerequisites pass and the large majority of user + admin flows work live, but two user-facing features are genuinely broken at runtime (Likes trigger bug; Posts/Messages creation blocked by RLS), and 7 Django endpoints return 500.

| Area | Result |
|---|---|
| USER AUTH | PASS |
| ADMIN AUTH | PASS |
| USER FEATURES | FAIL (Likes broken; Posts/Messages create blocked; 7× API 500) |
| ADMIN FEATURES | PASS |
| API | PASS (with P1/P2 exceptions listed below) |
| ACCESS CONTROL | PASS (known P1 self-elevation hole recorded, not exploited) |
| STORAGE | PASS |
| CONSOLE/NETWORK | UNVERIFIED (no browser automation) |
| RESPONSIVE UI | UNVERIFIED (no browser automation; all SPA routes return 200 + `text/html`) |
| REGRESSION | PASS |

---

## 1. P0 RE-CHECK — ALL PASS

| Check | Result | Evidence |
|---|---|---|
| Supabase ES256/JWKS Bearer → Django protected API | **PASS** | `GET /api/cassie/auth/me` with user JWT → `200 {"user":{"id":6,"username":"uatuser2609051628","roles":["user"]}}` |
| Admin token on protected API | **PASS** | Same endpoint, admin JWT → `200 {"user":{"id":7,...}}` |
| CORS preflight from `http://localhost:4173` | **PASS** | `OPTIONS /api/cassie/auth/me` → `200`, `Access-Control-Allow-Origin: http://localhost:4173` (exact origin echo) |
| USER signup | **PASS** | `POST /auth/v1/signup` (fresh account `uat.final.<ts>@example.com`) → `200` with session |
| USER login / logout / re-login | **PASS** | `200` / `204` (global logout) / `200` |
| ADMIN login | **PASS** | `200`; admin profile `is_admin=true` (user `is_admin=false`) |
| No-token protected API | **PASS** | `GET /api/cassie/kingdom` (no header) → `401 {"error":"Authentication required"}` |
| Tampered token | **PASS** | `GET /api/cassie/kingdom` with mutated JWT → `401 {"error":"Invalid or expired token"}` |
| Normal user vs admin-only API | **PASS** | notifications INSERT → `403` RLS; admin RPCs (`ban_user`/`unban_user`/`remove_post`) denied to user (signature-probe `404 PGRST202`; in-function `is_moderator()`/`is_admin()` guards verified by code inspection — not exploited); frontend `/admin` route + sidebar entry gated on `profile.is_admin` (user is `false`) |
| Backend health | **PASS** | `GET /api/cassie/health` → `200 {"status":"healthy", ... "database": ...}` (public) |

**P0 verdict: no blockers. Broad UAT proceeded.**

---

## 2. FULL USER UAT (live)

Every result below is from real calls to the running backend/frontend using the safe test accounts.

| Feature | Result | Evidence |
|---|---|---|
| Home / dashboard | **PASS** | `living-dashboard/{uid}` 200 (daily_purpose payload), `kingdom-status/{uid}` 200, SPA `/` 200 |
| Profile / settings | **PASS** | `profiles` read 200 (`username, xp, level, login_streak, is_admin`); `/settings/profile` 200 |
| Posts | **PARTIAL FAIL** | Read 200 (feed rows returned); **CREATE → 403 RLS "new row violates row-level security policy"** (P1, below) |
| Likes | **FAIL** | INSERT → `400 42703 "record \"new\" has no field \"id\""` on every attempt (NEW P1, below). DELETE works (`204`) |
| Comments | **PASS** | Create `201`, read 200 (row visible), delete cleanup succeeded; comment→XP trigger fired without error |
| Friends / follows | **PASS** | Follows create `201`, read 200, delete `204` |
| Search | **PASS** | `rpc search_all` → `200` returning post + profile results (frontend uses exactly this RPC) |
| Notifications | **PASS (read)** | Read 200. Direct INSERT → `403` RLS — **by design** (migration 22: client INSERT `WITH CHECK (false)`; notifications are created by system triggers only) |
| Messages | **FAIL** | Conversation/message creation → `403` RLS (creator bootstrap blocked, P1 below) |
| Groups | **PASS** | Create `201` |
| Events | **PASS** | Create `201` |
| Achievements | **PASS** | Catalog 200; `user_achievements` 200 (empty for new user — correct empty state) |
| XP / levels | **PASS** | `xp=10, level=1` returned 200; XP triggers functional (comment creation succeeded through `trigger_comment_xp`) |
| Login streak | **PASS (read)** | `login_streak` field returned 200 (value 0 for test account); `update_login_streak` RPC is granted to authenticated |
| Cassie AI / chat | **PASS** | `GET /api/cassie/chat` history 200; **POST with proper CSRF flow → `200 {"reply":"Cassie is thinking. Ask again?","session_id":"..."}`** (graceful OpenAI-outage fallback; unauthenticated → 401, user-mismatch → 403, rate-limit → 429 paths present in code) |
| Memory | **PASS** | `memories` 200, `dashboard/memory/{uid}` 200 |
| Living Engine | **PASS** | `living-dashboard/{uid}` 200, `evolution-status` 200 (`"status":"active"`, hourly evolution scheduled), `quests/generate/{uid}` → `404` **graceful** ("No suitable quests found — Keep exploring the kingdom!") |
| Kingdom | **PASS** | `kingdom` 200 (full state), `kingdom-status` 200 (year 1, spring), `seasons/current` 200 (`null` — correct empty state), `kingdom-achievements` 200, `world-states` 200, `discoveries` 200 |
| Wellbeing | **PASS** | `wellbeing-checks` 200, `wellbeing-dashboard/{uid}` 200, `happiness-journey/{uid}` 200 (score 5), `happiness-metrics` 200 |
| Time Well Spent | **PASS** | `usage-sessions` GET 200; **POST → `201`** (real write: 5-min session with break, payload echoed back) |
| Legacy / real-world impact | **PASS** | `legacy-books` 200, `milestones` 200, `anniversaries` 200, `impacts/metrics/{uid}` 200 |
| Avatar / storage upload/delete | **PASS** | Upload to `avatars/{uid}/uat-final-*.png` (frontend's exact `{user_id}/{file}` convention) → `200`; public URL GET → `200`; DELETE → `200 {"message":"Successfully deleted"}`; post-delete GET → not found; **cross-user folder write → `403` RLS (ownership enforced)** |

### SPA routes (HTTP shell — visual rendering UNVERIFIED)
`/`, `/login`, `/admin/login`, `/admin`, `/dashboard`, `/search`, `/notifications`, `/settings/profile`, `/cassie`, `/kingdom`, `/explore` — all `200` `text/html`. No 5xx, no broken server responses.

---

## 3. ADMIN UAT (live)

| Check | Result | Evidence |
|---|---|---|
| Admin login | **PASS** | Supabase password login `200`; admin profile `is_admin=true` |
| Admin identity via Bearer | **PASS** | `/api/cassie/auth/me` with admin JWT → `200 {"user":{"id":7,...}}` |
| Admin dashboard data (Supabase) | **PASS** | `reports` 200, `moderation_log` 200, `user_bans` 200, `profiles` 200 (rows returned) — the exact tables `Admin.tsx`/`useAdminAnalytics` query |
| Admin-only RPCs | **PASS** | `ban_user` / `unban_user` / `remove_post` are `SECURITY DEFINER` with in-function `is_moderator()` / `is_admin()` guards (migrations 14/22). Normal-user probe returned signature-`404` (no parameters supplied); guards not exploited per instructions |
| Admin-only table policies | **PASS (with P2)** | `reports` DELETE restricted to `is_admin()`; moderation RPCs guarded in-function |
| Django `/admin/` | **PASS (observation)** | Renders session-based login page (`200`) for both bearer tokens — Django staff session auth is separate from the JWT API and grants nothing to JWT holders |
| Frontend admin routes | **PASS** | `/admin/login`, `/admin` → `200`; `/admin` content gated by `AdminRoute` on `profile.is_admin`; sidebar "Admin" entry hidden for non-admins (verified in built bundle + source) |
| Normal USER cannot access admin functionality | **PASS** | `is_admin=false` → no admin link, `/admin` guarded client-side; admin tables/RPCs guarded server-side (modulo P2 read-policy finding below) |
| Admin logout | **PASS** | Same global logout path as user (`204`) |

---

## 4. UI / RESPONSIVE — UNVERIFIED

Browser automation is **not available** in this environment (no Playwright/Puppeteer installed; none in repo). Actual rendered pages, navigation clicks, form interaction, blank-screen/asset checks, horizontal-overflow, DevTools console errors, and failed network requests in a real browser are **UNVERIFIED**. What was verified at HTTP level: all SPA routes return `200 text/html`; backend endpoints consumed by those routes return the documented payloads above.

---

## 5. REGRESSION — PASS (read-only, nothing modified to make them pass)

| Command | Result |
|---|---|
| `npm exec tsc -- --noEmit` | **PASS** (no type errors) |
| `npm exec vitest run` | **PASS** (23 tests passed) |
| `npm run build` | **PASS** (vite build completed) |
| `python manage.py check` | **PASS** (no issues) |
| `python -m pip check` | **PASS** (no broken requirements) |
| `git diff --check` | **PASS** (clean — no whitespace/conflict markers, no working-tree modifications) |

---

## CONFIRMED WORKING (verified items only)

- Supabase ES256/JWKS JWT verification in Django; protected API 200 for user and admin tokens
- CORS: `4173` preflight + allowed origin echo exact
- Full auth lifecycle: signup 200 / login 200 / logout 204 / re-login 200 (user and admin)
- No-token → 401; tampered token → 401 (two distinct error messages)
- Notifications INSERT correctly blocked for clients (403, by-design policy); read works
- Comments: create 201 / read / delete (XP trigger intact)
- Follows: create 201 / read / delete 204; Groups create 201; Events create 201
- Search: `search_all` RPC 200 with real post+profile results
- Cassie chat: history GET 200; POST 200 with graceful fallback reply (CSRF flow, auth, ownership, rate-limit paths)
- Memory: list + dashboard 200
- Living Engine: dashboard 200, evolution active, quest generation degrades gracefully (404 with friendly message)
- Kingdom: state/status/seasons/achievements/world-states/discoveries all 200 with correct empty states
- Wellbeing: checks/dashboard/happiness-journey/happiness-metrics 200
- Time Well Spent: usage-session create 201 (real DB write), list 200
- Legacy/impact: books, milestones, anniversaries, impact metrics 200
- Storage: avatar upload 200 → public GET 200 → delete 200 → gone; cross-user folder write rejected 403
- XP/level/streak fields served correctly; achievement catalog + user achievements 200
- Admin: login, identity, all admin tables readable, guarded moderation RPCs, frontend admin gating
- SPA: all 11 tested routes 200 text/html
- Regression suite fully green

## CONFIRMED FAILURES (real, reproduced)

1. **Likes are broken app-wide.** Any INSERT into `public.likes` fails with `400 {"code":"42703","message":"record \"new\" has no field \"id\""}` — reproduced 3× across separate runs, with a valid user token, on an existing post. The frontend like button (`useToggleLike` → `likes` insert) will surface this error to every user.
2. **Post creation is blocked for all users.** `POST /rest/v1/posts` → `403 {"code":"42501","message":"new row violates row-level security policy"}` — the feed cannot grow from the UI.
3. **Messaging bootstrap is blocked.** Creating a conversation/participant/message → `403` RLS; users cannot start new conversations.
4. **7 Django endpoints return `500 {"error":"Internal server error"}`** for the authenticated test user (GET sweep + direct verification):
   - `/api/cassie/home/{uuid}` (also 500 with the ADMIN token; 404 for a nonexistent uuid — that path handles errors correctly)
   - `/api/cassie/contributions/metrics/{uuid}`
   - `/api/cassie/member-legacy/{uuid}`
   - `/api/cassie/personal-legend/{uuid}`
   - `/api/cassie/cassie-moment/{uuid}/{moment_type}`
   - `/api/cassie/culture/{uuid}`
   - `/api/cassie/legacy-report/{uuid}`

## P1/P2 FINDINGS

- **P1 (known, recorded only — NOT exploited): RLS self-elevation on `profiles`.** Migration 21 grants `INSERT, UPDATE ... ON public.profiles TO authenticated` (whole row, no column restriction), the UPDATE policy is "own row", and migration 22 adds no column guard or trigger protecting `is_admin`/`is_moderator`. Every admin check — frontend `AdminRoute`, `is_admin()`, `is_moderator()`, moderation RPC guards — reads that self-writable column. Recorded per instructions; no attempt made to exploit.
- **P1 (NEW): `trigger_like_xp()` references a non-existent column.** `19_xp_system.sql` line 116 calls `award_xp(NEW.user_id, 'like', NEW.id, 2)` but `likes` (05_likes.sql) has composite PK `(post_id, user_id)` and **no `id` column** → every like INSERT aborts. Direct cause of Confirmed Failure 1 (and silently disables like-XP).
- **P1 (carried over, still present): Post INSERT RLS policy** blocks authenticated users from creating posts (403), and conversation/participant/message INSERT policies block messaging bootstrap (403). Table grants exist in migration 21; the policies themselves reject.
- **P1 (carried over, still present): `/api/cassie/home/{uuid}` → 500** (WorldEvent path) for any existing user, confirmed again this session with both USER and ADMIN tokens.
- **P1 (NEW): cluster of `{user_id}`-parameter endpoints 500** — contributions/metrics, member-legacy, personal-legend, cassie-moment, culture, legacy-report (all `{"error":"Internal server error"}`; likely a shared serializer/related-model fault).
- **P2 (NEW): over-permissive SELECT on admin tables.** A normal user token reads `reports`, `moderation_log`, and `user_bans` → `200` (currently empty, so nothing leaked today, but the policies permit any authenticated user to read moderation data if rows ever exist). Should be restricted to `is_moderator()`/`is_admin()`.
- **P2 (observation): `GET /api/health/` (config-level route) returns 401** — the global auth middleware guards every path; only `/api/cassie/health*` is public. Infra monitors pointed at `/api/health/` will false-alarm.

## UNVERIFIED (genuinely untested)

- Actual rendered UI at desktop/tablet/mobile widths (no browser automation): layout, overflow, asset loading, client-side navigation behavior
- Browser DevTools console errors and failed network requests during real page interaction
- WebSocket/Realtime channels (notifications realtime, message realtime) — not observable over plain HTTP
- `update_login_streak` RPC behavior across days (streak increment logic) — only the stored field was read
- OpenAI-backed Cassie replies (no live LLM response asserted; graceful fallback verified instead)
- Django session-based `/admin/` login with real staff credentials (no Django staff account created/used — out of read-only scope)

---

## FINAL VERDICT: **PARTIAL — not a PASS**

P0 authentication, CORS, access-control separation, admin surface, storage, and the regression suite all pass live, and most feature areas (Memory, Living Engine, Kingdom, Wellbeing, Time Well Spent, Legacy, Cassie chat, Achievements, XP, Follows, Comments, Search, Groups, Events) work end-to-end against the running stack.

A full PASS is blocked by four runtime defect groups that real users will hit immediately: **likes always fail** (NEW trigger bug), **post creation always fails** (RLS), **messaging bootstrap fails** (RLS), and **7 user-facing Django endpoints 500** — plus the still-open known P1s (profiles self-elevation, home 500). No fixes were made; all findings above are reproduced, not assumed.

**Recommended remediation order (for the dev team, not applied here):** fix `trigger_like_xp` (replace `NEW.id` with the composite key), repair `posts` + conversation INSERT RLS, fix the 7 five-hundred endpoints, add a column guard on `profiles.is_admin`, lock admin-table SELECTs to moderators, then re-run this battery plus a real-browser pass.


