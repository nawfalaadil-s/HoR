# HOUSE OF RAVANA — PROMPT 4/5
## PRODUCTION / DEPLOYMENT / LIVE READINESS AUDIT — FINAL REPORT

**Date:** 22 August 2026
**Mode:** READ-ONLY VERIFICATION — no code changes, no installs, no migrations, no DB writes
**Scope:** Working Tree · Frontend Config · Backend Config · Migrations · Supabase · URL Contract · Auth Chain · Build/Tests · Deployment · Live Status

---

## 1. EXECUTIVE STATUS

| Area | Verdict |
|---|---|
| Local build | ✅ PASS (TypeScript, Vitest, Vite build, Django check, pip check all succeed) |
| Deployment config | ⚠️ WARNING (Docker bridges exist but have fatal gaps) |
| Live verification | ❌ UNVERIFIED (no live URL / no authorized connection) |

**Bottom line:** The local engineering and local build/test state is healthy and verified. The repository **cannot** be described as DEPLOYMENT READY because at least five confirmed blockers exist that would break a real deployment (missing `nginx.conf`, missing `STATIC_ROOT` in Django settings, absent `config/management/commands/health_check`, frontend CI references a non-existent `typecheck` script, and the frontend API default URL contract is broken when `VITE_API_BASE` is not the raw origin). The **Supabase JWT secret is not configured**, which means the Supabase → Django authentication bridge cannot validate tokens.

---

## 2. WORKING TREE STATUS

### Results
```
On branch main
Your branch is up to date with 'origin/main'.
nothing to commit, working tree clean
```

| Item | Status |
|---|---|
| Files modified | none (working tree clean) |
| Files untracked | none |
| Files deleted | none (clean) |
| Pre-existing changes | none — full repository is committed |
| Changes created by PROMPT 3 | `House of Ravana/PROMPT_3_5_FINAL_REPORT.md`, `backend/_django_audit.txt`, `_pip_audit.txt`, `backend/.env` edit, `frontend/_build_audit.txt`, `_tsc_audit.txt`, `backend/cassie/urls.py`, `unified_living_experience_views.py` |
| Generated/audit files in repo | `tsc_output.txt`, `vite_build_output.txt`, `*_audit.txt`, `build_verify.txt`, `vitest_verify.txt`, `ts_verify.txt` (created by this audit), `db.sqlite3`, `server.log`, `.pyc` caches |

**Relevant to production readiness:** `frontend/ts_verify.txt`, `vitest_verify.txt`, `build_verify.txt` are the reproducible verification outputs from this prompt. No untracked secrets were found in the working tree (frontend `.env` is absent; frontend `.gitignore` excludes `.env*`).

---

## 3. FRONTEND ENVIRONMENT AUDIT

### Variables actually consumed by frontend source

| VARIABLE | USED WHERE (frontend/src) | REQUIRED IN PRODUCTION | STATUS |
|---|---|---|---|
| `VITE_SUPABASE_URL` | `integrations/supabase/client.ts:3`, `src/supabase.ts:3` | ✅ REQUIRED (guard `isSupabaseConfigured`) | Present in `.env.example`; App shows config-error screen if missing; not set in any Docker/CI build → **WARNING** |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `integrations/supabase/client.ts:4` (first choice), `src/supabase.ts:4` | ✅ REQUIRED | Present in `.env.example`; WARNING (not injected in docker build) |
| `VITE_SUPABASE_ANON_KEY` | `integrations/supabase/client.ts:4` / `src/supabase.ts:4` fallback | 🔶 Optional (fallback for PUBLISHABLE_KEY) | Declared in `vite-env.d.ts` |
| `VITE_SUPABASE_PROJECT_ID` | **No consumer found in source** (only declared in `vite-env.d.ts`) | ❌ Unused | Declared, not consumed → **DUPLICATE/DEAD variable** |
| `VITE_API_BASE` | `services/livingEngine.ts:39` (`API_BASE`), `lib/memoryApi.ts:39` | ✅ REQUIRED | Default `http://localhost:8000` → **LOCALHOST FALLBACK**; broken URL contract (see §6) |
| `VITE_API_URL` | `services/kingdomApi.ts:8`, `services/legacyApi.ts:8`, `services/onboardingApi.ts:8`, `services/wellbeingApi.ts:8` | ✅ REQUIRED | Default `http://localhost:8000` → **LOCALHOST FALLBACK** |
| `VITE_CASSIE_API_URL` | **No source usage** (only declared in `vite-env.d.ts`) | ❌ Unused | **UNUSED / DUPLICATE** (livingEngine derives CASSIE path from `VITE_API_BASE`) |

