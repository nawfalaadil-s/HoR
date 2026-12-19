-- Developer: Nawfal Aadil S (Co-Founder)
-- 29_anonymous_identity_personalization_admin.sql
-- Adds anonymous identity & procedural avatar metadata, personalization JSON,
-- privacy-safe public aggregate RPCs, admin reports RPC, and ON DELETE SET NULL cleanup.

-- 1. Anonymous identity & personalization columns on public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS public_id TEXT,
  ADD COLUMN IF NOT EXISTS avatar_style TEXT NOT NULL DEFAULT 'cosmic',
  ADD COLUMN IF NOT EXISTS avatar_seed TEXT NOT NULL DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  ADD COLUMN IF NOT EXISTS avatar_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS legacy_title TEXT NOT NULL DEFAULT 'Initiate of the Sanctuary',
  ADD COLUMN IF NOT EXISTS personalization JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.profiles
SET public_id = 'hor_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
WHERE public_id IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN public_id SET DEFAULT ('hor_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_public_id_unique ON public.profiles(public_id);

-- Grant safe columns to authenticated; keep internal/admin columns restricted
GRANT SELECT (
  public_id, avatar_style, avatar_seed, avatar_config, legacy_title, personalization
) ON public.profiles TO authenticated;

GRANT UPDATE (
  avatar_style, avatar_seed, avatar_config, legacy_title, personalization
) ON public.profiles TO authenticated;

-- 2. Restrict anon from reading private profiles while preserving public & follower discovery
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable when not private" ON public.profiles;
DROP POLICY IF EXISTS "Moderators can view all profiles" ON public.profiles;

CREATE POLICY "Public profiles are viewable when not private"
  ON public.profiles FOR SELECT
  USING (
    is_private = false
    OR auth.uid() = user_id
    OR (
      auth.uid() IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.follows f
        WHERE f.follower_id = auth.uid()
          AND f.following_id = profiles.user_id
      )
    )
  );

CREATE POLICY "Moderators can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_moderator_user());

-- 3. Privacy-safe aggregate landing stats RPC (returns counts only, no profile rows)
CREATE OR REPLACE FUNCTION public.public_landing_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'member_count', (SELECT count(*) FROM public.profiles),
    'games_played', (SELECT count(*) FROM public.leaderboard_entries)
  );
$$;

REVOKE ALL ON FUNCTION public.public_landing_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_landing_stats() TO anon, authenticated, service_role;

-- 4. Privacy-safe username availability RPC (no user rows or emails exposed)
CREATE OR REPLACE FUNCTION public.check_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(username) = lower(btrim(COALESCE(p_username, '')))
  );
$$;

REVOKE ALL ON FUNCTION public.check_username_available(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_username_available(TEXT) TO anon, authenticated, service_role;

-- 5. Moderator/admin report listing RPC (avoids direct column permission error on profiles.is_banned)
DROP FUNCTION IF EXISTS public.admin_list_reports(TEXT, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION public.admin_list_reports(
  p_status TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  reporter_id UUID,
  reported_user_id UUID,
  reported_post_id UUID,
  reported_comment_id UUID,
  reason TEXT,
  description TEXT,
  status TEXT,
  action_taken TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  reported_username TEXT,
  reported_public_id TEXT,
  reported_is_banned BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset INTEGER := GREATEST(COALESCE(p_offset, 0), 0);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_moderator_user() THEN
    RAISE EXCEPTION 'Moderator or administrator access required';
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.reporter_id,
    r.reported_user_id,
    r.reported_post_id,
    r.reported_comment_id,
    r.reason,
    r.description,
    r.status,
    r.action_taken,
    r.reviewed_by,
    r.reviewed_at,
    r.created_at,
    r.updated_at,
    p.username AS reported_username,
    p.public_id AS reported_public_id,
    p.is_banned AS reported_is_banned
  FROM public.reports r
  LEFT JOIN public.profiles p ON p.user_id = r.reported_user_id
  WHERE (p_status IS NULL OR p_status = 'all' OR r.status = p_status)
  ORDER BY r.created_at DESC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_reports(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_reports(TEXT, INTEGER, INTEGER) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_reports(TEXT, INTEGER, INTEGER) TO authenticated, service_role;

-- 6. Ensure moderator/admin accounts can be cleanly deleted via ON DELETE SET NULL
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'posts_removed_by_fkey' AND table_name = 'posts') THEN
    ALTER TABLE public.posts DROP CONSTRAINT posts_removed_by_fkey;
    ALTER TABLE public.posts ADD CONSTRAINT posts_removed_by_fkey FOREIGN KEY (removed_by) REFERENCES public.profiles(user_id) ON DELETE SET NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'moderation_log_moderator_id_fkey' AND table_name = 'moderation_log') THEN
    ALTER TABLE public.moderation_log ALTER COLUMN moderator_id DROP NOT NULL;
    ALTER TABLE public.moderation_log DROP CONSTRAINT moderation_log_moderator_id_fkey;
    ALTER TABLE public.moderation_log ADD CONSTRAINT moderation_log_moderator_id_fkey FOREIGN KEY (moderator_id) REFERENCES public.profiles(user_id) ON DELETE SET NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'admin_role_log_changed_by_fkey' AND table_name = 'admin_role_log') THEN
    ALTER TABLE public.admin_role_log ALTER COLUMN changed_by DROP NOT NULL;
    ALTER TABLE public.admin_role_log DROP CONSTRAINT admin_role_log_changed_by_fkey;
    ALTER TABLE public.admin_role_log ADD CONSTRAINT admin_role_log_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES public.profiles(user_id) ON DELETE SET NULL;
  END IF;
END $$;
