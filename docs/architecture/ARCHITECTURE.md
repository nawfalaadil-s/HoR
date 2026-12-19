# House of Ravana — System Architecture

> **Developer:** Nawfal Aadil S (Co-Founder)

## Overview

House of Ravana is a full-stack, privacy-first social platform composed of three layers:

1. **Frontend (`House of Ravana/frontend/`):** React 18 + TypeScript 5.9 + Vite 7 SPA with Tailwind CSS 3, React Query 5, React Router 6, and `vite-plugin-pwa`.
2. **Backend (`House of Ravana/backend/`):** Django 5.2 API server backed by PostgreSQL (`psycopg`), handling Cassie AI orchestration, Living Kingdom / Sanctuary / Wellbeing / Legacy APIs, JWT verification, rate limiting, input validation, and audit logging.
3. **Supabase (`House of Ravana/backend/supabase/`):** Managed PostgreSQL database, Supabase Auth (Email/Password, Google, Apple), Storage (`avatars`, `post-images`, `album-images`), and Realtime subscriptions.

---

## Frontend Architecture

- **Entry & Routing:** `src/main.tsx` mounts `src/App.tsx`, wrapped in a root `ErrorBoundary`, `QueryClientProvider`, `TooltipProvider`, `AuthProvider`, `LanguageProvider`, `HappinessProvider`, and `BrowserRouter`.
- **Supabase Client:** Singleton client in `src/integrations/supabase/client.ts` validates `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`) at startup.
- **API Integration:** Backend API clients in `src/services/` (`cassieApi.ts`, `kingdomApi.ts`, `livingEngine.ts`, `onboardingApi.ts`) and `src/lib/memoryApi.ts` route through `VITE_API_BASE` (`/api` in production; Vite dev server proxies `/api` to `http://localhost:8000`) with Bearer + CSRF headers via `src/lib/apiAuth.ts`.
- **Code Splitting & PWA:** All major pages are `React.lazy()`-loaded, vendor chunks (`vendor`, `supabase`, `motion`, `query`) are split in `vite.config.ts`, and `vite-plugin-pwa` generates the service worker with `/offline.html` fallback.
- **Themes & Localization:** Five themes (`cosmic`, `dark`, `light`, `aurora`, `sakura`) synchronized via `ThemeSync` and `index.html`, plus English/Hindi (`src/i18n/`).

---

## Backend Architecture

- **Configuration (`config/`):**
  - `settings.py`: PostgreSQL-only database configuration (`DATABASE_URL` or `POSTGRES_*`), HTTPS/HSTS toggles (`DJANGO_USE_HTTPS`), CORS/CSRF origins, rate-limiting defaults, and security headers.
  - `urls.py`: Mounts Django admin at `/admin/` and `cassie.urls` at `/api/cassie/`.
  - `health_check.py`: Health (`/api/cassie/health`), readiness (`/api/cassie/health/ready`), and liveness (`/api/cassie/health/alive`) probes.
- **Middleware Pipeline (`cassie/middleware.py`):**
  1. `SecurityMiddleware`: CORS preflight handling, `MAX_REQUEST_SIZE` enforcement, content-type validation, suspicious pattern filtering, security response headers, and `Cache-Control: no-store`.
  2. `CSRFProtectionMiddleware`: Enforces `hor_csrftoken` cookie/header match for cookie-authenticated state-changing requests.
  3. `AuthenticationMiddleware`: Requires valid Bearer JWT on `/api/cassie/*` (excluding `/health*` and `/auth/*`), resolves `SupabaseIdentity` (`cassie/user_bridge.py`), and enforces IDOR account & record ownership checks (`OWNERSHIP_FIELDS` & `RECORD_OWNERS`).
  4. `RateLimitMiddleware`: Per-user / per-IP sliding window rate limiting when `DEBUG=False`.
  5. `InputValidationMiddleware`: Sanitizes JSON/form payloads and masks unhandled 500 error bodies.
- **Cassie AI (`cassie/views.py`):**
  - Calls OpenAI `gpt-4o-mini` via HTTPS REST (`urllib.request`, non-streaming), maintaining up to `MAX_HISTORY=10` messages in Supabase `cassie_chats` via the backend-only `SUPABASE_SERVICE_ROLE_KEY`.

---

## Database & Supabase Migrations

SQL migrations live in `House of Ravana/backend/supabase/migrations/` (`01_profiles.sql` through `26_logic_corrections.sql`, plus `fix_trigger_like_xp.sql`). Django models in `cassie/models.py` are managed by `cassie/migrations/0001`–`0007`.
