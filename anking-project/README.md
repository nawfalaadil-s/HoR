# House of Ravana — Privacy-First Social Platform

> Full-stack social media platform built for India 🇮🇳
> Stack: React · Vite · TypeScript · Tailwind CSS · shadcn/ui · Supabase · Cassie AI

---

## Project Structure

```
anking-project/
├── frontend/          ← React app (Vite + TypeScript)
│   ├── public/        ← Static assets + PWA icons
│   ├── src/           ← All source code
│   └── package.json
│
├── backend/           ← Supabase configuration
│   └── supabase/
│       ├── migrations/ ← 13 SQL migration files
│       └── config.toml
│
└── README.md          ← This file
```

---

## Getting Started

### Step 1 — Set up the Backend (Supabase)

1. Create a free project at https://app.supabase.com
2. Open the **SQL Editor** and run each migration in order:
   ```
   backend/supabase/migrations/01_profiles.sql
   backend/supabase/migrations/02_friend_requests.sql
   ... (run all 13 files in order)
   backend/supabase/migrations/13_activity_search.sql
   ```
3. In **Database → Replication**, enable realtime for:
   `notifications`, `messages`, `conversations`, `follows`

See `backend/README.md` for full backend setup instructions.

### Step 2 — Set up the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Supabase credentials

# Start dev server
npm run dev
# → Opens at http://localhost:8080
```

See `frontend/README.md` for full frontend documentation.

---

## Features

| Feature | Status |
|---|---|
| Authentication (email/password) | ✅ |
| User profiles + avatars | ✅ |
| Post feed with likes & comments | ✅ |
| Direct messages (realtime) | ✅ |
| Notifications (realtime) | ✅ |
| Follow / follower system | ✅ |
| Friend requests | ✅ |
| Full-text search | ✅ |
| Cassie AI assistant (streaming) | ✅ |
| Games + achievements + leaderboard | ✅ |
| 5 visual themes | ✅ |
| Hindi + English (i18n) | ✅ |
| PWA — installable offline | ✅ |
| Admin dashboard | ✅ |
| Groups & events | 🚧 Coming soon |
| Albums | 🚧 Coming soon |

---

## Tech Stack

**Frontend**
- React 18 + TypeScript + Vite 7
- Tailwind CSS + shadcn/ui
- React Query v5 (data fetching + caching)
- React Router v6 (routing)
- Framer Motion (animations)
- Sonner (toast notifications)

**Backend**
- Supabase (PostgreSQL + Auth + Storage + Realtime)
- Row Level Security (RLS) on every table
- 13 migrations with triggers, functions, and full-text search

**AI**
- Anthropic Claude (`claude-sonnet-4-20250514`)
- Server-sent events (SSE) streaming
- Max 20 message history per session

---

## Design System

**AXIOM** — Electric lime `#b5ff00` on near-black `#09090f`
(Login / Dashboard / Admin use the **HOUSE OF RAVANA** Victorian broadsheet aesthetic)

**Fonts:** Syne (display) · IBM Plex Mono (data) · Crimson Pro (body) · Courier Prime (labels)

---

## License

MIT © House of Ravana. Made with ❤️ in India.
