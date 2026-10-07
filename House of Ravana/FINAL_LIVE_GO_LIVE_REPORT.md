# FINAL LIVE GO-LIVE VERIFICATION

**Date:** 2026-09-28
**Scope:** Live verification of the deployed Supabase project + local Django/React build.
**Evidence basis:** Live HTTP probes against the production Supabase project, local backend boot, live JWKS inspection. No source changes were made in this phase.

---

## STATUS: NOT READY

The application builds and type-checks cleanly, and RLS demonstrably blocks
unauthenticated writes and self-elevation. However, **one confirmed production
credential defect** blocks data persistence on the AI/persistence surfaces, and
**no deployed backend/frontend host is resolvable** from this environment, so
end-to-end user journeys could not be exercised.

---

## 1. VERIFICATION COMMANDS

| Check | Command | Result |
|---|---|---|
| TypeScript | `tsc --noEmit` | **PASS** (exit 0, no diagnostics) |
| Frontend build | `vite build` | **PASS** (built in 10.53s, PWA generated) |
| Django | `manage.py check` | **PASS** (no issues, 0 silenced) |
| Pip | `pip check` | **PASS** (no broken requirements) |
| Git whitespace | `git diff --check` | **PASS** (exit 0) |

The only build advisory is a non-blocking chunk-size warning (>500 kB).

---

## 2. BLOCKER 1 — `SUPABASE_SERVICE_ROLE_KEY` IS AN ANON KEY

**This is the single most important finding and it is confirmed with live evidence.**

The value in `backend/.env` under `SUPABASE_SERVICE_ROLE_KEY` is a legacy
`eyJ…` JWT whose payload role is **`anon`**, not `service_role`:

```
SUPABASE_SERVICE_ROLE_KEY: JWT role=anon iss=supabase len=208
```

Consequences proven live:

| Probe | Result |
|---|---|
| `GET /rest/v1/xp_transactions` via configured key | 200 OK (anon may read) |
| `GET /rest/v1/cassie_chats` via configured key | 200 OK (anon may read) |
| `POST /rest/v1/cassie_chats` via configured key | **401 `42501` new row violates row-level security policy** |
| `POST /rest/v1/xp_transactions` via configured key | 400 `23502` (reached constraint, but RLS-gated for real writes) |

`backend/cassie/views.py:55` loads this value as `SUPABASE_KEY` and sends it as
both `apikey` and `Authorization: Bearer`. Because the role is `anon`, every
RLS-protected write is rejected. `_supabase_request()` (views.py:95) now logs
and returns `None` instead of silently pretending success — good defensive
behaviour, but the underlying write still cannot land.

**Impact:** Cassie chat-history persistence cannot write. Memory/XP write paths
that depend on this key cannot write.

**Fix required (NOT performed here — needs a privileged credential):**
provision a real `service_role` key from Supabase → Project Settings → API, place
it in `backend/.env` as `SUPABASE_SERVICE_ROLE_KEY`, and rotate the JWT secret
that was previously committed to git history.

---

## 3. BLOCKER 2 — NO RESOLVABLE DEPLOYED HOST

| Target | Result |
|---|---|
| `https://houseofravana.com` | DNS: name could not be resolved |
| `https://www.houseofravana.com` | DNS: name could not be resolved |
| `https://houseofravana.app` | DNS: name could not be resolved |
| `houseofravana.com` referenced in frontend source | confirmed present |
| Local backend port 8000 | not running (booted one-off for probe, then stopped) |

The production host referenced in the frontend source does not resolve. Every
frontend journey (`AUTH → PROFILE → POST → …`) requires the deployed SPA plus its
API host. Neither is reachable, so no journey can be claimed as passing.

---

## 4. RLS VERIFICATION (PASS — live evidence)

Unauthenticated write attempts, all rejected as required:

| Table | Method | Result |
|---|---|---|
| `profiles` | INSERT | 401 `42501` violates RLS |
| `profiles` | UPDATE (`is_admin=true` self-elevation) | 401 `42501` violates RLS |
| `posts` | INSERT | 401 `42501` violates RLS |
| `messages` | INSERT | 401 `42501` violates RLS |
| `groups` | INSERT | 401 `42501` violates RLS |

