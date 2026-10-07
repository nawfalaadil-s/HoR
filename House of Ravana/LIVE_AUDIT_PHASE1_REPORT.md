# House of Ravana — Phase 1 Live Audit Report

**Date:** 2026-09-26
**Scope:** Live Supabase project `rlrmllvnxioeiupclcdj` + local Django (`127.0.0.1:8000`) + built frontend
**Status:** NOT READY — 2 critical issues remain blocked on credentials the repository does not contain

Every finding below was reproduced against running code, not inferred from reading alone.
Reproduction used freshly created throwaway accounts only.

---

## 1. Verdict

| Area | Result |
|---|---|
| Authentication (Supabase ES256 → Django bridge) | Working |
| Cross-user data isolation (Cassie API) | **Was critically broken — fixed and verified** |
| Frontend API base resolution | **Was broken in production — fixed and verified** |
| Login / register / logout / Cassie chat | **Were 100% broken — fixed and verified** |
| Profile privilege escalation (Supabase) | **Confirmed exploitable — fix authored, NOT applied** |
| Committed JWT secret | **Confirmed leak — removed, rotation required** |
| Database migrations | 25 files, all parse clean |
| `manage.py check` / `pip check` / `tsc` / `vite build` | All pass |

**Two items cannot be completed here and block a READY verdict:**

1. `backend/supabase/migrations/24_privilege_escalation_hardening.sql` is authored and
   syntax-verified but **has not been applied**, because the repository contains no
   privileged Supabase credential.
2. The Supabase **JWT secret was committed to git** and must be rotated before deploy.

---

## 2. Critical findings fixed

### 2.1 IDOR — any user could read and write any other user's private data

**Severity:** Critical
**Impact:** Complete bypass of per-user isolation across the entire emotional-safety dataset.

Every `/api/cassie/` view takes the target account as a path segment or query parameter and
resolves it with `resolve_user_identifier()` (`backend/cassie/user_bridge.py:63`). Nothing ever
compared that value against the authenticated caller, so `@csrf_exempt` + `authenticate_api`
only ever proved *"this request came from some logged-in user"*.

Reproduced live:

- Victim `c2a0dc51-5331-4854-99b9-85980ff80257` created memory
  `09f75ab4-ba47-4c2d-8404-08d7ec3fad1c` (`SECRET-VICTIM-MEMORY`).
- Attacker `f1bc9690-247a-430e-9c22-afa06f110287` **read it** (HTTP 200).
- Attacker **created** memory `113a226e-3fac-4a7d-b68c-b3b43da94d61`
  (`INJECTED-BY-ATTACKER`) inside the victim's account; victim read it back.

**Fix** — `backend/cassie/middleware.py`, `AuthenticationMiddleware.process_view`.
Enforced centrally rather than in ~25 view functions, so new endpoints inherit it:

- Collects the claimed account from path kwargs, query string and JSON body
  (`user_id` / `userId` / `userid`).
- Resolves it and compares to `request.user`; mismatch returns **403 Forbidden**.
- `process_view` is used (not `process_request`) because URL kwargs only exist after
  resolution — this catches both `/impacts/metrics/<user_id>` and `?user_id=` forms.
- Body reads are wrapped in `try/except` so streamed/multipart uploads cannot crash the guard.
- Staff escape hatch: `is_staff` / `is_superuser`. Verified these are **only** settable in the
  database — `django_user_for_supabase_claims()` never sets them and roles come from
  `user.groups`, so no token can reach the bypass.

There are no legitimate cross-user endpoints: `is_staff`, `require_role` and
`require_permission` are defined but never used, so nothing regressed.

**Verification — every route in `urls.py` swept with two accounts:**

```
CROSS-USER LEAKS (must be empty): 0
blocked 403 (cross-user): 25 / 25
self-access 200 (regression):    21 / 25
```

The 4 non-200 self-access cases are legitimate JSON domain responses, not guard artefacts:
`quests/generate` → 404 "No suitable quests found", `legacy/pass` → 405 (POST-only),
`cassie-moment` → 400 "Unknown moment type", `real-world-impact` → 405 (POST-only).

---

### 2.2 Login, register, refresh, logout and Cassie chat were all returning 403

**Severity:** Critical (total feature outage)
**Impact:** Nobody could sign in, sign up, or talk to Cassie.

