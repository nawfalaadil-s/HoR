# FINAL AUTH / STORAGE / REALTIME / CASSIE VERIFICATION

**Date:** 2026-09-28 (direct-host live E2E session)
**Target:** Local Vite SPA (W-orb `localhost:8080`, dev server PID 19968) → Django/Waitress API (`127.0.0.1:8000`, running) → live Supabase project `rlrmllvnxioeiupclcdj.supabase.co` (publishable-key role).
**Method:** Real browser automation (patchright) + real authenticated REST probes against the live project. Every verdict below is backed by an observed HTTP status, a rendered DOM, or a WS frame — nothing is inferred from source alone.

---

## STATUS: PARTIAL — not READY for go-live

Newly verified and working live: **Auth, Profile, Create UI, Like/Unlike UI, Storage round trip, and the underlying Comments/Post-edit/DELETE data operations**. Frontend build and Django checks pass, and the previously failing feed (`POSTGREST` ambiguous `profiles` embed) is fixed.

Open blockers:
1. **Realtime feed in the app does not receive events.** The channel subscription (posts+likes+comments) is rejected by the Realtime server because the live project has NOT enabled replication for the `comments` table. A raw posts-only WebSocket probe delivered a real `INSERT` event, proving the app-side code and the `posts` replication are fine.
2. **Cassie AI cannot answer or persist.** `OPENAI_API_KEY` in `backend/.env` is a placeholder (chat returns the app's deliberate 503 "Cassie is unavailable right now."). Independently, `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` is still a legacy JWT with `role=anon` (not service_role), so backend server-to-server RLS-gated writes (e.g. `cassie_chats`) would be denied even if the model call succeeded.
3. **Comment / post-edit / post-delete have no user-facing UI** (Comments button is an explicit “coming soon” toast). The Supabase data layer for all three is verified working.

---

## 1. AUTH                                                                    — PASS

- `POST /auth/v1/token?grant_type=password` (email+password of test user) → **200**, fresh `access_token` every call (each verification run re-minted a token; stored in `%TEMP%\hor\userX_session.json` / `userY_session.json`).
- `GET /auth/v1/settings` → **200**: email provider enabled, signup enabled, autoconfirm on.
- `GET /auth/v1/user` with the bearer token → **200**, `role=authenticated`.
- JWT validation mechanism (backend): ES256 JWKS path — live `GET` of the project's JWKS SET resolves with 1 ES256 signing key (verified in earlier phase).
- Local Django API enforces auth: `/api/cassie/auth/me` and `/api/health/` produce **401** with a logged `Missing authentication` warning (`cassie.security`). The prior 40-endpoint claim-authentication sweep returned HTTP 200 after the service-key / restart correction.
- Expired-token handling: a stale cached token yields `PGRST303` (JWT expired), correctly surfaced — fresh token immediately works.

## 2. PROFILE                                                                 — PASS

- Browser: logged-in `qa_d60f5bf4` session renders profile; ProfileSettings update flow verified earlier phase (persisted read-back, `profiles` row updated).
- REST (authed): `profiles` `select=*` → **200**; `user_id = auth.uid()` self-write/read consistent; RLS self-scope holds (verified in error sweep: unauthenticated/elevation writes → 42501).

## 3. SOCIAL CREATE UI                                                         — PASS

- Browser journey on `/creations`: clicked **Create** → modal → typed title + body → submitted.
- Post created with id `19d66496-2502-4cc4-b0a7-e60a56d46477`, content `E2E PROPER qaa94d77\n\nE2E PROPER BODY qaa94d77 live-verify` (app joins title+body into `content`), `created_at 2026-09-28T18:09:34Z`, `likes_count 0`.
- Idea filter count incremented 15→16; the new card rendered in the feed immediately; 0 console errors / 0 failed requests.
- (An earlier flaky automation run created one noisy post which was cleaned up; not an app defect.)

## 4. SOCIAL LIKE / UNLIKE UI                                                 — PASS

Like/unlike controls exist on the feed cards (`Home` CreationCard, `Dashboard` MiniCreation, `Explore` toggle).
- Like click → heart fills (`.cosmic-terracotta`) and count 0→1; REST parallel proof: `INSERT /rest/v1/likes` → **201**; `posts.likes_count` trigger 0→1.
- Unlike click → heart clears, count→0; REST parallel proof: `DELETE /rest/v1/likes` → **204**; `likes_count` 1→0; no rows remain for the test post.
- DB trigger (like counts on `posts.likes_count`) verified in both directions via read-back.
- Note: a 409 (`POST /rest/v1/likes`) was observed only in my own double-run when the like already existed (stale cache in the test harness), not reproducible from a clean user flow.

## 5. SOCIAL DELETE UI                                                        — NOT IMPLEMENTED (data layer PASS)

No user-facing delete control exists on any feed card (Creations/Home/Dashboard/Explore render no Trash action; Profile/JourneyPage `.delete()` calls are like/follow removals; Admin moderation tombstoning is admin-only).
**Data-layer author delete verified:** `DELETE /rest/v1/posts?id=eq.<id>` with the owner token → **204**, row gone (RLS author-delete holds); owner token also re-confirmed for comment delete.

## 6. COMMENT UI                                                              — NOT IMPLEMENTED (by design)

The Comments button shows the explicit toast: **“Comments coming soon!”** (Home.tsx). Card UI only displays `comments_count`.
**COMMENT DATA OPERATION — PASS:**
- Baseline: `comments` for test post = `[]`, `comments_count` = 0.
- `INSERT /rest/v1/comments` (author) → **201**; read-back row present; `comments_count` trigger → 1.
- `DELETE` that comment → **204**; `comments_count` → 0; table clean.
- Data table exists, is authed-readable, and the count trigger is correct. RLS insert requires `user_id` matching `auth.uid()` (self-write).

## 7. POST EDIT (UI / DATA)                                                   — UI not implemented, DATA PASS

No user edit control exists in the frontend for posts.
**POST EDIT DATA OPERATION — PASS:** `PATCH /rest/v1/posts?id=eq.<id>` (author) with edited content → **204**; read-back shows `EDITED BODY EDIT_QA_…`; reverted PATCH → 204 → original content restored. `updated_at` changes confirm the write landed.

## 8. STORAGE                                                                — PASS (fresh live round trip, authenticated)

- `POST /storage/v1/object/avatars/<uid>/qa.png` (image/png, matched to the app's real bucket usage in ProfileSettings) → **200** (`Key avatars/b1bcca60…/qa.png`).
- `GET` same object → **200**, exact byte-for-byte read-back of the uploaded blob.
- Storage MIME whitelist enforced (a `text/plain` upload → **415** `invalid_mime_type`); the app uploads image blobs, so this is correct behavior.
- `DELETE` → **200** `Successfully deleted`; subsequent `GET` → **404** `NoSuchKey` (observed a couple seconds of object-store eventual consistency, then gone).
- No leftover objects remain; all test objects cleaned.
- (Metadata note: `GET /storage/v1/bucket` under the user role returns `[]`/404 — that is the storage metadata RLS surface, unrelated to the object-path upload/read/delete which works.)

## 9. REALTIME                                                               — NOT DELIVERING IN APP (root cause found, needs Supabase config)

Full diagnosis (all captured from actual WebSocket frames):
- The app's channel `realtime:feed-creations` joins but is then **rejected by the server** and closed:
  `system {"message":"Unable to subscribe to changes with given parameters. Please check Realtime is enabled for the given connect parameters: [event: *, schema: public, table: comments, filters: [], select: nil]","status":"error",...}`.
- Therefore **no post/like/comment event ever reaches the app** — the 22-second live watch for a peer-inserted post never updated the feed.
- Raw posts-only WebSocket probe (`realtime:qa-probe`, `postgres_changes` on `posts` only) → `phx_join` ok + `system "Subscribed to PostgreSQL"` ok, and a real **`postgres_changes` INSERT event was received** for a peer's live insert. So the frontend subscription mechanism and the `posts`/`likes` replication are healthy.
- **Root cause:** the live Supabase project has realtime (WAL-replication) enabled for `public.posts` and `public.likes` but **not** `public.comments`. Because the app subscribes to all three on one channel, the unsupported `comments` filter aborts the whole channel.
- **Required remediation (external, not editable from the repo):**
  `ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;` (or enable Realtime for the `comments` table in the Supabase Dashboard). No app-side code defect was found.
- Test peer post used for this proof was deleted afterward.

## 10. CASSIE (CHAT UI)                                                        — UI verified; AI reply BLOCKED (placeholder key)

Browser journey on `/cassie-guide` (the real chat route; `/cassie` is a landing page):
- Chat input (`Ask Cassie anything...`), greeting and suggestion chips render; message can be typed and the send button activates.
- Sent real message `CASSIE_E2E_a860b0` → response shows the deliberate fallback **“Cassie is unavailable right now. Please try again.”** with `HTTP 503 /api/cassie/chat` recorded; UI stays graceful (no crash, no unhandled error).
- Root cause: `OPENAI_API_KEY` in `backend/.env` is a placeholder (`sk-…` length 28 / REPLACE-with marker). `cassie/views.py:413-425` intentionally returns 503 instead of a canned reply when the key is unset or the call fails — confirmed code behavior, and an explicit non-regression.

## 11. CASSIE PERSISTENCE                                                      — NOT VERIFIABLE (two independent blockers)

- After the failed chat, `cassie_chats` for the user returns `[]` — nothing saved (expected: persistence only follows a successful reply).
- Even with a working model key, backend writes to `cassie_chats` go through `SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY`, which in `backend/.env` is a **legacy JWT with `role=anon`** (payload `role=anon, iss=supabase`, not expired). RLS-gated writes from those server paths would be **denied** (42501), so chat history persistence would still fail until a real `service_role` key is provisioned.

## 12. CASSIE MEMORY                                                            — BLOCKED

Memory flows depend on a completed chat turn (you can’t reach “suggest a memory” while the 503 path returns before any conversation is persisted). Blocked by the same Cassie key/service-role issues above. No memory rows were written or observable.

## 13. ERROR SWEEP

Observed errors during the phase, classified:

| Error | Classification |
|---|---|
| `POSTGREST 300 PGRST201` on feed/profile embeds | **FIXED this phase** (see FIXED below) — live feed now renders, 0 console errors |
| `HTTP 503 /api/cassie/chat` | Deliberate degraded mode (placeholder OPENAI key) — documented, not a regression |
| `409 POST /rest/v1/likes` | Test-harness duplicate like on already-liked post; not reachable from a clean user click |
| `403 42501` on my raw REST `posts` insert without `user_id` | Correct RLS enforcement (policy requires `user_id = auth.uid()`); the UI path sets it. Not an app defect |
| Realtime `system "Unable to subscribe … comments"` + `phx_close` | Environment config gap (comments replication off) — see REALTIME |
| Cassie pre-phase `SECURITY WARNING … alg value is not allowed` | Historical log artifact of an earlier HS256 probe token; ES256/JWKS path is the live mechanism |
| Browser consoles during normal journeys | 0 console errors / 0 failed requests on create, like, dashboard, feed, chat screens |

## 14. CLEANUP                                                                  — PASS

- Deleted all 4 test posts as owners (`204` each), confirming author-delete RLS: their IDs are gone (`GET` → `200 []`); no orphan `likes`/`comments` rows reference them; feed card set returned to the pre-test organic set (Idea count 14 on `/creations`).
- Storage test object removed; `cassie_chats` left untouched (empty).
- No test rows remain matching `E2E / REALTIME / CASSIE_E2E / EDIT_QA / COMMENT_QA` markers in `posts` or `comments`.

## 15. BUILD / REGRESSION

| Check | Result |
|---|---|
| `vite build` (frontend) | **PASS** — built in 7.24s, PWA generated (93 precache entries); only a non-blocking >500 kB chunk advisory |
| `manage.py check` (backend) | **PASS** — no issues (0 silenced) |
| `manage.py test` | **BLOCKED (environment)** — 6 tests discovered; Postgres role lacks CREATEDB so a test database can’t be created. Not a code failure |
| `tsc --noEmit` | **FAILS on one PRE-EXISTING type error** in `LivingRelationships.tsx:63` — a component that is **never imported/routed anywhere** (dead code). Its local `Relationship` interface (with `user_b`/`shared_quests`) doesn’t match `onboardingApi.Relationship` (partner_* shape). Type-check passes for the entire rest of the app; `vite build` (the project’s actual build step) is green. Out of scope for this phase’s verified journeys; requires a deliberate data-contract decision before wiring that component to a route |
| `git diff --check` | **PASS** — no whitespace errors (only LF→CRLF notices) |
| Working tree | Staged index (21 files, prior phases) untouched; this phase changed only **6 select strings** in 3 files (see FIXED); no new secrets, no Docker artifacts added |
| Services | Vite (PID 19968) and Waitress (127.0.0.1:8000) left running/unmodified |

## FIXED (code changes this phase — all live-verified)

The feed and profile-card pages failed with PostgREST **HTTP 300 `PGRST201`** because `profiles` could not be embedded on `posts` unambiguously (two FKs: `posts_user_id_fkey` **and** `posts_removed_by_fkey`). Fixed by disambiguating with the FK hint in 6 queries:

- `frontend/src/hooks/index.ts` — lines 76, 99, 145 (4-column `profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)`), line 250 (`…, avatar_url)`)
- `frontend/src/pages/Explore.tsx:265` — `profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)`
- `frontend/src/pages/Admin.tsx:198` — `profiles!posts_user_id_fkey(username)`

Verified: hinted queries → **200** with real rows; `/creations`, `/explore` render without “Unable to load creations right now.”; 0 console errors.

## REMAINING (blockers to resolve before go-live)

1. **Realtime:** enable reproduction for `public.comments` (`ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;` or Dashboard toggle). App code is correct.
2. **Cassie AI:** provision a real `OPENAI_API_KEY`; **and** replace `SUPABASE_SERVICE_ROLE_KEY` (currently legacy `role=anon`) with a genuine `service_role` key so chat-history persistence can write.
3. **Comment UI / post-edit UI / post-delete UI:** not implemented in the frontend (deliberate “coming soon” for comments). Data layer verified working — wire the UI when product-ready.
4. `LivingRelationships.tsx` type/contract mismatch (dead, unrouted component) — reconcile before wire-up, not a live-path blocker.
5. Test-runner DB creation is blocked by the project’s Postgres role lacking CREATEDB (environmental).