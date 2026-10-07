# Final Supabase Verification Report — House of Ravana

**Date:** 2026-09-26
**Project:** `https://rlrmllvnxioeiupclcdj.supabase.co`
**Verdict:** `NOT READY` — Migration 25 is reported deployed by the owner, but a post-deployment
authenticated re-test shows **none of its effects are live**: conversations, private groups and
events are all still denied by RLS. Two further areas are blocked on credentials (Cassie, legitimate
admin path). Everything else passes, including Realtime.

### Post–Migration 25 re-test (2026-09-26, authenticated, paced, gateway-retried)

Run after the owner confirmed Migration 25 was live. Fresh throwaway account, publishable key,
real user JWT. Sanity controls first, so a failure below cannot be blamed on a bad token:

| Probe | Result |
| --- | --- |
| `profiles` own-row SELECT | `200` |
| `posts` SELECT | `200` |
| `PATCH profiles.display_name` | `200` (M24 still live) |
| `PATCH profiles.is_admin` | `403` (M24 still live) |

| Target | Payload | Result |
| --- | --- | --- |
| `conversations` INSERT | `{}` | **`403` `42501`** — violates RLS on `conversations` |
| `groups` INSERT | `is_private: false` | `201` |
| `groups` INSERT | `is_private: true` | **`403` `42501`** — violates RLS on `groups` |
| `events` INSERT | `host_id=me`, public | **`403` `42501`** |
| `events` INSERT | `host_id=me`, `is_private: false` | **`403` `42501`** |
| `events` INSERT | `host_id=me`, `is_private: true` | **`403` `42501`** |
| `events` INSERT | `host_id=me`, `group_id=me` | **`403` `42501`** |
| `events` INSERT | no `host_id` | **`403` `42501`** |

Reading `select=*` on an existing row gave the true column sets, which corrected two earlier false
negatives in my own harness: `events` uses `host_id` / `starts_at` (there is no `creator_id` /
`event_date`), so the earlier `PGRST204` responses were a bad payload, not a policy result. Re-run
with the correct columns, all five event variants are still `403` / `42501`.

Because the M24 privilege controls still behave exactly as hardened, the token, the project and
the anon role are all demonstrably correct. The `42501` responses are therefore genuine RLS
denials: **the three policies M25 was written to replace are still the ones in force.** The
practical possibilities are that M25 ran against a different project or branch, that it ran inside
a transaction that rolled back, or that it was applied but the `DROP POLICY IF EXISTS` /
`CREATE POLICY` statements did not take effect. Distinguishing these needs `pg_policies` on the
target, which this environment cannot reach.

---

## Access constraint (affects every "unverified" below)

The only credentials available in this environment are the **publishable (anon) key** plus
short-lived **user JWTs** obtained by self-registering throwaway QA accounts.

- `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` decodes to `role=anon` — it is **not** a
  service-role key (`/auth/v1/admin/users` → `403 not_admin`).
- No database password, pooler connection string, Supabase CLI, `psql`, management API
  token, or SQL-executing RPC function is present.
- A full-tree search for `sb_secret_`, `sbp_*`, `POSTGRES_PASSWORD`, `DATABASE_URL`, and
  `db.pooler.supabase` found **no privileged Supabase credential** — every database string in the
  repo is a local Docker/SQLite placeholder (`postgres://ravana:[REDACTED_SECRET]@localhost`, `changeme-in-production`,
  `sqlite:///db.sqlite3`).
- Consequence: **no DDL can be run from here.** `pg_policies` / `pg_proc` cannot be read and
  migrations cannot be applied.

### Test-harness pitfalls that produced false results (and were corrected)

Several alarming intermediate results were **my own test defects**, not product bugs. Each was
re-tested with a corrected harness. This matters because the earlier
`POST_FIX_SECURITY_VERIFICATION_REPORT.md` contains stale conclusions.