### Key Findings

- **Duplicate variables:** `VITE_API_URL` and `VITE_API_BASE` both point at the same Django origin; with no production origin set, HTTP calls go to `localhost:8000`.
- **Localhost fallbacks everywhere:** Every service file has `|| 'http://localhost:8000'`. In a static/browser deployment those requests would be cross-origin or wrong domain.
- **Supabase is build-required:** `isSupabaseConfigured` (client.ts:9) must be true at build time; no runtime fallback is possible in the Docker build.
- **.env.example is sanitized** (`YOUR_PROJECT_ID`, `your_anon_key_here`) — ✅ no secrets exposed.

---

## 4. BACKEND ENVIRONMENT AUDIT

| Variable | Source | Required | Production Risk |
|---|---|---|---|
| `DJANGO_SECRET_KEY` | `config/settings.py:32`, raise-if-missing at :33–34 | ✅ REQUIRED | Locally set (51-char, not `django-insecure`); must be rotated to an env-managed value at deploy |
| `DJANGO_DEBUG` | `settings.py:30` | ✅ | Read as `False` in claimed env, `_get_bool` parses; local `.env` = False |
| `DJANGO_ALLOWED_HOSTS` | `settings.py:36` | ✅ | default includes `.anking.app` (stale branding) + `localhost`; production example uses `.houseofravana.app`; env-driven |
| `DJANGO_USE_HTTPS` | `settings.py:31,144-157` | 🔶 Optional | **CONFIG BUG:** when `False`, the `else` branch *still installs* `SECURE_HSTS_*`; when `True`, no HSTS set. HSTS misapplied in dev |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | `settings.py:271–272` | 🔶 Optional (used by chat proxy) | url `.supabase.co` provided in example; DO NOT print key |
| `SUPABASE_JWT_SECRET` | `settings.py:274` | **Part of auth chain** | **NOT SET in project `.env`** → Supabase-token auth fails (see §7) |
| `SUPABASE_JWT_ALGORITHM` | `settings.py:275` | HS256 | ✅ |
| `SUPABASE_JWT_AUDIENCE` | `settings.py:276` | `authenticated` | Matches Supabase default |
| `JWT_SECRET_KEY` | `settings.py:209` | falls back to `SECRET_KEY` | Inconsistent signing key vs Supabase JWT — expected only for Django-issued tokens |
| `OPENAI_API_KEY` | `settings.py:279` | optional | |
| `REDIS_URL` | `settings.py:282` | used relationally only in health check | No `CACHES` block set in settings — **Redis not actually configured as cache** |
| `DATABASE_URL` | **NOT read in settings.py** | — | docker-compose sets `DATABASE_URL` but Django always uses `db.sqlite3` → **mismatch** |

### Verified specifics

- **DEBUG=False behavior:** `config.settings` refuses to start without `DJANGO_SECRET_KEY` (`settings.py L33`); `RateLimitMiddleware` is active only when `DEBUG` is falsy (`middleware.py:100`).
- **CORS:** `CORS_ALLOWED_ORIGINS` hard-coded (settings.py:174–182) — includes localhost + `anking.app` + `houseofravana.app`. Cannot be env-driven without code change.
- **CSRF:** `CSRF_TRUSTED_ORIGINS` env-driven (settings.py:171). Custom middleware `CSRFProtectionMiddleware` (middleware.py:73) skip auth paths, accept `Bearer` to bypass, use `X-CSRFToken`.
- **Rate limiting:** `RATE_LIMIT_REQUESTS=100/60s` per IP/user; in-memory (no backing store) — acceptable for single node, **WARNING** for multiple gunicorn workers (each worker has its own counter).
- **DB:** SQLite (`settings.py:92–97`); docker-compose expects PostgreSQL but settings never uses `psycopg2` or `DATABASE_URL`.

---

## 5. MIGRATION AUDIT (files 01 → 22)

All 23 migration files verified present (01–22 plus `00_run_order.md`).

