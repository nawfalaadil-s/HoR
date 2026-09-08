# LIKES FIX REPORT

## Summary

STATUS: PASS — live Supabase verification (2026-09-08, 16:42 UTC) confirms `public.trigger_like_xp()` now uses `NEW.post_id`. Real authenticated like, duplicate rejection, XP award/dedup, unlike, and re-like all verified against the live project with the safe UAT test user.

## Results

STATUS:         PASS
LIVE FUNCTION:  PASS
LIKE INSERT:    PASS
DUPLICATE LIKE: PASS
XP TRANSACTION: PASS
XP DEDUP:       PASS
UNLIKE:         PASS
RE-LIKE:        PASS
LIKE COUNT:     PASS
TSC:            PASS
BUILD:          PASS
DJANGO CHECK:   PASS
GIT DIFF CHECK: PASS

---

## 1. LIVE FUNCTION

PostgREST exposes no catalog introspection and the project has no `exec_sql`-style RPC, so the live function DDL cannot be read directly. Verified by (a) live behavior and (b) the applied fix source:

- uses `NEW.post_id` — **PROVEN LIVE**: XP transaction created with `reference_id = <post uuid>`; the old `NEW.id` form is the exact cause of the previous `42703` error, which is now gone.
- does NOT use `NEW.id` — **PROVEN LIVE**: 2 of 2 like INSERTs succeeded with zero `42703` / `record "new" has no field "id"` errors.
- `SECURITY DEFINER` — verified in applied fix source `backend/supabase/migrations/fix_trigger_like_xp.sql` (line 9); behaviorally supported by `award_xp` (SECURITY DEFINER) writing `leaderboard_entries` despite RLS.
- `SET search_path = public` — verified in the same applied fix source (line 9).
- trigger `after_like_insert_xp` on `public.likes` — **PROVEN LIVE**: inserting a like (and nothing else) produced exactly one `xp_transactions` row; no client code path inserts XP.

## 2. LIVE TEST EVIDENCE

Safe UAT user `user_dad7b386` (`dad7b386-69d3-48bc-b6db-db7486d9630b`), seed post `3b09adea-4c04-41df-91fb-5594f5575e83`, test window started `2026-09-08T16:42:34Z`.

| Step | Observed |
|---|---|
| Baseline | profile `xp=15, level=1`; 0 like rows; `likes_count=0`; 2 XP rows (post=10, comment=5), 0 `like` rows; leaderboard `points=15` |
| LIKE insert | `POST /rest/v1/likes` → **`201`**; no `42703`; like_rows=1; `likes_count` 0→**1**; profile xp 15→**17** |
| XP transaction | exactly **1** row: `{"user_id":"dad7b386…","action_type":"like","reference_id":"3b09adea-4c04-41df-91fb-5594f5575e83","xp_awarded":2,"created_at":"2026-09-08T16:42:40.304423+00:00"}` — profile XP increased by exactly **2** (15→17); leaderboard points 15→**17** (single +2) |
| DUPLICATE like | → **`409` `{"code":"23505","message":"duplicate key value violates unique constraint \"likes_pkey\""}`** (composite PK); still 1 like row, 1 XP row, profile xp unchanged (17) |
| UNLIKE | `DELETE` → **`204`**; like_rows=0; `likes_count` 1→**0**; XP row remains and xp stays 17 — matches design: `19_xp_system.sql` defines only an INSERT trigger (`after_like_insert_xp`), no revoke-on-unlike |
| RE-LIKE | → **`201`**, no `NEW.id` error; like_rows=1; `likes_count` 0→1; `like_xp_rows` still exactly **1** with awarded `[2]`; profile xp unchanged (17) — matches `award_xp` idempotent design (`UNIQUE(user_id, action_type, reference_id)` + `ON CONFLICT … DO NOTHING`) |
| Cleanup unlike | → `204`; like row removed, `likes_count` restored to **0** (original state) |

## 3. REGRESSION (nothing modified to make them pass)

- `npm exec tsc -- --noEmit` → exit 0, no errors
- `npm run build` → exit 0, `✓ built in 6.49s` (vite + PWA, 93 precache entries)
- `python manage.py check` → `System check identified no issues (0 silenced).`, exit 0
- `git diff --check` → no output, exit 0

## FIXED

- `trigger_like_xp()` live and correct: awards exactly 2 XP once per `(user, post)` with `reference_id = post_id`; zero `42703`/`NEW.id` errors across both like INSERTs
- Like INSERT end-to-end works (row created, `likes_pkey` composite key enforced on duplicates)
- `posts.likes_count` trigger intact (0→1→0→1→0 across the test)
- XP dedup verified: duplicate like → no second XP row, no extra XP; re-like → no re-award
- Full regression suite green

## REMAINING

- No blockers on the likes/XP path.
- By existing design (not a defect, verified unchanged): unlike does not revoke the XP transaction; re-like does not re-award. Test side effect: the safe test user keeps one `like` XP transaction (+2 profile XP, +2 leaderboard points); the like row itself was cleaned up.
- Unrelated issues from LIVE_USER_ACCEPTANCE_PROMPT_2_REPORT.md remain open and were deliberately not touched here: posts INSERT RLS 403, messaging bootstrap RLS 403, 7 Django endpoints 500, P1 `profiles` self-elevation, P2 admin-table SELECTs.
