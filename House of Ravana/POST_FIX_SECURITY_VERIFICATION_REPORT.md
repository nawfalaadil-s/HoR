# POST-FIX SECURITY VERIFICATION REPORT

**Date:** 2026-09-26
**Scope:** Phase 1 post-fix live verification (Django API + Supabase RLS/storage + frontend build)
**Environment:** live Supabase project `rlrmllvnxioeiupclcdj`, local Django on the project venv
**Runtime:** `D:\Game\HoR\.venv\Scripts\python.exe` (verified `sys.executable`, `sys.prefix`, Django 5.2.17 from the venv)

Every result below is tagged **LIVE VERIFIED**, **CODE VERIFIED ONLY**, or **BLOCKED**.

---

## STATUS: FAIL

Phase 1 is **not** cleared. Three independent blockers are live and reproducible:

1. Any newly registered user can grant themselves `is_admin` (privilege escalation).
2. Migration 24 is not applied, and neither is Migration 23 — which leaves messaging completely non-functional.
3. The backend service-role credential is an anon key, so all privileged server writes silently fail.

---

## IDOR: PASS

**LIVE VERIFIED.** Two distinct classes of insecure direct object reference were found and tested.

**Class 1 — `user_id`-carrying routes (fixed in the earlier phase).**
All 25 discovered routes deny cross-user access (0 leaks); anonymous and invalid-token requests still return 401; legitimate self-access continues to work.

**Class 2 — record-keyed routes (found and fixed during this verification).**
`PATCH/DELETE /api/cassie/memories/<memory_id>` originally let User A modify and delete User B's record. Code review then found 16 non-`user_id` detail routes with no explicit owner filter, of which 11 are private/two-party objects.

A central `RECORD_OWNERS` guard was added to `AuthenticationMiddleware.process_view` (model + id kwarg + owner fields per view).

Live cross-user / owner test on a fresh user pair:

| Route | Attacker → victim | Owner → own |
|---|---|---|
| `memories` PATCH | 403 DENIED | 200 |
| `memories` DELETE | 403 DENIED | 200 |
| `legacy-books` GET | 403 DENIED | 200 |
| `burnout-indicators` PATCH | 403 DENIED | 200 |
| `loneliness-signals` PATCH | 403 DENIED | 200 |
| `overwhelm-signals` PATCH | 403 DENIED | 200 |
| `onboarding-journey` PATCH | 403 DENIED | 200 |

**7/7 denied, 0 allowed, owner access fully intact.**

Companion-match, mentorship, quest-progress/quest-complete and legacy-project entries are **CODE VERIFIED ONLY** (correct mapping, but no safe way to build a valid two-party fixture without a privileged credential).

Five shared/catalog views are deliberately left unguarded pending a product decision, and are **CODE VERIFIED ONLY** as safe: guild detail, guild join, world event, kingdom achievement, support-resource usage.

---

## AUTH: PASS

**LIVE VERIFIED.**

| Check | Result |
|---|---|
| register | 201 + access/refresh token issued |
| login | 200 + tokens |
| login with wrong password | 401 |
| refresh | 200 + new access token |
| refresh with invalid token | 401 |
| authenticated `/auth/me` | 200, `roles: ['user']` |
| logout | 200 |
| no token / garbage token | 401 / 401 |
| forged JWT (bad signature) | 401 |
| `alg=none` token | 401 |
| expired-claim token | 401 |
| anonymous on 4 protected routes | 401 |
| anonymous on public `/api/cassie/health` | 200 |

The five `@csrf_exempt` endpoints (login/register/refresh/logout/chat) accept bearer-authenticated calls and no longer return spurious 403s.

---

## ADMIN ESCALATION: FAIL

**LIVE VERIFIED — confirmed exploitable.** A brand-new unprivileged user patched their own `profiles` row via PostgREST with their own user token:

| Field written | Value sent | Result |
|---|---|---|
| `is_admin` | `true` | **ACCEPTED** |
| `is_moderator` | `true` | **ACCEPTED** |
| `is_verified` | `true` | **ACCEPTED** |
| `xp` | `9999` | **ACCEPTED** |
| `level` | `99` | **ACCEPTED** |

Read-back confirmed the escalation persisted (`is_admin: true`). The account was **immediately reverted** to `is_admin=false, is_moderator=false, is_verified=false, xp=0, level=1` and re-read to confirm.

`REVOKE UPDATE ON public.profiles` is not in force, so the `authenticated` role retains full-column UPDATE on `profiles`. This is precisely what Migration 24 fixes.

