-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════════════════
-- 28 · SEARCH PRIVACY, PROFILE INSERT & GAME XP HARDENING (idempotent)
-- ═══════════════════════════════════════════════════════════════════════════════
-- Remediates remaining database security gaps across migrations 01-27:
--   1. Search views (search_posts, search_profiles) use security_invoker = true,
--      exclude removed posts / banned users / blocked pairs, and revoke anon access.
--   2. search_all(TEXT) runs as SECURITY INVOKER with explicit auth, private-account,
--      follower-visibility, block, removal, and ban checks; EXECUTE revoked from
--      PUBLIC and anon.
--   3. profiles table INSERT revoked from PUBLIC, anon, authenticated (signups
--      continue via SECURITY DEFINER handle_new_user() trigger).
--   4. Unicode NFKC + case-insensitive username uniqueness + reserved-name trigger.
--   5. award_game_xp() hardened with game allowlist, per-game bounds, row locking,
--      optional session idempotency key, cooldown, and daily XP cap.
--   6. get_user_upcoming_events() & moderation/helper SECURITY DEFINER grants locked
--      down against PUBLIC/anon invocation.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. LEAST-PRIVILEGE PROFILE INSERT & USERNAME INTEGRITY ─────────────────────
REVOKE INSERT ON public.profiles FROM PUBLIC;
REVOKE INSERT ON public.profiles FROM anon;
REVOKE INSERT ON public.profiles FROM authenticated;
GRANT ALL ON public.profiles TO service_role;

-- Functional index speeds case-insensitive lookups while staying non-breaking if
-- historical rows need cleanup before adding a strict global unique index.
CREATE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username));

CREATE OR REPLACE FUNCTION public.is_reserved_username(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(normalize(btrim(coalesce(p_username, '')), NFKC)) = ANY (ARRAY[
    'admin', 'administrator', 'moderator', 'mod', 'staff', 'support',
    'system', 'official', 'cassie', 'houseofravana', 'ravana',
    'root', 'superuser', 'security', 'privacy', 'terms', 'about',
    'login', 'signup', 'settings', 'api', 'help', 'null', 'undefined'
  ]);
$$;

CREATE OR REPLACE FUNCTION public.enforce_profile_username_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_norm TEXT;
  v_caller_role TEXT := COALESCE(auth.role(), current_user::text);
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.username IS NOT DISTINCT FROM OLD.username THEN
    RETURN NEW;
  END IF;

  v_norm := normalize(btrim(coalesce(NEW.username, '')), NFKC);
  IF v_norm <> NEW.username THEN
    RAISE EXCEPTION 'Username must be trimmed NFKC ASCII without leading or trailing whitespace'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_norm !~ '^[a-zA-Z][a-zA-Z0-9_]{1,28}[a-zA-Z0-9]$' THEN
    RAISE EXCEPTION 'Username must be 3-30 ASCII characters starting with a letter and ending with a letter or digit'
      USING ERRCODE = 'check_violation';
  END IF;

  -- Allow internal service_role / superuser provisioning of system accounts while
  -- blocking reserved/impersonation handles from normal user signups & renames.
  IF v_caller_role NOT IN ('service_role', 'postgres') AND NOT COALESCE(NEW.is_admin, false) THEN
    IF public.is_reserved_username(v_norm) THEN
      RAISE EXCEPTION 'Username % is reserved', v_norm
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.profiles existing
    WHERE existing.user_id <> NEW.user_id
      AND lower(normalize(existing.username, NFKC)) = lower(v_norm)
  ) THEN
    RAISE EXCEPTION 'Username % is already taken', v_norm
      USING ERRCODE = 'unique_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_username_integrity ON public.profiles;
CREATE TRIGGER profiles_username_integrity
  BEFORE INSERT OR UPDATE OF username ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_username_integrity();

-- ── 2. SEARCH VIEWS & search_all(TEXT) PRIVACY / RLS REMEDIATION ───────────────
CREATE OR REPLACE VIEW public.search_posts
  WITH (security_invoker = true) AS
SELECT
  id,
  user_id,
  content,
  image_url,
  likes_count,
  comments_count,
  created_at,
  fts
FROM public.posts
WHERE is_draft = false
  AND is_archived = false
  AND is_removed = false;

ALTER VIEW public.search_posts SET (security_invoker = true);

REVOKE ALL ON public.search_posts FROM PUBLIC;
REVOKE ALL ON public.search_posts FROM anon;
GRANT SELECT ON public.search_posts TO authenticated;
GRANT SELECT ON public.search_posts TO service_role;

CREATE OR REPLACE VIEW public.search_profiles
  WITH (security_invoker = true) AS
