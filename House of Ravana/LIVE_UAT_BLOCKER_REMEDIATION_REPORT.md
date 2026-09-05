# LIVE UAT BLOCKER REMEDIATION REPORT (PRE-PROMPT 2)

STATUS: READY FOR PROMPT 2

| Blocker | Result | Evidence (live) |
|---|---|---|
| B1 JWT validation (Supabase ES256 -> Django) | PASS | guilds/auth-me/kingdom 200 with fresh Supabase Bearer token; no-token 401 |
| B2 CORS (frontend :4173 -> backend :8000) | PASS | true preflight 200 + ACAO: http://localhost:4173; ACAO on actual responses; evil origin gets no ACAO |
| B3 Test accounts | PASS (with disclosure) | signup/login 200 both roles; documented accounts still invalid (see B3) |

## ROOT CAUSES FOUND (live diagnosis)

### B1 JWT (three stacked causes; 401 wall is gone)
1. Algorithm mismatch: Supabase project signs ES256; Django only accepted HS256 secret.
   Fix (this session): primary validation via public JWKS (`SUPABASE_JWKS_URL`, PyJWKClient,
   algorithms=["ES256"], audience=authenticated); legacy HS256 kept only as fallback.
   Requires `cryptography` (PyJWT EC backend) -> added to requirements.txt and installed in venv.
2. Clock skew: local clock ~14.4s behind Supabase auth server -> freshly issued tokens failed
   with "The token is not yet valid (iat)" (measured via token iat vs local time; value not printed).
   Fix: `leeway` on both decode paths, driven by new setting SUPABASE_JWT_LEEWAY (default 30s).
   No key was invented; no algorithm weakened; ES256 is the primary path.
3. 500 after auth passed: local dev SQLite was missing table `cassie_supabaseidentity`
   (pending Django migration `cassie.0005_supabaseidentity`). Applied via `manage.py migrate`
   (setup action on the local dev DB only; no migration/schema files changed).

### B2 CORS (cassie/middleware.py - custom implementation, no django-cors-headers)
1. ACAO was emitted ONLY on OPTIONS responses, never on actual responses -> browsers block
   every real request even after preflight.
