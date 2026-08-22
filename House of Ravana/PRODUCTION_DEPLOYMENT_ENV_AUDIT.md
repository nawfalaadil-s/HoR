# HOUSE OF RAVANA
# PRODUCTION DEPLOYMENT ENVIRONMENT AUDIT

## 1. Executive Status

BLOCKED

The repository is locally code-ready and locally validated, but it is not production-ready because the required deployment environment values are not supplied and the live Supabase JWT secret must be configured in the production backend environment. The current Django auth implementation is explicitly a legacy shared-secret HS256 flow, not a JWKS/public-key implementation. No code change is required for the JWT architecture itself.

## 2. Backend Environment Scorecard

| Variable | Used | Required | Local Status | Production Status | Result |
| --- | --- | --- | --- | --- | --- |
| `SUPABASE_JWT_SECRET` | Yes | Yes | SET — VALUE REDACTED | MUST BE REAL PRODUCTION SECRET | BLOCKER |
| `SUPABASE_JWT_ALGORITHM` | Yes | Yes | Default `HS256` | Must match live signing config | PASS |
| `SUPABASE_JWT_AUDIENCE` | Yes | Yes | Default `authenticated` | Must match live JWT audience | PASS |
| `DJANGO_SECRET_KEY` | Yes | Yes | SET — VALUE REDACTED in local env | MUST BE REAL PRODUCTION VALUE | BLOCKER |
| `DJANGO_ALLOWED_HOSTS` | Yes | Yes | Local defaults set | MUST BE REAL PRODUCTION HOSTS | BLOCKER |
| `CORS_ALLOWED_ORIGINS` | Yes | Yes | Local host list present | MUST INCLUDE PRODUCTION ORIGIN | WARNING |
| `CSRF_TRUSTED_ORIGINS` | Yes | Yes | Local host list present | MUST INCLUDE PRODUCTION ORIGIN | WARNING |
| `DATABASE_URL` | Not consumed by current Django config | Dependent on DB target | Present in compose, not active in Django settings | Must align with actual prod DB | BLOCKER |
| `SUPABASE_URL` | Yes, config var | Optional for auth but likely required for broader integration | SET — VALUE REDACTED | MUST BE REAL PROJECT URL | REQUIRED |
| `SUPABASE_SERVICE_ROLE_KEY` | Declared | Optional/integration-specific | SET — VALUE REDACTED | Only if required by backend integration | OPTIONAL |
| `SUPABASE_ANON_KEY` | Declared | Optional/frontend-side | SET — VALUE REDACTED | Only if used by frontend or backend integration | OPTIONAL |
| `DEBUG` | Yes | Optional | Default `False` | Production should remain `False` | PASS |

## 3. Frontend Environment Scorecard

| Variable | Used | Required | Local Status | Production Status | Result |
| --- | --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Yes | SET — VALUE REDACTED | MUST BE REAL PROJECT URL | REQUIRED |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Yes | SET — VALUE REDACTED | MUST BE REAL PUBLIC KEY | REQUIRED |
| `VITE_SUPABASE_ANON_KEY` | Yes (fallback) | Optional fallback | SET — VALUE REDACTED | Optional fallback if used | OPTIONAL |
| `VITE_SUPABASE_PROJECT_ID` | Declared only | Not actively used | SET / UNKNOWN | Not required by active app code | UNUSED |
| `VITE_API_BASE` | Yes | Yes | Local fallback to localhost default | MUST BE REAL HTTPS OR SAME-ORIGIN PROD BASE | REQUIRED |
| `VITE_API_URL` | Yes | Yes for older services | Local fallback to localhost default | MUST BE REAL HTTPS OR SAME-ORIGIN PROD BASE | REQUIRED |
| `VITE_CASSIE_API_URL` | Declared only | Not actively used | UNKNOWN | Not required by current source path | UNUSED |

## 4. JWT Architecture

- Algorithm: `HS256`
- Audience: `authenticated`
- Expiry: enforced via JWT expiry validation using `exp`
- UUID bridge: `Supabase JWT -> sub UUID -> SupabaseIdentity -> Django User`
- Secret requirement: `SUPABASE_JWT_SECRET` must be the actual shared JWT signing secret
- Result: legacy shared-secret validation, not JWKS/public-key validation