`backend/cassie/views.py` was the only view module in the project missing `@csrf_exempt`.
All eight other modules (`memory_views`, `wellbeing_views`, `legacy_views`, `kingdom_views`,
`kingdom_engine_views`, `living_engine_views`, `onboarding_views`,
`unified_living_experience_views`) decorate every view with it. Django's built-in
`CsrfViewMiddleware` therefore rejected these five POST endpoints with a raw **HTML** 403
page — not even a JSON error the frontend could render.

Measured before the fix:

| Endpoint | Before | After |
|---|---|---|
| `POST /api/cassie/auth/login` | 403 HTML | 401 `{"error":"Invalid credentials"}` |
| `POST /api/cassie/auth/register` | 403 HTML | validation error, JSON |
| `POST /api/cassie/auth/refresh` | 403 HTML | 401 `{"error":"Invalid or expired refresh token"}` |
| `POST /api/cassie/auth/logout` | 403 HTML | works |
| `POST /api/cassie/chat` | 403 HTML | reaches the view |

**Fix** — added `@csrf_exempt` to all five, matching the established project pattern. This is
the intended design: the project's own `CSRFProtectionMiddleware` is the CSRF strategy and
already exempts `/api/cassie/auth/` and any `Bearer` request.

---

### 2.3 Cassie chat returned HTTP 200 with a fabricated reply

**Severity:** High (silent data loss)

`backend/cassie/views.py` caught every OpenAI failure and returned
`{"reply": "Cassie is thinking. Ask again?"}` with **status 200**. The user's message was
never persisted and the client rendered a canned string as if Cassie had answered.

Measured live before the fix:

```
POST /api/cassie/chat -> 200 {"reply": "Cassie is thinking. Ask again?"}
cassie_chats rows in Supabase: 200 []      <- message silently discarded
```

**Fix** — now returns **503** with a real error. The frontend already checks `res.ok`
(`frontend/src/lib/apiAuth.ts`), so the failure surfaces instead of lying.

---

### 2.4 Five API clients pointed production at `localhost`

**Severity:** High

`wellbeingApi.ts`, `onboardingApi.ts`, `legacyApi.ts`, `kingdomApi.ts` and `livingEngine.ts`
defaulted to `http://localhost:8000`. In a user's browser that resolves to *their own
machine*, so Wellbeing, Onboarding, Legacy, Kingdom and Living Engine all failed in
production. `memoryApi.ts` already had the correct same-origin default.

Compounding it: `.github/workflows/frontend.yml:102` sets `VITE_API_BASE=/api`, but these four
files only ever read `VITE_API_URL` — so they ignored the CI value and fell through to
localhost.

**Fix** — all five now default to `/api/cassie` and read `VITE_API_BASE` first, falling back to
`VITE_API_URL` for compatibility. Verified against the built bundle:

```
PASS - no localhost:8000 in any built chunk
3 chunks reference /api/cassie
```

---

### 2.5 Live Supabase JWT secret was committed to git

**Severity:** Critical

`backend/.env.example:13` contained the real project signing secret:

```
SUPABASE_JWT_SECRET=[REDACTED_SECRET]
```

Line 12 of the same file read *"The value must never be committed to source control."*
Anyone with repository access could mint arbitrary valid Supabase tokens and impersonate any
user, including claiming admin via `profiles`.

**Fix** — replaced with a placeholder, added a rotation warning, and added the missing
`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` entries. Also fixed `CASSIE_RATE_LIMIT=10ss`,
which would have raised `ValueError` on `int()` at import and prevented boot.

> **Action required:** this secret is in git history. Rotation is mandatory —
> Supabase → Project Settings → API → JWT Secret. Removing it from the working tree does not
> remove it from history.

---

## 3. Critical finding NOT fixed — requires a privileged credential

### 3.1 Any user could make themselves admin

**Severity:** Critical — full platform takeover

Reproduced against the live database with a brand-new account:

```
PATCH /rest/v1/profiles  {"is_admin": true}   -> 200 OK
```

The elevated flag was **functional**, not cosmetic — with it set, `ban_user()` passed its
admin guard and proceeded to the target update (failing only on a foreign key). A new user
could also directly forge `is_verified`, `is_moderator`, `xp`, `level`, `followers_count`,
`posts_count` and `login_streak`:

