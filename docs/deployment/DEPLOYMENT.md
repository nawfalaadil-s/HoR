# House of Ravana — Production Deployment & Operations Guide

## 1. Prerequisites

- **Node.js** 18+ (CI uses Node 20) and `npm`
- **Python** 3.11+
- **PostgreSQL** 15+ (managed or local instance for Django)
- **Supabase project** (hosted Postgres, Auth, Storage, Realtime)
- **OpenAI API key** (for Cassie AI `/api/cassie/chat`)

---

## 2. Database & Supabase Migration Instructions

1. Open the **Supabase SQL Editor** for your project.
2. Execute every migration in `House of Ravana/backend/supabase/migrations/` in the exact order documented in `00_run_order.md` (`01_profiles.sql` through `26_logic_corrections.sql`).
3. Apply `fix_trigger_like_xp.sql` after `19_xp_system.sql` (idempotent).
4. Verify the **Deployment status** table in `00_run_order.md` — ensure migrations `24_privilege_escalation_hardening.sql`, `25_rls_corrections.sql`, and `26_logic_corrections.sql` are applied to the live database before going live.
5. Enable **Supabase Realtime** (`Database -> Replication`) for:
   - `notifications`, `follows`, `messages`, `conversations`, `posts`, `likes`, `friend_requests`, `profiles`
6. Confirm storage buckets from `07_storage.sql` exist: `avatars`, `post-images`, `album-images`.
7. Configure Supabase Auth site URL and redirect URLs to match your production domain.

---

## 3. Environment Variable Reference

### Backend (`House of Ravana/backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `DJANGO_SECRET_KEY` | Yes (prod) | Long random secret key (`DEBUG=False` rejects default/placeholder values) |
| `DJANGO_DEBUG` | Yes | Set to `False` in production |
| `DJANGO_USE_HTTPS` | Yes (prod) | Set to `True` behind TLS/reverse proxy to enable HSTS, SSL redirect, secure cookies |
| `DJANGO_ALLOWED_HOSTS` | Yes | Comma-separated production hostnames (e.g. `api.houseofravana.app,.houseofravana.app`) |
| `CSRF_TRUSTED_ORIGINS` | Yes | Comma-separated HTTPS origins (e.g. `https://houseofravana.app`) |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated allowed frontend origins |
| `DATABASE_URL` | Yes* | `postgresql://user:password@host:5432/database` (*or `POSTGRES_*` vars below) |
| `POSTGRES_DB` / `USER` / `PASSWORD` / `HOST` / `PORT` | Yes* | Used when `DATABASE_URL` is not set |
| `SUPABASE_URL` | Yes | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Yes | Project anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Backend-only `service_role` key for `cassie_chats` persistence |
| `SUPABASE_JWT_SECRET` | Optional** | Needed only for legacy HS256 JWT fallback; ES256 uses `SUPABASE_JWKS_URL` |
| `OPENAI_API_KEY` | Yes (for Cassie) | OpenAI API key for `gpt-4o-mini` |
| `CASSIE_RATE_LIMIT` | No | Per-user Cassie requests/minute (default: `10`) |
| `RATE_LIMIT_REQUESTS` | No | Global middleware requests/minute (default: `100`) |

### Frontend (`House of Ravana/frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase anon/publishable key (safe for browser with RLS) |
| `VITE_SUPABASE_ANON_KEY` | Optional | Alias fallback for publishable key |
| `VITE_API_BASE` | Yes | `/api` when reverse-proxied on same origin, or full backend API base URL |

---

## 4. Backend Production Setup

```bash
cd "House of Ravana/backend"
python -m pip install -r requirements.txt
cp .env.example .env
# Populate .env with production secrets
python manage.py check --deploy
python manage.py migrate
python manage.py collectstatic --noinput
```

Run with **Gunicorn** (Linux) or **Waitress** (Windows):

```bash
# Linux
gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4

# Windows
waitress-serve --host=127.0.0.1 --port=8000 config.wsgi:application
```

---

## 5. Frontend Production Build

```bash
cd "House of Ravana/frontend"
npm ci
cp .env.example .env
# Populate .env with production VITE_* values
npm run build
```

Serve `House of Ravana/frontend/dist/` via Nginx/CDN/static host with:
- SPA fallback (`try_files $uri $uri/ /index.html`)
- Reverse proxy `/api/` -> Django WSGI server (`http://127.0.0.1:8000`)
- Do not cache `sw.js` (`Cache-Control: no-cache`) so PWA updates propagate cleanly.

---

## 6. Production Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| `ImproperlyConfigured: POSTGRES_PASSWORD is required` | Missing DB config | Set `DATABASE_URL` or `POSTGRES_PASSWORD` (and `POSTGRES_*`) in `backend/.env`. |
| `ValueError: DJANGO_SECRET_KEY environment variable is required` | Default/missing secret in prod mode | Generate a 50+ char random `DJANGO_SECRET_KEY` in `backend/.env`. |
| `401 Invalid or expired token` on `/api/cassie/*` | Clock skew, wrong `SUPABASE_URL`, or missing JWKS/JWT secret | Verify `SUPABASE_URL` matches frontend project; check server NTP clock sync. |
| `403 new row violates row-level security policy` on conversations/groups | Migrations `23`–`26` not applied on live Supabase | Run pending migrations in `backend/supabase/migrations/` per `00_run_order.md`. |
| `503 Cassie is unavailable right now` | `OPENAI_API_KEY` missing/invalid or OpenAI outage | Verify `OPENAI_API_KEY` on backend and check server logs. |
| Frontend shows `Missing Supabase configuration` | Missing `frontend/.env` at build time | Populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` before `npm run build`. |
