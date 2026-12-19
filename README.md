# House of Ravana & Cassie

**Developer:** **Nawfal Aadil S (Co-Founder)**

Modular full-stack platform built with **React + Vite (TypeScript)**, **Python + FastAPI**, **SQLAlchemy 2.0 + Alembic**, **PostgreSQL**, and **Supabase** hybrid authentication, realtime, & storage.

---

## Project Folder Structure

```text
HoR/
├── frontend/                  # React 18 + Vite + TypeScript client (Vercel-ready)
│   ├── public/                # PWA icons, manifest, offline fallback, robots, sitemap
│   ├── src/
│   │   ├── assets/            # Static SVG visual assets
│   │   ├── components/        # Reusable UI components + admin/ + ui/
│   │   ├── context/           # Auth, Accessibility, Language, Happiness, Guild providers
│   │   ├── games/             # Interactive mini-games (MemoryMatch, Snake, Trivia)
│   │   ├── hooks/             # Custom React hooks (useLivingEngine)
│   │   ├── i18n/              # Multilingual translations (en, hi)
│   │   ├── layouts/           # DashboardLayout shell
│   │   ├── pages/             # Feature pages, guilds/, locations/
│   │   ├── routes/            # AppRouter, ProtectedRoute, AdminRoute, RouteMetadata (+ GTM SPA tracking)
│   │   ├── services/          # Centralized apiClient.ts, supabaseClient.ts, REST clients
│   │   ├── styles/            # Tailwind & global theme CSS
│   │   ├── test/              # Vitest + Testing Library test suite
│   │   ├── types/             # TypeScript interfaces
│   │   ├── utils/             # Auth header helpers, theme DOM sync, safe profile columns
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html             # Includes Google Tag Manager (GTM-MKZGBTJ5)
│   ├── package.json
│   ├── vercel.json            # Vercel SPA rewrites, security headers & asset caching
│   └── vite.config.ts
│
├── backend/                   # FastAPI + SQLAlchemy + Alembic REST API (Render / Docker-ready)
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/     # 13 modular REST routers (auth, chat, privacy, admin, kingdom, engines, ...)
│   │   │   └── router.py      # Mounted at both /api/v1 and /api/cassie
│   │   ├── core/              # Config (DB_SCHEMA=hor_backend), JWT/RBAC/MFA security, cache, logging
│   │   ├── db/                # SQLAlchemy Base & PostgreSQL session management
│   │   ├── middleware/        # Security headers, CSRF, payload validation, rate limiting
│   │   ├── models/            # 71 domain SQLAlchemy models + association tables
│   │   ├── repositories/      # Shared DB repository helpers
│   │   ├── schemas/           # Pydantic v2 schemas
│   │   ├── services/          # Cassie OpenAI chat, Privacy/Export/Delete, Admin, Living Engines, Supabase
│   │   ├── utils/             # Pagination & request helpers
│   │   └── main.py            # FastAPI entrypoint with Swagger /docs
│   ├── alembic/               # Alembic PostgreSQL migrations (hor_backend schema)
│   ├── supabase/              # Supabase SQL migrations & RLS test suite
│   ├── tests/                 # Pytest test suite
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
│
├── docs/                      # Architecture, Vercel/Render deployment, security & migration docs
│   ├── architecture/          # ARCHITECTURE.md, RECONSTRUCTED_ARCHITECTURE.md
│   ├── deployment/            # DEPLOYMENT.md, VERCEL_DEPLOYMENT.md
│   ├── remediation/           # Migration plan, checklists & testing strategy
│   └── security/              # Security posture, checklists & incident response
├── scripts/
│   ├── seed_test_users.py     # Provisions test user & admin accounts across Supabase + PostgreSQL
│   ├── test_cassie_live.py    # Live Cassie endpoint check
│   └── test_deployment.py     # Deployment smoke verification
├── .gitignore                 # Ignores .env, node_modules/, dist/, caches, local SQLite DBs
├── docker-compose.yml         # PostgreSQL + FastAPI + Vite full-stack containers
├── package.json               # Root workspace scripts
├── vercel.json                # Root Vercel fallback config targeting frontend/
└── README.md
```

---

## Key Features & Integrations

- **Living World & Community Platform:** Kingdoms, Guilds, Quests, Living Memories, Legacy Continuation, Wellbeing/Happiness tracking, Messaging, Council Governance, and **Cassie AI** companion.
- **Hybrid Security & Auth:** Supabase Auth (Email/Password, Magic Link, Google OAuth, TOTP Admin MFA) + FastAPI local/Supabase JWT verification, RBAC (`member`, `moderator`, `admin`), IDOR ownership enforcement, CSRF protection, and GDPR export/deletion.
- **Dedicated PostgreSQL Schema (`hor_backend`):** FastAPI/Alembic tables run cleanly in `hor_backend` without colliding with Supabase `public.*` social tables (`public.groups`, `public.profiles`, etc.).
- **Analytics:** Google Tag Manager (`GTM-MKZGBTJ5`) in [`frontend/index.html`](./frontend/index.html) paired with React Router SPA `page_view` tracking in [`RouteMetadata.tsx`](./frontend/src/routes/RouteMetadata.tsx).

---

## Local Setup & Running Independently

### 1. Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Never commit `.env` files or credentials.

### 2. Backend (FastAPI + PostgreSQL + Alembic)

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate
pip install -r requirements.txt

alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Swagger UI:** <http://127.0.0.1:8000/docs>
- **ReDoc:** <http://127.0.0.1:8000/redoc>
- **Health Check:** <http://127.0.0.1:8000/health>

### 3. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- **App URL:** <http://localhost:8080> (Vite proxies `/api/*` to `http://localhost:8000`)

---

## Seeding Test Accounts & Google OAuth

- **Create Testing User & Admin Accounts:**
  ```bash
  python scripts/seed_test_users.py \
    --user-email testuser@houseofravana.test --user-password "<STRONG_USER_PASS>" \
    --admin-email testadmin@houseofravana.test --admin-password "<STRONG_ADMIN_PASS>"
  ```
- **Google OAuth (Supabase Auth):**
  Add `https://<YOUR_PROJECT_ID>.supabase.co/auth/v1/callback` to Google Cloud **Authorized redirect URIs**, paste your Google Client ID & Client Secret in **Supabase → Authentication → Providers → Google**, and add your Vercel/localhost URLs in **Supabase → Authentication → URL Configuration**.

---

## Cloud Deployment (Vercel + Render)

- **Frontend (Vercel):** See [`docs/deployment/VERCEL_DEPLOYMENT.md`](./docs/deployment/VERCEL_DEPLOYMENT.md). Set Root Directory to `frontend` and configure `VITE_SUPABASE_*` + `VITE_API_BASE=https://<your-render-backend>.onrender.com`.
- **Backend (Render):** See [`docs/deployment/DEPLOYMENT.md`](./docs/deployment/DEPLOYMENT.md). Set Root Directory to `backend`, Start Command `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `DATABASE_URL` to your IPv4 **Supabase Session Pooler** URI (`aws-0-<region>.pooler.supabase.com:5432`), and `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` to your Vercel domain.

---

## Docker Compose (Full Stack)

```bash
docker compose up --build
```

---

## Verification

```bash
# Backend
cd backend && pytest -v

# Frontend
cd frontend && npm test && npm exec tsc -- --noEmit && npm run build
```

---

## Author

- **Nawfal Aadil S (Co-Founder)**
