# LIVE USER ACCEPTANCE TEST - PROMPT 1/2

STATUS: **PARTIAL**

---

## Test Environment & Method

| Item | Value |
|---|---|
| Date | 2026-09-05 (~15:20 - 16:00 local) |
| Frontend under test | http://localhost:4173/ (Vite dev server, React SPA) |
| Backend under test | http://localhost:8000/ (Django WSGI - config.urls: /admin/, /api/cassie/*), per project env (VITE_API_BASE/VITE_API_URL default http://localhost:8000, vite dev proxy /api -> :8000) |
| Data/auth platform | Hosted Supabase https://rlrmllvnxioeiupclcdj.supabase.co (keys read from frontend/.env; no secret values printed here) |
| Test accounts (documented in SETUP_GUIDE.md) | User kiranraja164@gmail.com / password123; Admin itsmekiranraja01@gmail.com / adminpass123 |
| Servers state at start | **Neither frontend nor backend was running** (no Vite/Django process; localhost:4173 and localhost:8000 refused connections) |
| Action taken | Launched the application unchanged: Django manage.py runserver 0.0.0.0:8000 --noreload and vite dev --port 4173. **No source, .env, package, or DB/migration files were modified.** |
| Test method | Live HTTP/API-level tests against the running application with curl and scripted requests (Supabase Auth/REST, Django Bearer API, CORS preflight). Browser-level DOM rendering/console inspection could **not** be automated in this environment - those items are marked **UNVERIFIED**, not guessed. |
| Evidence artifacts | LIVE_UAT_PROMPT1_EVIDENCE/ (SPA shells for /, /login, /admin/login; py_results.txt; django_results.txt) |

---

## Authentication

| Test | Result | Evidence |
|---|---|---|
| Registration / sign-up available | **PASS** | Supabase /auth/v1/settings -> disable_signup:false, mailer_autoconfirm:true. POST /auth/v1/signup (fresh email) -> **200**, user auto-confirmed (confirmed_at returned), signup trigger created profiles row (username, theme, is_admin=false) |
| Log in (fresh UAT account) | **PASS** | POST /auth/v1/token?grant_type=password -> **200** with access_token (JWT, alg ES256), role=authenticated |
| Successful session | **PASS** | GET /auth/v1/user with bearer -> **200** (user.id + confirmed_at returned) |
| Invalid credentials | **PASS** | Wrong password -> **400** error_code=invalid_credentials; nonexistent email -> **400** same (no account-existence leak) |
| Expired / broken session failure | **PASS** | Tampered access token -> GET /auth/v1/user -> **401**; after POST /auth/v1/logout the same token is dead (**401**) |
| Log out | **PASS** | POST /auth/v1/logout (valid bearer) -> **204**; subsequent GET /auth/v1/user -> **401** |
| Log in again | **PASS** | Password grant after logout -> **200** (new session) |
| **Documented test-user login** | **FAIL** | kiranraja164@gmail.com / password123 -> **400** invalid_credentials. The account documented in SETUP_GUIDE.md does not authenticate against the live Supabase project |
| Refresh page / session persistence | **UNVERIFIED** | Requires a browser (client persists via localStorage + autoRefreshToken in src/integrations/supabase/client.ts - source indicates persistence; not live-confirmed) |
| Protected pages require auth | **PASS (server-side)** | ProtectedRoute (src/components/ProtectedRoute.tsx) redirects unauthenticated users to /login (source). Server-side: anonymous requests to Supabase REST and all Django Bearer endpoints return 401/empty (see API/Network) |

---

## User Access

Area assessment is based on (a) route -> component mapping in frontend/src/App.tsx, (b) live API availability of the data powering each area, (c) module compilation. In-browser visual rendering of each item is **UNVERIFIED** (no browser available) - the data/API layer below is live-tested.

