-- Developer: Nawfal Aadil S (Co-Founder)
-- 24 - PRIVILEGE ESCALATION HARDENING (targeted, idempotent)
-- ------------------------------------------------------------------------------
-- Scope: the four confirmed production vulnerabilities only. Every item below was
-- reproduced against the live database with a freshly created user account.
--
--   1. public.profiles            - any authenticated user could set is_admin,
--                                    is_moderator, is_verified, xp, level,
--                                    followers_count, posts_count, login_streak
--                                    on their OWN row via a direct REST PATCH.
--   2. public.update_user_role()  - an ANONYMOUS caller passed the admin guard
--                                    (NULL is not TRUE) and reached the UPDATE.
--   3. public.admin_role_log_view - a plain authenticated non-admin could read
--                                    the whole admin audit trail.
--   4. public.update_login_streak()- any caller could advance ANY user's streak.
--
-- Root cause of (1): migration 21 granted table-level UPDATE on public.profiles
-- to authenticated. Migration 22 then added a column-level grant, but a
-- column-level grant does NOT narrow an existing table-level grant. Until the
-- table-level UPDATE is revoked, every column stayed writable.
--
-- Deliberately NOT touched: posts, likes, XP award functions, messaging,
-- notifications, moderation, or any policy that is already working.
-- Counter columns stay correct because update_posts_count(), update_follow_counts(),
-- award_xp(), award_game_xp() and update_login_streak() are all SECURITY DEFINER,
-- so they are unaffected by caller-level column grants.
--
-- Safe to run repeatedly. No USING(true) / WITH CHECK(true). Anonymous stays
-- denied and self-service still works.
-- ------------------------------------------------------------------------------

-- ==============================================================================
-- 1. PROFILES - restore migration 22's intended least-privilege UPDATE
-- ==============================================================================
-- Remove the table-level UPDATE, then re-grant exactly the seven columns that
-- migration 22 intended to be self-editable.
REVOKE UPDATE ON public.profiles FROM PUBLIC;
REVOKE UPDATE ON public.profiles FROM anon;
REVOKE UPDATE ON public.profiles FROM authenticated;

GRANT UPDATE (username, display_name, avatar_url, bio, website, language, theme)
  ON public.profiles TO authenticated;

-- Privileged roles keep full control for moderation and server-side jobs.
GRANT ALL ON public.profiles TO service_role;

