# House of Ravana — Privacy-First Social Platform

> Full-stack social platform for India.
> Stack: React 18 · Vite 7 · TypeScript · Tailwind CSS · Supabase · Django 5.2 · PostgreSQL · Cassie AI (OpenAI)

The application source lives in `House of Ravana/`. Paths below are relative to the repository root.

---

## Repository Layout

```text
.
├── .github/workflows/             ← Root CI/CD workflows (backend.yml, frontend.yml)
├── docs/
│   ├── architecture/              ← System architecture reference
│   ├── deployment/                ← Production deployment, env vars & troubleshooting
│   └── security/                  ← Security controls & credential rotation guide
├── scripts/                       ← Deployment simulation & live Cassie smoke scripts
├── House of Ravana/
│   ├── frontend/                  ← React SPA (Vite + TypeScript + PWA)
│   │   ├── public/                ← Static assets, PWA manifest, icons, offline fallback
│   │   ├── src/                   ← Components, pages, hooks, contexts, services, tests
│   │   ├── .env.example
│   │   └── package.json
│   ├── backend/                   ← Django 5.2 API + Supabase SQL migrations
│   │   ├── config/                ← Django settings, URLs, health checks, WSGI/ASGI
│   │   ├── cassie/                ← AI, sanctuary, kingdom, auth, middleware, tests
│   │   ├── supabase/migrations/   ← Numbered SQL migrations (01–26) + run order
│   │   ├── .env.example
│   │   └── requirements.txt
│   └── README.md
├── package.json                   ← Root convenience scripts
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Supabase Setup
Run migrations in `House of Ravana/backend/supabase/migrations/` in the order specified by [`00_run_order.md`](House%20of%20Ravana/backend/supabase/migrations/00_run_order.md).

### 2. Frontend
```bash
cd "House of Ravana/frontend"
npm install
cp .env.example .env
npm run dev
```

### 3. Backend
```bash
cd "House of Ravana/backend"
python -m pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

---

## Documentation

- [Architecture Overview](docs/architecture/ARCHITECTURE.md)
- [Production Deployment & Environment Reference](docs/deployment/DEPLOYMENT.md)
- [Security Controls & Key Rotation](docs/security/SECURITY.md)
- [SQL Migration Run Order](House%20of%20Ravana/backend/supabase/migrations/00_run_order.md)

---

## Validation Commands

Frontend (`House of Ravana/frontend`):
```bash
npm run lint
npm exec tsc -- --noEmit
npm test -- --coverage
npm run build
```

Backend (`House of Ravana/backend`):
```bash
python manage.py check
python manage.py migrate --check
python manage.py test cassie --verbosity=2
```

---

## License

No `LICENSE` file is currently present in this repository. Add one before publishing or distributing the project.