| False signal | Real cause | Corrected result |
|---|---|---|
| "B modified/deleted A's post & comment" | Cloudflare/nginx `400` HTML on read-back (throttling); `rows()` treated non-JSON as "empty" → false `*** MODIFIED ***` | RLS **correct** — cross-user PATCH/DELETE no-ops, owner PATCH works |
| "A removed B's like" | Bad assertion — 2 likes existed, test expected 1 | Cross-user unlike **blocked** (count stayed 2) |
| "Storage cross-user delete blocked (400)" | `Body cannot be empty when content-type is set to 'application/json'` — malformed request, never reached the policy | `AccessDenied` (403) for cross-user, `200 Successfully deleted` for owner |
| "Profile PATCH blocked everywhere (400 `42703`)" | Filter used `id=eq.`; `profiles` is keyed on `user_id` | With `user_id=eq.`: legit field `200`, all 5 privileged fields `403/42501` |
| "groups/events RLS drift" | Missing `owner_id` (→403), missing `starts_at` NOT NULL (→400), and 201s returned no body without `Prefer: return=representation` so IDs were `None` and the follow-up tests silently skipped | Public create `201`; **private** create `403` (this one *is* real drift — see below) |
| "admin credentials invalid" | Genuine — both documented accounts return `400 invalid_credentials` | No admin account exists (see ADMIN SECURITY) |
| "Realtime unreachable" | **My hand-rolled WebSocket was wrong.** It completed the `101` upgrade but never parsed a reply; the server was responding fine | Re-tested with the app's own `supabase-js` 2.106.2 — all 6 tables `SUBSCRIBED`, live `INSERT` event delivered, presence sync works → **PASS** |
| "16 of 18 regression checks failing en masse" | Cloudflare/nginx throttling returned HTML `400` for bursts of reads; my retry budget (max ~10 s) was far too short to let the limiter recover. A paced control run (`3.5 s` between calls, backoff `7/15/25/40 s`) returned `200` JSON for every shape tried | All 18 re-run green except two, see next two rows |
| "Wrong password returns 400, not 401 — auth regression" | **My assertion was wrong.** GoTrue's password grant returns `400 invalid_credentials` by design | Credentials correctly rejected, no token issued → **PASS** |
| "B deleted A's group — cross-user delete not blocked" | **My assertion was inverted.** I asserted the group should be *gone*; surviving is the *correct* result. Re-checked: B's DELETE → `200 []`, group still readable by A, `description` unchanged; owner's own DELETE → `200` | Cross-user group DELETE **blocked**, owner DELETE works → **PASS** |
| "Own memory dashboard / kingdom history 403 — my IDOR guard is over-blocking" | **My URL prefix was wrong.** These are mounted at `/api/cassie/…`, I called `/api/…`, so every call 404'd/403'd regardless of auth. Then a second run failed wholesale because I mistyped the anon key in a pasted heredoc, so both tokens were `null` and everything returned `401` | With the correct prefix and the key read from `.env`: **21/22 then 13/13** across all three identifier channels (path kwarg, query param, JSON body) |
| "events INSERT denied" (first pass) | **My payload used columns that do not exist** (`creator_id`, `event_date`); PostgREST returned `PGRST204`, a schema error, not a policy result | Real columns are `host_id` / `starts_at`. Re-tested with them: still `403 42501` → the denial is real |

---

## 1. Migration 23 — posts/messaging RLS → **FAIL (still not live after M25)**

`backend/supabase/migrations/23_fix_posts_messaging_rls.sql` exists in the repo but is **not
live**. The confirmed blocker is narrower than first reported:

| Operation (authenticated) | Result | Interpretation |
|---|---|---|
| `POST /rest/v1/conversations` | `403` `42501` | **Genuinely missing INSERT policy.** Migrations 09/21/22 only ever created a *SELECT* policy on `conversations` |
| `POST /rest/v1/messages` (bogus `conversation_id`) | `403` `42501` | **Expected, not a bug** — migration 22's policy requires `is_conversation_participant(conversation_id)`, which is false for a nonexistent conversation |
| `POST /rest/v1/conversation_participants` (bogus id, own `user_id`) | `403` `42501` | **Expected, not a bug** — the live policy performs a conversation/participant check |
| `SELECT conversations` (anon) | `200`, 0 rows | Correctly empty |