-- Defence in depth: the own-row UPDATE policy from migration 01 must not permit
-- privileged columns even if the grant is ever widened again.
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ==============================================================================
-- 2. update_user_role() - close the NULL admin-guard bypass
-- ==============================================================================
-- The old guard was:  IF NOT v_is_caller_admin THEN RAISE
-- For an anonymous caller auth.uid() IS NULL, the lookup finds no row,
-- v_is_caller_admin stays NULL, and `NOT NULL` evaluates to NULL, so the IF
-- never fired and the function proceeded to UPDATE the target profile.
CREATE OR REPLACE FUNCTION public.update_user_role(
  p_user_id UUID,
  p_is_admin BOOLEAN DEFAULT NULL,
  p_is_moderator BOOLEAN DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_is_caller_admin BOOLEAN := false;
  v_old_state JSONB;
  v_new_state JSONB;
BEGIN
  -- Reject anonymous callers explicitly before any lookup.
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to update user roles';
  END IF;

  SELECT is_admin INTO v_is_caller_admin
  FROM public.profiles
  WHERE user_id = v_caller_id;

  -- COALESCE closes the gap that let a NULL/absent flag slip through.
  IF NOT COALESCE(v_is_caller_admin, false) THEN
    RAISE EXCEPTION 'Only admins can update user roles';
  END IF;

  -- Prevent self-demotion (admin cannot remove their own admin status)
  IF v_caller_id = p_user_id AND p_is_admin = false THEN
    RAISE EXCEPTION 'Admins cannot revoke their own admin status';
  END IF;

  SELECT jsonb_build_object('is_admin', is_admin, 'is_moderator', is_moderator)
  INTO v_old_state
  FROM public.profiles
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  UPDATE public.profiles
  SET is_admin     = COALESCE(p_is_admin, is_admin),
      is_moderator = COALESCE(p_is_moderator, is_moderator)
  WHERE user_id = p_user_id;

  v_new_state := jsonb_build_object(
    'is_admin',     COALESCE(p_is_admin, v_old_state -> 'is_admin'),
    'is_moderator', COALESCE(p_is_moderator, v_old_state -> 'is_moderator')
  );

  INSERT INTO public.admin_role_log
    (target_user_id, changed_by, action, previous_state, new_state, reason)
  VALUES
    (p_user_id, v_caller_id, 'role_update', v_old_state, v_new_state, p_reason);
END;
$$;

-- Never reachable without a session, and never by an anonymous caller.
REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO service_role;

-- ==============================================================================
-- 3. admin_role_log_view - stop bypassing the base table's RLS
-- ==============================================================================
-- A plain view runs with its owner's privileges, so the RLS enabled on
-- public.admin_role_log was ignored and every authenticated user could read the
-- admin audit trail. security_invoker makes the caller's own RLS apply.
CREATE OR REPLACE VIEW public.admin_role_log_view
  WITH (security_invoker = true) AS
SELECT
  arl.id,
  arl.target_user_id,
  target.username  AS target_username,
  arl.changed_by,
  changer.username AS changer_username,
  arl.action,
  arl.previous_state,
  arl.new_state,
  arl.reason,
  arl.created_at
FROM public.admin_role_log arl
LEFT JOIN public.profiles target  ON target.user_id = arl.target_user_id
LEFT JOIN public.profiles changer ON changer.user_id = arl.changed_by
ORDER BY arl.created_at DESC;

REVOKE ALL ON public.admin_role_log_view FROM PUBLIC;
REVOKE ALL ON public.admin_role_log_view FROM anon;
-- authenticated is kept: public.admin_role_log has RLS enabled with no policy
-- for regular users, so with security_invoker only admins can read rows.
GRANT SELECT ON public.admin_role_log_view TO authenticated;
GRANT SELECT ON public.admin_role_log_view TO service_role;

-- ==============================================================================
-- 4. update_login_streak() - only ever your own streak
-- ==============================================================================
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
  -- service_role drives this from the server; every other caller must match the
  -- session user. auth.uid() IS DISTINCT FROM ... also rejects anonymous
  -- callers, whose auth.uid() is NULL.
  IF auth.role() <> 'service_role' AND auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'You can only update your own login streak';
  END IF;

  SELECT last_login_date, login_streak INTO v_last, v_streak
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF v_last IS NULL THEN
    v_streak := 1;
  ELSIF v_last = v_today THEN
    NULL; -- already logged in today
  ELSIF v_last = v_yesterday THEN
    v_streak := v_streak + 1;
  ELSE
    v_streak := 1;
  END IF;

  UPDATE public.profiles
  SET login_streak    = v_streak,
      last_login_date = v_today
  WHERE user_id = p_user_id;

  RETURN v_streak;
END;
$$;

REVOKE ALL ON FUNCTION public.update_login_streak(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_login_streak(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO service_role;

-- ==============================================================================
-- 5. VERIFICATION QUERIES (run after applying, expect the commented results)
-- ==============================================================================
-- SELECT column_name FROM information_schema.role_column_grants
--  WHERE table_name = 'profiles' AND grantee = 'authenticated'
--    AND privilege_type = 'UPDATE' ORDER BY column_name;
--   -> exactly: avatar_url, bio, display_name, language, theme, username, website
--
-- SELECT has_function_privilege('anon', 'public.update_user_role(uuid,boolean,boolean,text)', 'EXECUTE');
--   -> false
-- SELECT has_function_privilege('anon', 'public.update_login_streak(uuid)', 'EXECUTE');
--   -> false
--
-- As a normal authenticated non-admin:
--   UPDATE public.profiles SET is_admin = true WHERE user_id = auth.uid();
--   -> ERROR: permission denied for table profiles
--   SELECT * FROM public.admin_role_log_view;
--   -> 0 rows
--   SELECT public.update_user_role(<any uuid>, true, null, 'test');
--   -> ERROR: Only admins can update user roles
--
-- Self-service must still work:
--   UPDATE public.profiles SET bio = 'hello' WHERE user_id = auth.uid();
--   -> UPDATE 1
--   SELECT public.update_login_streak(auth.uid());
--   -> integer
-- ==============================================================================
