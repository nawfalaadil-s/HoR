-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 20 · LOGIN STREAK
-- ═══════════════════════════════════════════════

-- ── Add streak columns to profiles ─────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS login_streak    INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_login_date DATE;

-- ── RPC: atomically update login streak ────────
CREATE OR REPLACE FUNCTION public.update_login_streak(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today      DATE := CURRENT_DATE;
  v_yesterday  DATE := CURRENT_DATE - 1;
  v_last       DATE;
  v_streak     INTEGER;
BEGIN
  SELECT last_login_date, login_streak INTO v_last, v_streak
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;  -- lock row to prevent race conditions

  IF v_last IS NULL THEN
    -- First ever login
    v_streak := 1;
  ELSIF v_last = v_today THEN
    -- Already logged in today — keep streak unchanged
    NULL;
  ELSIF v_last = v_yesterday THEN
    -- Consecutive day — increment
    v_streak := v_streak + 1;
  ELSE
    -- Gap — reset to 1
    v_streak := 1;
  END IF;

  UPDATE public.profiles
  SET login_streak = v_streak,
      last_login_date = v_today,
      updated_at = now()
  WHERE user_id = p_user_id;

  RETURN v_streak;
END;
$$;