Evidence from current code:
- `backend/config/settings.py` sets `SUPABASE_JWT_ALGORITHM = environ.get('SUPABASE_JWT_ALGORITHM', 'HS256')`
- `backend/config/settings.py` sets `SUPABASE_JWT_AUDIENCE = environ.get('SUPABASE_JWT_AUDIENCE', 'authenticated')`
- `backend/cassie/auth.py` validates with `jwt.decode(token, secret, algorithms=[...], audience=[...])`
- `backend/cassie/user_bridge.py` reads `claims.get("sub")` as a UUID and bridges to `SupabaseIdentity` and Django `User`
- `backend/cassie/models.py` defines `SupabaseIdentity` mapping

## 5. API URL Contract

Frontend source → URL → Django route → View

- `frontend/src/services/livingEngine.ts`
  - Reads `VITE_API_BASE`
  - Builds `CASSIE_API_BASE` as `${base}/api/cassie`
  - Calls `/api/cassie/quests/...`, `/api/cassie/kingdom/...`, `/api/cassie/home/...`
  - Django route root is `backend/config/urls.py` => `path('api/cassie/', include('cassie.urls'))`
  - Final route resolution is via `backend/cassie/urls.py`

- `frontend/src/lib/memoryApi.ts`
  - Uses `VITE_API_BASE`
  - Normalizes to `/api/cassie` or `${origin}/api/cassie`
  - Calls `GET/POST/PATCH/DELETE` on `/api/cassie/memories`, `/api/cassie/legacy-books`, `/api/cassie/real-world-impact/...`

- `frontend/src/services/kingdomApi.ts`, `legacyApi.ts`, `wellbeingApi.ts`, `onboardingApi.ts`
  - Read `VITE_API_URL`
  - Normalize to `${origin}/api/cassie` or `/api/cassie`
  - Build URLs under `/api/cassie/...`

Django contract:
- `backend/config/urls.py` mounts `cassie.urls` at `path('api/cassie/', include('cassie.urls'))`
- `backend/cassie/urls.py` defines all endpoints under that prefix, including `health`, `memories`, `legacy-books`, `impacts`, `guilds`, etc.

Mismatches / risk:
- If `VITE_API_BASE` or `VITE_API_URL` is set to a value already ending with `/api`, the current normalization can produce `/api/api/...` path duplication.
- If production values are left as localhost defaults, the frontend will target localhost instead of the live deployment origin.
- The app is designed to use `/api/cassie`, not a different route prefix.

## 6. CORS / Hosts / CSRF

Status: WARNING

Current behavior:
- `DJANGO_ALLOWED_HOSTS` is read from `DJANGO_ALLOWED_HOSTS` with localhost defaults in `backend/config/settings.py`
- `CORS_ALLOWED_ORIGINS` is a hard-coded list containing localhost and known domains
- `CSRF_TRUSTED_ORIGINS` is loaded from env with localhost and known domains

This configuration can be set without a code change, but the final production domain is not supplied in the project. Therefore, the real production values are required and must be set in the deployment environment before live deployment.

## 7. Database Configuration

Local database:
- SQLite is the active local database configuration in `backend/config/settings.py`
- Engine: `django.db.backends.sqlite3`
- Name: `BASE_DIR / 'db.sqlite3'`

Production database expected:
- Docker Compose defines PostgreSQL services for `db` and uses `DATABASE_URL` in backend/celery service env entries
- The current Django settings do not consume `DATABASE_URL`

Configuration gap:
- Local app uses SQLite, but deployment config expects Postgres-based services and variables
- The repository currently has a mismatch between the app’s active settings and the intended deployment DB configuration

Required action:
- Align the production deployment to the actual database target and valid backend DB settings before deployment

## 8. Docker / CI / Deployment Audit

