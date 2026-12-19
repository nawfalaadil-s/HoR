-- Developer: Nawfal Aadil S (Co-Founder)
-- ── LIKES XP FIX — apply in Supabase SQL Editor ──────────────────────────────
-- Fixes: trigger_like_xp() referenced NEW.id which does not exist on the likes
-- table (composite PK: post_id, user_id). Corrected to NEW.post_id.
-- No tables, columns, constraints, RLS, or other functions are touched.
-- Safe to run multiple times (CREATE OR REPLACE).
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.trigger_like_xp()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Award XP to the user who gives the like
  PERFORM public.award_xp(NEW.user_id, 'like', NEW.post_id, 2);
  RETURN NEW;
END;
$$;