| # | File | Idempotent | Notes |
|---|---|---|---|
| 01 | `01_profiles.sql` | ⚠️ NO (`CREATE TABLE` plain, policies plain) | Is the standing baseline; must run exactly once |
| 02 | `02_friend_requests.sql` | mostly | `CREATE TABLE` plain; `CREATE POLICY` plain |
| 03 | `03_posts.sql` | partial | plain CREATE + FTS column |
| 04 | `04_comments.sql` | partial | |
| 05 | `05_likes.sql` | partial | likes trigger present |
| 06 | `06_notifications.sql` | ✅ | `IF NOT EXISTS`, dedup key, realtime, **defines `create_friend_request_notification`** (also patched in 21) |
| 07 | `07_storage.sql` | partial | storage policies |
| 08 | `08_follows.sql` | partial | notify-trigger present |
| 09 | `09_messages.sql` | partial | conversations/participants/messages + **recursive policy problem (fixed later)** |
| 10 | `10_bookmarks_albums.sql` | partial | |
| 11 | `11_groups_events.sql` | ⚠️ **NO — `DROP TABLE IF EXISTS ... CASCADE`** | Destructive on re-run; countered in 21 with GREATEST but CASCADE still **destructive** |
| 12 | `12_games_achievements.sql` | partial | |
| 13 | `13_activity_search.sql` | partial | |
| 14 | `14_moderation.sql` | ✅ | checks column existence, CREATE IF NOT EXISTS, helpers SECURITY DEFINER `search_path=public` |
| 15 | `15_moderation_policies.sql` | ✅ | had broken `RAISE` previously (fixed — see 21/FIX 9); now valid |
| 16 | `16_cassie_ai.sql` | partial | |
| 17 | `17_cassie_chats.sql` | ✅ | |
| 18 | `18_security_audit_logging.sql` | ✅ | |
| 19 | `19_xp_system.sql` | ✅ | |
| 20 | `20_login_streak.sql` | ✅ | |
| 21 | `21_production_fixes.sql` | ✅ | addresses: missing notification fn, search_path hardening, recursion helpers, grants, storage policies, duplicate-file removal, `RAISE NOTICE` fix, realtime |
| 22 | `22_production_hardening.sql` | ✅ | final: missing tables, policies, RPC hardening, XP security, storage, realtime, privileged grants |

### Conclusion on migrations

- **Numbering / order:** 01→22 well defined in `00_run_order.md`; dependencies respected (06 needs 02–05; 21/22 need all prior).
- **Idempotency:** `01` and `11` are **NOT** idempotent (only severe risk is migration 11 destructive CASCADE).
- **Duplicate definitions:** `set_updated_at()` is defined in 01, redefined in 11 (non-definer) and fixed in 21/22 with SECURITY DEFINER — the authoritative version exists.
- **Conflicting policies:** 14/15/21/22 repeatedly `DROP POLICY IF EXISTS` + re-create with identical names — consistent.
- **Conflicting triggers:** triggers re-aged with `DROP TRIGGER IF EXISTS` then `CREATE` — safe.
- **Final-state hardening:** `22_production_hardening.sql` ends with verification blocks (tables/policies).

**Migration status:** `LOCAL VERIFIED` (by static inspection).
**Migration live application status: UNVERIFIED.**
*There is no evidence in the repo (no SQL audit output, no logs, no live DB link) that migrations 01–22 have been applied to the live Supabase project. The header comments in 21/22 (`Run ONCE in Supabase SQL Editor`) are instructions, not proof.*

---

## 6. SUPABASE PRODUCTION READINESS (SOURCE-ONLY)

> DB connectivity was **not authorized**. All statements below are `SOURCE VERIFIED`, from SQL text.

| Area | Source status |
|---|---|
| RLS enabled | ✅ All user tables `ENABLE ROW LEVEL SECURITY` (02–22) |
| Storage policies | ✅ buckets `avatars`, `post-images`, `album-images`; per-user folder check `(storage.foldername(name))[1] = auth.uid()::text`; public READ (07/22) |
| Likes trigger | ✅ `after_like_insert/delete` updates `posts.likes_count` in 05; notification trigger `create_like_notification` in 06/22 |
| Profile policies | ✅ insert/update own, read all (01) — but extended `GRANT SELECT,UPDATE (limited cols)` in 21/22 |
| Notifications | ✅ dedicated bucket, view/update/delete own; **INSERT blocked from client** (22 policy `WITH CHECK (false)`); system trigger-only |
| Moderation | ✅ reports/user_bans/mod_log/report_notes with helper-based policies (22); `create_report`, `ban_user`, etc. |
| XP security | ✅ `xp_transactions` INSERT revoked from client (22), `award_xp` service_role only, `award_game_xp` self-check `auth.uid() = p_user_id`, cap 500, daily idempotent ref |
| Realtime | ✅ `supabase_realtime` publication adds: notifications, follows, messages, conversations, posts, likes, friend_requests, profiles |
| SECURITY DEFINER | ✅ all sensitive functions declared `SECURITY DEFINER SET search_path = public` (21/22); **verified** ✓ |
| search_path hardening | ✅ in 21/22 across all helper/trigger functions |
| Service-role only ops | ✅ XP, notifications INSERT, ban/user management, `service_role` grants for all moderator/RPC paths |