SELECT
  user_id,
  username,
  display_name,
  avatar_url,
  bio,
  followers_count,
  to_tsvector(
    'english',
    coalesce(username, '') || ' ' || coalesce(display_name, '') || ' ' || coalesce(bio, '')
  ) AS fts
FROM public.profiles
WHERE NOT public.is_user_banned(user_id)
  AND (auth.uid() IS NULL OR NOT public.is_blocked_between(auth.uid(), user_id));

ALTER VIEW public.search_profiles SET (security_invoker = true);

REVOKE ALL ON public.search_profiles FROM PUBLIC;
REVOKE ALL ON public.search_profiles FROM anon;
GRANT SELECT ON public.search_profiles TO authenticated;
GRANT SELECT ON public.search_profiles TO service_role;

DROP FUNCTION IF EXISTS public.search_all(TEXT);

CREATE OR REPLACE FUNCTION public.search_all(query TEXT)
RETURNS TABLE (
  result_type TEXT,
  id          UUID,
  title       TEXT,
  subtitle    TEXT,
  avatar_url  TEXT,
  score       REAL
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT := COALESCE(auth.role(), '');
  v_q TEXT := btrim(coalesce(query, ''));
  tsq TSQUERY;
BEGIN
  IF v_uid IS NULL AND v_role <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required for search';
  END IF;

  IF v_uid IS NOT NULL AND public.is_user_banned(v_uid) THEN
    RAISE EXCEPTION 'Account suspended';
  END IF;

  IF v_q = '' THEN
    RETURN;
  END IF;

  tsq := plainto_tsquery('english', v_q);

  RETURN QUERY
  SELECT sub.result_type, sub.id, sub.title, sub.subtitle, sub.avatar_url, sub.score
  FROM (
    SELECT
      'post'::TEXT AS result_type,
      p.id,
      left(p.content, 100) AS title,
      pr.username AS subtitle,
      pr.avatar_url,
      ts_rank(p.fts, tsq)::REAL AS score,
      p.created_at
    FROM public.posts p
    JOIN public.profiles pr ON pr.user_id = p.user_id
    WHERE p.is_draft = false
      AND p.is_archived = false
      AND p.is_removed = false
      AND NOT public.is_user_banned(p.user_id)
      AND (v_uid IS NULL OR NOT public.is_blocked_between(v_uid, p.user_id))
      AND (
        v_uid IS NULL
        OR p.user_id = v_uid
        OR pr.is_private = false
        OR public.is_following(v_uid, p.user_id)
        OR public.is_moderator(v_uid)
      )
      AND (p.fts @@ tsq OR p.content ILIKE '%' || v_q || '%')

    UNION ALL

    SELECT
      'profile'::TEXT AS result_type,
      pr.user_id AS id,
      coalesce(pr.display_name, pr.username) AS title,
      pr.username AS subtitle,
      pr.avatar_url,
      CASE WHEN pr.username ILIKE v_q || '%' THEN 2.0::REAL ELSE 1.0::REAL END AS score,
      pr.created_at
    FROM public.profiles pr
    WHERE NOT public.is_user_banned(pr.user_id)
      AND (v_uid IS NULL OR NOT public.is_blocked_between(v_uid, pr.user_id))
      AND (
        v_uid IS NULL
        OR pr.user_id = v_uid
        OR pr.is_private = false
        OR public.is_following(v_uid, pr.user_id)
      )
      AND (
        pr.username ILIKE '%' || v_q || '%'
        OR coalesce(pr.display_name, '') ILIKE '%' || v_q || '%'
      )
  ) sub
  ORDER BY sub.score DESC, sub.created_at DESC
  LIMIT 25;
END;
$$;

REVOKE ALL ON FUNCTION public.search_all(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.search_all(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO service_role;

-- ── 3. GAME XP INTEGRITY (ALLOWLIST, CAPS, COOLDOWN, ROW LOCK, IDEMPOTENCY) ────
REVOKE INSERT, UPDATE, DELETE ON public.xp_transactions FROM PUBLIC;
REVOKE INSERT, UPDATE, DELETE ON public.xp_transactions FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.xp_transactions FROM authenticated;
GRANT SELECT ON public.xp_transactions TO authenticated;
GRANT ALL ON public.xp_transactions TO service_role;

DROP FUNCTION IF EXISTS public.award_game_xp(UUID, TEXT, INTEGER);
DROP FUNCTION IF EXISTS public.award_game_xp(UUID, TEXT, INTEGER, UUID);

CREATE OR REPLACE FUNCTION public.award_game_xp(
  p_user_id    UUID,
  p_game_name  TEXT,
  p_score      INTEGER,
  p_session_id UUID DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT := COALESCE(auth.role(), '');
  v_max_score INTEGER;
  v_xp_amount INTEGER;
  v_daily_total INTEGER;
  v_recent_exists BOOLEAN;
  v_ref_id UUID := COALESCE(p_session_id, gen_random_uuid());
BEGIN
  IF v_caller_role <> 'service_role' THEN
    IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
      RAISE EXCEPTION 'You can only award XP to yourself';
    END IF;
    IF public.is_user_banned(p_user_id) THEN
      RAISE EXCEPTION 'Account suspended';
    END IF;
  END IF;

  IF p_game_name = 'snake' THEN
    v_max_score := 150;
  ELSIF p_game_name = 'memory' THEN
    v_max_score := 100;
  ELSIF p_game_name = 'trivia' THEN
    v_max_score := 100;
  ELSE
    RAISE EXCEPTION 'Unsupported game identifier';
  END IF;

  IF p_score IS NULL OR p_score <= 0 THEN
    RETURN;
  END IF;

  -- Lock user's profile row to serialize concurrent XP awards and enforce limits atomically
  PERFORM 1 FROM public.profiles WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  -- Idempotency check if caller supplied a game session UUID
  IF p_session_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.xp_transactions
    WHERE user_id = p_user_id AND action_type = 'game' AND reference_id = p_session_id
  ) THEN
    RETURN;
  END IF;

  IF v_caller_role <> 'service_role' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.xp_transactions
      WHERE user_id = p_user_id
        AND action_type = 'game'
        AND created_at > now() - interval '10 seconds'
    ) INTO v_recent_exists;
    IF v_recent_exists THEN
      RAISE EXCEPTION 'Game XP cooldown active; please wait before submitting another score';
    END IF;

    SELECT COALESCE(SUM(xp_awarded), 0) INTO v_daily_total
    FROM public.xp_transactions
    WHERE user_id = p_user_id
      AND action_type = 'game'
      AND created_at >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';

    IF v_daily_total >= 500 THEN
      RETURN;
    END IF;

    v_xp_amount := LEAST(p_score, v_max_score, 500 - v_daily_total);
  ELSE
    v_xp_amount := LEAST(p_score, v_max_score);
  END IF;

  IF v_xp_amount > 0 THEN
    PERFORM public.award_xp(p_user_id, 'game', v_ref_id, v_xp_amount);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER, UUID) TO service_role;

-- ── 4. LOCK DOWN REMAINING SECURITY DEFINER HELPERS & PRIVATE EVENTS RPC ──────
CREATE OR REPLACE FUNCTION public.get_user_upcoming_events(p_user_id UUID)
RETURNS TABLE(
  event_id  UUID,
  title     TEXT,
  starts_at TIMESTAMPTZ,
  status    TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role'
     AND auth.uid() IS DISTINCT FROM p_user_id
     AND NOT public.is_moderator_user() THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT e.id, e.title, e.starts_at, ea.status
  FROM public.events e
  JOIN public.event_attendees ea ON e.id = ea.event_id
  WHERE ea.user_id = p_user_id
    AND e.starts_at > now()
  ORDER BY e.starts_at ASC
  LIMIT 10;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_upcoming_events(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_upcoming_events(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_user_upcoming_events(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_upcoming_events(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.get_cassie_conversation(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_cassie_conversation(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.ban_user(UUID, TEXT, BOOLEAN, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ban_user(UUID, TEXT, BOOLEAN, TIMESTAMPTZ) FROM anon;
GRANT EXECUTE ON FUNCTION public.ban_user(UUID, TEXT, BOOLEAN, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ban_user(UUID, TEXT, BOOLEAN, TIMESTAMPTZ) TO service_role;

REVOKE ALL ON FUNCTION public.unban_user(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.unban_user(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.unban_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unban_user(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.remove_post(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_post(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.remove_post(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_post(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.restore_post(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.restore_post(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.restore_post(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_post(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.create_report(TEXT, TEXT, UUID, UUID, UUID, TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_report(TEXT, TEXT, UUID, UUID, UUID, TEXT[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_report(TEXT, TEXT, UUID, UUID, UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_report(TEXT, TEXT, UUID, UUID, UUID, TEXT[]) TO service_role;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;

REVOKE ALL ON FUNCTION public.is_moderator_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_moderator_user() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_moderator_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_moderator_user() TO service_role;

REVOKE ALL ON FUNCTION public.is_moderator(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_moderator(UUID) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_user_banned(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_user_banned(UUID) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_blocked_between(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(UUID, UUID) TO anon, authenticated, service_role;
