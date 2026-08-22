# House of Ravana: Production Environment Audit

## 1. STATUS

BLOCKED

This project is locally ready for engineering validation, but it is still blocked for live production operation until the real production environment values are supplied and the backend can validate Supabase JWTs using the project’s actual signing secret.

The current source code clearly expects a legacy shared-secret JWT model and does not implement JWKS/public-key validation. The live deployment must provide the correct backend secret and deployment URLs; no code change is required for the auth mechanism itself.

## 2. JWT IMPLEMENTATION

| Item | Result |
| --- | --- |
| JWT algorithm | HS256 |
| JWT secret variable | SUPABASE_JWT_SECRET |
| JWT audience | authenticated |
| Required claims | sub, aud, exp |
| Secret validation | `jwt.decode(token, secret, algorithms=[...], audience=...)` in `backend/cassie/auth.py` |
| Supabase UUID bridge | `Supabase JWT -> sub UUID -> SupabaseIdentity -> Django User` |
| Current signing-key compatibility | Option A — Legacy/shared-secret JWT validation (HS256 + SUPABASE_JWT_SECRET) |

### Evidence

- `backend/config/settings.py` defines:
  - `SUPABASE_JWT_SECRET = environ.get('SUPABASE_JWT_SECRET', '')`
  - `SUPABASE_JWT_ALGORITHM = environ.get('SUPABASE_JWT_ALGORITHM', 'HS256')`
  - `SUPABASE_JWT_AUDIENCE = environ.get('SUPABASE_JWT_AUDIENCE', 'authenticated')`
- `backend/cassie/auth.py` contains the validation logic:
  - `secret = getattr(settings, "SUPABASE_JWT_SECRET", "")`
  - `if not secret: return None`
  - `jwt.decode(token, secret, algorithms=[getattr(settings, "SUPABASE_JWT_ALGORITHM", "HS256")], audience=getattr(settings, "SUPABASE_JWT_AUDIENCE", "authenticated"))`
- `backend/cassie/user_bridge.py` expects `claims.get("sub")` to be a UUID and then matches it to `SupabaseIdentity` before creating or retrieving the corresponding Django `User`.
- `backend/cassie/models.py` defines the `SupabaseIdentity` mapping table used for the UUID bridge.

### Required JWT claims

The current implementation requires the token to contain the standard claims that PyJWT validates and that the app needs for bridging:

- `sub`: required to resolve the Supabase UUID and map it to a Django user.
- `aud`: required by the configured audience validation.
- `exp`: enforced by PyJWT expiry validation.

The code does not implement JWKS/public-key validation. There is no `jwt.PyJWKClient`, no `jwks_client`, and no public-key fetch/verification path. It does not call the new Supabase asymmetric-signing-key flow.

## 3. REQUIRED SUPABASE CREDENTIAL

Required credential type:
- Legacy Supabase JWT signing secret for HS256 validation.

Where user should find it:
- Supabase Dashboard → Project Settings → API / Auth configuration for the JWT signing secret used by the project’s authentication setup.

What NOT to use:
- anon key
- publishable key
- service role key
- project URL
- `sb_publishable_...` values
- `sb_secret_...` values

This project is not using a public-key/JWKS validation flow. The backend code expects the shared JWT signing secret, not a public key or a project API key.

## 4. ENVIRONMENT VARIABLE MATRIX

| Variable | Location | Required? | Current State | Purpose |
| --- | --- | --- | --- | --- |
| SUPABASE_JWT_SECRET | `backend/config/settings.py`; `backend/.env.example`; runtime backend env | REQUIRED | SET (value hidden) in local env; production must be real secret | Validates incoming Supabase JWTs for Django auth bridge |
| SUPABASE_JWT_ALGORITHM | `backend/config/settings.py` | REQUIRED for this implementation | DEFAULT = HS256 | Chooses the JWT signing algorithm |
| SUPABASE_JWT_AUDIENCE | `backend/config/settings.py` | REQUIRED for this implementation | DEFAULT = authenticated | Verifies the JWT audience claim |
| SUPABASE_URL | `backend/config/settings.py` | OPTIONAL for this auth path; likely required for broader Supabase integration | SET (value hidden) / NOT SET depending on deployment | Supabase project base URL |
| SUPABASE_SERVICE_ROLE_KEY | `backend/config/settings.py` | OPTIONAL / integration-specific | SET (value hidden) / NOT SET depending on deployment | Server-side integration key, not JWT validation secret |
| SUPABASE_ANON_KEY | `backend/config/settings.py` | OPTIONAL / frontend-side | SET (value hidden) / NOT SET depending on deployment | Public client key for client-side Supabase access |
| VITE_SUPABASE_URL | `frontend/.env.example`; `frontend/src/integrations/supabase/client.ts` | REQUIRED | SET (value hidden) / NOT SET depending on deployment | Frontend Supabase client URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | `frontend/.env.example`; frontend client | REQUIRED for frontend Supabase client | SET (value hidden) / NOT SET depending on deployment | Public frontend auth key |
| VITE_SUPABASE_ANON_KEY | `frontend/.env.example`; frontend client | OPTIONAL fallback | SET (value hidden) / NOT SET depending on deployment | Alternate public key fallback |
| VITE_SUPABASE_PROJECT_ID | `frontend/.env.example`; `frontend/src/vite-env.d.ts` | DOCUMENTED BUT UNUSED | SET / NOT SET depending on deployment | Declared but not consumed in application code |
| VITE_API_BASE | `frontend/src/services/livingEngine.ts`; `frontend/src/lib/memoryApi.ts` | REQUIRED for shared Cassie service clients | Local default is localhost fallback; production must be real origin or same-origin base | Base URL for Cassie API calls |
| VITE_API_URL | `frontend/src/services/kingdomApi.ts`; `legacyApi.ts`; `onboardingApi.ts`; `wellbeingApi.ts` | REQUIRED for older service family | Local default is localhost fallback; production must be real origin | Older API client base |
| VITE_CASSIE_API_URL | `frontend/.env.example`; `frontend/src/vite-env.d.ts` | DOCUMENTED BUT UNUSED | SET / NOT SET depending on deployment | Declared but not actively consumed in the tracked source |
| DJANGO_SECRET_KEY | `backend/config/settings.py` | REQUIRED in production | SET / EMPTY / NOT SET depending on deployment | Django app secret |
| DJANGO_DEBUG | `backend/config/settings.py` | OPTIONAL / DEV ONLY | False by default | Debug toggle |
| DJANGO_ALLOWED_HOSTS | `backend/config/settings.py` | REQUIRED in production | SET with localhost and local defaults; production host still unknown | Host allowlist |
| CORS_ALLOWED_ORIGINS | `backend/config/settings.py` | REQUIRED in production if browser uses browser-origin auth | Configured with localhost and known domains; production domain not yet supplied | Browser CORS allowlist |
| CSRF_TRUSTED_ORIGINS | `backend/config/settings.py` | REQUIRED in production if browser requests use CSRF | Configured with localhost and known domains; production domain not yet supplied | CSRF trusted origins |
| DATABASE_URL | `docker-compose.yml`; not consumed by `backend/config/settings.py` | DOCUMENTED BUT UNUSED in current Django settings | SET in compose; ignored by SQLite config | Not active in current backend DB path |
| SECRET_KEY | Not used directly in current backend config | UNKNOWN / not used in current implementation | N/A | Not the active Django secret variable here |
| DEBUG | Not used directly as a frontend env | DEV ONLY | N/A | Frontend debug value is not used in the backend auth logic |