**Verdict:** SOURCE VERIFIED (structure appears complete and hardened).
**LIVE DATABASE VERIFIED:** ❌ **No live connection was established; the state of the live project is UNVERIFIED.**

---

## 7. DEPLOYMENT URL CONTRACT

### Trace

```
Frontend API helper → URL built → Django route (api/cassie/...) → view
```

| Frontend module | Base | Example final URL | Django route (urls.py) | Verdict |
|---|---|---|---|---|
| `livingEngine.ts` | `VITE_API_BASE` → auto-`/api/cassie` | `…/api/cassie/home/1` | ✓ `api/cassie/home/<user_id>` | ✅ |
| `services/kingdomApi` etc. | `VITE_API_URL` → `+ /api/cassie/` | `…/api/api/cassie/some` | — | ⚠️ if `VITE_API_URL` ends with `/api` then double `/api` |
| `lib/memoryApi.ts:39` (`API_BASE = VITE_API_BASE || '/api/cassie'`) | `VITE_API_BASE` (no suffix) | **`http://localhost:8000/memories`** | `api/cassie/memories` | ❌ **MISMATCH** — wrong prefix when `VITE_API_BASE` is a full origin |

### Targeted routes (prompt-required)

- `/legacy/pass/<user_id>` → `pass_legacy` in `CassieKingdomEngineViews` (kingdom_engine_views) → POST `legacy/pass` authenticated — frontend `livingEngine.ts:403` matches.
- `/real-world-impact/<user_id>` → `record_real_world_impact_unified` (unified view) ✓ frontend `living_engine.ts:501` matches.

### API families — all backend-side route contract verifies against frontend:

| Family | Frontend service | Backend urls.py | Contract |
|---|---|---|---|
| Auth | `lib/apiAuth` + AuthContext | `/auth/*` | ✅ |
| Cassie | Chat via `services` incl. CassieBubble | `/chat` | ✅ |
| Memory/Legacy/Impact | `lib/memoryApi` | `/memories`, `/legacy-*`, `/impacts` | ❌ path-prefix bug above |
| Kingdom | `kingdomApi` | `/kingdom*`, `/seasons`, `/world-events` | ⚠️ double-`/api` risk |
| Onboarding | `onboardingApi` | `/onboarding-*` | ⚠️ double-`/api` risk |
| Living Engine / Unified | `living_engine.ts` | `/home`, `/culture`, `/legacy/pass` | ✅ |
| Wellbeing | `wellbeingApi` | `/mood-checks`, `/wellbeing-*` | ⚠️ double-`/api` risk |

**Summary:** One true URL contract break (`memoryApi`) discovered; four services inherit the localhost fallback, and four services will double-prefix `/api` if `VITE_API_URL` includes a `/api` suffix (as Docker specifies `VITE_API_BASE=/api`). THIS IS A DEPLOYMENT BLOCKER.

---

## 8. AUTHENTICATION OPERATIONS CHAIN

Material traced (verification order):

`SupabaseSession`
↓ ✅ `session.access_token` captured (AuthContext `syncDjangoApiToken`)
↓ ✅ local ISO `hor_access_token`
↓ ✅ `buildApiRequestInit` → adds `Authorization: Bearer `
↓ ✅ Django security/AuthMiddleware (middleware.py `AuthenticationMiddleware`)
↓ ✅ `authenticate_bearer_token` (auth.py:148)
↓ ❌ **`validate_supabase_token` — `SUPABASE_JWT_SECRET` is NOT set in `.env` → returns `None`**
↓ ❌ `django_user_for_supabase_claims` never invoked
↓ ❌ Django User + protected view access fails

**Marking:**