**Correction to the earlier phase:** the previously reported `update_user_role` / `ban_user` / `unban_user` "204 accepted" results were wrong. Those functions **do not exist** in the live database — PostgREST returns `404 Could not find the function public.update_user_role(...)`. They are created by Migration 24, which is unapplied. The real and only escalation vector is the direct `profiles` PATCH above.

**BLOCKED:** legitimate admin operations could not be verified. No genuine admin account or credential was available, and the temporarily escalated QA account must not be treated as one. Django's `/admin/` is the only registered admin route; no admin API endpoints exist in `cassie/urls.py`.

---

## MIGRATION 24: FAIL

**LIVE VERIFIED as not applied.** `backend/supabase/migrations/24_privilege_escalation_hardening.sql` exists and parses cleanly (22 statements; all 25 migration files parse with pglast 8.4), but none of it is live.

Behavioural proof that it is unapplied:
- `profiles` accepts writes to `is_admin`/`is_moderator`/`is_verified`/`xp`/`level` (Migration 24 revokes exactly this).
- `public.update_user_role(...)` does not exist (404) — Migration 24 creates it.
- `public.admin_role_log_view` is unreachable — Migration 24 creates it.

Migration 24's contents are the correct remediation: revoke table-level UPDATE from `PUBLIC`/`anon`/`authenticated`, re-grant UPDATE only on `(username, display_name, avatar_url, bio, website, language, theme)`, replace the profile UPDATE policy, and add role/streak functions plus the admin role-log view with grants.

**Migration 23 is also not applied** (see REGRESSION).

**BLOCKED:** the migration cannot be applied. No Postgres password, pooler URL, service-role key, Supabase CLI, or SQL-execution RPC is available, and applying it was explicitly out of scope. Grant/policy/function state therefore could not be catalog-inspected; the conclusion rests on behavioural evidence.

---

## CASSIE PERSISTENCE: PARTIAL

**Error handling, IDOR and validation — LIVE VERIFIED (PASS).**
`/api/cassie/chat` was entirely non-functional and is now coherent:

| Case | Result |
|---|---|
| own Supabase UUID `user_id` | reaches the view (503 upstream) |
| own Django integer id | reaches the view |
| `user_id` omitted | reaches the view |
| another user's UUID | 403 |
| another user's integer id | 403 |
| own GET history | 200 |
| cross-user GET history | 403 |

Two real defects were fixed here:
- `InputValidationMiddleware.process_response` rewrote **every** `>= 500` response to 500, so the deliberate 503 was destroyed and the client saw a generic 500. It now masks only genuine 500s.
- The view compared the supplied `user_id` against `request.user.id` by string equality, but that attribute is the internal integer primary key while every caller sends the Supabase UUID — so every legitimate caller with a `user_id` got `403 User mismatch`. It now resolves the id through the same helper the rest of the API uses.

**No fabricated content in any failure path (LIVE VERIFIED).** With the placeholder OpenAI key the call fails upstream (401) and the response is a real 503 carrying `"Cassie is unavailable right now. Please try again."`, with **no** `reply` field. The empty-key branch was also returning a canned `"Cassie is thinking. Ask again?"` alongside its 503; that was removed. `cassie_chats` contains 0 rows — no phantom history.

**BLOCKED — genuine success and persistence cannot be proven:**
- `OPENAI_API_KEY` is a 28-character literal placeholder, so every call fails upstream.
- `SUPABASE_SERVICE_ROLE_KEY` decodes to `role=anon`, so `_save_message` could not write even with a valid OpenAI key. `_supabase_request` swallows that failure, so a "successful" chat would still lose both messages.
- Consequently "authenticated chat succeeds" and "both messages persisted" are **BLOCKED**, not passing.

**Note (CODE VERIFIED):** no frontend code calls `/api/cassie/chat`. `CassieGuide.tsx` is a guided UI with no API call, and `MessagesPage.tsx` is user-to-user messaging straight through Supabase. The endpoint is currently dead code from the UI's perspective.

---

## SECRET SECURITY: PARTIAL

**PASS (LIVE VERIFIED):**
- No real Supabase JWT secret in `backend/.env`, `backend/.env.example`, or anywhere in the `backend/.env.example` git history — only the placeholder `replace-with-your-project-jwt-secret`.
- `SUPABASE_JWT_SECRET` is absent from `backend/.env`; the token bridge works through JWKS.
- Production bundle is clean: no `service_role` string, no placeholder strings, no hardcoded `localhost:8000`/`127.0.0.1:8000`, and it uses same-origin `/api/cassie`.
- The five frontend API clients resolve to same-origin `/api/cassie` with no `VITE_API_BASE` requirement.

