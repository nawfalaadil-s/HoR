# House of Ravana — Production Deployment & Operations Guide

**Developer:** Nawfal Aadil S (Co-Founder)

## 1. Prerequisites

- **Node.js** 18+ (CI uses Node 20) and `npm`
- **Python** 3.11+
- **PostgreSQL** 15+ (local, Docker, or Supabase Session Pooler)
- **Supabase project** (hosted Postgres, Auth, Storage, Realtime)
- **OpenAI API key** (for Cassie AI `/api/cassie/chat`)
- **Redis URL** *(required when `ENVIRONMENT=production`)*

---

## 2. Database & Supabase Migration Instructions

1. Open the **Supabase SQL Editor** for your project.
2. Execute every migration in `backend/supabase/migrations/` in the exact order documented in [`00_run_order.md`](../../backend/supabase/migrations/00_run_order.md) (`01_profiles.sql` through `28_search_and_privilege_hardening.sql`).
3. Apply `fix_trigger_like_xp.sql` after `19_xp_system.sql`.
4. Enable **Supabase Realtime** (`Database -> Replication`) for:
   - `notifications`, `follows`, `messages`, `conversations`, `posts`, `likes`, `friend_requests`, `profiles`
5. Confirm storage buckets from `07_storage.sql` exist: `avatars`, `post-images`, `album-images`.
6. FastAPI/SQLAlchemy tables are automatically isolated inside the `hor_backend` PostgreSQL schema (`DB_SCHEMA=hor_backend`) so `alembic upgrade head` never collides with `public.groups` or Supabase tables.

---

## 3. Environment Variable Reference

### Backend (`backend/.env` / Render)

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | Yes (when `DEBUG=False`) | Random 32+ char secret key |
| `ENVIRONMENT` | Yes | `development`, `staging`, or `production` (`production` requires `REDIS_URL` and `REQUIRE_ADMIN_MFA=True`) |
| `DEBUG` | Yes | Set to `False` in hosted environments |
| `USE_HTTPS` | Yes (prod) | Set to `True` behind TLS/reverse proxy |
| `REQUIRE_ADMIN_MFA` | Yes (prod) | Enforce TOTP `aal2` MFA on `/api/*/admin/*` |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated allowed frontend origins (e.g. `https://your-app.vercel.app`) |
| `CSRF_TRUSTED_ORIGINS` | Yes | Comma-separated trusted HTTPS origins |
| `DATABASE_URL` | Yes | PostgreSQL URI (`postgresql+psycopg://...`). On Render, use Supabase **Session Pooler** (IPv4) |
| `DB_SCHEMA` | No | Dedicated PostgreSQL schema for SQLAlchemy/Alembic (default: `hor_backend`) |
| `SUPABASE_URL` | Yes | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Yes | Project anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Backend-only secret key for admin & privacy cleanup |
| `OPENAI_API_KEY` | Optional | OpenAI API key for Cassie AI companion |
| `REDIS_URL` | Yes (when `ENVIRONMENT=production`) | Redis URL for distributed cache & rate limiting |

### Frontend (`frontend/.env` / Vercel)

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable/anon key |
| `VITE_SUPABASE_ANON_KEY` | Optional | Alias fallback for publishable key |
| `VITE_SUPABASE_PROJECT_ID` | Optional | Supabase project ref |
| `VITE_API_BASE` | Yes | `/api/cassie` locally, or `https://<your-backend>.onrender.com` in production |

---

## 4. Backend Production Setup (Render / Docker)

- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check:** `/health/alive` (and `/health` for DB/Redis readiness)

*(Use Supabase **Session Pooler** URI `aws-0-<region>.pooler.supabase.com:5432` rather than `db.<ref>.supabase.co` on IPv4-only PaaS hosts like Render.)*

---

## 5. Frontend Production Build (Vercel)

See [`VERCEL_DEPLOYMENT.md`](./VERCEL_DEPLOYMENT.md) for full Vercel settings, Google OAuth redirect URLs (`https://<project-ref>.supabase.co/auth/v1/callback`), and GTM (`GTM-MKZGBTJ5`) SPA page-view tracking.

---

## 6. Production Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| `Network is unreachable` to IPv6 `2406:...` on port `5432` | Using direct `db.<ref>.supabase.co` on IPv4-only Render | Switch `DATABASE_URL` to Supabase **Session Pooler** (`aws-0-...pooler.supabase.com:5432`). |
| `DuplicateTable: relation "groups" already exists` | Running migrations in `public` instead of `hor_backend` | Ensure latest `alembic/env.py` + `session.py` (`DB_SCHEMA=hor_backend`). |
| `ValueError: SECRET_KEY environment variable is required` | Missing `SECRET_KEY` when `DEBUG=False` | Set a 32+ char random `SECRET_KEY`. |
| `ValueError: REDIS_URL must be configured when ENVIRONMENT=production` | `ENVIRONMENT=production` without Redis | Add `REDIS_URL` or use `ENVIRONMENT=staging` with `DEBUG=False`. |
| `Error 400: redirect_uri_mismatch` on Google Login | Google Cloud OAuth URI doesn't match Supabase callback | Add `https://<project-ref>.supabase.co/auth/v1/callback` under Google **Authorized redirect URIs**. |
| Frontend shows `Missing Supabase configuration` | Missing `VITE_SUPABASE_*` env vars at build time | Populate env vars in Vercel and redeploy. |