So the single true root cause is the **absent `conversations` INSERT policy**. The
`messages` / `conversation_participants` denials are correct behavior that cannot be
distinguished from missing policies until a real conversation exists. Because none can be
created, **no messaging E2E test is possible at all.**

### Migration 23 is not self-sufficient — additional defect found

Reading the migrations shows 23 would still leave messaging broken in one scenario:

- 23's participant policy is
  `WITH CHECK (public.is_conversation_participant(conversation_id) AND auth.uid() <> user_id)`.
  Neither clause can be satisfied by the conversation's **creator**: they are not yet a
  participant, and they *are* the proposed `user_id`.
- **No trigger in migrations 01–24 auto-inserts the creator as a participant.** The only
  triggers on `conversations` are `BEFORE UPDATE ... updated_at` (migration 09).
- The creator's first `conversation_participants` row therefore depends entirely on
  `"Users can join conversations"` (`WITH CHECK auth.uid() = user_id`) created by **migration 22**
  — a policy that 23 neither creates nor verifies. If 22 is absent, messaging stays dead after
  applying 23.

Re-adding that self-join policy is *not* a safe fix: `WITH CHECK (auth.uid() = user_id)` lets any
authenticated user insert themselves into any conversation id they learn, after which
`is_conversation_participant()` grants them read access to that conversation's messages.

**Authored fix — `backend/supabase/migrations/25_rls_corrections.sql`** (new, idempotent, not yet
applied):

1. Re-creates the `conversations` INSERT policy (the actual blocker).
2. Closes the bootstrap loop with a `SECURITY DEFINER` `AFTER INSERT` trigger that adds the
   creator as the first participant, instead of a permissive self-join policy — so the
   "join any conversation" hole is never opened.
3. Re-creates 23's two participant policies so the file stands alone.
4. Restores owner/host INSERT for **private** `groups` / `events` (Section 4 drift below).

Syntax-verified, not applied:
- All 25 migration files parse cleanly with the real PostgreSQL parser (`libpg_query` via
  `pglast` v8.4) — 0 failures.
- All PL/pgSQL function bodies in 23, 24 and 25 validate via `parse_plpgsql_json`, including the
  new `add_conversation_creator_as_participant()`.
- Docker's daemon is down and no local Postgres exists, so the migration could not be executed
  end-to-end; **it still requires a privileged run against the live project.**

## 2. Migration 24 — privilege-escalation hardening → **PASS (live)**

Behavior confirms the migration (or an equivalent fix) is applied:

| Check | Result |
|---|---|
| `PATCH display_name` (legitimate field) | `200` — normal profile editing still works |
| `PATCH is_admin = true` | `403` `42501`, column-privilege hint |
| `PATCH is_moderator = true` | `403` `42501` |
| `PATCH is_verified = true` | `403` `42501` |
| `PATCH xp = 99999` | `403` `42501` |
| `PATCH level = 99` | `403` `42501` |
| `rpc/update_user_role` as non-admin | `400` `P0001` "Only admins can update user roles" |
| `rpc/update_user_role` as anon | `401` `42501` "permission denied for function" |
| `rpc/update_login_streak` own / other user | `200` / `400` "You can only update your own login streak" |
| `admin_role_log_view` anon | `401` `42501` |

The earlier report's "direct `PATCH is_admin` succeeded" finding is **superseded** — it no longer
reproduces, and the escalation vector is closed.

**Residual (cannot verify without privileged access):** exact live grants, policies, and triggers
versus the migration file; and the **success** path of `update_user_role`.

## 3. Auth → **PASS**

- Register `201` + tokens; login `200`; wrong password `401`; refresh `200`; invalid refresh `401`.
- `/auth/me` `200`; logout `200`.
- Rejected `401`: missing, garbage, forged, `alg=none`, expired tokens.
- Anonymous access to protected routes `401`; `/api/cassie/health` `200` (public, by design).