**Self-elevation: BLOCKED.** The `is_admin` update attempt is rejected at the
database, not merely in application code. `AuthenticationMiddleware` also documents
that `is_staff`/`is_superuser` are only ever set in the database and never from a
bearer token.

Read exposure matches documented intent (public read is by design):

- `profiles` 562 rows, `posts` 431, `comments` 370, `likes` 149, `groups` 292,
  `events` 418, `group_members` 164, `achievements` 221 are anonymously readable —
  consistent with `01_profiles.sql:30` (`USING (true)`) and `03_posts.sql:30`
  (published posts only).
- Private surfaces return empty to anon, not rows: `conversations` 0 rows,
  `cassie_chats` 0 rows, `messages` 0 rows, `notifications` 0 rows.

---

## 5. LIVE SCHEMA STATE

Present and populated: `profiles`, `posts`, `comments`, `likes`, `conversations`,
`conversation_participants`, `messages`, `groups`, `group_members`, `events`,
`notifications`, `achievements`, `bookmarks`, `xp_transactions`,
`cassie_conversations`, `cassie_messages`, `cassie_chats`.

Referenced by name in probes but **not live**: `cassie_memories`,
`wellbeing_entries`, `user_kingdoms`, `event_rsvps`, `user_xp`, `guilds`,
`user_follows`.

Note: Django's `Memory`, `Kingdom`, `WellbeingCheck`, `LivingMemory` models are
**local SQLite** models, not Supabase tables. The absence of `cassie_memories` /
`wellbeing_entries` / `user_kingdoms` as REST tables is therefore not by itself a
broken contract, but it means those journeys persist to local SQLite, not to the
production Postgres — and local SQLite is now untracked/staged-for-deletion.

Per the repository's own `migrations/00_run_order.md:52`, **migration 25 is
confirmed unapplied**; migrations `24` and `25` were never applied because no
authorized SQL connection was available. This audit did not change that and did
not attempt to apply them.

---

## 6. STORAGE

- `GET /storage/v1/status` → 200 (service healthy)
- `GET /storage/v1/bucket` as anon → 200 with an **empty list**

No buckets are visible to the anon/publishable role. Migration 07 creates
`avatars` and post-image buckets with per-user upload/update/delete policies.
Bucket existence and the upload→read→delete round trip could not be confirmed
without an authenticated user session. **BLOCKED**, not passed.

## 7. REALTIME

- `GET /realtime/v1/websocket` → **500, Cloudflare error 1101** (this is the
  expected response to a non-WebSocket GET; it is not conclusive)

Realtime subscribe/broadcast could not be validated without an authenticated
session. **BLOCKED.**

## 8. AUTH / SESSION

- `GET /auth/v1/settings` → 200. Email provider enabled, signup enabled,
  autoconfirm on.
- Local backend boot: `/api/health/` and `/api/cassie/auth/me` both correctly
  return **401** with a logged "Missing authentication" warning — the middleware
  is enforcing auth.
- Token validation path: `SUPABASE_JWT_SECRET` is **absent** from `backend/.env`,
  so the legacy HS256 fallback is unavailable. However the primary path works:
  JWKS resolves live and returns 1 EC/`ES256` signing key, so production
  Supabase tokens validate asymmetrically. **PASS for the mechanism**, but a real
  login round trip was not exercised.

---

## 9. JOURNEY VERDICTS

| # | Journey | Verdict |
|---|---|---|
| 1 | AUTH → PROFILE → POST → COMMENT → LIKE → XP | **BLOCKED** (no reachable deployed host) |
| 2 | AUTH → CONVERSATION → PARTICIPANT → MESSAGE | **BLOCKED** + migration 25 unapplied |
| 3 | AUTH → GROUP → EVENT | **BLOCKED** (no deployed host) |
| 4 | AUTH → CASSIE → MEMORY | **BLOCKED** (anon key cannot write `cassie_chats`) |
| 5 | AUTH → KINGDOM → WELLBEING → LEGACY | **BLOCKED** (no deployed host; local SQLite persistence) |
| 6 | ADMIN → MODERATION → ADMIN | **BLOCKED** (no privileged credential, no host) |
| 7 | AUTH → STORAGE → UPLOAD → READ → DELETE | **BLOCKED** (no authenticated session) |

