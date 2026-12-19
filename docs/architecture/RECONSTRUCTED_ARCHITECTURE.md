# House of Ravana — Reconstructed Architecture (v2.0)

**Developer:** Nawfal Aadil S (Co-Founder)

## Overview

The codebase has been reconstructed from `House of Ravana/` into a clean, modular separation of concerns across `frontend/`, `backend/`, `docs/`, `scripts/`, and `docker-compose.yml` while preserving 100% of existing domain features and API compatibility.

## Stack

- **Frontend:** React 18 + Vite 7 + TypeScript + Tailwind CSS + Supabase JS
- **Backend:** Python 3.11 + FastAPI + SQLAlchemy 2.0 + Alembic
- **Database:** PostgreSQL (`postgresql+psycopg://` via `DATABASE_URL`) + Supabase Hybrid Auth/Realtime/Storage
- **Authentication & Authorization:** Local HS256 JWT + Supabase ES256/HS256 token verification, RBAC (`member`, `moderator`, `admin`), Admin MFA (`RequireAdminMFA`), and strict IDOR record ownership guards
- **API Documentation:** OpenAPI (`/openapi.json`), Swagger UI (`/docs`), ReDoc (`/redoc`)

## Backend Architecture (`backend/`)

```text
backend/
├── app/
│   ├── api/v1/
│   │   ├── endpoints/     # 13 domain REST routers (auth, chat, privacy, admin, memory, onboarding, kingdom, wellbeing, legacy, engines, health)
│   │   └── router.py      # Aggregates v1 routers; mounted at both /api/v1 and /api/cassie
│   ├── core/              # Settings (config.py), JWT/RBAC/MFA/sanitization (security.py), TTL/Redis cache (cache.py), exception handlers, logging
│   ├── db/                # SQLAlchemy DeclarativeBase + ChoiceDisplayMixin (base.py), engine & get_db session factory (session.py)
│   ├── models/            # 71 SQLAlchemy models split by domain (user, memory, quest, onboarding, kingdom, wellbeing, legacy)
│   ├── schemas/           # Pydantic v2 request/response models
│   ├── repositories/      # Shared DB access helpers
│   ├── services/          # Cassie OpenAI chat, Privacy/Deletion, Admin, Supabase REST/Auth client, Civilization/Legacy/Real-World engines
│   ├── middleware/        # Security headers, request size/content-type guards, payload sanitization, CSRF, global rate limiting
│   ├── utils/             # Pagination and JSON/UUID/user resolution helpers
│   └── main.py            # FastAPI app factory
├── alembic/               # Schema migrations (initial_schema covering 71 models + 20 association tables)
└── tests/                 # Offline Pytest verification suite
```

## Frontend Architecture (`frontend/`)

```text
frontend/
├── public/                # PWA icons, robots.txt, sitemap, static SVGs
└── src/
    ├── assets/            # Static SVG assets
    ├── components/        # Reusable UI primitives, navigation, Cassie companion, Privacy settings, admin analytics
    ├── context/           # React Context providers (Auth, Language, Accessibility, Happiness, Guild)
    ├── games/             # Interactive mini-games
    ├── hooks/             # Custom hooks (useLivingEngine, etc.)
    ├── i18n/              # English & Hindi translations
    ├── layouts/           # DashboardLayout shell
    ├── pages/             # Route-level views + guilds/ + locations/
    ├── routes/            # AppRouter, ProtectedRoute, AdminRoute, RouteMetadata
    ├── services/          # Centralized apiClient.ts, supabaseClient.ts, and domain API modules
    ├── styles/            # index.css and App.css
    ├── test/              # Vitest + Testing Library unit & integration tests
    ├── types/             # TypeScript domain definitions
    └── utils/             # Token/CSRF helpers, username formatting, safe Supabase profile column allowlists, theme DOM helper
```