| Area | Frontend route | Data source | Result | Evidence |
|---|---|---|---|---|
| Home / Dashboard | / (LandingRoute), /home, /dashboard | Supabase + Django unified home (/api/cassie/home/<id>) | **PARTIAL** | SPA loads (200). Landing/Dashboard modules compile (200). Django home API -> **401** (see Problems P0-1/P0-2) |
| Profile | /profile | Supabase profiles | **PASS (data)** | Page module 200; profiles query with auth -> **200** (own row returned: username, theme, is_admin=false) |
| Settings | /settings, /settings/profile | Supabase profiles update | **PASS (route)** | Module 200; profile row writable per RLS (Users can update their own profile) |
| Posts | /my-posts, /create | Supabase posts | **PASS (route/data)** | Module 200; posts query auth -> **200** (empty DB) |
| Search | /search | Supabase activity_search/profiles RPC | **PASS (route)** | Module 200; profiles searchable (anon policy exists) |
| Notifications | /notifications | Supabase notifications (realtime) | **PASS (route/data)** | Module 200; query auth -> **200** empty |
| Messages | /messages | Supabase messages, conversations | **PASS (route/data)** | Module 200; queries auth -> **200** empty |
| Friends / Relationships | /friends, /relationships | Supabase friend_requests, follows + Django /api/cassie/relationships | **PARTIAL** | Supabase tables -> 200; Django /relationships -> **401** |
| Groups | /groups, /guilds | Supabase groups/group_members + Django /api/cassie/guilds | **PARTIAL** | Supabase groups -> 200 empty; Django GET /api/cassie/guilds -> **401**; guilds/guild_members tables do **not** exist in Supabase (PostgREST 404 PGRST205) - guild data is Django-side only |
| Events | /events | Supabase events, event_attendees | **PASS (route/data)** | Module 200; events query auth -> **200** empty |
| Achievements | /achievements | Supabase achievements + Django kingdom-achievements | **PARTIAL** | Supabase achievements -> **200** (seeded rows exist: first_post etc.); Django achievements endpoint -> **401** |
| Memory | no dedicated route (Journey/Home) | Django /api/cassie/memories, dashboard/memory/<id> | **FAIL (API)** | GET /api/cassie/memories -> **401**; dashboard/memory/<id> -> **401** |
| Legacy | no dedicated route (Impact/Journey) | Django /api/cassie/legacy-books, legacy-projects, legacy-report/<id> | **FAIL (API)** | All -> **401** |
| Living Engine | /journey (LivingJourney) | Django /api/cassie/living-dashboard/<id>, quests/user/<id>, home/<id> | **FAIL (API)** | All -> **401** |
| Kingdom | /kingdom | Django /api/cassie/kingdom, kingdom/dashboard, seasons, world-events, discoveries, kingdom-status/<id> | **FAIL (API)** | All -> **401** |
| Wellbeing | no dedicated route (Home sections) | Django /api/cassie/mood-checks, wellbeing-dashboard/<id>, happiness-metrics | **FAIL (API)** | All -> **401** |
| Time Well Spent | /time-well-spent | Django /api/cassie/usage-sessions, daily-reflections | **FAIL (API)** | Module 200; both API -> **401** |
| Cassie | /cassie | Django POST /api/cassie/chat (+ Supabase cassie_chats) | **FAIL (API)** | POST /api/cassie/chat with valid Supabase JWT -> **401** Invalid or expired token |

**Module compilation sanity** (Vite dev transforms - all **200**): main.tsx, App.tsx, AuthContext.tsx, Login.tsx, Index.tsx, AdminLogin.tsx, Admin.tsx, SanctuaryExperience.tsx, Dashboard.tsx, Profile.tsx, MessagesPage.tsx, Notifications.tsx, SearchResults.tsx, ProfileSettings.tsx, Kingdom.tsx, LivingJourney.tsx, CassiePage.tsx, TimeWellSpent.tsx, FriendRequests.tsx, guilds/GuildsPage.tsx.

---

## Admin Access

| Test | Result | Evidence |
|---|---|---|
| /admin/login page loads | **PASS (HTTP)** | GET http://localhost:4173/admin/login -> **200** SPA shell (evidence route_admin_login_shell.html); AdminLogin.tsx compiles (200) |
| Documented admin login | **FAIL** | itsmekiranraja01@gmail.com / adminpass123 -> Supabase **400** invalid_credentials - no valid admin account is available on the live project |
| Admin dashboard rendered | **UNVERIFIED** | Login gate cannot be passed (no working admin credentials); Admin.tsx compiles (200) but never renders without auth |
| Refresh admin dashboard | **UNVERIFIED** | Requires valid admin session |
| Navigate admin sections (Users/Moderation/Reports/Audit/Analytics/Settings/Profile) | **UNVERIFIED** | Admin.tsx defines tabs correspondents/dispatches/reports/moderation_log/pressroom and queries profiles, posts, reports (source). No live session -> cannot exercise |
| Admin log out | **UNVERIFIED** | Requires valid admin session |
| Normal user blocked from admin-only pages | **PARTIAL** | AdminRoute (ProtectedRoute.tsx) redirects non-admin to /admin/login (source-level). Server-side: a regular user token receives **200 EMPTY** for reports, moderation_log, user_bans (no rows visible). Note: anon (no token) also receives **200 EMPTY** for the same tables, and admin role checks are **client-side only** (see Warnings) |

