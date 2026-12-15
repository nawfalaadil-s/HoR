-- ═══════════════════════════════════════════════════════════════════════════════
-- 29 · PUBLIC LEADERBOARD READ FOR ANON — House of Ravana
-- The RLS policy "Leaderboard is public" (12_games_achievements.sql) already
-- allows every role to SELECT public.leaderboard_entries, but migration 21/22
-- only GRANTed table privileges to `authenticated` / `service_role`.
-- Postgres checks GRANTs before RLS, so the `anon` role got:
--   42501 permission denied for table leaderboard_entries
-- which surfaced as HTTP 401 on the logged-out landing page
-- (GET /rest/v1/leaderboard_entries) and left the public counters blank.
-- Read-only: anon gets SELECT only. Writes stay with authenticated/service_role.
-- Run ONCE in the Supabase SQL Editor (project: kfpbmtnsldcmciwfbygl).
-- Idempotent: safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════════

GRANT SELECT ON public.leaderboard_entries TO anon;

-- Verification (expect: t for anon, and a non-zero row count):
--   SELECT has_table_privilege('anon', 'public.leaderboard_entries', 'SELECT');
--   SET ROLE anon; SELECT count(*) FROM public.leaderboard_entries; RESET ROLE;
