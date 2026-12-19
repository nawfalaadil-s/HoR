-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 19 · XP SYSTEM
-- ═══════════════════════════════════════════════

-- ── Add XP fields to profiles ─────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS xp       INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS level    INTEGER NOT NULL DEFAULT 1;

-- ── XP transaction log (prevents duplicates, enables audit) ──
CREATE TABLE IF NOT EXISTS public.xp_transactions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  action_type   TEXT NOT NULL,                     -- 'post' | 'comment' | 'like' | 'game' | 'achievement'
  reference_id  UUID,                              -- post_id / comment_id / like_id / game_session_id / achievement_id
  xp_awarded    INTEGER NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, action_type, reference_id)       -- prevents duplicate XP for same action
);

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user_id ON public.xp_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_created_at ON public.xp_transactions(created_at DESC);

ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own XP transactions"
  ON public.xp_transactions FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert XP transactions"
  ON public.xp_transactions FOR INSERT WITH CHECK (true);

-- ── Level calculation helper ──────────────────
CREATE OR REPLACE FUNCTION public.calculate_level(p_xp INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  -- Level formula: level = floor(sqrt(xp / 100)) + 1
  -- Level 1: 0-99 XP, Level 2: 100-399 XP, Level 3: 400-899 XP, etc.
  RETURN GREATEST(1, floor(sqrt(p_xp / 100.0))::INTEGER + 1);
END;
$$;

-- ── Main XP award function (atomic, idempotent) ──
CREATE OR REPLACE FUNCTION public.award_xp(
  p_user_id     UUID,
  p_action_type TEXT,
  p_reference_id UUID DEFAULT NULL,
  p_xp_amount   INTEGER DEFAULT 0
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_new_xp    INTEGER;
  v_new_level INTEGER;
BEGIN
  -- Skip if no XP to award
  IF p_xp_amount <= 0 THEN RETURN; END IF;

  -- Idempotent insert: silently skip if already awarded
  INSERT INTO public.xp_transactions (user_id, action_type, reference_id, xp_awarded)
  VALUES (p_user_id, p_action_type, p_reference_id, p_xp_amount)
  ON CONFLICT (user_id, action_type, reference_id) DO NOTHING;

  -- Only update if we actually inserted (not skipped by conflict)
  IF FOUND THEN
    -- Update profile XP and recalculate level
    UPDATE public.profiles
    SET xp = xp + p_xp_amount,
        level = public.calculate_level(xp + p_xp_amount)
    WHERE user_id = p_user_id;

    -- Update leaderboard (add XP as points)
    INSERT INTO public.leaderboard_entries (user_id, points)
    VALUES (p_user_id, p_xp_amount)
    ON CONFLICT (user_id) DO UPDATE
      SET points = leaderboard_entries.points + p_xp_amount,
          updated_at = now();
  END IF;
END;
$$;

-- ── Trigger: Award XP on post creation ─────────
CREATE OR REPLACE FUNCTION public.trigger_post_xp()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only award for non-draft published posts
  IF NEW.is_draft = false THEN
    PERFORM public.award_xp(NEW.user_id, 'post', NEW.id, 10);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_post_insert_xp ON public.posts;
CREATE TRIGGER after_post_insert_xp
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.trigger_post_xp();

-- ── Trigger: Award XP on comment creation ──────
CREATE OR REPLACE FUNCTION public.trigger_comment_xp()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.award_xp(NEW.user_id, 'comment', NEW.id, 5);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_comment_insert_xp ON public.comments;
CREATE TRIGGER after_comment_insert_xp
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.trigger_comment_xp();

-- ── Trigger: Award XP on like ──────────────────
CREATE OR REPLACE FUNCTION public.trigger_like_xp()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Award XP to the user who gives the like
  PERFORM public.award_xp(NEW.user_id, 'like', NEW.post_id, 2);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_like_insert_xp ON public.likes;
CREATE TRIGGER after_like_insert_xp
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.trigger_like_xp();

-- ── Update award_achievement to also update profile XP ──
CREATE OR REPLACE FUNCTION public.award_achievement(p_user_id UUID, p_slug TEXT)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_achievement_id UUID;
  v_points INTEGER;
BEGIN
  SELECT id, points INTO v_achievement_id, v_points FROM public.achievements WHERE slug = p_slug;
  IF v_achievement_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.user_achievements (user_id, achievement_id)
  VALUES (p_user_id, v_achievement_id)
  ON CONFLICT DO NOTHING;

  IF FOUND THEN
    -- Award XP via the central function (handles leaderboard + profile XP + level)
    PERFORM public.award_xp(p_user_id, 'achievement', v_achievement_id, v_points);
  END IF;
END;
$$;

-- ── RPC: Award XP for game completion (called from frontend) ──
CREATE OR REPLACE FUNCTION public.award_game_xp(
  p_user_id   UUID,
  p_game_name TEXT,      -- 'snake' | 'memory' | 'trivia'
  p_score     INTEGER
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_xp_amount INTEGER;
  v_ref_id     UUID := gen_random_uuid();  -- unique per game session
BEGIN
  -- Calculate XP based on game and score
  IF p_game_name = 'snake' THEN
    v_xp_amount := p_score;  -- 1:1 with score
  ELSIF p_game_name = 'memory' THEN
    v_xp_amount := p_score;  -- already calculated in frontend
  ELSIF p_game_name = 'trivia' THEN
    v_xp_amount := p_score;
  ELSE
    v_xp_amount := p_score;
  END IF;

  -- Cap at reasonable max per game session
  v_xp_amount := LEAST(v_xp_amount, 500);

  IF v_xp_amount > 0 THEN
    PERFORM public.award_xp(p_user_id, 'game', v_ref_id, v_xp_amount);
  END IF;
END;
$$;

-- ── Grant permissions ──────────────────────────
GRANT EXECUTE ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_level(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_level(INTEGER) TO service_role;

GRANT SELECT, INSERT ON public.xp_transactions TO authenticated;
GRANT ALL ON public.xp_transactions TO service_role;