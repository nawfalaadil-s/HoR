# Production Deployment Checklist — House of Ravana

> **Developer:** Nawfal Aadil S (Co-Founder)

Distinguishes **Fixed in code**, **Verified in automated tests**, **Pending manual owner action**, and **Not verifiable from repo access**.

---

## 1. Environment & Secrets (`Pending Manual Owner Action`)

- [ ] Set `ENVIRONMENT=production`, `DEBUG=False`, `USE_HTTPS=True`, `REQUIRE_ADMIN_MFA=True`, `ENABLE_PUBLIC_DOCS=False`.
- [ ] Set `ALLOW_LOCAL_AUTH=False` unless legacy local registration is strictly required (recommended Supabase-only auth for beta so email verification & MFA apply uniformly).
- [ ] Provide strong 32+ char `SECRET_KEY` and independent `JWT_SECRET_KEY` (rotated per [SECRET_ROTATION_CHECKLIST.md](./SECRET_ROTATION_CHECKLIST.md)).
- [ ] Configure shared `REDIS_URL` (TLS `rediss://...` if managed externally) — enforced at startup by `backend/app/core/config.py` when `ENVIRONMENT=production`.
- [ ] Verify exact `TRUSTED_PROXY_COUNT` matching reverse proxy hops (e.g., `1` behind Nginx/Cloudflare Tunnel, `2` behind CDN + ALB) so `get_client_ip()` cannot be spoofed.
- [ ] Restrict `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` strictly to production domain(s).

## 2. Database & Migrations (`Verified Locally in PG18 · Pending Cloud Rollout`)

- [ ] Take PITR / `pg_dump` backup of both Supabase database and `hor_backend` database.
- [ ] Verify PostgreSQL network access is private (`docker-compose.yml` now binds `127.0.0.1:5432:5432`; remote RDS/Supabase uses TLS).
- [ ] Audit live migration state of `24`–`28` in cloud Supabase and apply in staging first (see [DATABASE_MIGRATION_STATUS.md](./DATABASE_MIGRATION_STATUS.md)).
- [ ] Run `alembic upgrade head` against `hor_backend` (`Verified on local PostgreSQL 18`).

## 3. Admin & Authentication (`Verified in Code/Tests · Pending Live Setup`)

- [ ] Verify admin accounts in Supabase Auth have TOTP MFA enrolled (`aal2`).
- [ ] Verify Google OAuth & Email OTP / Magic Link redirect allowlists in Supabase Dashboard match production domain only (remove `localhost` from production project).
- [ ] Confirm `/docs`, `/redoc`, and `/openapi.json` return `404` when `ENABLE_PUBLIC_DOCS=False` and `ENVIRONMENT=production`.

## 4. Frontend, PWA & Edge Headers (`Verified in Build · Pending Edge Hosting Config`)

- [ ] Configure edge Nginx / CDN to serve matching security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP without `script-src 'unsafe-inline'` using external `/theme-init.js`).
- [ ] Verify `dist/` contains no backend secrets (`Verified locally: 0 matches`).
- [ ] Verify Workbox service worker does not cache `/api/*` (`Verified in vite.config.ts`).

## 5. Observability & CI/CD Gates

- [ ] Confirm `.github/workflows/backend.yml` and `.github/workflows/frontend.yml` pass on release commit (`pytest`, `alembic upgrade head`, `flake8`, `bandit`, `test_rls.py`, `tsc`, `eslint`, `vitest`, `npm audit --omit=dev --audit-level=critical`, secret scan, `vite build`).
- [ ] Configure structured JSON log collection, uptime monitor on `/health/ready`, and error alerting (Sentry/OpenTelemetry recommended before widening beyond invite-only beta).