```
xp=999999, level=99, followers_count=5000, posts_count=777, login_streak=3650  -> 200 OK
```

All test accounts were reverted to clean state immediately.

**Root cause** — a grant interaction, not a missing policy:

- `21_production_fixes.sql:343` grants **table-level** `UPDATE` on `public.profiles` to
  `authenticated`.
- `22_production_hardening.sql:927` adds a **column-level** grant for 7 safe columns.

In PostgreSQL these grants **union**. Adding a column grant does not narrow an existing table
grant, so every column stayed writable.

**Fix authored** — `backend/supabase/migrations/24_privilege_escalation_hardening.sql`
(22 statements, parses clean under the real PostgreSQL grammar via `pglast`):

1. `REVOKE UPDATE ON public.profiles` from `PUBLIC`/`anon`/`authenticated`, then re-grant
   exactly the 7 columns migration 22 intended.
2. Replace `update_user_role()` — the old guard was `IF NOT v_is_caller_admin THEN RAISE`.
   For an anonymous caller `auth.uid()` is NULL, the lookup finds nothing, and
   `NOT NULL` evaluates to NULL, so **the IF never fired**. Confirmed live: the anon call
   reached the UPDATE and only aborted on a `changed_by` NOT NULL constraint, with
   `new_state: {"is_admin": true, ...}` in the failure payload. Now rejects NULL callers
   explicitly and uses `COALESCE(..., false)`.
3. Recreate `admin_role_log_view` with `WITH (security_invoker = true)`. As a plain view it ran
   with its owner's privileges, bypassing the RLS on `admin_role_log` — a clean non-admin read
   the entire admin audit trail (5 rows) while the base table correctly returned 0.
4. `update_login_streak()` — any caller could advance any user's streak. Now self-only, with
   `auth.uid() IS DISTINCT FROM p_user_id` (which also rejects anonymous callers) and a
   `service_role` exemption.

**Regression safety** — no counter breaks, because every counter writer is `SECURITY DEFINER`
and therefore unaffected by caller-level grants: `update_posts_count()`,
`update_follow_counts()`, `award_xp()`, `award_game_xp()`, `update_login_streak()`.
Nothing in posts, likes, messaging, notifications or moderation is touched.

**Why it was not applied:** the repository has no privileged Supabase credential. The
`SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` is a JWT whose payload is `{"role":"anon"}` —
it is *not* a service-role key. I did not invent credentials. Applying migration 24 requires
either the SQL editor in the Supabase dashboard or a real service-role key.

Apply it with: `supabase db push` or paste into the dashboard SQL editor, then confirm with
the verification queries in section 7 of the migration.

---

## 4. Other confirmed findings

### 4.1 Cassie chat history never persists

`backend/cassie/views.py:52` reads `SUPABASE_SERVICE_ROLE_KEY`, but that value is an anon JWT
and `_supabase_request()` (line 95) swallows every exception and returns `None`. Writes to
`cassie_chats` are therefore blocked by RLS and fail silently — confirmed: `200 []` after
sending a message. Needs a genuine service-role key; cannot be fixed in code.

### 4.2 Django admin is unreachable

`AuthenticationMiddleware` demands a Supabase `Bearer` token on every path outside
`/api/cassie/health` and `/api/cassie/auth/`, so `/admin/` and `/admin/login/` return 401.
There is no moderation UI. Left as-is — narrowing this is a design decision, not an audit fix.

### 4.3 Secrets and local data are tracked in git

- `backend/.env` — tracked, contains credentials.
- `backend/db.sqlite3` — tracked, contains real user rows.
- **38 `.pyc` files** across `backend/` — tracked.

Added ignore rules to `House of Ravana/.gitignore` for `.env`, `*.sqlite3`, `__pycache__/`
and `*.py[cod]`, keeping `*.env.example` tracked. Already-tracked files stay tracked until
explicitly untracked:

```bash
git rm --cached backend/.env backend/db.sqlite3
git rm -r --cached backend/__pycache__ backend/cassie/__pycache__ \
  backend/cassie/migrations/__pycache__ backend/config/__pycache__
```

### 4.4 Unimplemented (dead) code — not user-reachable