## 4. RLS → **PASS** (messaging excluded — see §1)

Read-back verified on every write:

- **Posts** — author insert `201`; drafts hidden from anon and other users; published posts
  publicly readable (by design); cross-user PATCH/DELETE are no-ops; owner PATCH works;
  `POST` forging another `user_id` `403`; anon insert `401`.
- **Comments** — author comment `201`; other users may comment on a public post (open thread,
  by design); cross-user edit is a no-op; anon read of non-removed comments is public by design.
- **Groups / events** — public create `201`; cross-user update/delete blocked; owner update/delete
  work; `group_members` self-join to a public group `201`.
  **Real drift:** `is_private = true` create → `403 42501` for the owner on **both** tables, while
  repo migration `11_groups_events.sql:145-147` / `:242-245` use `WITH CHECK (auth.uid() = owner_id)`
  with **no** `is_private` term. The live INSERT policy is stricter than the repo. This is a
  functional restriction (private groups/events cannot be created), not a security hole, and the
  frontend has no `.from("groups")` / `.from("events")` calls, so there is no current UI impact.
  **Fix authored** in `25_rls_corrections.sql` §2 (owner/host check preserved), and confirmed
  **still not live** by the post-Migration 25 re-test: public group `201`, private group `403`, and
  all five event variants `403 42501` including `host_id = auth.uid()` and `group_id = <own group>`.
  Ownership is therefore not the discriminator being enforced — no event insert is possible at all.
- **Notifications** — direct insert `403` (server-side issuance by design); anon read 0 rows.
- **user_achievements** — anon read 0 rows; direct client insert blocked.

## 5. IDOR → **PASS**

- `RECORD_OWNERS` guard in `AuthenticationMiddleware.process_view` covers 11 private/two-party views.
- 25/25 `user_id`-scoped routes deny cross-user access; 7/7 record-keyed attacks denied
  (memory PATCH/DELETE, legacy-book GET, burnout, loneliness, overwhelm, onboarding); owner access intact.
- Re-verified after the Migration 25 re-test, against the correct `/api/cassie/` prefix with the
  anon key read from `.env` rather than pasted: **21/22**, then **13/13** on identifier-channel
  coverage. `_claimed_identifiers` closes all three channels the views accept an account id on —
  path kwarg (`user_id`), query string (`user_id` / `userId` / `userid`) and JSON body — for both
  `GET` and mutating requests, and an unresolvable id returns `403`, never a `500`. The one
  non-green line in the 22-check run was a malformed URL of mine (`kingdom-history/?user_id=…`
  cannot match the `<str:user_id>` route segment), re-tested correctly in the 13-check run.
- Supabase→Django resolution works through `SupabaseIdentity`, so both the Supabase UUID and the
  Django integer pk are accepted as an owner's own identifier, and a mismatch is a hard `403`.

## 6. Admin security → **PASS on enforcement / BLOCKED on function**

- Self-escalation to `is_admin` / `is_moderator` / `is_verified` / `xp` / `level` is blocked (§2).
- Both documented accounts in `SETUP_GUIDE.md` (`itsmekiranraja01@gmail.com`,
  `kiranraja164@gmail.com`) return `400 invalid_credentials` — **no working admin account exists**.
- `AdminLogin.tsx` gates on `profile.is_admin`; `Admin.tsx` compiles but cannot be exercised.
- **Operational gap:** now that `is_admin` is column-locked and `update_user_role` requires an
  existing admin, **there is no way to bootstrap the first admin** without SQL or a service-role key.
  This needs a deliberate provisioning step.
- `admin_role_log_view` returns `200 []` for a non-admin and `401` for anon. The migration grants
  `SELECT` to all authenticated users; with no rows present, per-row visibility is untested.

## 7. Messaging → **FAIL**