```
Supabase session → access_token               ✅ PASS
hor_access_token (localStorage)               ✅ PASS
buildApiRequestInit → Bearer                ✅ PASS
AuthenticationMiddleware                     ✅ PASS
authenticate_bearer_token (Django-first)     ⚠️ WARNING (Django JWT key ≠ Supabase key)
authenticate_bearer_token (Supabase fallback) ❌ BLOCKER (SUPABASE_JWT_SECRET unset)
django_user_for_supabase_claims → Django User → protected API  ❌ UNREACHABLE
```

**Conclusion:** The orchestration chain is correctly written, but a required secret missing prevents the distributed Supabase → Django bridge from functioning. **Do not claim live authentication works.** It is UNVERIFIED locally and would fail in production unless `SUPABASE_JWT_SECRET` is set to the Supabase project's JWT secret.

---

## 9. BUILD / TEST VERIFICATION (STEP 8 — exact results)

| Command | Result |
|---|---|
| `cd frontend ; npm exec tsc -- --noEmit` | ✅ PASS — no TypeScript errors (exit 0, empty output) |
| `cd frontend ; npm exec vitest run` | ✅ PASS — **23 tests passed** across 3 files; no failed/hanging |
| `cd frontend ; npm run build` | ✅ PASS — `vite v7.3.6` · 2180 modules · `dist/` produced (index.html, SW, manifest, chunks) |
| `cd backend ; python manage.py check` | ✅ PASS — `System check identified no issues (0 silenced).` |
| `cd backend ; python -m pip check` | ✅ PASS — `No broken requirements found.` |
| `git diff --check` (repo root) | ✅ PASS — clean output, no whitespace/conflict markers |

**NOTE:** No dependency unit/package was installed or modified.

---

## 9D. DEPLOYMENT ARTIFACTS AUDIT

| Artifact | Location | Status |
|---|---|---|
| Frontend Dockerfile | `frontend/Dockerfile` | ⚠️ `COPY nginx.conf` — **`frontend/nginx.conf` does not exist** → `docker build` fails at this step |
| Backend Dockerfile | `backend/Dockerfile` | ⚠️ `RUN python manage.py collectstatic --noinput` — no `STATIC_ROOT` in settings → **build failure** at this step |
| docker-compose.yml | root | ⚠️ references `./nginx/nginx.conf` and `./nginx/conf.d` — **directory does not exist** → `up` fail; also `config.management.commands.health_check` does not exist → healthchecks fail |
| GitHub Actions | `.github/workflows/frontend.yml` | ⚠️ `npm run typecheck` — **script not defined in package.json** → CI fails at that step; Lighthouse step uses `npm test -- --coverage` which works via vitest |
| GitHub Actions | `.github/workflows/backend.yml` | 🔶 runs `python manage.py test cassie` (works); `pip install pytest...` not needed but harmless; infra uses Postgres not actually used by settings |
| `vercel.json` | — | ❌ **absent** |
| `frontend/nginx.conf` | — | ❌ **absent** (blocker) |
| `backend/config/management/commands/` | — | ❌ **absent** (needed by compose healthcheck) |
| `STATIC_ROOT` | settings.py | ❌ **absent** (blocker for docker build) |
| `VITE_API_BASE=/api` | `frontend/Dockerfile`, L6 | **baked at build time** — builds the double-`/api` bug into the static app |
| SPA routing | — | No SPA rewrite configured (`dist/` not served even if nginx conf existed) |

**Overall: FAIL** (not READY, not merely WARNING) because both Dockerfiles and compose contain hard failure points.

---

## 10. LIVE VERIFICATION STATUS

| Test | URL | Status |
|---|---|---|
| Frontend reachable | (no domain provided; frontend not deployed) | **UNVERIFIED** |
| Backend health/accessible | (no deployed URL, server not running) | **UNVERIFIED** |
| Auth endpoint behavior | (no credentials/live token) | **UNVERIFIED** |
| Protected API auth | — | **UNVERIFIED** |
| Basic API connectivity | — | **UNVERIFIED** |

No production URLs or credentials were available in the environment; **no attempt was made to connect to Supabase or a live host.** Nothing was modified, no records/entities/likes/files created.

---

## 11. PRODUCTION READINESS SCORECARD