`backend/cassie/real_world_bridge.py` contains hardcoded responses behind
`get_family_generations`, `get_mentorship_generations`, `get_preserved_creations`,
`get_wisdom_archives` and `get_kingdom_history_archive` (e.g. `{"family_members": [],
"generations": 1}`), with comments such as *"For now, return a placeholder"*.

These are **not** currently served: only `record_real_world_impact` is wired up, and
`unified_living_experience.py` — the module holding the only call to
`get_real_world_opportunities()` — is not imported by `urls.py`. The routed
`kingdom_home_unified` uses real `_orchestrate_*` methods.

Left unimplemented deliberately. Implementing them would mean inventing behaviour; they are
reported so they are not mistaken for working features.

### 4.5 Open items, not defects

- `settings.py` hardcodes SQLite and ignores Docker's `DATABASE_URL`. Switching engines is a
  migration-risk decision, not an audit fix.
- `docker-compose.yml` default DB password is `changeme-in-production`.
- Anonymous `SELECT` returns rows from `profiles`, `posts`, `comments`, `follows`, `groups`,
  `events`, `achievements`, `leaderboard_entries`. Profiles/posts appear intentionally public;
  `comments` and `follows` are worth a product decision.
- `frontend.yml:48` sets `VITE_API_BASE=http://localhost:8000` for the dev job — fine locally,
  but do not reuse that value for a production build.

---

## 5. Files changed

| File | Change |
|---|---|
| `backend/cassie/middleware.py` | Added `OWNERSHIP_FIELDS`, `process_view` ownership guard, `_claimed_identifiers` |
| `backend/cassie/views.py` | `@csrf_exempt` on 5 POST views; chat failure returns 503 not a fake 200 |
| `backend/supabase/migrations/24_privilege_escalation_hardening.sql` | **New** — 4 privilege fixes |
| `backend/.env.example` | Removed live JWT secret, fixed `10ss`, added missing keys |
| `House of Ravana/.gitignore` | Ignore `.env`, `*.sqlite3`, `__pycache__/`, `*.py[cod]` |
| `frontend/src/services/wellbeingApi.ts` | Same-origin `/api/cassie` default, `VITE_API_BASE` |
| `frontend/src/services/onboardingApi.ts` | Same-origin `/api/cassie` default, `VITE_API_BASE` |
| `frontend/src/services/legacyApi.ts` | Same-origin `/api/cassie` default, `VITE_API_BASE` |
| `frontend/src/services/kingdomApi.ts` | Same-origin `/api/cassie` default, `VITE_API_BASE` |
| `frontend/src/services/livingEngine.ts` | Same-origin `/api/cassie` default |

---

## 6. Verification performed

```
python manage.py check      ->  System check identified no issues (0 silenced).
python -m pip check         ->  No broken requirements found.
tsc --noEmit                ->  exit 0, no diagnostics
vite build                  ->  built in 8.62s, exit 0, PWA service worker generated
git diff --check            ->  clean (no whitespace errors)
pglast parse migration 24   ->  PARSE OK, 22 statements
pglast parse all 25 migrations ->  all ok
```

Live re-test after the fixes:

```
PASS  cross-user GET/POST blocked on memories, mood-checks, usage-sessions
PASS  cross-user leaks across all 25 user-scoped routes: 0
PASS  self-access still 200 on 21/25 (4 legitimate domain responses)
PASS  auth/login, auth/refresh, chat no longer return HTML 403
PASS  anonymous still 401, invalid token still 401, /auth/me still 200
PASS  no localhost:8000 in any built chunk
```

---

## 7. Before this can be called READY

1. **Rotate the Supabase JWT secret.** It is in git history. Non-negotiable.
2. **Apply `24_privilege_escalation_hardening.sql`**, then confirm a fresh user can no longer
   set `is_admin`, and that `update_user_role` / `admin_role_log_view` /
   `update_login_streak` are closed to non-admins and anonymous callers.
3. **Provision a real `SUPABASE_SERVICE_ROLE_KEY`** so Cassie chat history persists.
4. **Untrack** `backend/.env`, `backend/db.sqlite3` and the `__pycache__` directories.
5. **Re-audit** any endpoint added after this report — the ownership guard covers routes
   automatically, but new Supabase RPCs need the same manual review.
6. Decide whether anonymous `SELECT` on `comments` and `follows` is intended.

Items 1–3 are credential-gated and were deliberately not faked.