**FAIL (LIVE VERIFIED):**
- `SUPABASE_SERVICE_ROLE_KEY` decodes to `role=anon` — it is **not** a service-role key. Every privileged server write (Cassie persistence, moderation, XP awards) either fails or is silently swallowed.
- `DJANGO_SECRET_KEY` is a literal 51-character `REPLACE_…` placeholder. The app is running on a publicly known secret key.

**BLOCKED:** live rotation of the previously exposed JWT secret cannot be proven without dashboard/project-management access. Marking the source clean is not the same as rotating the credential.

**Housekeeping:** `backend/.env` and `backend/db.sqlite3` remain **tracked** by git — `.gitignore` prevents new files but does not untrack existing ones. Runtime-generated `__pycache__/*.pyc` and `db.sqlite3` also show as modified from testing.

---

## RLS: PARTIAL

**Methodology note.** An initial pass appeared to show that anonymous and cross-user users could UPDATE and DELETE posts. That was a **false positive**: PostgREST returns 204 regardless of whether any row matched when `Prefer: return=representation` is omitted. Every result below was re-tested by reading the row back.

**PASS (LIVE VERIFIED):**

| Table | Result |
|---|---|
| `posts` | own-insert only (forging `user_id` → 403); drafts hidden from other users and anon; UPDATE/DELETE author-only, confirmed by read-back; published posts publicly readable by design |
| `comments` | public read of non-removed rows is intentional (`is_removed = false` for all roles); INSERT/UPDATE/DELETE author-only — B's update of A's comment left the row unchanged |
| `likes` / XP | insert → `likes_count` 1 → unlike → 0; cross-user like allowed by design |
| `follows`, `bookmarks`, `leaderboard_entries`, `reports`, `friend_requests` | reachable (FK errors only, i.e. RLS permitted the row) |
| `notifications` | client insert blocked by design; anon read returns 0 rows |
| `messages`, `conversations`, `conversation_participants` | client insert blocked — see REGRESSION |

**Drift between the repo migrations and the live database (LIVE VERIFIED):**
- `groups`: repo policy is `WITH CHECK (auth.uid() = owner_id)` which permits private groups; live **denies** private-group insert with 42501 while allowing public.
- `events`: repo policy is `WITH CHECK (auth.uid() = host_id)`; live denies **all** event inserts with 42501.

Neither `groups` nor `events` is referenced by any frontend file (the app only touches `profiles`, `posts`, `likes`, `comments`, `follows`, `bookmarks`, `notifications`, `reports`, `moderation_log`, `user_achievements`, `achievements`, `leaderboard_entries`, `friend_requests`, `conversation_participants`, `messages`, `avatars`), so this drift is **not** a user-facing regression. It does confirm the live database has diverged from the repo migrations — the same root cause as MIGRATION 24.

`user_achievements` insert is RLS-blocked while the frontend only reads it; the award path is presumably server-side. **CODE VERIFIED ONLY.**

---

## STORAGE: PASS

**LIVE VERIFIED** against the public `avatars` bucket, using the app's real path shape `<user_uuid>/<file>`:

| Check | Result |
|---|---|
| upload own avatar | 200 |
| public read of own avatar | 200 |
| overwrite own avatar | 200 |
| another user deletes my avatar | blocked, file still readable |
| write into another user's folder | blocked |
| anonymous upload | blocked |
| disallowed MIME type (`.exe`) | blocked |
| oversize file (>5 MB limit) | blocked |
| path traversal attempt | rejected |

An earlier apparent failure here was also a bad test shape (`qa-<uuid>/file` instead of `<uuid>/file`), not a policy problem.

---

## REALTIME: BLOCKED

**CODE VERIFIED ONLY.** The frontend subscribes via `postgres_changes` to `posts`, `likes` and `comments`, plus broadcast/presence channels (`feed-new-creations`, `feed-creations`, `notifications:<id>`, `online-users`).

Confirming that these tables are actually members of the `supabase_realtime` publication requires `service_role` or direct catalog access to `pg_publication_tables`, neither of which is available. Anonymous catalog access is correctly denied. Live end-to-end delivery was not verified.

---

## REGRESSION: FAIL

**Messaging is completely non-functional (LIVE VERIFIED).**

`MessagesPage.tsx` creates conversations by inserting into `conversation_participants` and sends messages with a direct `supabase.from("messages").insert(...)`. Live testing shows:

- `INSERT INTO conversations` → **403 / 42501** RLS violation.
- `INSERT INTO conversation_participants` → 403 / 42501.
- `INSERT INTO messages` → 403 / 42501.

`conversations` has no INSERT policy in the live database. Migration 23
(`23_fix_posts_messaging_rls.sql`) exists specifically to add it — together with the
`is_conversation_participant` helper and the participant INSERT/UPDATE policies — and it is **not applied**. No conversation can be created, so no message can ever be sent.