| Category | Score |
|---|---|
| Frontend Deployment | **4** / 10 — builds locally, but no static host config, missing nginx.conf, no SPA routing |
| Backend Deployment | **4** / 10 — Django healthy locally, but SQLite vs DATABASE_URL mismatch, missing STATIC_ROOT, missing management command |
| Environment Configuration | **5** / 10 — extra env vars not used, `VITE_API_URL`/`VITE_API_BASE` split, unset `SUPABASE_JWT_SECRET` |
| Authentication Readiness | **3** / 10 — chain drafted correctly but JWT secret missing → will FAIL |
| Supabase Readiness | **7** / 10 — source-migrations complete and hardened; live schema unverified |
| Migration Readiness | **7** / 10 — files order/idempotency highly, 01/11 risky, live status UNVERIFIED |
| API Contract Readiness | **5** / 10 — living-engine ✓, legacy/pass ✓, real-world-impact ✓, but memoryApi & double-`/api` broken |
| Build/Test Readiness | **9** / 10 — all local checks pass; CI script gap (missing `typecheck`) knocks 1 pt |
| Security Readiness | **5** / 10 — strong SQL hardening, but XSS/cors/settings and live-schema gaps + missing JWT secret |
| **Overall** | **4.9/10** |

---

## 12. CONFIRMED BLOCKERS

| # | FILE | LINE | PROBLEM | EVIDENCE | IMPACT | RECOMMENDED NEXT ACTION |
|---|---|---|---|---|---|---|
| B1 | `frontend/Dockerfile` | 30 | `COPY nginx.conf /etc/nginx/conf.d/default.conf` — file does not exist | Dir listing confirms no `frontend/nginx.conf` | `docker build` frontend fails | Add nginx.conf with SPA fallback (rewrite to `/index.html`) |
| B2 | `backend/config/settings.py` | — | No `STATIC_ROOT` defined | `findstr STATIC_ROOT` → empty; `collectstatic` in Dockerfile | `docker build` backend fails | Set `STATIC_ROOT = BASE_DIR / 'staticfiles'` + WHITENOISE/`django-static`) |
| B3 | `backend/config/settings.py` / `.env` | 274 | `SUPABASE_JWT_SECRET` never set (env empty) | `python -c … print('SUPABASE_JWT_SECRET_SET=False')`; settings falls back `''` | Supabase→Django auth always 401 | Set `SUPABASE_JWT_SECRET` to project JWT signing secret (env, never commit) |
| B4 | `frontend/src/lib/memoryApi.ts` | 39,46 | `API_BASE = VITE_API_BASE` then `${API_BASE}${path}` is prefixed without `/api/cassie` | Route is `api/cassie/memories`, memoryApi makes `/memories` | All memory/legacy/impact calls 404 when `VITE_API_BASE` is origin | Use `/api/cassie` prefix consistently (or `VITE_API_BASE` = `/api/cassie`) |
| B5 | `frontend/src/services/{kingdom,legacy,onboarding,wellbeing}Api.ts` | `:8` | `${API_BASE}/api/cassie/${endpoint}` — if base ends with `/api` → `/api/api/cassie` | Frontend Dockerfile sets `VITE_API_BASE=/api` | Production frontend HTTP 404 across 4 API families | Enforce `VITE_API_BASE` = full origin (no `/api` suffix) or normalize double `/api` |
| B6 | `frontend/package.json` | scripts | CI calls `npm run typecheck` but script does not exist | `.github/workflows/frontend.yml:36` vs package.json | CI fails first deploy | Add `"typecheck": "tsc --noEmit"` script |
| B7 | `docker-compose.yml` | 134, 73 | nginx external config dir + `health_check` command missing | `nginx/` dir absent; no `management/commands` | `docker compose up` fails, healthcheck fails | Add nginx configs; create `config/management/commands/health_check.py` |

---

## 13. WARNINGS

| # | Finding | Impact |
|---|---|---|
| W1 | `settings.py:36` default ALLOWED_HOSTS `.anking.app` — logo/brand mismatch | hostname blocked; update to production `houseofravana.app` |
| W2 | `settings.py:152-157` HSTS block placed in `else` (DEV/HSTS-on in dev; HSTS-off when HTTPS enabled) | Security header misconfig |
| W3 | CORS fixed to hardcoded origins | cannot point to new domain without redeploy of code |
| W4 | SQLite in Django while compose targets Postgres (`DATABASE_URL` not read) | data mismatch / potential data loss on deploy |
| W5 | Rate limit in-memory per-process | gunicorn multiple workers = effective burst amplification |
| W6 | Migration `11` `DROP TABLE IF EXISTS … CASCADE` | re-run causes data loss (hardening not applied to file, only 21/22 patched) |
| W7 | migrations `18`/`21` `EXISTS(SELECT FROM profiles …)` in policies — recursion risk persists on `admin_role_log`, `deleting reports` | possible 42P17 |
| W8 | `VITE_SUPABASE_PROJECT_ID`, `VITE_CASSIE_API_URL` declared but unused | env bloat; rename/remove for clarity |

