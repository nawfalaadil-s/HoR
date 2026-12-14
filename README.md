# House of Ravana & Cassie

Modular full-stack platform built with **React + Vite (TypeScript)**, **Python + FastAPI**, **SQLAlchemy 2.0 + Alembic**, **PostgreSQL**, and **Supabase** hybrid authentication & storage.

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
│   │   ├── games/             # Interactive mini-games
│   │   ├── hooks/             # Custom React hooks (useLivingEngine)
│   │   ├── i18n/              # Multilingual translations (en, hi)
│   │   ├── layouts/           # DashboardLayout
│   │   ├── pages/             # Application pages, guilds/, locations/
│   │   ├── routes/            # AppRouter, ProtectedRoute, AdminRoute, RouteMetadata
│   │   ├── services/          # Centralized apiClient.ts, supabaseClient.ts, REST clients
│   │   ├── styles/            # Tailwind & global theme CSS
│   │   ├── test/              # Vitest suite
│   │   ├── types/             # TypeScript interfaces
│   │   ├── utils/             # Auth header helpers, theme DOM sync, safe profile columns
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json            # Vercel SPA rewrites, security headers & asset caching
│   └── vite.config.ts
│
├── backend/                   # FastAPI + SQLAlchemy + Alembic REST API
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/     # 13 modular REST routers
│   │   │   └── router.py      # Mounted at both /api/v1 and /api/cassie
│   │   ├── core/              # Config, JWT/RBAC/MFA security, cache, logging, exceptions
│   │   ├── db/                # SQLAlchemy Base & session management
│   │   ├── middleware/        # Security headers, CSRF, payload validation, rate limiting
│   │   ├── models/            # 71 domain SQLAlchemy models + association tables
│   │   ├── repositories/      # Shared DB repository helpers
│   │   ├── schemas/           # Pydantic v2 schemas
│   │   ├── services/          # Cassie OpenAI chat, Privacy/Export/Delete, Admin, Engines, Supabase client
│   │   ├── utils/             # Pagination & request helpers
│   │   └── main.py            # FastAPI entrypoint with Swagger /docs
│   ├── alembic/               # Alembic PostgreSQL migrations
│   ├── supabase/              # Supabase SQL migrations & RLS test suite
│   ├── tests/                 # Pytest test suite
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
│
├── docs/                      # Architecture & deployment guides (incl. Vercel)
├── scripts/                   # Smoke & deployment scripts
├── .gitignore
├── docker-compose.yml         # PostgreSQL + FastAPI + Vite full-stack containers
├── package.json               # Root workspace scripts
├── vercel.json                # Root Vercel fallback config targeting frontend/
└── README.md
```

---

## Local Setup & Running Independently

### 1. Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Never commit `.env` files or database credentials.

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

## Deploying Frontend to Vercel

See full instructions in [`docs/deployment/VERCEL_DEPLOYMENT.md`](./docs/deployment/VERCEL_DEPLOYMENT.md):

1. Import this repository at <https://vercel.com/new> and set **Root Directory** to `frontend` (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Add environment variables in Vercel (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_PROJECT_ID`, and `VITE_API_BASE` pointing to your deployed FastAPI URL).
3. SPA routing rewrites & security headers are handled automatically via [`frontend/vercel.json`](./frontend/vercel.json).
4. Add your `https://<your-app>.vercel.app` origin to backend `CORS_ALLOWED_ORIGINS` and Supabase **Authentication → URL Configuration**.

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