## 5. API URL CONFIGURATION

Frontend API variable:
- `VITE_API_BASE` is the active base for the shared Cassie clients (`livingEngine` and memory-oriented client code).
- `VITE_API_URL` is used by older API service files and must also resolve to the real backend origin or same-origin base.

Backend API URL:
- The backend contract is the Django app behind the deployed origin, with API routes under `/api/cassie/...`.

Production requirement:
- Production values must be HTTPS-backed deployment URLs, not localhost or 127.0.0.1.

Localhost fallbacks:
- Several frontend clients default to `localhost:8000` when env is absent.
- These are development defaults only; they are not safe production settings.

The current code does not contain a live production base URL. The deployment environment must provide the actual frontend/base origin.

## 6. DATABASE CONFIGURATION

Current behavior:
- The Django app is configured for SQLite in `backend/config/settings.py`:
  - `ENGINE = 'django.db.backends.sqlite3'`
  - `NAME = BASE_DIR / 'db.sqlite3'`
- The project includes `DATABASE_URL` in Docker configuration, but the current Django settings file does not read or use it.

This means:
- The active database configuration is SQLite, not PostgreSQL/URL-based configuration.
- The deployed Docker environment may expect a database URL, but the current Django settings are not actually using it.

No database connection was attempted or performed during this audit.

## 7. CORS / HOST REQUIREMENTS

### ALLOWED_HOSTS
- Read from `DJANGO_ALLOWED_HOSTS` in `backend/config/settings.py`.
- Defaults include localhost and legacy domain examples.
- Production value is not supplied here and must be set with the real deployment domain.

### CORS_ALLOWED_ORIGINS
- Present in `backend/config/settings.py` as a hard-coded list of localhost and known domains.
- The production domain must be included explicitly if browser-based requests originate from that host.

### CSRF_TRUSTED_ORIGINS
- Present in `backend/config/settings.py` and defaults to a mix of localhost and known domains.
- The production HTTPS domain must be included for browser-based CSRF-protected requests.

Status:
- `UNVERIFIED — production domain not supplied`

## 8. SECURITY

Confirmed:
- No secret values were printed.
- No `.env` files were modified.
- No source files were modified.
- No database connection was made.
- No Supabase connection was made.
- No deployment was performed.

## 9. CONFIRMED BLOCKERS

Only evidence-backed blockers are listed below:

1. The backend auth implementation requires a real `SUPABASE_JWT_SECRET` in production; if the secret is absent, token validation returns `None`.
2. The application does not currently use the asymmetric JWKS/public-key model; the live Supabase project must match the code’s HS256 shared-secret expectation.
3. Production host and origin values are not supplied in the repo, so host/CORS/CSRF must be configured for the actual deployment domain.
4. The active Django database configuration is SQLite, while deployment configuration hints at a URL-based database; the current code does not consume `DATABASE_URL` in settings.

## 10. UNVERIFIED ITEMS

These remain unknown until the deployment owner supplies real information:

- the real production domain name
- the actual Supabase project auth secret
- the exact deployment environment values
- the production HTTPS certificate / front-end origin
- the production database target and actual database provider
- the live Supabase auth behavior against the deployed environment

## 11. EXACT NEXT ACTION

1. Open Supabase Dashboard
2. Locate the credential/signing-key area identified by this audit
3. Do NOT paste the secret into chat
4. Add the required value to the production backend environment
5. Configure production frontend variables
6. Verify deployment environment
7. Proceed to migration verification

## Summary

The current Django auth implementation is not a JWKS/public-key setup. It is explicitly configured as a legacy shared-secret model using `HS256` and `SUPABASE_JWT_SECRET`, with a `sub`-to-UUID bridge to a local `SupabaseIdentity` model. This means the user must inspect the Supabase Dashboard for the project’s JWT signing secret or matching legacy shared-secret setting, not an anon or service-role key.

The application is ready for environment configuration, but it is not ready for a live deployment until those production values are supplied and validated.