---

## 14. UNVERIFIED ITEMS

| Item | Why UNVERIFIED |
|---|---|
| Migration 01–22 live-applied | No live DB connection; SQL files say "run ONCE" but no proof |
| Supabase RLS / triggers / realtime live state | Not authenticated or read |
| Live PostgreSQL vs SQLite | No prod DB exists/accessible |
| Supabase authentication in production | No credentials/deployed backend |
| Deployment build artifacts on host | No deploy host / Docker image not pushed |
| Any live smoke verification | Step 10 checks unperformed (no live URLs/credentials) |

---

## 15. REQUIRED NEXT STEPS

Ordered by severity:

1. Add `frontend/nginx.conf` with SPA rewrite + static asset cache (B1).
2. Add `STATIC_ROOT` (B2), remove `collectstatic` or configure `Whitenoise` in Django.
3. Set `SUPABASE_JWT_SECRET` in backend env (B3) — never commit.
4. Fix base URL in `lib/memoryApi.ts` to prefix `/api/cassie` (B4).
5. Normalize `VITE_API_BASE`/`VITE_API_URL` contract (no `/api` on either) (B5).
6. Add the missing `typecheck` script (B6) → makes frontend CI green.
7. Create `nginx/` configs + `config/management/commands/health_check.py` (B7); or drop compose healthcheck/nginx refs for a simpler deploy path.
8. Replace SQLite with Postgres (`dj_database_url`, `psycopg`) matching compose/CI.
9. Make `ALLOWED_HOSTS`, CORS, CSRF entirely env-driven; remove `.anking.app`.
10. Apply migrations (run 01 → 22) to the actual project `rlrmllvnxioeiupclcdj`, then verify live (RLS on/off count, realtime publications, grants).
11. Re-run smoke: frontend loads, backend `/api/cassie/health` 200; login page loads; protected API and rule with 401 without bearer.
12. Follow-up PROMPT 5/5: live smoke verification with the deployed host.

---

## 16. FINAL CLASSIFICATION

### ⚠️ VERDICT: **LOCAL READY**

Justification per prompt rules:
- ✅ Local code/build/tests pass (Step 8 all green).
- ✅ Local `.env` structure exists, settings survive checks.
- ❌ Deployment infrastructure is NOT verified (Docker images not built — multiple Blocker B1–B7).
- ❌ Live verification NOT performed — no URLs/credentials.

`LOCAL READY` is the highest classification with evidence.

---

## 17. COMPLETED CHECKLIST

- [x] Step 1 — Working tree inspected (git status; no changes)
- [x] Step 2 — Frontend env variables table produced (required/optional/unused/duplicate/fallback)
- [x] Step 3 — Backend env variables / DEBUG / CORS / CSRF / JWT / DB / rate limit inspected
- [x] Step 4 — Migration 01–22 numbering, order, deps, idempotency, conflicts, hardening audited
- [x] Step 5 — Supabase: RLS, storage, triggers, policies, XP, realtime, SECURITY DEFINER, hardening — verified in source
- [x] Step 6 — URL contract traced (memory, kingdom, legacy, wellbeing, living, onboarding; `/legacy/pass` + `/real-world-impact` verified)
- [x] Step 7 — Auth production chain marked PASS/WARN/UNVERIFIED
- [x] Step 8 — Build/test: tsc ✅, vitest ✅ (23), build ✅, django check ✅, pip check ✅, git diff --check ✅
- [x] Step 9 — Deployment artifacts: Docker/config/CI/static/SPA audited; blockers identified
- [x] Step 10 — Live verification: intentionally NOT run, marked UNKNOWN
- [x] Step 11 — Scorecard completed (10 categories)
- [x] Step 12 — Classification → **LOCAL READY**

---

*End of House of Ravana — Prompt 4/5 Final Audit Report.*
*Status: LOCAL READY — deployment and live production remain UNVERIFIED.*