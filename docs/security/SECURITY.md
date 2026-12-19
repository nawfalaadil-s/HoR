# House of Ravana — Security Documentation

> **Developer:** Nawfal Aadil S (Co-Founder)

## 1. Security Controls Implemented

- **Authentication & Token Verification (`cassie/auth.py`):**
  - Supports Supabase asymmetric `ES256` tokens via public JWKS (`SUPABASE_JWKS_URL`, cached 1 hour) and legacy `HS256` fallback (`SUPABASE_JWT_SECRET`).
  - Backend-issued JWTs support refresh-token rotation and revocation via Django cache.
- **Authorization & IDOR Prevention (`cassie/middleware.py`):**
  - `AuthenticationMiddleware.process_view` blocks cross-account access across path parameters, query parameters, and JSON request bodies (`OWNERSHIP_FIELDS`) as well as private record detail endpoints (`RECORD_OWNERS`).
- **Transport, Cookie & Header Hardening (`config/settings.py`):**
  - When `DJANGO_USE_HTTPS=True`, enforces `SECURE_SSL_REDIRECT`, `SECURE_PROXY_SSL_HEADER`, HSTS (`31536000s` with subdomains & preload), and `Secure` session/CSRF cookies.
  - Rejects default or placeholder `DJANGO_SECRET_KEY` when `DJANGO_DEBUG=False`.
  - Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` on API responses.
- **Health Check Sanitization (`config/health_check.py`):**
  - Internal exception messages are logged server-side and never exposed in unauthenticated health/readiness JSON responses.
- **Database Row-Level Security (`backend/supabase/migrations/`):**
  - All 36 created tables have RLS enabled. Migrations `24`–`26` harden privilege escalation (`profiles` column-level grants, `update_user_role()`, `security_invoker` views, messaging/group policies).
- **Frontend Bundle Safety (`vite.config.ts`):**
  - Production builds disable source maps (`sourcemap: false`) and never bundle `SUPABASE_SERVICE_ROLE_KEY` or `OPENAI_API_KEY`.

---

## 2. Historical Credential Exposure & Mandatory Rotation

During repository auditing, historical artifacts and template files were found to have exposed project values or credentials:

1. **Git history prior to commit `7bb9b48`** tracked `House of Ravana/backend/.env`.
2. **Removed obsolete files** (`House of Ravana/SETUP_GUIDE.md`, `frontend/test-password-reset.mjs`, `frontend/real-password-reset-test.mjs`) contained hardcoded test user credentials and Supabase project URL/publishable keys.
3. **Previously committed `.env.example` files** contained a non-placeholder `DJANGO_SECRET_KEY` and real Supabase project ID / publishable key (all sanitized in this cleanup).

### Required Manual Actions Before Production Launch
- Rotate **`DJANGO_SECRET_KEY`** in production environment secrets.
- Rotate **`SUPABASE_SERVICE_ROLE_KEY`** and **`SUPABASE_JWT_SECRET`** in Supabase Project Settings -> API.
- Rotate **`OPENAI_API_KEY`** if any key was ever committed in earlier `.env` revisions.
- Remove or reset passwords for any seeded test accounts (`SETUP_GUIDE.md` accounts) in Supabase Auth if they exist in your project.
- Confirm Supabase migrations `24`, `25`, and `26` are applied to the live database.