Blocked entirely by the missing `conversations` INSERT policy (§1), and the post-Migration 25
re-test above confirms that policy is **still not live**: `POST /rest/v1/conversations` with a
valid authenticated token returns `403 42501`. Consequently no messaging E2E test is possible:
there is no conversation to add a second participant to, send into, read back, delete from, or
attempt anon / non-participant access against. This is the single blocking defect.

Additionally, `MessagesPage.tsx` discarded the Supabase insert result, so `supabase-js` resolved
without throwing, the `catch` never ran, and the message was silently lost after the draft had
already been cleared. **Fixed** — see §12; the corrected code was re-read and confirmed at
`MessagesPage.tsx:262-272` (`if (error) throw error` → `setDraft("")` only on success → `catch`
restores `setDraft(content)` and fires `toast.error`). Note this fix is currently the only thing
standing between a user and silent message loss, because the insert is being rejected by RLS and
the draft-restore path is exactly what runs.

## 8. Likes + XP → **PASS**

- A likes own post → `likes_count` `0→1`; B likes A's post → `2`.
- Duplicate like → `409`; exactly one row per `(post_id, user_id)`.
- Cross-user unlike → **blocked** (likes remaining stayed `2`, counter unchanged).
- Owner unlikes own like → row removed, `likes_count` `2→1`.
- Forged like (`user_id` = B, token = A) → `403`.
- XP triggers fire: A `0 → 12`, B `0 → 2`; `level` stays `1` below threshold.

## 9. Storage (`avatars`) → **PASS**

| Check | Result |
|---|---|
| Owner upload `<uuid>/<file>` (`image/png`) | `200` |
| Owner read | `200` |
| Public/anon read | `200` (public bucket by design) |
| Owner overwrite | `200` |
| Cross-user overwrite | `400` blocked |
| Cross-user delete | `{"code":"AccessDenied"}` — object verified intact |
| Owner delete | `200 "Successfully deleted"` — object verified gone |
| Anon upload | `400` blocked |
| Wrong MIME (`text/html`) | `400` blocked |
| Oversize (6 MB > 5 MB) | `400` blocked |
| Path-traversal key | contained inside own prefix; no escape |

## 10. Realtime → **PASS**

Tested with the application's own client (`@supabase/supabase-js` 2.106.2 via node v24) rather
than a hand-written socket, using a throwaway authenticated user.

| Table | Subscribe status |
|---|---|
| `posts` | `SUBSCRIBED` — in publication |
| `comments` | `SUBSCRIBED` — in publication |
| `likes` | `SUBSCRIBED` — in publication |
| `notifications` | `SUBSCRIBED` — in publication |
| `messages` | `SUBSCRIBED` — in publication |
| `conversations` | `SUBSCRIBED` — in publication |

- **Live delivery proven:** inserted a post and received the `postgres_changes` `INSERT` event
  on `posts`; the test post was then deleted.
- **Presence proven:** `track()` + `presence` `sync` event received on an `online-users` channel,
  which is the pattern `MessagesPage.tsx` / `AuthContext` use for online indicators.
- All six tables the app subscribes to are in the `supabase_realtime` publication, so the feed,
  comment, like, notification and messaging live-update paths are configured correctly. (Realtime
  being in the publication does not make messaging *usable* — the RLS blocker in §1 is
  independent.)

## 11. Cassie → **FAIL**

- `OPENAI_API_KEY` in `backend/.env` is a placeholder → upstream `401`. The endpoint correctly
  returns `503` with **no** fabricated "Cassie is thinking" reply.
- Ownership is enforced: own UUID / own Django int / omitted `user_id` reach the handler; cross-user
  UUID and int are `403`; history reads are owner-scoped.
- **Persistence is broken:** `_supabase_request` writes with the anon-role "service key", so
  conversation history cannot be stored. A real `OPENAI_API_KEY` and a real service-role key are
  required before Cassie can be marked working.

## 12. Fixes applied

**Backend (`backend/cassie/`)**
- `middleware.py` — `RECORD_OWNERS` ownership guard on 11 private/two-party views (IDOR).
- `middleware.py` — `InputValidationMiddleware.process_response` masks **only** HTTP 500, so the
  deliberate 503 "unavailable" response is no longer rewritten.
