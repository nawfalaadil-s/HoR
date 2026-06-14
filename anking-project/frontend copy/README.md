# House of Ravana — Frontend

React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Supabase

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Fill in your Supabase URL and anon key

# 3. Start dev server  (http://localhost:8080)
npm run dev
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server on port 8080 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm run test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |

## Folder Structure

```
src/
├── components/
│   ├── ui/                 ← shadcn/ui components
│   │   ├── toast.tsx
│   │   ├── toaster.tsx
│   │   ├── sonner.tsx
│   │   └── tooltip.tsx
│   ├── CassieBubble.tsx    ← Floating AI assistant button
│   ├── DashboardLayout.tsx ← Sidebar + bottom nav
│   ├── ProtectedRoute.tsx  ← Auth guards
│   └── RouteMetadata.tsx   ← Dynamic <title> per route
│
├── contexts/
│   ├── AuthContext.tsx     ← Supabase auth state
│   ├── LanguageContext.tsx ← EN/HI i18n
│   └── ThemeContext.tsx    ← 5 themes
│
├── hooks/
│   ├── index.ts            ← useFeedPosts, useLike, useFollow…
│   └── use-toast.ts        ← Toast hook
│
├── i18n/
│   ├── en.ts               ← English strings
│   └── hi.ts               ← Hindi strings
│
├── integrations/supabase/
│   └── client.ts           ← Supabase client singleton
│
├── pages/                  ← 20 route pages
├── types/index.ts          ← Shared TypeScript interfaces
├── lib/utils.ts            ← cn(), formatRelativeTime()
├── test/setup.ts           ← Vitest setup + Supabase mock
├── App.tsx                 ← Router + providers
└── main.tsx                ← Entry point
```

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key |
| `VITE_SUPABASE_PROJECT_ID` | Your project ID |

## Themes

The app ships with 5 built-in themes (switchable at `/theme`):
- **Dark** (default) — Cosmic dark with cyan neon
- **Light** — Clean minimal
- **Midnight** — Pure indigo darkness
- **Aurora** — Northern lights
- **Sakura** — Cherry blossom nights

## AI Assistant (Cassie)

Cassie uses the Anthropic Claude API with **streaming** (`claude-sonnet-4-20250514`).
The API is called directly from the browser — no backend proxy needed.
Conversations are trimmed to the last 20 messages to stay within context limits.

> **Note:** The Cassie feature requires the Anthropic API to be accessible from your deployment.