No journey is claimed as passing. None could be completed.

---

## 10. REQUIRED ACTIONS BEFORE READY

1. **Provision a real `service_role` key** and set it as `SUPABASE_SERVICE_ROLE_KEY`
   in `backend/.env`. Confirm its payload role is `service_role`, not `anon`.
2. **Rotate the Supabase JWT secret.** It was committed to git history and a copy
   was also present in a local report until redaction. Removing it from the
   working tree is not sufficient.
3. **Apply migrations 24 and 25** through an authorized SQL connection. `25` is
   confirmed unapplied.
4. **Establish a resolvable deployment host** (DNS/hosting) for the frontend and
   the Django API.
5. **Re-run this verification with an authenticated test user** to exercise all
   seven journeys, including Storage and Realtime.
6. Decide whether `Memory`/`Kingdom`/`Wellbeing` should live in Supabase rather
   than local SQLite before go-live.

---

## 11. WHAT WAS NOT DONE

- No commits, no pushes, no syncs, no Docker, no Supabase CLI, no SQL executed.
- No migrations modified (`19`, `24`, `25`, `fix_trigger_like_xp.sql` untouched).
- `backend/.env` not modified; `backend/db.sqlite3` not deleted.
- No application or runtime code changed. No refactoring or redesign performed.
- The staged index state was left as-is by this phase.

---

## 12. ADDENDUM — POST-AUDIT LIVE JOURNEY VERIFICATION (2026-09-28, direct host)

A follow-up session ran the full live E2E against the running local stack
(Vite `localhost:8080` → Django/Waitress `127.0.0.1:8000` → the same live
Supabase project) using a real authenticated browser session and raw REST probes.
It supersedes the "not reachable / no session" verdicts above with observed
journeys. Details and every HTTP/WS trace are in
`FINAL_AUTH_STORAGE_REALTIME_CASSIE_REPORT.md`.

Updated journey verdicts:

| # | Journey | Previous | Now |
|---|---|---|---|
| 1 | AUTH → PROFILE → POST | BLOCKED | **PASS** (login, fresh token grants, create post 201 + UI) |
| 1b | … → COMMENT → LIKE → XP | BLOCKED | Comment data-op **PASS** (201/204 + count trigger); Like **PASS** (UI counts + trigger); XP write path still gated by the anon-role service key |
| 7 | STORAGE → UPLOAD → READ → DELETE | BLOCKED | **PASS** (avatars bucket object round trip, 200/200/200 then 404) |
| 4 | CASSIE | BLOCKED (anon key) | Still **BLOCKED**: placeholder `OPENAI_API_KEY` (app returns deliberate 503, graceful UI); `SUPABASE_SERVICE_ROLE_KEY` remains legacy `role=anon` so persistence writes would be RLS-denied even with a valid model key |
| Realtime | — | BLOCKED | Root-caused: `posts`/`likes` replication enabled, **`comments` not enabled**, which aborts the app's combined channel; raw posts-only WS probe received a live INSERT event. Fix is a Supabase-side `ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;` |

Also fixed live: the feed's PostgREST **300 PGRST201** ambiguous-`profiles` embed
(6 query hints, see the companion report). Remaining go-live actions are the
three in the companion report's REMAINING section (comments-realtime toggle,
real `OPENAI_API_KEY`, real `service_role` key) plus wiring the comment/edit/delete
UI and reconciling the unrouted `LivingRelationships.tsx` type contract.

**Overall STATUS remains NOT READY** — but now for three precisely-specified,
externally resolvable credential/config items instead of an unverifiable deployment.
