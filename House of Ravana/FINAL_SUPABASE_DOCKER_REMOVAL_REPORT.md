# SUPABASE + DOCKER REMOVAL — MIGRATION FEASIBILITY REPORT

**Date:** 2026-09-28
**Requested scope:** Full removal of Supabase and Docker; migrate to self-hosted
Django + PostgreSQL + Redis/Celery + React/Vite.
**Outcome:** Execution stopped at Phase 1 (inventory) because two prerequisites for
a *safe* migration are absent on this host. No code was changed.

---

## WHY EXECUTION STOPPED

The migration instructions contain rules that cannot be satisfied in the current
environment. Three of them are decisive:

- **Rule 3** — "Build the replacement architecture before deleting the old dependency."
- **Rule 8** — "Do not delete production/user data."
- **Rule 14** — "Make changes incrementally and verify after each migration stage."

The replacement architecture cannot be built (no PostgreSQL server exists), and the
data cannot be exported (no privileged access to the source). Proceeding with the
frontend rewrite and Supabase deletion would therefore **guarantee permanent loss of
private user data** — the precise outcome Rule 8 forbids.

---

## BLOCKER 1 — No PostgreSQL server on this host

Phase 2 requires: *"Supabase Postgres becomes the application's normal PostgreSQL
database … the final production database must be PostgreSQL."*

There is no PostgreSQL server available:

| Probe | Result |
|---|---|
| `psql`, `pg_ctl`, `initdb`, `postgres` on PATH | not found |
| `C:\Program Files\PostgreSQL` | does not exist |
| Windows service matching `postgres` / `redis` | none |
| TCP listener on 5432 / 6379 | none |
| `psycopg2-binary` | installed — **driver only, no server** |

No PostgreSQL target exists to migrate into. Installing a database server is
infrastructure provisioning that was not authorised in this task, and Rule 3
forbids deleting the existing dependency before the replacement is verifiably running.

## BLOCKER 2 — Source data cannot be exported

Phase 11 requires a safe export/import of existing Supabase data. The only
credentials present on this host are **anon/publishable level** — the value stored as
`SUPABASE_SERVICE_ROLE_KEY` is a JWT whose payload role is `anon`.

Live export probe against the production project:

| Table | Rows exportable with host credentials |
|---|---|
| `profiles` | 210 |
| `posts` | 14 |
| `comments` | 10 |
| `likes` | 3 |
| `groups` | 12 |
| `events` | 2 |
| `achievements` | 10 |
| `group_members` | 1 |
| `conversations` | **0 — RLS blocked** |
| `conversation_participants` | **0 — RLS blocked** |
| `messages` | **0 — RLS blocked** |
| `cassie_chats` | **0 — RLS blocked** |
| `notifications` | **0 — RLS blocked** |
| `xp_transactions` | **0 — RLS blocked** |
| `bookmarks` | **0 — RLS blocked** |

**262 public rows are readable. Every private table returns zero rows.**

There is also no direct PostgreSQL connection string configured anywhere in the
application. `DATABASE_URL` / `POSTGRES_DB` appear only in `docker-compose.yml` and
`.github/workflows/backend.yml` — neither is a live connection.

Consequence: a migration run now would carry over public content only and silently
destroy **all** private messages, conversations, notifications, XP history and Cassie
chat history. That violates Rule 8 and Rule 14.

---

## PHASE 1 INVENTORY (completed, no changes)

### Supabase dependency map

| Layer | Coupling | Count |
|---|---|---|
| Frontend | `@supabase/supabase-js` runtime dependency | 1 |
| Frontend | source files importing it | 26 |
| Frontend | `supabase.from()` table operations | 86 |
| Frontend | `supabase.auth.*` calls | 21 |
| Frontend | `.channel()` realtime subscriptions | 10 |
| Frontend | `.rpc()` function calls | 9 |
| Frontend | `.storage` calls | 4 |
| Frontend | auth-critical files | `AuthContext.tsx`, `Login.tsx`, `AdminLogin.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `hooks/index.ts` |
| Backend | files referencing `SUPABASE_*` | 5 (`auth.py`, `views.py`, `config/health_check.py`, `config/settings.py`, `test_deployment.py`) |
| Backend | JWKS / Supabase JWT logic references | 25 |
| Backend | `rest/v1` and `auth/v1` call sites | 2 |

`backend/requirements.txt` line 2 states the coupling explicitly:
*"House of Ravana uses stdlib urllib for Supabase & OpenAI API calls."*

### Docker dependency map

| Artifact | Present | Role |
|---|---|---|
| `backend/Dockerfile` | yes | backend image |
| `frontend/Dockerfile` | yes | frontend build image |
| `docker-compose.yml` | yes | 8 services: `db`, `redis`, `backend`, `celery`, `celery-beat`, `nginx`, `flower` |
| `frontend/nginx.conf` | yes | container reverse proxy |
| `nginx/nginx.conf` | yes | container reverse proxy |

### Current persistence split

- **Django / SQLite** (`settings.py:94-95`): 109 tables, 7 users, 24 applied migrations.
  Holds the Living Engine / Kingdom / Wellbeing / Legacy / Memory feature models.
- **Supabase Postgres**: profiles, posts, comments, likes, follows, conversations,
  participants, messages, groups, events, achievements, notifications, XP, storage
  metadata, and all auth identities.

Both stores are live. The migration must consolidate them.

### Placeholder/mock inventory (from Phase 1 sweep)

| Marker | Frontend | Backend |
|---|---|---|
| `placeholder` | 43 | 10 |
| `mock` | 29 | 0 |
| `coming soon` | 20 | 0 |
| `setTimeout(` | 17 | 0 |
| `dummy` | 1 | 0 |
| `fake` | 0 | 3 |

Not yet classified — many are legitimate static UI copy. Classification requires
working code paths, which cannot be exercised until a backend target exists.

---

## WHAT IS REQUIRED TO PROCEED

Two items, both outside code changes:

1. **A PostgreSQL server reachable from this host** (install or a provisioned
   instance), plus credentials for a target database. Redis is also absent and would
   be needed for Celery/Channels.

2. **Privileged read access to the source data** — any one of:
   - a Supabase `service_role` key (the current variable holds an `anon` token), or
   - a direct PostgreSQL connection string / read-replica URI, or
   - a `pg_dump` produced by someone with database access.

With those in place the migration can run in the order the instructions require:
provision target → import and verify row counts → build Django API and auth →
replace frontend calls → realtime and storage → verify journeys → only then remove
Supabase and Docker.

---

## WHAT WAS NOT DONE

- No files created, modified, or deleted.
- No Supabase client, call, or environment variable removed.
- No Dockerfile, compose file, or nginx config removed.
- No migration executed. No SQL run.
- No credentials printed, generated, or replaced with placeholders.
- Git index, working tree, and HEAD untouched.

---

## FINAL DECISION

**NOT READY** — migration cannot begin safely.

The removal is achievable, but it is blocked on infrastructure, not on code. Attempting
it in this environment would irreversibly destroy private user data, which the
instructions explicitly prohibit. The application remains in its current, working
Supabase-backed state.