---

## API/Network

| Test | Result | Evidence |
|---|---|---|
| Supabase auth endpoints | **PASS** | /auth/v1/token 200/400, /auth/v1/user 200/401, /auth/v1/logout 204, /auth/v1/settings 200, /auth/v1/health 401 (without apikey - expected) |
| Supabase REST (Bearer + apikey) | **PASS** | profiles, posts, messages, conversations, notifications, follows, friend_requests, groups, events, achievements, likes, comments, cassie_chats -> **200** with authenticated token |
| Non-existent tables | **404** | guilds / guild_members -> PostgREST PGRST205 (hint: public.group_members) - guilds live in Django only |
| Django health endpoints | **PASS** | GET /api/cassie/health, /health/ready, /health/alive -> **200** (status healthy incl. DB connection) |
| Django Bearer-protected API | **FAIL** | **Every** authenticated endpoint (guilds, kingdom*, memories, legacy-*, living-dashboard, quests/user/*, home/<id>, wellbeing-*, usage-sessions, mood-checks, relationships, chat, ...) -> **401** {"error":"Invalid or expired token"} **even with a valid Supabase JWT** |
| No-token behaviour | **PASS** | GET /api/cassie/guilds (no header) -> **401** Authentication required; bad token -> **401** |
| Django root GET / | **FAIL** | -> **401** (global cassie.middleware.AuthenticationMiddleware guards every path, not just /api/cassie/*) |
| Django admin GET /admin/ | **FAIL** | -> **401** Missing authentication (same middleware scope issue) |
| CORS preflight from active frontend origin | **FAIL** | OPTIONS /api/cassie/guilds, Origin http://localhost:4173 -> Access-Control-Allow-Origin: **http://localhost:3000** (fallback; request origin not allowed) -> browser preflight fails. Origin http://localhost:8080 -> ACAO http://localhost:8080 (allowed) |
| CORS on actual responses | **WARN** | Non-OPTIONS responses receive **no** Access-Control-Allow-Origin header at all (middleware sets CORS only for OPTIONS); re-verification with auth blocked by 401 first anyway |
| 401/403/404/500 inventory | **RECORDED** | 401 (Django protected + invalid sessions), 400 (invalid creds / bad_json), 404 (Supabase root, guilds table), 405 (OPTIONS on guilds), 200 everything else. **No 500s observed**; no CORS/console errors observable without a browser |
| Console errors / failed in-browser requests | **UNVERIFIED** | No browser automation available |

---

## Confirmed Problems

Only directly observed on the live running application.

### P0-1 - Django backend rejects every valid Supabase JWT -> all Cassie/Kingdom features are dead
backend/.env has **no SUPABASE_JWT_SECRET** (verified; settings falls back to empty string), and the live project issues **ES256**-signed access tokens while cassie/auth.py validate_supabase_token() allows only **HS256**. Observed live: GET/POST /api/cassie/* with a freshly issued valid Supabase JWT -> **401** for all 40+ endpoints tested (see LIVE_UAT_PROMPT1_EVIDENCE/django_results.txt). Backend log:
```
SECURITY WARNING cassie.security: Invalid token: The specified alg value is not allowed
"GET /api/cassie/guilds HTTP/1.1" 401 37
```
Impact: Memory, Legacy, Living Engine, Kingdom, Guilds, Wellbeing, Time Well Spent, Cassie chat, Relationships - all user-facing areas powered by Django return 401 in the browser.

### P0-2 - CORS excludes the active frontend origin http://localhost:4173
CORS_ALLOWED_ORIGINS (backend/config/settings.py) lists 3000, 5173, 8080 and production domains - **not 4173**. Live preflight from Origin http://localhost:4173 returns Access-Control-Allow-Origin http://localhost:3000, which browsers reject. Frontend service clients (services/{kingdom,legacy,onboarding,wellbeing}Api.ts, livingEngine.ts, lib/memoryApi.ts) call http://localhost:8000/api/cassie/* **cross-origin** (VITE_API_URL/VITE_API_BASE unset -> localhost fallback), so all Django API calls fail at preflight from :4173.

### P0-3 - Documented test accounts do not exist / cannot authenticate
Both accounts from SETUP_GUIDE.md (user kiranraja164@gmail.com/password123, admin itsmekiranraja01@gmail.com/adminpass123) return **400 invalid_credentials**. **No working admin account exists**, so the entire Step-4 admin acceptance path is untestable, and the pre-seeded user flow cannot be validated. (A fresh sign-up via the public API succeeds - registration itself works.)

### P1 - Cassie AuthenticationMiddleware is global, not scoped to /api/cassie
MIDDLEWARE includes cassie.middleware.AuthenticationMiddleware site-wide; it bypasses only /api/cassie/health and /api/cassie/auth/, so GET / -> **401** and Django admin GET /admin/ -> **401**. The Django admin panel is unreachable for legitimate browser use.

---

## Warnings

- **Profiles are world-readable pre-auth.** RLS policy "Profiles are viewable by everyone" (USING true) lets anonymous (no token) API calls list **all** user profiles including is_admin, is_verified, avatar/bio, follower counts, created date (anon profiles -> 200 with rows). Admin/verified account enumeration surface.
- **Admin authorization is client-side only.** AdminRoute/AdminLogin check profiles.is_admin in the browser; direct REST read of reports/moderation_log/user_bans returns 200-empty for both anonymous and ordinary users (RLS effectively blocks current rows, but protection relies on policies, not server-side role enforcement).
- **SUPABASE_SERVICE_ROLE_KEY is mislabelled in .env**: the stored value decodes to a JWT whose role claim is "anon" (NOT service_role). Consumers expecting elevated privileges would silently get anonymous-level access.
- **Guilds tables absent in Supabase**: guilds/guild_members return PostgREST PGRST205; guild data lives entirely in Django (currently 401-blocked).
- **CORS header asymmetry**: the Cassie middleware sets Access-Control-Allow-Origin only on OPTIONS responses; real (non-preflight) responses carry no CORS headers, so any simple (non-preflighted) cross-origin read would also be blocked.
- **Frontend port mismatch**: vite.config.ts default port is 8080 (which IS in CORS allow-list), but the requested/tested port 4173 is not - easy to trip locally.
- Anonymous queries on reports/moderation_log/user_bans returned 200 [] - indistinguishable from "no rows" vs "RLS filtered"; no data exists to differentiate.

---

## Unverified

- **In-browser UI rendering**, visual state, console errors, 404 favicon/asset issues, navigation back/forward, and the loading/empty/error states of every page listed under User Access - no browser automation tool was available; these were not guessed.
- **Admin dashboard, sections, refresh, logout** - requires a valid admin account that does not exist (documented admin creds fail).
- **Page refresh / session persistence** in a real browser (source suggests localStorage + auto-refresh; not live-verified).
- **PWA offline behaviour / service-worker fallback** - dev server does not activate the service worker; the earlier "/login -> offline.html" defect could not be reproduced/verified in dev mode (/login returned the real SPA shell; offline.html exists in public/ and returns 200 directly).
- **Cassie chat streaming / OpenAI integration** - blocked at authentication (401) before the chat path; OPENAI key presence/validity not testable.
- **Email/SMS flows** (password reset, signup confirmation email) - mailer_autoconfirm is on; email sending not exercised.
- **Realtime channels** (notifications, messages, follows publications) - no browser to subscribe; REST layer only.

---

## TOP BLOCKERS

| # | Severity | Blocker |
|---|---|---|
| B1 | **P0** | SUPABASE_JWT_SECRET missing in backend/.env **and** algorithm mismatch (project signs ES256, Django validates HS256) -> **every** authenticated Django/Cassie API call returns 401 -> Memory, Legacy, Living Engine, Kingdom, Guilds, Wellbeing, Time Well Spent, Relationships and Cassie chat are all non-functional in the running app. |
| B2 | **P0** | CORS allow-list omits the active frontend origin http://localhost:4173 -> browsers reject all cross-origin calls to http://localhost:8000/api/cassie/* at preflight. |
| B3 | **P0** | No working test accounts: both documented accounts (user **and** admin) return 400 invalid_credentials -> the documented user flow and the **entire admin acceptance test (Step 4) are blocked**. |

---

*Report generated live against the running application. No source code, .env, database, migrations, or packages were modified during this test. Servers were started from the existing workspace because neither was running at test start (Django PID 23300 on :8000, Vite dev PID 14800 on :4173) and remain running.*

