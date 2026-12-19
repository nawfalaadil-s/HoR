# House of Ravana — Production Deployment & Operations Checklist

> **Developer:** Nawfal Aadil S (Co-Founder)

**Rule:** Do NOT deploy to production until every `CRITICAL` / `P0` item below is checked and evidenced.

---

## 1. Secrets & Credentials (Manual Owner Action Required)
- [ ] Rotate `DJANGO_SECRET_KEY` (50+ random characters, `DJANGO_DEBUG=False`).
- [ ] Rotate `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_JWT_SECRET` (historical `.env` files existed in git history prior to `7bb9b48`).
- [ ] Rotate `OPENAI_API_KEY` if any key was ever committed in earlier revisions.
- [ ] Remove or reset any seeded test accounts from earlier setup guides in Supabase Auth.
- [ ] Verify `JWT_SECRET_KEY` is distinct from `DJANGO_SECRET_KEY` (or explicitly managed) and `ALLOW_LOCAL_DJANGO_AUTH=False` if Supabase-only auth is used in production.
- [ ] Confirm `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` exist ONLY in backend environment variables and NEVER in `frontend/.env` or `frontend/dist/`.

## 2. Database & Supabase Readiness
- [ ] Take a pre-migration database backup / snapshot on both Supabase and Django PostgreSQL.
- [ ] Inspect live Supabase `pg_policies`, `information_schema.role_column_grants`, and `pg_proc` to confirm status of migrations `24`, `25`, `26`.
- [ ] Apply pending migrations (`24`, `25`, `26`, `27_remediation_rls_and_security.sql`) on staging first, then production.
- [ ] Run automated RLS verification queries against staging/production confirming `anon` denial, `profiles` column protection, `admin_role_log` auditing, `create_direct_conversation` RPC, and `is_banned` enforcement.
- [ ] Confirm Supabase Auth MFA (TOTP) is enabled in Supabase Project Settings -> Authentication.
- [ ] Confirm Realtime publication includes `notifications`, `follows`, `messages`, `conversations`, `posts`, `likes`, `friend_requests`, `profiles`.
- [ ] Confirm storage buckets (`avatars`, `post-images`, `album-images`) and folder-scoped policies exist.
- [ ] Run `python manage.py migrate --check` on Django PostgreSQL.

## 3. Infrastructure, Rate Limiting & Observability
- [ ] Provision Redis (`REDIS_URL`) for shared multi-worker rate limiting & token revocation cache.
- [ ] Set `TRUSTED_PROXY_COUNT` accurately behind Nginx/Cloudflare/Load Balancer so `X-Forwarded-For` cannot be spoofed.
- [ ] Configure `DJANGO_USE_HTTPS=True`, `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`.
- [ ] Configure error monitoring (`SENTRY_DSN` if used) and structured JSON log aggregation.
- [ ] Verify `/api/cassie/health`, `/api/cassie/health/ready`, and `/api/cassie/health/alive` probes return `200` with no leaked internal tracebacks.
- [ ] Configure uptime monitoring & automated database backup schedule (daily snapshot + PITR).

## 4. Frontend Build, PWA & SEO
- [ ] Build with production `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE`: `npm run build`.
- [ ] Verify zero secrets in `frontend/dist/` (`grep` check).
- [ ] Verify `sw.js` `Cache-Control: no-cache` on CDN/Nginx and SPA `try_files $uri $uri/ /index.html`.
- [ ] Verify `robots.txt` disallows `/admin`, `/api`, `/settings`, `/messages`, `/profile`, and `sitemap.xml` includes only public indexable URLs (`/`, `/about`, `/terms`, `/privacy-policy`, `/help`).
- [ ] Verify Open Graph image (`og-image.png` / `og-image.svg`) is served with HTTP 200.

## 5. CI/CD & Quality Gates
- [x] `tsc --noEmit` passes with 0 errors.
- [x] `npm run lint` passes with 0 errors.
- [ ] `npm audit --audit-level=high`: non-breaking `npm audit fix` reduced vulnerabilities from 31 to 12 (`0` critical in production dependencies; 1 high / 1 moderate remain on `react-router-dom` v6->v7 major upgrade, plus dev-only `vitest` advisories). `npm audit --omit=dev --audit-level=critical` passes cleanly in CI.
- [x] Frontend Vitest suite passes (`30` tests across `5` files).
- [x] `python manage.py check --deploy` passes with 0 issues (`DJANGO_USE_HTTPS=True`).
- [x] Backend Django test suite (`cassie.tests`, `cassie.test_security`, `cassie.test_privacy`) passes against PostgreSQL 18.
- [x] PostgreSQL RLS test suite (`supabase/tests/test_rls.py`) passes against PostgreSQL 18 (`01`–`27`).
- [ ] E2E smoke tests pass against live staging environment with real Supabase & OpenAI credentials (pending staging credentials).

## 6. Rollback Procedure
- **Backend/Frontend:** Re-deploy previous immutable container/release artifact tag (`git checkout <prev-tag>` / re-point load balancer).
- **Django DB:** `python manage.py migrate cassie <previous_migration_number>` (only when backward-compatible).
- **Supabase DB:** Execute `backend/supabase/migrations/rollback/27_rollback.sql` or restore from pre-migration PITR snapshot if data integrity was affected.
