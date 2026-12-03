# House of Ravana — Privacy-Focused Social Platform

> Full-stack social community, Living Kingdom progression, wellbeing support, and AI companion platform.  
> **Stack:** React 18 · Vite 7 · TypeScript 5.9 · Tailwind CSS 3 · TanStack Query 5 · Supabase (Auth, PostgreSQL, Storage, Realtime) · Django 5.2 · PostgreSQL · Cassie AI (OpenAI `gpt-4o-mini`)

The main application source resides in [`House of Ravana/`](House%20of%20Ravana/README.md). All paths below are relative to the repository root (`Source Code/HoR/`).

---

## Table of Contents

1. [System Architecture & Flow Diagrams](#system-architecture--flow-diagrams)
2. [How It Works](#how-it-works)
3. [Project Components](#project-components)
   - [Frontend Components (`House of Ravana/frontend/src/`)](#frontend-components)
   - [Backend Components (`House of Ravana/backend/`)](#backend-components)
   - [Supabase Database & RLS (`House of Ravana/backend/supabase/`)](#supabase-database--rls)
4. [Repository Layout](#repository-layout)
5. [Quick Start](#quick-start)
6. [Validation, Testing & CI/CD](#validation-testing--cicd)
7. [Documentation](#documentation)

---

## System Architecture & Flow Diagrams

House of Ravana uses a **dual-store hybrid architecture**:
- **Supabase** provides browser-facing authentication (Email/Password, Google, Apple, TOTP MFA), social data storage with Row-Level Security (RLS), file storage buckets (`avatars`, `post-images`, `album-images`), and Realtime subscriptions.
- **Django 5.2** provides authenticated API orchestration (`/api/cassie/*`) for Cassie AI, Living Kingdom & Sanctuary engines, wellbeing tracking, privacy preferences, data export, cross-store account deletion, and server-side administrative controls, backed by **PostgreSQL**.

### 1. High-Level Component Architecture

```mermaid
flowchart LR
    User["User Browser / PWA (React 18 + Vite 7)"]
    SupaAuth["Supabase Auth & TOTP MFA"]
    SupaDB["Supabase PostgreSQL (Social Tables + RLS 01..27)"]
    SupaRT["Supabase Storage & Realtime"]
    API["Django 5.2 API (/api/cassie/*)"]
    MW["Django Security Middleware Pipeline"]
    DjangoDB["Django PostgreSQL (71 Models / 0001..0008)"]
    Cache["Django Cache (LocMem / Redis)"]
    OpenAI["OpenAI API (gpt-4o-mini)"]

    User -->|"Login / OAuth / MFA"| SupaAuth
    User -->|"RLS-protected Posts, DMs, Friends, Likes"| SupaDB
    User -->|"Media Uploads & Live Events"| SupaRT
    User -->|"Bearer JWT + X-CSRFToken"| API

    API --> MW
    MW -->|"Rate Limiting & Ban Cache"| Cache
    MW -->|"Verified Request"| DjangoDB
    API -->|"Cassie AI Completion"| OpenAI
    API -->|"Service Role Admin REST & Auth"| SupaDB
    API -->|"User Session Revocation / Deletion"| SupaAuth
```

### 2. Backend Request Security & Authorization Flow

Every request to `/api/cassie/*` traverses the custom security pipeline configured in [`House of Ravana/backend/config/settings.py`](House%20of%20Ravana/backend/config/settings.py) and [`House of Ravana/backend/cassie/middleware.py`](House%20of%20Ravana/backend/cassie/middleware.py):

```mermaid
flowchart TD
    Req["Incoming Request to /api/cassie/*"] --> SecMW["1. SecurityMiddleware (CORS, Size Limit, Headers, CSP)"]
    SecMW --> CSRFMW["2. CSRFProtectionMiddleware (hor_csrftoken Cookie/Header Check)"]
    CSRFMW --> AuthMW["3. AuthenticationMiddleware"]

    AuthMW --> TokenCheck["Verify Bearer JWT (Supabase JWKS ES256 or Local HS256)"]
    TokenCheck -->|"Invalid / Expired"| R401["HTTP 401 Unauthorized"]
    TokenCheck -->|"Valid Token"| BanCheck["Check Server-Side Ban Status (is_active + Supabase is_banned)"]
    BanCheck -->|"Banned"| R403Ban["HTTP 403 Account Suspended"]
    BanCheck -->|"Active User"| IDOR["Check OWNERSHIP_FIELDS & RECORD_OWNERS Map"]
    IDOR -->|"Cross-User Mismatch"| R403IDOR["HTTP 403 Forbidden"]

    IDOR -->|"Owner / Allowed"| RateMW["4. RateLimitMiddleware (Trusted Proxy IP + Cache Bucket)"]
    RateMW -->|"Limit Exceeded"| R429["HTTP 429 Too Many Requests"]
    RateMW -->|"Within Quota"| InputMW["5. InputValidationMiddleware (Sanitize Payload / Mask 500s)"]

    InputMW --> View["Django View + AuthorizationManager RBAC / MFA (aal2)"]
    View -->|"Insufficient Role or Missing MFA"| R403Role["HTTP 403 Forbidden"]
    View -->|"Authorized"| Resp["JSON Response (Paginated / Atomic DB Transaction)"]
```

### 3. Direct Messaging & Cassie AI Data Flow

```mermaid
sequenceDiagram
    actor Alice
    participant UI as React SPA
    participant Supa as Supabase PostgreSQL (RLS)
    participant Django as Django /api/cassie/*
    participant AI as OpenAI gpt-4o-mini

    Note over Alice,Supa: Direct Messaging Flow (SOC-02)
    Alice->>UI: Select recipient in New DM modal or UserProfile
    UI->>Supa: RPC create_direct_conversation(p_other_user_id)
    Supa-->>Supa: Check auth.uid(), not self, not banned, not in user_blocks
    Supa-->>UI: Return existing or new conversation_id
    Alice->>UI: Send message
    UI->>Supa: INSERT messages + batched participant/unread queries

    Note over Alice,AI: Cassie AI Flow (PRV-01)
    Alice->>UI: Send message to Cassie (/cassie or /cassie-guide)
    UI->>Django: POST /api/cassie/chat (Bearer JWT + CSRF)
    Django->>Django: Check ban status, daily cap (100), & cassie_memory_consent
    Django->>AI: Non-clinical safety prompt + conversation history
    AI-->>Django: AI response text
    Django->>Supa: Persist to cassie_chats (only if consent enabled, respecting retention)
    Django-->>UI: Return reply (or DELETE /api/cassie/chat wipes history)
```

---

## How It Works

1. **Identity, Authentication & MFA:**
   - Users sign in via Supabase Auth (Email/Password, Google, Apple) or configured local Django auth (`ALLOW_LOCAL_DJANGO_AUTH` can be set `False` in production).
   - Admin routes (`/admin/login`, `/admin`) require TOTP MFA (`aal2`) verification via `supabase.auth.mfa` on the frontend and server-side `AuthorizationManager` + `aal2` token checks in [`admin_views.py`](House%20of%20Ravana/backend/cassie/admin_views.py).
   - Banned accounts are blocked across React (`AuthContext`), Django `AuthenticationMiddleware` + `auth.py`, and Supabase RLS policies (`is_user_banned()`).
2. **Social Sanctuary & Community:**
   - Authenticated users create, edit, delete, like, bookmark, share, and comment on posts (`/home`, `/post/:postId`, `/creations`, `/bookmarks`, `/liked`).
   - Users search profiles via safe column allowlists (`PUBLIC_PROFILE_COLUMNS` in [`profileSelect.ts`](House%20of%20Ravana/frontend/src/lib/profileSelect.ts)), send/accept/cancel friend requests (`/friends`, `/friend-requests`), follow/unfollow (`/followers/:userId`, `/following/:userId`), block/unblock users (`user_blocks`), and chat in DMs (`/messages`).
3. **Living Kingdom, Quests & Wellbeing:**
   - Users progress through onboarding journeys, relationships, emotional wellbeing signals (mood/burnout/loneliness/overwhelm checks), legacy books/projects, community council/contribution systems, interactive mini-games (`/games`), and 8 Kingdom regions (`/kingdom/*`) + guilds (`/guilds/:slug`).
   - Quest completion uses atomic DB transactions (`transaction.atomic()` + `select_for_update()`) with server-side objective verification.
4. **Privacy, Data Export & Cross-Store Account Deletion:**
   - Users manage privacy settings (`is_private`, `allow_messages_from`, `show_activity_status`, `cassie_memory_consent`, `cassie_retention_days`) via [`PrivacySecuritySettings.tsx`](House%20of%20Ravana/frontend/src/components/PrivacySecuritySettings.tsx) backed by [`privacy_views.py`](House%20of%20Ravana/backend/cassie/privacy_views.py).
   - Users can download a user-scoped JSON data export (`GET /api/cassie/account/export`) or permanently delete their account (`DELETE /api/cassie/account` requiring `"DELETE"` confirmation + password verification), which deletes/cleans both Django and Supabase records fail-closed and revokes active tokens.
5. **Accessibility, Localization & Themes:**
   - Preferences (`high_contrast`, `reduced_motion`, `large_text`, `text_size`, `focus_indicators`, `simplified_interface`) apply live DOM classes/attributes via [`AccessibilityContext.tsx`](House%20of%20Ravana/frontend/src/contexts/AccessibilityContext.tsx) and CSS rules in `index.css`.
   - Translations (`en`, `hi` + extensible registry) are served via [`LanguageContext.tsx`](House%20of%20Ravana/frontend/src/contexts/LanguageContext.tsx), alongside 5 switchable UI themes (`cosmic`, `dark`, `light`, `aurora`, `sakura`).

---

## Project Components

### Frontend Components

Located in `House of Ravana/frontend/src/`:

| Category | Key Files & Modules | Responsibility |
|---|---|---|
| **App Shell & Routing** | `App.tsx`, `main.tsx`, `components/RouteMetadata.tsx`, `components/ErrorBoundary.tsx`, `components/DashboardLayout.tsx` | Root providers, `React.lazy()` code-split routes, `ThemeSync`, per-route page titles/SEO metadata, and shared navigation layout |
| **Auth & Guards** | `contexts/AuthContext.tsx`, `components/ProtectedRoute.tsx`, `pages/Login.tsx`, `pages/AdminLogin.tsx`, `lib/apiAuth.ts` | Session lifecycle, banned-user lockout, route protection (`ProtectedRoute`, `AdminRoute`), TOTP MFA login/enrollment, CSRF/Bearer header injection |
| **Contexts (Global State)** | `AccessibilityContext.tsx`, `LanguageContext.tsx`, `HappinessContext.tsx`, `GuildContext.tsx` | Real DOM accessibility class syncing, English/Hindi i18n `t()`, emotional support context, guild state management |
| **Social & Messaging UI** | `pages/SanctuaryExperience.tsx`, `pages/PostDetailPage.tsx`, `pages/Creations.tsx`, `pages/MessagesPage.tsx`, `pages/UserProfile.tsx`, `pages/FriendRequests.tsx`, `pages/FollowersPage.tsx`, `pages/SearchResults.tsx`, `hooks/index.ts`, `lib/profileSelect.ts` | Feed & post CRUD, nested comments/replies, likes/bookmarks, batched DM threads + New DM modal (`create_direct_conversation`), friend/block flows, column-safe profile queries |
| **Living Kingdom & Mini-Games** | `pages/Kingdom.tsx`, `pages/LivingJourney.tsx`, `pages/guilds/GuildsPage.tsx`, `pages/guilds/GuildDetailPage.tsx`, `pages/locations/*.tsx` (8 locations), `games/` (`SnakeGame`, `MemoryMatch`, `TriviaGame`), `components/LivingKingdom.tsx` | Kingdom dashboard, 8 region hubs, guild creation/joining/management, quests, and casual games |
| **Privacy, Wellbeing & Cassie** | `components/PrivacySecuritySettings.tsx`, `pages/CassiePage.tsx`, `pages/CassieGuide.tsx`, `components/CassieDigitalGuide.tsx`, `components/HappinessEngine.tsx`, `pages/AccessibilitySettings.tsx`, `pages/ProfileSettings.tsx`, `pages/UserFlowPage.tsx` | Privacy toggles, JSON export, verified account deletion, Cassie chat & memory wipe, wellbeing check-ins, settings screens |
| **Admin UI** | `pages/Admin.tsx`, `components/admin/AdminAnalyticsOverview.tsx`, `components/ReportModal.tsx` | Moderation dashboard, user management, report queue, real-metric overview cards |
| **API Services** | `services/cassieApi.ts`, `services/kingdomApi.ts`, `services/livingEngine.ts`, `services/onboardingApi.ts`, `services/privacyApi.ts`, `lib/memoryApi.ts`, `integrations/supabase/client.ts` | Typed REST clients targeting `/api/cassie/*` and singleton Supabase client |
| **Tests & PWA Assets** | `test/` (`App.test.tsx`, `useLike.test.tsx`, `onboardingApi.test.ts`, `productionReadiness.test.tsx`), `lib/username.test.ts`, `public/` (`og-image.svg`, `robots.txt`, `sitemap.xml`, `offline.html`) | Vitest + React Testing Library suites, Workbox PWA service worker (`vite-plugin-pwa`), sanitized SEO assets |

### Backend Components

Located in `House of Ravana/backend/`:

| Module / File | Responsibility |
|---|---|
| `config/settings.py`, `config/urls.py`, `config/health_check.py` | PostgreSQL-only DB setup, HTTPS/CORS/CSRF/rate-limit config, `/api/cassie/` routing, `/health`, `/health/ready`, `/health/alive` probes |
| `cassie/auth.py` | Dual JWT verification (Supabase ES256 JWKS & local HS256), `JWTManager`, `AuthorizationManager` (`user`, `council`, `moderator`, `admin`, `superadmin`), TOTP `aal2` claim checks, cache-backed rate limiter, trusted proxy IP parser, `is_user_banned` |
| `cassie/middleware.py` | 5-stage security pipeline (`SecurityMiddleware`, `CSRFProtectionMiddleware`, `AuthenticationMiddleware`, `RateLimitMiddleware`, `InputValidationMiddleware`) + `OWNERSHIP_FIELDS` & `RECORD_OWNERS` IDOR defense |
| `cassie/user_bridge.py`, `cassie/supabase_client.py` | Maps Supabase UUIDs to local `SupabaseIdentity`/Django users; scheme-validated REST/Auth admin client using `SUPABASE_SERVICE_ROLE_KEY` |
| `cassie/models.py`, `cassie/migrations/0001`–`0008` | 71 Django models covering memories, relationships, wellbeing, quests, kingdom, guilds, legacy, and `UserPrivacyPreference` (`0008`) |
| `cassie/views.py` | Local auth endpoints (`/auth/register`, `/login`, `/refresh`, `/logout`, `/me`, `/csrf`) with password validation & throttling + Cassie AI chat (`POST`/`DELETE /api/cassie/chat`) |
| `cassie/privacy_views.py` | User privacy preferences (`GET`/`PATCH /privacy/preferences`), JSON export (`/account/export`), cross-store verified account deletion (`/account/delete`) |
| `cassie/admin_views.py` | Server-side `/admin/users`, `/ban`, `/unban`, `/role`, `/audit-logs` gated by `AuthorizationManager` + MFA |
| `cassie/pagination.py` | Shared offset/limit pagination helper with bounded limits for list endpoints |
| Domain View Modules | `kingdom_views.py`, `living_engine_views.py`, `kingdom_engine_views.py`, `memory_views.py`, `onboarding_views.py`, `wellbeing_views.py`, `legacy_views.py`, `unified_living_experience_views.py` |
| Simulation / Logic Engines | `cassie_orchestrator.py`, `civilization_system.py`, `legacy_continuation.py`, `real_world_bridge.py`, `unified_living_experience.py` |
| `cassie/tests.py`, `test_security.py`, `test_privacy.py` | 22 Django test cases covering JWT lifecycle, RBAC 403s, cross-account IDOR 403s, ban rejection, atomic quests, consent/deletion/export, and health/pagination |

### Supabase Database & RLS

Located in `House of Ravana/backend/supabase/`:

- **`migrations/01_profiles.sql` – `27_remediation_rls_and_security.sql`** (+ `fix_trigger_like_xp.sql`): Relational schema, triggers, storage bucket policies, moderation audit logs, XP helpers, privacy columns (`is_private`, `allow_messages_from`), `user_blocks`, `create_direct_conversation()` RPC, and row/column-level RLS enforcement.
- **`migrations/rollback/27_rollback.sql`**: Rollback script paired with migration `27`.
- **`migrations/00_run_order.md`**: Exact migration sequence and dependency notes.
- **`tests/test_rls.py`**: Automated PostgreSQL RLS suite executing migrations `01`–`27` and verifying `anon`, `authenticated`, cross-user, banned-user, moderator, and admin policies.

---

## Repository Layout

```text
.
├── .github/workflows/
│   ├── backend.yml                ← Deploy check, migrate check, tests, RLS suite, flake8, bandit, secret scan
│   └── frontend.yml               ← Typecheck, eslint, vitest, production build, dist secret scan, npm audit
├── docs/
│   ├── architecture/              ← System architecture reference
│   ├── deployment/                ← Production deployment & environment variables
│   ├── security/                  ← Security controls & manual credential rotation guide
│   └── remediation/               ← Production readiness report, roadmap, migration plan, testing & go-live checklist
├── scripts/                       ← Deployment simulation & live Cassie smoke scripts
├── House of Ravana/
│   ├── frontend/
│   │   ├── public/                ← Manifest, robots.txt, sitemap.xml, og-image.svg, offline fallback
│   │   ├── src/                   ← App.tsx, components/, contexts/, games/, hooks/, i18n/, integrations/, lib/, pages/, services/, test/, types/
│   │   ├── .env.example
│   │   ├── package.json
│   │   └── vite.config.ts
│   ├── backend/
│   │   ├── config/                ← Django settings, root URLs, health checks, WSGI/ASGI
│   │   ├── cassie/                ← Views, auth, middleware, models, migrations (0001–0008), tests
│   │   ├── supabase/
│   │   │   ├── migrations/        ← Numbered SQL migrations (01–27), rollback/, 00_run_order.md
│   │   │   └── tests/test_rls.py  ← PostgreSQL SQL & RLS security verification suite
│   │   ├── .env.example
│   │   └── requirements.txt
│   └── README.md
├── package.json                   ← Root convenience scripts (dev, build, lint, typecheck, test)
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Supabase Setup
Apply migrations in `House of Ravana/backend/supabase/migrations/` in the order documented in [`00_run_order.md`](House%20of%20Ravana/backend/supabase/migrations/00_run_order.md) (`01_profiles.sql` through `27_remediation_rls_and_security.sql`, plus `fix_trigger_like_xp.sql`), enable Supabase Realtime for social tables, and enable TOTP MFA for admin accounts.

### 2. Backend (`House of Ravana/backend`)
```bash
cd "House of Ravana/backend"
python -m pip install -r requirements.txt
cp .env.example .env
# Configure DJANGO_SECRET_KEY, POSTGRES_*, SUPABASE_*, and OPENAI_API_KEY
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

### 3. Frontend (`House of Ravana/frontend`)
```bash
cd "House of Ravana/frontend"
npm install
cp .env.example .env
# Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```
The Vite dev server runs at `http://localhost:8080` and proxies `/api` requests to Django at `http://localhost:8000`.

---

## Validation, Testing & CI/CD

**Frontend (`House of Ravana/frontend`):**
```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm audit --omit=dev --audit-level=critical
```

**Backend (`House of Ravana/backend`):**
```bash
python manage.py check --deploy
python manage.py makemigrations --check --dry-run
python manage.py test cassie --noinput --verbosity=2
python supabase/tests/test_rls.py
flake8 cassie config --count --select=E9,F63,F7,F82 --show-source --statistics
bandit -r cassie config -ll -x cassie/migrations
```

---

## Documentation

- [System Architecture Reference](docs/architecture/ARCHITECTURE.md)
- [Production Readiness Report & Finding Tracker](docs/remediation/PRODUCTION_READINESS_REPORT.md)
- [Deployment Checklist](docs/remediation/DEPLOYMENT_CHECKLIST.md) & [Environment Reference](docs/deployment/DEPLOYMENT.md)
- [Database Migration & Rollback Plan](docs/remediation/DATABASE_MIGRATION_PLAN.md) & [SQL Migration Run Order](House%20of%20Ravana/backend/supabase/migrations/00_run_order.md)
- [Security Remediation](docs/remediation/SECURITY_REMEDIATION.md) & [Security Controls](docs/security/SECURITY.md)

---

## License

No `LICENSE` file is currently present in this repository. Add one before publishing or distributing the project.
