# LIKES FIX REPORT

## Summary

STATUS: FAIL — live Supabase verification shows the trigger still references `NEW.id`, not `NEW.post_id`.

---

## Results

STATUS:         FAIL
LIVE FUNCTION:  FAIL — like insert returns `400 42703 "record \"new\" has no field \"id\""`
LIKE INSERT:    FAIL — live insert fails before row creation
DUPLICATE LIKE: FAIL — same row insert also fails with same trigger error
XP TRANSACTION: FAIL — zero `like` XP rows created
XP DEDUP:      FAIL — dedup cannot be validated because the insert never succeeds
UNLIKE:        FAIL — unlike was reached only after the insert failure; no row existed to remove
RE-LIKE:       FAIL — same trigger error on second insert
LIKE COUNT:    FAIL — `posts.likes_count` remained `0` because no like row was inserted
REGRESSION:    PASS — `npm exec tsc -- --noEmit`, `npm run build`, `python manage.py check`, and `git diff --check` all succeeded

---

## Evidence

### LIVE FUNCTION / LIKE INSERT
The safe authenticated test user logged in successfully and attempted a live like insert against the real Supabase project.

Observed response:
`POST /rest/v1/likes` -> `400 {"code":"42703","details":null,"hint":null,"message":"record \"new\" has no field \"id\""}`

This is the exact error caused by the trigger still referencing `NEW.id` on the `public.likes` table, which has a composite primary key `(post_id, user_id)` and no `id` column.

### DUPLICATE LIKE / XP
The same live insert attempt was repeated with the same `(post_id, user_id)` and failed again with the same error. No like row was created. `xp_transactions` for the user contains no `action_type='like'` row for that reference, and `posts.likes_count` remained `0`.

### REGRESSION
Verified command outputs:
- `npm exec tsc -- --noEmit` -> exit 0, no output
- `npm run build` -> exit 0, Vite completed successfully
- `python manage.py check` -> `System check identified no issues (0 silenced).`
- `git diff --check` -> no output, exit 0

---

## Confirmed
- The live trigger fix is not present in the database at the time of verification.
- The failing behavior matches the original bug: `record "new" has no field "id"`.
- The live like/XP path remains broken until the SQL Editor function is corrected to use `NEW.post_id`.

## Remaining
- Update the live Supabase trigger in SQL Editor to:
  `PERFORM public.award_xp(NEW.user_id, 'like', NEW.post_id, 2);`
- Re-run the same authenticated live insert/duplicate/unlike/re-like verification.
