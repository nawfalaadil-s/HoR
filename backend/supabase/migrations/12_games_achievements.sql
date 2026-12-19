-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 12 · GAMES & ACHIEVEMENTS  (new)
-- ═══════════════════════════════════════════════

CREATE TABLE public.achievements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  icon        TEXT,       -- emoji or icon name
  points      INTEGER NOT NULL DEFAULT 10,
  rarity      TEXT NOT NULL CHECK (rarity IN ('common','rare','epic','legendary')) DEFAULT 'common',
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.user_achievements (
  user_id        UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  earned_at      TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE public.leaderboard_entries (
  user_id    UUID PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  points     INTEGER NOT NULL DEFAULT 0,
  rank       INTEGER,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Achievements are public"
  ON public.achievements FOR SELECT USING (true);

CREATE POLICY "User achievements are public"
  ON public.user_achievements FOR SELECT USING (true);

CREATE POLICY "Leaderboard is public"
  ON public.leaderboard_entries FOR SELECT USING (true);

-- Seed achievements
INSERT INTO public.achievements (slug, name, description, icon, points, rarity) VALUES
  ('first_post',       'First Post',          'Published your first post',           '📝', 10,  'common'),
  ('social_butterfly', 'Social Butterfly',    'Made 10 friends',                     '🦋', 50,  'rare'),
  ('explorer',         'Explorer',            'Liked 50 posts',                      '🔭', 30,  'common'),
  ('storyteller',      'Storyteller',         'Published 10 posts',                  '📖', 100, 'rare'),
  ('influencer',       'Influencer',          'Got 100 followers',                   '⭐', 200, 'epic'),
  ('legend',           'Legend',              'Got 1000 followers',                  '👑', 500, 'legendary'),
  ('night_owl',        'Night Owl',           'Posted after midnight',               '🦉', 20,  'common'),
  ('early_bird',       'Early Bird',          'Posted before 6am',                   '🐦', 20,  'common'),
  ('chatterbox',       'Chatterbox',          'Posted 50 comments',                  '💬', 80,  'rare'),
  ('photo_pro',        'Photo Pro',           'Uploaded 20 images',                  '📸', 60,  'rare');

-- Function to award achievement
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
    INSERT INTO public.leaderboard_entries (user_id, points)
    VALUES (p_user_id, v_points)
    ON CONFLICT (user_id) DO UPDATE SET points = leaderboard_entries.points + v_points, updated_at = now();
  END IF;
END;
$$;
