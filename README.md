# House of Ravana & Cassie

Modular full-stack platform rebuilt cleanly with **React + Vite (TypeScript)**, **Python + FastAPI**, **SQLAlchemy 2.0 + Alembic**, **PostgreSQL**, and **Supabase** hybrid authentication & storage.

> **Note:** The legacy source directory [`House of Ravana/`](./House%20of%20Ravana/) has been preserved untouched alongside the reconstructed [`frontend/`](./frontend/) and [`backend/`](./backend/) architecture.

---

## Project Folder Structure

```text
d:\Aathil\HoR\
├── frontend/                  # React 18 + Vite + TypeScript client
│   ├── public/
│   ├── src/
│   │   ├── assets/            # Static SVG visual assets
│   │   ├── components/        # Reusable UI components + admin widgets
│   │   ├── context/           # Auth, Accessibility, Language, Happiness, Guild providers
│   │   ├── games/             # Interactive games (MemoryMatch, Snake, Trivia)
│   │   ├── hooks/             # Custom React hooks
│   │   ├── i18n/              # Multilingual translations (en, hi)
│   │   ├── layouts/           # Page layouts (DashboardLayout)
│   │   ├── pages/             # Application pages, guilds, and kingdom locations
│   │   ├── routes/            # Centralized routing & route guards
│   │   ├── services/          # Centralized apiClient.ts, supabaseClient.ts, REST clients
│   │   ├── styles/            # Tailwind & global theme CSS
│   │   ├── test/              # Vitest suite
│   │   ├── types/             # TypeScript interfaces
│   │   ├── utils/             # Auth header helpers, theme DOM sync, safe profile columns
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                   # FastAPI + SQLAlchemy + Alembic REST API
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/     # 13 modular REST routers (auth, chat, privacy, admin, kingdom, engines, ...)
│   │   │   └── router.py      # Mounted at both /api/v1 and /api/cassie
│   │   ├── core/              # Config, security (JWT/RBAC/MFA), cache, logging, exceptions
│   │   ├── db/                # SQLAlchemy Base & session management
│   │   ├── middleware/        # Security headers, CSRF, payload validation, rate limiting
│   │   ├── models/            # 71 domain SQLAlchemy models + association tables
│   │   ├── repositories/      # Shared DB repository helpers
│   │   ├── schemas/           # Pydantic v2 schemas
│   │   ├── services/          # Cassie OpenAI chat, Privacy/Export/Delete, Admin, Engines, Supabase client
│   │   ├── utils/             # Pagination & request helpers
│   │   └── main.py            # FastAPI entrypoint with Swagger /docs
│   ├── alembic/               # Alembic migrations
│   ├── tests/                 # Pytest test suite
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
│
├── docs/                      # Architecture & deployment docs
├── scripts/                   # Smoke & deployment scripts
├── .gitignore
├── docker-compose.yml         # PostgreSQL + FastAPI + Vite full-stack containers
├── package.json               # Root frontend script shortcuts
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ (tested with Node v24.15.0 / npm 11.12.1)
- **Python** 3.11+
- **PostgreSQL** 15+ (local installation or via Docker Compose)

---

## Environment Setup

### 1. Backend (`backend/.env`)

```bash
cp backend/.env.example backend/.env
```

Set at minimum:
- `DATABASE_URL=postgresql+psycopg://ravana:<PASSWORD>@127.0.0.1:5432/houseofravana`
  > **Supabase Shared DB Note:** If pointing `DATABASE_URL` directly at a Supabase PostgreSQL instance alongside the `public` social schema (`01`–`27`), isolate FastAPI/Alembic in its own schema (`CREATE SCHEMA IF NOT EXISTS hor_backend;` + `?sslmode=require&options=-csearch_path%3Dhor_backend`) so FastAPI's RBAC `groups` table does not collide with `public.groups`.
- `SECRET_KEY=<strong-random-64-char-hex-secret>`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` (or `SUPABASE_JWKS_URL`)
- `OPENAI_API_KEY` (for Cassie AI companion responses)

Never commit `.env` files or database credentials.

### 2. Frontend (`frontend/.env`)

```bash
cp frontend/.env.example frontend/.env
```

Fill in:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_API_BASE=/api/cassie` (proxied automatically to `http://localhost:8000` by Vite)

---

## Database Migrations & Running Independently

### Backend (FastAPI + PostgreSQL)

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate
pip install -r requirements.txt

# Apply PostgreSQL schema migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Swagger UI:** <http://127.0.0.1:8000/docs>
- **ReDoc:** <http://127.0.0.1:8000/redoc>
- **OpenAPI JSON:** <http://127.0.0.1:8000/openapi.json>
- **Health Check:** <http://127.0.0.1:8000/health> (and `/api/v1/health`, `/api/cassie/health`)

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- **App URL:** <http://localhost:8080> (Vite proxies `/api/*` requests to `http://localhost:8000`)

---

## Running with Docker Compose

```bash
docker compose up --build
```

Services started:
1. `postgres` on port `5432`
2. `backend` (auto-runs `alembic upgrade head` then starts Uvicorn) on port `8000`
3. `frontend` (Vite dev server proxying `/api` to `http://backend:8000`) on port `8080`

---

## Testing & Verification

### Backend Tests (`pytest`)

```bash
cd backend
pytest -v
```

### Frontend Tests, Lint & Build

```bash
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```

---

## Core Capabilities & Recent Enhancements

- **Authentication:** Email/Password, Google OAuth, Passwordless Email **Magic Link / OTP**, Forgot/Reset Password, and Admin TOTP MFA (`aal2`).
- **Social Sanctuary:** Feed, Create/Edit/Delete Posts, **One-Click Publish Drafts** (`/post/:postId`), Nested Comments, Likes, Bookmarks, **Photo Albums** (`/albums` with `album-images` uploads), **Invite Friends** (`/invite` with `?ref=` signup badge), Friends, Followers/Following, Block/Unblock (`user_blocks`), and Batched DMs (`/messages`).
- **Mobile-First Experience:** Sticky mobile header + slide-out navigation drawer across all screens (`DashboardLayout`), `100dvh` mobile chat composer, safe-area insets, `44px` touch targets, and iOS input zoom prevention.
- **Wellbeing, Living World & Focus:** Cassie AI companion (`POST/GET/DELETE /api/cassie/chat` + live Journey/Quest sidebar), **Cosmic Radio** live Web Audio focus soundscapes (`/music`), Living Kingdom & Guilds, Mini-Games, 5 Themes, Accessibility DOM sync, and Privacy Export / Account Deletion (`/privacy`, `/security`).