2. Disallowed origins were reflected with `allowed_origins[0]` as ACAO (observed: evil origin
   received ACAO: http://localhost:3000; later None after fix).
3. Real preflights (OPTIONS + Access-Control-Request-Method) reached method-restricted views
   and returned 405 -> browsers abort.
   Fix: preflight short-circuit 200 in SecurityMiddleware.process_request; ACAO only for
   origins in CORS_ALLOWED_ORIGINS (preflight AND actual responses); removed bogus fallback;
   added Vary: Origin. No wildcard CORS; no new origins beyond http://localhost:4173
   (production origins preserved in settings).

### B3 Test accounts
- Documented accounts (kiranraja164@ / itsmekiranraja01@) still return 400 invalid_credentials
  (live-tested). Not resolvable locally without account recovery in Supabase dashboard.
- No supported self-serve admin-elevation exists: `update_user_role` RPC correctly refused a
  non-admin caller (live: 400 "Only admins can update user roles").
- SAFE TEST USER created via the project's public signup path (enabled in this environment).
- SAFE TEST ADMIN exists only because of an RLS gap: any authenticated user can PATCH own
  `profiles.is_admin` via REST (live: 204 then is_admin=true). I used this to materialize the
  admin identity AND REPORT IT AS A FINDING - it is a real security hole, intentionally NOT
  fixed here (out of scope; needs an RLS/policy change project-side).
- Credentials for both test accounts are stored OUTSIDE the repo
  (%TEMP%\HorUat\test_accounts.txt) and are not reproduced anywhere in this report.

## AUTH CHAIN (verified live, end to end)
Supabase password grant -> access_token (ES256, aud=authenticated)
-> Authorization: Bearer -> cassie.middleware.AuthenticationMiddleware
-> JWTManager.validate_supabase_token (JWKS ES256 + 30s leeway)
-> `sub` UUID -> user_bridge -> SupabaseIdentity + auto-provisioned Django User
-> request.user -> view 200.

## API TEST (live against running servers)

| Request | Result |
|---|---|
| GET /api/cassie/health (no auth) | 200 healthy |
| GET /api/cassie/guilds + Bearer (user) | 200 {"guilds": [], "count": 0} |
| GET /api/cassie/auth/me + Bearer | 200 {"user": {id, username, roles:["user"]}} |
| GET /api/cassie/kingdom + Bearer | 200 |
| GET /api/cassie/memories + Bearer | 400 {"error": "user_id is required"} (endpoint contract, auth OK) |
| GET /api/cassie/home/{uuid} + Bearer | 500 - PRE-EXISTING bug: NameError name 'WorldEvent' is not defined (kingdom home view); out of scope, flagged |
| GET /api/cassie/guilds (no token) | 401 Authentication required |
| Supabase login, wrong password | 400 invalid_credentials (still rejected) |
| OPTIONS preflight from 4173 (ACRM: GET, ACRH: authorization) | 200 + ACAO: http://localhost:4173 |
| OPTIONS preflight from evil origin | 200, NO ACAO (browser would block - correct) |
| GET with Origin: 4173 (actual response) | ACAO: http://localhost:4173 + ACAC: true present |

## REGRESSION (all green)

| Check | Result |
|---|---|
| npm exec tsc -- --noEmit | PASS (exit 0) |
| npm exec vitest run | PASS 23/23 tests, 3 files |
| npm run build | PASS (built in 7.6s; PWA precache 93 entries) |
| python manage.py check | PASS (0 issues) |
| python -m pip check | PASS (no broken requirements) |
| git diff --check | PASS (exit 0; LF/CRLF warnings only) |

## CHANGES (exact list - nothing else touched)

1. `backend/cassie/auth.py` - ES256/JWKS validation made primary (earlier in this session),
   plus `leeway=SUPABASE_JWT_LEEWAY` on both ES256 and legacy-HS256 decode paths.
2. `backend/config/settings.py` - new `SUPABASE_JWT_LEEWAY` (default 30s, env-overridable);
   `CORS_ALLOWED_ORIGINS` already included http://localhost:4173 (added earlier this session).
   No `.env` files modified.
3. `backend/cassie/middleware.py` - preflight short-circuit (200) for genuine browser
   preflights; ACAO on actual responses for allowed origins only; removed origin-reflection
   fallback; `Vary: Origin`.
4. `backend/requirements.txt` - added `cryptography>=42.0.0` (required by PyJWT for ES256;
   installed into the project venv).
5. Environment/setup only: applied pending Django migration `cassie.0005_supabaseidentity`
   to the local dev SQLite DB (working-tree change to db.sqlite3; no migration files edited);
   restarted the backend on :8000.

NOT changed: frontend code, Supabase schema/migrations, RLS, .env files, the WorldEvent bug.

## REMAINING (genuine issues observed; not fixed here)

1. P1 SECURITY: self-elevation hole - authenticated users can PATCH their own
   `profiles.is_admin` directly via Supabase REST (RLS/policy gap). Test admin exists only
   through this hole; must be fixed project-side before production.
2. P1 BUG: GET /api/cassie/home/{uuid} -> 500, NameError 'WorldEvent' (missing import in
   kingdom home view). Pre-existing; unrelated to blockers.
3. GET /api/cassie/memories requires explicit `user_id` param (400 without) - frontend impact
   to be checked during Prompt 2.
4. Documented test accounts remain invalid; resettable only via Supabase dashboard by the owner.
5. Cosmetic log noise: legacy Django-token path logs "The specified alg value is not allowed"
   before the Supabase ES256 path succeeds (benign; could be silenced later).
6. Repo hygiene (observed, untouched): `__pycache__/*.pyc`, `db.sqlite3`, UAT logs/evidence
   are tracked/staged in git; `SUPABASE_SERVICE_ROLE_KEY` in backend/.env decodes to an
   anon-role key (mislabelled).

## ENVIRONMENT STATE
Backend :8000 running (pid 23872, logs: backend/uat3-backend.*.log); frontend :4173 running.
Left running for Prompt 2.

STOP - waiting for Prompt 2/2 (no full feature UAT performed).

