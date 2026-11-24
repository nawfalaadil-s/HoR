# House of Ravana — Privacy-First Social Platform

> Full-stack social platform for India.
> Stack: React 18 · Vite 7 · TypeScript · Tailwind CSS · Supabase · Django · PostgreSQL · Cassie AI (OpenAI)

The application source lives in `House of Ravana/`. Paths in this README are relative to the workspace root.

---

## Repository Layout

```text
.
├── House of Ravana/               ← Application workspace
│   ├── frontend/                  ← React application (Vite + TypeScript)
│   │   ├── public/                ← Static assets, PWA icons, offline page
│   │   ├── src/                   ← Components, pages, hooks, contexts, services
│   │   ├── .env.example
│   │   └── package.json
│   │
│   ├── backend/                   ← Django API + database configuration
│   │   ├── config/                ← Django project settings and URLs
│   │   ├── cassie/                ← AI, sanctuary, kingdom, auth, and safety APIs
│   │   ├── supabase/
│   │   │   ├── migrations/        ← Numbered SQL migrations and run order
│   │   │   └── config.toml
│   │   ├── .env.example
│   │   └── requirements.txt
│   │
│   ├── .github/workflows/         ← Frontend and backend CI
│   └── README.md                  ← Application-level README
│
└── README.md                      ← This file
```

---

## Architecture

- **Frontend:** React SPA served by Vite on port `8080`. It talks to Supabase directly for auth, data, storage, and realtime, and proxies `/api` to Django on port `8000`.
- **Backend:** Django 5.2 app that provides the Cassie AI API, sanctuary/kingdom endpoints, auth bridge, rate limiting, input validation, and security middleware.
- **Database:** PostgreSQL is required by Django. Supabase provides the hosted Postgres database, Auth, Storage, and Realtime for the frontend. SQLite is not used.
- **AI:** Cassie calls OpenAI `gpt-4o-mini` from Django using standard REST requests. Responses are not streamed.

---

## Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- PostgreSQL (local or managed)
- A Supabase project

---

## Getting Started

### 1. Set up Supabase

1. Create a project at `https://app.supabase.com`.
2. Open the Supabase SQL Editor and run the migrations in `House of Ravana/backend/supabase/migrations/` in the exact order listed in `00_run_order.md`.
   - There are 26 numbered migrations, from `01_profiles.sql` through `26_logic_corrections.sql`.
   - After the XP migrations, apply `fix_trigger_like_xp.sql` (safe to re-run).
3. Check the deployment status table in `00_run_order.md` before deploying; it records migrations that were present in the repository but not yet verified or applied live.
4. In **Database → Replication**, enable realtime for:
   - `notifications`
   - `follows`
   - `messages`
   - `conversations`
   - `posts`
   - `likes`
   - `friend_requests`
   - `profiles`
5. Migration `07_storage.sql` creates the `avatars`, `post-images`, and `album-images` storage buckets.

See `House of Ravana/backend/README.md` and `House of Ravana/backend/supabase/migrations/00_run_order.md` for more detail.

### 2. Configure the frontend

```bash
cd "House of Ravana/frontend"
npm install
cp .env.example .env
```

Set these in `House of Ravana/frontend/.env`:

```text
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
VITE_API_BASE=/api
```

Start the dev server:

```bash
npm run dev
```

The app opens at `http://localhost:8080`. Requests to `/api` are proxied to `http://localhost:8000`.

### 3. Configure and run the backend

```bash
cd "House of Ravana/backend"
python -m pip install -r requirements.txt
cp .env.example .env
```

Configure `House of Ravana/backend/.env` with at least:

```text
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DATABASE_URL=postgresql://user:password@host:5432/database
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=replace-with-service-role-key
SUPABASE_JWT_SECRET=replace-with-project-jwt-secret
OPENAI_API_KEY=replace-with-openai-api-key
```

Alternatively, use `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` instead of `DATABASE_URL`. For local frontend requests, you may also need `CSRF_TRUSTED_ORIGINS=http://localhost:8080`.

Run the Django migrations and server:

```bash
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

Keep `.env` files out of source control. Replace every example key with your own value, use the Supabase service-role key only on the backend, and rotate any credentials that may have been exposed.

---

## Features

| Feature | Status |
|---|---|
| Email/password, Google, and Apple authentication | Available |
| Password reset and account recovery | Available |
| User profiles and avatars | Available |
| Creations feed with likes and bookmarks | Available |
| Post comments | In progress in the UI |
| Direct messages with realtime updates | Available |
| Realtime notifications | Available |
| Follows and friend requests | Available |
| Full-text search | Available |
| Cassie AI chat and living memory | Available |
| Games, XP, achievements, and leaderboards | Available |
| Admin dashboard and moderation | Available |
| Sanctuary, kingdom, guild, and wellbeing systems | Available |
| Five visual themes | Available |
| English and Hindi UI | Available |
| PWA with offline support | Available |
| Generic groups, events, and albums pages | In progress |

---

## Tech Stack

**Frontend**
- React 18, TypeScript 5.9, Vite 7
- Tailwind CSS 3, Radix UI primitives, shadcn-style components
- React Query 5, React Router 6
- React Hook Form, Zod, Framer Motion, Sonner
- Vitest, Testing Library, ESLint
- `vite-plugin-pwa` with auto-update and offline fallback

**Backend**
- Django 5.2, Python 3.11
- PostgreSQL, Supabase Auth, Storage, and Realtime
- JWT validation and Supabase auth bridge
- Rate limiting, CSRF protection, input validation, audit logging
- Gunicorn for Linux deployments, Waitress for Windows hosts

**AI**
- OpenAI `gpt-4o-mini`
- Non-streaming JSON chat responses
- Up to 10 recent messages kept per chat context

---

## Design System

The current design system is **Cosmic Ledger**:

- Brand colors: `#0B0C10`, `#C97A63`, `#E8DCC4`, `#F7F4EF`
- Fonts: Orbitron, Inter, JetBrains Mono
- Flat surfaces; no glass, gradients, or resting glow by default
- Five selectable themes: cosmic, dark, light, aurora, sakura

---

## Checks and Tests

Frontend:

```bash
cd "House of Ravana/frontend"
npm run lint
npm exec tsc -- --noEmit
npm test -- --coverage
npm run build
```

Backend:

```bash
cd "House of Ravana/backend"
python manage.py test cassie --verbosity=2
flake8 cassie --count --select=E9,F63,F7,F82 --show-source --statistics
```

The same checks run in the GitHub Actions workflows under `House of Ravana/.github/workflows/`.

---

## License

No `LICENSE` file is currently present in this repository. Add one before publishing or distributing the project.