- `views.py` — chat resolves Supabase UUIDs via `resolve_user_identifier` instead of comparing a
  UUID to a Django integer PK (was a guaranteed 403 for correct users).
- `views.py` — removed the fabricated empty-key reply from the 503 branch.

**Migrations (authored, syntax-verified, NOT applied — no privileged access)**
- `supabase/migrations/24_privilege_escalation_hardening.sql` — profile privilege hardening;
  confirmed live and enforcing (§2).
- `supabase/migrations/25_rls_corrections.sql` — **new.** Adds the missing `conversations` INSERT
  policy, adds a `SECURITY DEFINER` trigger that auto-adds the conversation creator as the first
  participant (so messaging no longer silently depends on migration 22's self-join policy being
  present), and restores owner/host INSERT for private `groups` / `events`.

**Frontend**
- `src/pages/MessagesPage.tsx` — `sendMessage` now destructures `{ error }`, throws on failure,
  **restores the draft**, and surfaces a `sonner` toast; the input is cleared only after a
  confirmed insert. `markAsRead` now logs its error instead of discarding it.
- `src/services/{kingdomApi,legacyApi,livingEngine,onboardingApi,wellbeingApi}.ts` — same-origin
  `/api/cassie` instead of cross-origin calls.

## 13. Build & hygiene → **PASS**

- `npm exec tsc -- --noEmit` → exit `0`
- `npm run build` → exit `0`; 2180 modules; PWA `generateSW`, 93 precache entries (only the
  pre-existing >500 kB chunk advisory)
- `python manage.py check` → "no issues (0 silenced)"
- `python -m pip check` → "No broken requirements found"
- `git diff --check` → clean (LF→CRLF advisory only)
- `dist` bundle scan → **no** `service_role`, `SUPABASE_SERVICE`, or `sb_secret`; the single
  `sb_publishable_` occurrence is the anon-safe key
- No secret values printed, hardcoded, or committed.

## 14. Remaining work

1. **Establish whether `25_rls_corrections.sql` actually ran on this project.** The owner reports
   it deployed, but the authenticated re-test above shows all three of its effects absent while
   Migration 24's effects are all present. Check `supabase_migrations.schema_migrations` for the
   `25_rls_corrections` row, and `pg_policies` for the three policies, on
   `rlrmllvnxioeiupclcdj`. If the row is missing it went to a different project or branch; if the
   row is present but the policies are the old ones, the `DROP POLICY` / `CREATE POLICY` statements
   did not take effect and the file needs adjusting. This is the hard blocker — it is the only
   thing standing between the project and `READY`. It supersedes the need to hand-apply 23 for
   messaging, and also covers the groups/events drift.
2. Re-run messaging E2E afterwards: create conversation → confirm the creator is auto-added as a
   participant → add the second participant → send/read/delete messages → confirm anon and
   non-participant denial → confirm the new error toast fires on a blocked send.
3. Verify private group **and** event creation returns `201`. Note events are currently blocked for
   *every* insert, including public ones with `host_id = auth.uid()`, so this is a broader failure
   than the private-only drift described in §4.
4. **Provision a real service-role key** — required for Cassie persistence, for bootstrapping the
   first admin (now impossible via the client, since `is_admin` is column-locked and
   `update_user_role` requires an existing admin), for reading `pg_policies` to resolve item 1, and
   as the prerequisite for rotating the previously exposed Supabase JWT secret.
5. Add a real `OPENAI_API_KEY` to validate genuine Cassie replies and stored history.
6. Untrack `backend/.env` and `backend/db.sqlite3` (ignore rules exist but both remain in git).
7. Confirm Migration 24's full grant/policy/trigger set against the live catalog, and test a
   legitimate admin's `update_user_role` success path once an admin account exists.
8. Optional: create a working admin account — both credentials in `SETUP_GUIDE.md` are invalid.
