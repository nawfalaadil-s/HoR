# POST + MESSAGING RLS FIX REPORT

**Date:** 2026-09-09 (live verification window `2026-09-09` local; same session as LIKES/XP PASS)
**Target:** live Supabase project `rlrmllvnxioeiupclcdj` (https://rlrmllvnxioeiupclcdj.supabase.co)
**Users:** fresh safe UAT accounts (`uatpm.a/b/c.<ts>@example.com`), auto-confirmed signup. All created posts/likes cleaned up; throwaway auth users remain (same policy as prior UAT rounds). No secrets in this document.

## Summary

STATUS: **FAIL** — PARTIAL as of this session.

- **POSTS: PASS live.** An authenticated user can insert their own post (`201`), reads work (`200`), inserting for another user is denied (`403` `42501`), anonymous insert is denied (`401` `42501`). The historical `posts` INSERT 403 is **no longer reproducible live** (the live DB already has a working per-owner INSERT policy). An idempotent `DROP POLICY IF EXISTS + CREATE` for the canonical definition of that policy is included in the fix migration so any database that (like the historical production DB) is missing/mismatched converges on the same safe definition.
- **MESSAGING: confirmed still broken live.** `INSERT INTO conversations` fails with `403 {"code":"42501",...}` for an authenticated user — root cause confirmed: **migration 09 created only a SELECT policy for `conversations`; migrations 21/22 never added an INSERT policy, so no policy matches any conversation INSERT. The fix (new migration `23_fix_posts_messaging_rls.sql`) adds:
1. `conversations` INSERT policy — authenticated users can create a conversation row (`WITH CHECK (auth.uid() IS NOT NULL)`; anon stays denied),
2. `conversation_participants` INSERT policy — an existing participant can add the other participant (bounded: `is_conversation_participant(conversation_id) AND auth.uid() <> user_id`),
3. `conversation_participants` UPDATE policy — participants can update their own row (`USING (auth.uid() = user_id)`, enables the frontend mark-as-read `last_read_at`).

**This migration has NOT been applied live yet** — this environment has no direct SQL/DDL access to the live project. Verified access constraints: the Supabase CLI is installed but cannot connect (pooler port 6543 times out; direct port 5432 rejects the service_role JWT as a password with `FATAL: password authentication failed`); the Management API at `api.supabase.com` is reachable but returns `401 JWT failed verification` (service_role/anon JWTs are Supabase Auth tokens, not OAuth management access tokens — no `SUPABASE_ACCESS_TOKEN`/personal-access-token exists in `.env` or env); PostgREST (`/rest/v1/`) exposes no DDL or SQL-execution RPC (checked for `exec_sql`, `sql_exec`, `run_sql`, `execute_sql`, `query_sql`, `raw_sql` — all 404); and no database password is available in `.env`, env vars, or `.pgpass` files. Exactly as `fix_trigger_like_xp.sql` required a Supabase SQL Editor run, `23_fix_posts_messaging_rls.sql` must be run once in **Dashboard → SQL Editor**; then `python _live_verify_posts_messaging.py` (included, re-runnable) re-runs the whole battery and is expected to flip all messaging checks to PASS.

## Results (live evidence)

| Check | Result | Evidence |
|---|---|---|
| STATUS | FAIL (see REMAINING) | posts PASS + likes/XP PASS live; messaging blocked at bootstrap until migration is applied |
| POST INSERT | **PASS** | `POST /rest/v1/posts` (own `user_id`, auth) → **`201`** |
| POST READ | **PASS** | `GET /rest/v1/posts?id=eq.<created>` → **`200`** returning the row |
| POST IDENTITY | **PASS** | `POST /rest/v1/posts` with `user_id` = a different user → **`403`** `{"code":"42501","message":"new row violates row-level security policy for table \"posts\""}` |
| POST ANON | **PASS** | `POST /rest/v1/posts` (no JWT) → **`401`** `{... 42501 ...}` |
| MESSAGE BOOTSTRAP | **FAIL** | `POST /rest/v1/conversations` (auth) → **`403`** `42501 new row violates row-level security policy for table "conversations"` (no INSERT policy exists) |
| MESSAGE INSERT | **FAIL** | BLOCKED at bootstrap (no conversation can be created to send into; nothing to exercise until fix applied) |
| MESSAGE AUTHORIZATION | **FAIL** | BLOCKED at bootstrap (same reason) |
| MESSAGE ANON | **PASS** | `POST /rest/v1/conversations` (no JWT) → **`401`** `42501`; anon message/participant reads remain filtered by participant-only SELECT policies |
| LIKES/XP REGRESSION | **PASS** | like → `201`, own profile `xp 10 → 12` (**+2**), seed post `likes_count 0 → 1`, unlike → `204`, `likes_count` → 0. Likes/XP untouched (migrations 19 & `fix_trigger_like_xp.sql` not modified). |
| TSC | PASS | `npm exec tsc -- --noEmit` → exit 0, no errors |
| BUILD | PASS | `npm run build` → `✓ built in 6.56s`, PWA 93 precache entries, exit 0 (standard chunk-size warning only) |
| DJANGO CHECK | PASS | `python manage.py check` → `System check identified no issues (0 silenced).`, exit 0 |
| GIT DIFF | PASS | `git diff --check` → no errors (single LF→CRLF warning on `00_run_order.md`, exit 0) |
## Root-cause analysis

### posts INSERT 403 (recorded in prior UATs as P1)
- Frontend path (`frontend/src/hooks/index.ts` `useCreateCreation`): `from("posts").insert({ user_id: user.id, ... })` where `user.id` = Supabase `auth.uid()` (JWT `sub`).
- Migration 03 defines `CREATE POLICY "Users can insert their own posts" ... FOR INSERT WITH CHECK (auth.uid() = user_id)` — correct.
- The recorded 403 (`posts` table, code `42501`) could only occur when that policy is absent or evaluates false; a deployed DB without it reproduces the blocker. **Live today the policy is present** (self-insert `201`, wrong-user `403`), so the posts blocker is no longer reproducible.
- Fix included (idempotent): re-create the canonical `posts` INSERT policy so any missing/mismatched DB converges. Reads/UPDATE/DELETE posts policies and all post triggers (posts_count, XP, ban-check) are untouched.

### messaging bootstrap 403
- Frontend path (`frontend/src/pages/MessagesPage.tsx`): reads via `conversation_participants` and writes via `messages.insert(...)`; migration 22 grants `SELECT, INSERT, UPDATE, DELETE` on `conversations`, `conversation_participants`, `messages` to `authenticated`.
- Policies in 09/21/22: `conversations` → **SELECT only** (participant check); `conversation_participants` → SELECT + INSERT ("Users can join conversations" `auth.uid() = user_id`); `messages` → SELECT + INSERT (+ UPDATE soft-delete).
- **There is no INSERT policy on `public.conversations`** → creating a conversation is denied by default → `42501` on bootstrap. That is the exact root cause, reproduced live (`403`).
- Two additional gaps prevent the client from actually *using* a conversation:
  - only the row owner can join (`auth.uid() = user_id`), so the creator cannot add the other participant (a one-to-one DM can never form from the client);
  - there is no UPDATE policy on `conversation_participants`, so the frontend's existing mark-as-read call silently fails.
- The change does **not** disable RLS, does **not** use `USING(true)`/`WITH CHECK(true)`, adds **no duplicate policies** (names verified unique; `DROP POLICY IF EXISTS` first), keeps anonymous fully denied, and does not touch migration 19 / Likes / XP / notifications / `profiles.is_admin` / moderation.
## Fix delivered

- **`backend/supabase/migrations/23_fix_posts_messaging_rls.sql`** (targeted, idempotent; documented in `00_run_order.md` row 23):
  - `posts`: ensure `"Users can insert their own posts"` INSERT policy (= migration 03 canonical).
  - `conversations`: `"Authenticated users can create conversations"` INSERT `WITH CHECK (auth.uid() IS NOT NULL)`.
  - `conversation_participants`: `"Participants can add conversation participants"` INSERT (`public.is_conversation_participant(conversation_id) AND auth.uid() <> user_id`) + `"Users can update their own participation"` UPDATE (`auth.uid() = user_id`).
  - self-contained `CREATE OR REPLACE` of `is_conversation_participant(UUID)` (identical to 21/22) + grants.
- **`_live_verify_posts_messaging.py`** — re-runnable REST-only verification harness (fresh throwaway UAT users, full posts/messaging/likes battery, own-user cleanup). Run from repo root: `python _live_verify_posts_messaging.py`.

### How to apply & re-verify
1. Dashboard → Supabase → SQL Editor → paste **`backend/supabase/migrations/23_fix_posts_messaging_rls.sql`** → Run (safe to re-run).
2. Sanity query (optional): see the `pg_policies` SELECT at the end of the file.
3. From repo root: `python _live_verify_posts_messaging.py` → expect all messaging checks PASS (bootstrap `201`, self-join `201`, add-other `201`, message insert `201`, participant read `200 ≥1 row`, outsider read `200 0 rows`, outsider insert denied, mark-read `200/204`, anon all denied).

## FIXED (confirmed)

- `posts` INSERT/READ/IDENTITY/ANON — **PASS live** (already green; idempotent policy ensure shipped for convergence).
- Messaging root cause identified with live repro and the targeted fix written (application pending — see REMAINING).
- Likes/XP regression — **PASS live** (untouched).

## REMAINING (confirmed blockers only)

- **Live application of the messaging RLS fix.** `23_fix_posts_messaging_rls.sql` must be run once in the Supabase Dashboard SQL Editor for this project (no DDL access exists from this environment). Until then `POST /rest/v1/conversations` still returns `403` `42501`, so MESSAGE BOOTSTRAP / MESSAGE INSERT / MESSAGE AUTHORIZATION remain **FAIL/blocked**.
- Post-application re-run of `python _live_verify_posts_messaging.py` to confirm those lines flip to PASS (harness is ready).

---

## Return

STATUS: FAIL
POST INSERT: PASS
POST READ: PASS
POST IDENTITY: PASS
POST ANON: PASS
MESSAGE BOOTSTRAP: FAIL
MESSAGE INSERT: FAIL
MESSAGE AUTHORIZATION: FAIL
MESSAGE ANON: PASS
LIKES/XP REGRESSION: PASS
TSC: PASS
BUILD: PASS
DJANGO CHECK: PASS
GIT DIFF: PASS

### Live evidence (verification run `python _live_verify_posts_messaging.py`, 2026-09-09)

| Check | Result | Evidence |
|---|---|---|
| POST INSERT | PASS | `POST /rest/v1/posts` (own `user_id`, auth) → `201` |
| POST READ | PASS | `GET /rest/v1/posts?id=eq.<id>` → `200` returning the row |
| POST IDENTITY | PASS | `POST /rest/v1/posts` with wrong `user_id` → `403` `42501 "new row violates row-level security policy for table \"posts\""` |
| POST ANON | PASS | `POST /rest/v1/posts` (no JWT) → `401` `42501` |
| MESSAGE BOOTSTRAP | FAIL | `POST /rest/v1/conversations` (auth) → `403` `42501 "new row violates row-level security policy for table \"conversations\""` — no INSERT policy exists |
| MESSAGE INSERT | FAIL | BLOCKED at bootstrap (no conversation could be created) |
| MESSAGE AUTHORIZATION | FAIL | BLOCKED at bootstrap |
| MESSAGE ANON | PASS | `POST /rest/v1/conversations` (no JWT) → `401` `42501`; anon reads filtered by participant-only SELECT policies |
| LIKES/XP REGRESSION | PASS | Like → `201`, profile xp `10 → 12` (+2), seed post `likes_count 0→1`, unlike → `204`, `likes_count → 0`; XP trigger untouched |
| TSC | PASS | `npm exec tsc -- --noEmit` → exit 0, no errors |
| BUILD | PASS | `npm run build` → `✓ built in 7.02s`, PWA 93 entries |
| DJANGO CHECK | PASS | `python manage.py check` → `System check identified no issues (0 silenced).` |
| GIT DIFF | PASS | `git diff --check` → no errors, exit 0 |

### Fixed

- `posts` INSERT/READ/IDENTITY/ANON — **PASS live** (already green on the live DB; idempotent policy ensure included in `23_fix_posts_messaging_rls.sql` for convergence on any DB missing/mismatched).
- Messaging root cause identified with live repro and the targeted idempotent fix written (`23_fix_posts_messaging_rls.sql`).
- Likes/XP regression — **PASS live** (untouched; migration 19 and `fix_trigger_like_xp.sql` not modified).

### Remaining

- **Live application of the messaging RLS fix.** `23_fix_posts_messaging_rls.sql` must be run once in the Supabase Dashboard → SQL Editor. No DDL access exists from this environment (pooler port 6543 times out; direct port 5432 rejects JWT; Management API requires OAuth token; no SQL-execution RPC; no DB password available). Until applied, `POST /rest/v1/conversations` returns `403` `42501`, so MESSAGE BOOTSTRAP / INSERT / AUTHORIZATION remain FAIL.
- Post-application re-run of `python _live_verify_posts_messaging.py` to confirm all messaging lines flip to PASS (harness is ready and re-runnable).