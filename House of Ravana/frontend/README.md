# House of Ravana — Frontend

React 18 + Vite 7 + TypeScript + Tailwind CSS + Supabase

## Quick Start

```bash
npm install
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

The dev server starts on `http://localhost:8080` and proxies `/api` to Django at `http://localhost:8000`.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port 8080 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest suite |
| `npm exec tsc -- --noEmit` | Run TypeScript type check |

## Folder Structure

```text
src/
├── components/             ← Layout, guards, ErrorBoundary, UI primitives
├── contexts/               ← AuthContext, LanguageContext, HappinessContext, GuildContext
├── games/                  ← SnakeGame, MemoryMatch, TriviaGame
├── hooks/                  ← React Query & living engine hooks
├── i18n/                   ← English (en.ts) and Hindi (hi.ts) translations
├── integrations/supabase/  ← Singleton Supabase client
├── lib/                    ← Auth header helper, memory API, username utils
├── pages/                  ← Route pages (including guilds/ and locations/)
├── services/               ← Backend API clients (cassieApi, kingdomApi, livingEngine, onboardingApi)
├── test/                   ← Vitest setup and test suites
├── types/                  ← Shared TypeScript interfaces
├── App.tsx                 ← Router, ErrorBoundary, providers, ThemeSync
└── main.tsx                ← Application entry point
```

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `VITE_SUPABASE_ANON_KEY` | Optional alias fallback for publishable key |
| `VITE_API_BASE` | Backend API base (`/api` in production) |

## Themes

Five selectable themes (`cosmic` default, `dark`, `light`, `aurora`, `sakura`) managed via `ThemeSync` in `src/App.tsx` and `/theme`.

## AI Assistant (Cassie)

Cassie requests go through the Django backend (`/api/cassie/chat`) using `src/services/cassieApi.ts`, authenticated with Bearer JWT and CSRF headers. OpenAI credentials remain backend-only.