This is aggravated by a silent client failure: `supabase-js` does not throw on a PostgREST error, it returns `{ data: null, error }`, and `sendMessage` never inspects `.error`. The optimistic UI clears the draft, the insert fails silently, and the message simply never appears.

**Also confirmed working (LIVE VERIFIED):** posts, comments, likes/XP, follows, bookmarks, notifications read, leaderboards, achievements read, groups read, events read, avatars, and the Django memory / wellbeing / onboarding / legacy endpoints.

**Also present:** `DJANGO_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are placeholders/anon as described under SECRET SECURITY, so any feature relying on privileged server writes is degraded.

---

## BUILD: PASS

All commands run with the mandated interpreter where Python is involved.

| Command | Result |
|---|---|
| `npm exec tsc -- --noEmit` | exit 0 |
| `npm run build` | exit 0 (chunk-size warning only; PWA generated) |
| `manage.py check` (venv) | no issues (0 silenced) |
| `python -m pip check` (venv) | no broken requirements |
| `git diff --check` | clean (only an LF→CRLF advisory) |

---

## FIXED

Confirmed fixes made **during this verification** only:

1. **Record-keyed IDOR (second class).** Added a `RECORD_OWNERS` guard to `AuthenticationMiddleware.process_view` covering 11 private/two-party detail views by model, id kwarg and owner fields. Verified 7/7 cross-user attempts denied with owner access intact.
2. **503 rewritten to 500.** `InputValidationMiddleware.process_response` masked every `>= 500` response, destroying the deliberate Cassie 503 and its error message. It now masks only genuine 500s.
3. **Chat rejected every legitimate caller.** The view compared the caller's `user_id` to `request.user.id` (an integer pk) by string equality, so any request carrying the Supabase UUID got `403 User mismatch`. It now resolves the identifier through `resolve_user_identifier`, consistent with every other endpoint.
4. **Fabricated reply in the empty-key branch.** The missing-OpenAI-key 503 also returned `"Cassie is thinking. Ask again?"`. Removed, so no failure path returns invented content.

---

## REMAINING

**Must fix before Phase 2:**

1. **Apply Migration 24.** Until then any user can self-promote to admin. Verified unapplied.
2. **Apply Migration 23.** Messaging is dead without it, and it fails silently in the UI.
3. **Provision a real `service-role` key.** The current value is an anon key, so privileged server writes fail silently. Also confirm `_supabase_request` stops swallowing write errors.
4. **Rotate the previously exposed Supabase JWT secret.** Source is clean; the credential itself is unproven.
5. **Replace the placeholder `DJANGO_SECRET_KEY`.**
6. **Untrack `backend/.env` and `backend/db.sqlite3`** (`git rm --cached`); `.gitignore` alone does not untrack them.
7. **Reconcile the `groups`/`events` policy drift** between the repo migrations and the live database.
8. **Check `.error` on the messaging inserts** in `MessagesPage.tsx` so failures surface instead of vanishing.
9. **Add error handling to the `messages` insert** and decide the product rules for the 5 shared/catalog views left unguarded.
10. **Provision a real OpenAI key** to verify genuine Cassie replies and two-message persistence.
11. **Verify the Realtime publication** once a privileged credential exists.
12. **Decide the quest/companion/mentorship/legacy-project ownership fixtures** — currently code-verified only.

**Cleanup performed:** all QA users were created solely for this verification. Privilege flags, XP and level were reverted and re-read to confirm. Test avatars were deleted. The escalation attempts generated rows in the security audit trail, which were intentionally left in place as evidence.

---

## EVIDENCE

- `middleware.py` — `RECORD_OWNERS` record guard; `process_response` 500-only masking.
- `views.py` — `chat` identifier resolution; both 503 paths free of fabricated replies.
- `24_privilege_escalation_hardening.sql` — authored, 22 statements, parses, **not applied**.
- `23_fix_posts_messaging_rls.sql` — the messaging fix, **also not applied** (proved by the `conversations` 42501).
- `03_posts.sql` / `14_moderation.sql` / `15_moderation_policies.sql` / `07_storage.sql` — policy sources used to separate genuine failures from bad test shapes.
- `MessagesPage.tsx:261` — the un-checked `messages` insert.
- `ProfileSettings.tsx:167` — the `<user_uuid>/<file>` upload shape that matches the storage policy.
- All 25 migration files parse with pglast 8.4.

---

## READY FOR PHASE 2: NO

Self-promotion to admin is live and reproducible, and messaging is dead in production. Phase 1 is not complete.
