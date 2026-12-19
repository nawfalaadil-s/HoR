-- Developer: Nawfal Aadil S (Co-Founder)
-- Rollback script for 28_search_and_privilege_hardening.sql
-- Non-destructive: drops newly added integrity triggers/helpers and restores prior search/game signatures if needed.

DROP TRIGGER IF EXISTS profiles_username_integrity ON public.profiles;
DROP FUNCTION IF EXISTS public.enforce_profile_username_integrity();
DROP FUNCTION IF EXISTS public.is_reserved_username(TEXT);
DROP INDEX IF EXISTS public.idx_profiles_username_lower;

DROP FUNCTION IF EXISTS public.award_game_xp(UUID, TEXT, INTEGER, UUID);
CREATE OR REPLACE FUNCTION public.award_game_xp(
  p_user_id UUID,
  p_game_name TEXT,
  p_score INTEGER
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_xp_amount INTEGER := LEAST(GREATEST(COALESCE(p_score, 0), 0), 500);
  v_ref_id UUID := gen_random_uuid();
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' AND auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'You can only award XP to yourself';
  END IF;
  IF v_xp_amount > 0 THEN
    PERFORM public.award_xp(p_user_id, 'game', v_ref_id, v_xp_amount);
  END IF;
END;
$$;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO authenticated, service_role;
