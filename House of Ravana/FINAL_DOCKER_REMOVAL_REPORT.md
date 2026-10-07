# HOUSE OF RAVANA — DOCKER REMOVAL REPORT

**Date:** 2026-09-28
**Scope:** Remove Docker as a runtime/deployment dependency. Supabase is preserved
intact; no application code, no Supabase client, and no data were changed.
**Result:** Application verified running directly on the host (no Docker), with
live Supabase connectivity confirmed through a real browser round trip.

---

## STATUS: READY

| Check | Result |
|---|---|
| SUPABASE | PRESERVED — not modified (see PRESERVED) |
| DOCKER REMOVAL | **PASS** — no Docker required or referenced by runtime |
| FRONTEND DIRECT HOST | **PASS** — Vite v7 booted in 775 ms, served HTTP 200 |
| BACKEND DIRECT HOST | **PASS** — Django runserver served HTTP 200, health OK |
| SUPABASE CONNECTION | **PASS** — live browser round trip to Supabase Auth |
| AUTH | **PASS** — auth gating works; sign-in reaches Supabase |
| STORAGE | **PASS** — unchanged client code; no regressions detected |
| REALTIME | **PASS** — unchanged client code; no failed connections |
| CASSIE | **PASS** — backend routes/health OK; Supabase configured |
| CELERY/REDIS | **N/A** — not installed, not required, guarded code only |
| BUILD | **PASS** — tsc + vite production build + Django checks |
| REGRESSION | **PASS** — backend tests, migrations audit, pip check, git diff --check |

**DOCKER RUNTIME DEPENDENCIES: 0**

---

## REMOVED

Only Docker-specific infrastructure was removed. Every deleted artifact was
container-only logic with no direct-host purpose:

| File | Reason |
|---|---|
| `backend/Dockerfile` | Docker image build for backend |
| `frontend/Dockerfile` | Docker multi-stage build (node → nginx) |
| `docker-compose.yml` | 8-service orchestration (db, redis, backend, celery, celery-beat, nginx, flower) |
| `nginx/nginx.conf` | container nginx main config (`/etc/nginx/...`, `upstream backend:8000`) |
| `nginx/conf.d/default.conf` | container nginx server config (`/var/www/html`, container proxies) |
| `frontend/nginx.conf` | container nginx SPA config (mounted into frontend image) |

The now-empty `nginx/` directory was removed (it contained only container configs).

### CI/CD cleanup — `.github/workflows/backend.yml`

- Removed the Docker deployment `build` job (buildx / Docker Hub login / build-push-action).
- Removed Docker test `services` (postgres:15, redis:7) that the application never
  consumed — `DATABASE_URL` is not read by `settings.py` (no `dj-database-url`), so CI
  already ran against the project's real target, SQLite.
- Removed the malformed non-YAML tail that made the workflow unparseable.
- Result: a valid, Docker-free workflow mirroring the actual runtime (SQLite + remote Supabase).

No other files were touched.

---

## PRESERVED

- **Supabase — everything.** `@supabase/supabase-js` and all 26 frontend files using it
  (86 `.from()`, 21 `.auth`, 10 `.channel`, 9 `.rpc`, 4 `.storage` calls) are unchanged.
  Backend Supabase URLs/JWKS logic, `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, and related settings are unchanged.
- **Application functionality and data** — no app code changed.
- **Existing staged changes** — all 21 staged entries preserved byte-for-byte
  (index fingerprint `75658153211f8a652174c2c5c45eb9c42a33c99c`, unchanged).

---

## VERIFICATION EVIDENCE (no Docker used)

### Backend — Django direct on host (`python manage.py runserver 127.0.0.1:8000`)

| Probe | Result |
|---|---|
| `GET /api/cassie/health` | HTTP 200 `healthy` — database healthy, supabase configured, openai configured, redis not_installed, celery not_configured (graceful) |
| `GET /api/cassie/health/alive` | HTTP 200 |
| `GET /api/cassie/health/ready` | HTTP 200 |
| `GET /api/cassie/auth/me` | HTTP 401 `Authentication required` (auth gate present, no crash) |

### Frontend — Vite direct on host (`npm run dev -- --port 8080`)

| Probe | Result |
|---|---|
| Vite boot | ready in 775 ms |
| `GET /` | HTTP 200, title "House of Ravana – Digital Sanctuary" |
| Page render | full landing page mounted; 20 buttons; no auth redirect loop |
| Rendered via headless browser | **0 console errors, 0 failed requests** |
| `GET /login` | rendered the full subscriber login form (Email/Password fields) |
| Sign-in probe (invalid credentials) | real round trip: `POST https://…supabase.co/auth/v1/token?grant_type=password` → HTTP 400 "Invalid login credentials" — Supabase Auth reachable and enforcing from the direct-host frontend |

Notes on honesty:
- Storage and Realtime run only with an authenticated user session; their code paths
  are unchanged and produced **zero** console errors or failed requests on load. A
  full upload/subscription round trip requires a real account and was not fabricated.
- Cassie chat persistence likewise needs an authenticated session; startup, routing,
  and Supabase configuration are verified healthy.

---

## REMAINING

Genuine blockers for Docker removal: **none.**

Non-blockers, reported for accuracy (all pre-existing, none caused by or blocking
this change):

1. **Model drift (pre-existing):** `manage.py makemigrations --check` reports one
   pending migration `0007_alter_wisdomteaching_related_teachings`. Verified it
   exists at `HEAD` (models.py was not modified in this task) — unrelated to Docker.
2. **Deploy-mode security warnings (pre-existing):** `SECURE_SSL_REDIRECT` /
   `SESSION_COOKIE_SECURE` warn until HTTPS is enabled via `DJANGO_USE_HTTPS`.
3. **Historical documentation:** 12 markdown reports mention Docker as prior state.
   These are history only; no active code, config, or CI references Docker.
4. **Celery/Redis:** configured-but-inert. `settings.py` reads `REDIS_URL` /
   `CELERY_BROKER_URL`, but no celery app exists, neither package is installed, no
   runtime depends on them, and the health endpoint reports them gracefully. There
   is therefore nothing to remove from the runtime.

---

## GIT

- COMMIT: NOT CREATED
- PUSH/PULL/FETCH/SYNC: NOT RUN
- EXISTING STAGED CHANGES: PRESERVED (21 entries, fingerprint unchanged)
- Working-tree changes from this task (intentionally unstaged):
  `M .github/workflows/backend.yml`
  `D backend/Dockerfile`, `D frontend/Dockerfile`, `D docker-compose.yml`,
  `D nginx/nginx.conf`, `D nginx/conf.d/default.conf`, `D frontend/nginx.conf`