| ID | FILE | LINE | EVIDENCE | IMPACT | REQUIRED ACTION |
| --- | --- | --- | --- | --- | --- |
| D1 | `backend/config/settings.py` | settings DB block | SQLite is active for Django | Local app uses SQLite; production config may drift from actual deployment DB | Align actual production DB target |
| D2 | `docker-compose.yml` | backend env block | `DATABASE_URL=postgres://...@db:5432/houseofravana` is set | Compose expects Postgres even though Django settings ignore it | Align Django DB configuration with deployment |
| D3 | `backend/config/settings.py` | Supabase config block | `SUPABASE_JWT_SECRET = environ.get('SUPABASE_JWT_SECRET', '')` | Empty secret means Supabase JWT validation fails | Set real production secret |
| D4 | `backend/cassie/auth.py` | validation function | `if not secret: return None` | No valid Supabase token can be accepted without secret | Supply production secret |
| D5 | `frontend/Dockerfile` | ENV block | `ENV VITE_API_BASE=/` and `ENV VITE_API_URL=/` | Same-origin deployment path is set at build time | Set real production API origin or explicit same-origin base |
| D6 | `frontend/src/services/*.ts` | fallback values | `http://localhost:8000` is used when env is absent | Localhost will be used if deployment value is not injected | Configure real production URL |
| D7 | `frontend/src/integrations/supabase/client.ts` | env check | Requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` or anon key | Missing frontend values will break Supabase client setup | Set real frontend Supabase vars |
| D8 | `backend/.env.example` | example env values | Example file contains placeholders and environment values in project docs | Not a deployment-safe source of truth | Use deployment platform environment variables only |

## 9. Confirmed Blockers

1. Real production `SUPABASE_JWT_SECRET` is required for backend token validation and is not a repository-safe value to commit.
2. Backend code expects HS256 shared-secret JWT validation, not JWKS/public-key validation.
3. Real production host/origin variables are required for `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`.
4. The app is configured for SQLite locally while the deployment stack expects a PostgreSQL database target.
5. Frontend production API values are not known and must be supplied by the deployment environment before live deployment.

## 10. Warnings

- `VITE_SUPABASE_PROJECT_ID` is declared but not actively used.
- `VITE_CASSIE_API_URL` is declared but not actively used.
- `DATABASE_URL` is configured in Docker but not consumed by current Django settings.
- Localhost defaults appear in several frontend services and should not be used in production.
- `backend/.env.example` contains example values and must not be treated as a live production configuration source.

## 11. Unverified Items

- Real production domain name
- Real production frontend origin and API origin
- Real backend production host allowlist
- Real Supabase JWT secret
- Real production database target and credentials
- Real Supabase auth flows against the live environment
- Production HTTPS behavior
- Live smoke tests for auth, memory, legacy, impact, and notification flows

## 12. Required User Actions

[ ] Create production backend environment
[ ] Set `SUPABASE_JWT_SECRET`
[ ] Set `SUPABASE_JWT_ALGORITHM=HS256`
[ ] Set `SUPABASE_JWT_AUDIENCE=authenticated`
[ ] Set `DJANGO_SECRET_KEY`
[ ] Set `DJANGO_ALLOWED_HOSTS`
[ ] Set `CORS_ALLOWED_ORIGINS`
[ ] Set `CSRF_TRUSTED_ORIGINS`
[ ] Configure production database
[ ] Set frontend Supabase URL
[ ] Set frontend publishable key
[ ] Set frontend API URL(s)
[ ] Deploy backend
[ ] Deploy frontend
[ ] Apply migrations
[ ] Perform smoke test

## 13. Live Verification Plan

After deployment, verify the following live checks without making source changes:

1. Supabase JWT authentication succeeds with the real project secret and valid audience.
2. Django authenticated API endpoints accept valid bearer tokens and reject invalid ones.
3. Frontend to backend connection works on the live deployment origin.
4. Storage/RLS and related Supabase access behave as expected.
5. Likes feature works.
6. Profile flows work.
7. Memory flows work.
8. Legacy flows work.
9. Real-world impact flows work.
10. Notifications work.
11. Realtime features work.
12. Moderation flows work.
13. Migrations 14 and 22 are applied as required.

## 14. Final Production Readiness

LOCAL:
READY

DEPLOYMENT:
BLOCKED

LIVE:
NOT VERIFIED

Code changes: 0
Environment changes: 0
Migration changes: 0
Supabase connection: NO
Production connection: NO
Secrets exposed: NO
