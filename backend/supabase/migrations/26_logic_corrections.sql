-- Developer: Nawfal Aadil S (Co-Founder)
DROP POLICY IF EXISTS "Users can join conversations" ON public.conversation_participants;

CREATE OR REPLACE FUNCTION public.reject_immutable_column_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_column TEXT;
BEGIN
  FOREACH v_column IN ARRAY TG_ARGV LOOP
    IF to_jsonb(NEW) -> v_column IS DISTINCT FROM to_jsonb(OLD) -> v_column THEN
      RAISE EXCEPTION 'column % is immutable on %.%', v_column, TG_TABLE_SCHEMA, TG_TABLE_NAME
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS conversation_participants_immutable_conversation ON public.conversation_participants;
CREATE TRIGGER conversation_participants_immutable_conversation
  BEFORE UPDATE ON public.conversation_participants
  FOR EACH ROW EXECUTE FUNCTION public.reject_immutable_column_change('conversation_id');

DROP TRIGGER IF EXISTS messages_immutable_fields ON public.messages;
CREATE TRIGGER messages_immutable_fields
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.reject_immutable_column_change('conversation_id', 'sender_id');

DROP POLICY IF EXISTS "Comments are viewable by everyone" ON public.comments;
DROP POLICY IF EXISTS "Users can view non-removed comments" ON public.comments;
CREATE POLICY "Users can view non-removed comments"
  ON public.comments FOR SELECT
  USING (
    is_removed = false
    OR auth.uid() = user_id
    OR public.is_moderator(auth.uid())
  );

ALTER TABLE public.groups ALTER COLUMN members_count SET DEFAULT 0;

CREATE OR REPLACE FUNCTION public.add_group_owner_to_group_members()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS groups_add_owner_to_group_members ON public.groups;
CREATE TRIGGER groups_add_owner_to_group_members
  AFTER INSERT ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner_to_group_members();

INSERT INTO public.group_members AS gm (group_id, user_id, role)
SELECT g.id, g.owner_id, 'owner'
FROM public.groups g
ON CONFLICT (group_id, user_id) DO UPDATE
SET role = 'owner'
WHERE gm.role <> 'owner';

UPDATE public.groups g
SET members_count = (
  SELECT COUNT(*)::INTEGER
  FROM public.group_members gm
  WHERE gm.group_id = g.id
);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.update_user_role(
  p_user_id UUID,
  p_is_admin BOOLEAN DEFAULT NULL,
  p_is_moderator BOOLEAN DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_is_caller_admin BOOLEAN := false;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to update user roles';
  END IF;

  SELECT is_admin INTO v_is_caller_admin
  FROM public.profiles
  WHERE user_id = v_caller_id;

  IF NOT COALESCE(v_is_caller_admin, false) THEN
    RAISE EXCEPTION 'Only admins can update user roles';
  END IF;

  IF v_caller_id = p_user_id AND p_is_admin = false THEN
    RAISE EXCEPTION 'Admins cannot revoke their own admin status';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  UPDATE public.profiles
  SET is_admin     = COALESCE(p_is_admin, is_admin),
      is_moderator = COALESCE(p_is_moderator, is_moderator)
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO service_role;

CREATE OR REPLACE VIEW public.pending_reports_view
WITH (security_invoker = true) AS
SELECT
  r.*,
  reporter.username as reporter_name,
  CASE
    WHEN r.reported_post_id IS NOT NULL THEN 'Post'
    WHEN r.reported_user_id IS NOT NULL THEN 'User'
    WHEN r.reported_comment_id IS NOT NULL THEN 'Comment'
  END as target_type
FROM public.reports r
LEFT JOIN public.profiles reporter ON r.reporter_id = reporter.user_id
WHERE r.status IN ('pending', 'reviewing')
ORDER BY r.priority DESC, r.created_at ASC;

ALTER VIEW public.pending_reports_view SET (security_invoker = true);

CREATE OR REPLACE VIEW public.active_bans_view
WITH (security_invoker = true) AS
SELECT
  p.user_id,
  p.username,
  ub.reason as ban_reason,
  ub.is_permanent,
  ub.expires_at,
  ub.created_at as banned_at
FROM public.profiles p
JOIN public.user_bans ub ON p.user_id = ub.user_id
WHERE p.is_banned = true AND ub.lifted_at IS NULL
ORDER BY ub.created_at DESC;

ALTER VIEW public.active_bans_view SET (security_invoker = true);

CREATE OR REPLACE VIEW public.groups_with_members
WITH (security_invoker = true) AS
SELECT
  g.*,
  COUNT(DISTINCT gm.user_id) as total_members,
  p.username as owner_name,
  p.avatar_url as owner_avatar
FROM public.groups g
LEFT JOIN public.group_members gm ON g.id = gm.group_id
LEFT JOIN public.profiles p ON g.owner_id = p.user_id
GROUP BY g.id, p.username, p.avatar_url;

ALTER VIEW public.groups_with_members SET (security_invoker = true);

CREATE OR REPLACE VIEW public.events_with_details
WITH (security_invoker = true) AS
SELECT
  e.*,
  COUNT(DISTINCT ea.user_id) as total_attendees,
  COUNT(DISTINCT CASE WHEN ea.status = 'going' THEN ea.user_id END) as going_count,
  COUNT(DISTINCT CASE WHEN ea.status = 'maybe' THEN ea.user_id END) as maybe_count,
  p.username as host_name,
  p.avatar_url as host_avatar,
  g.name as group_name
FROM public.events e
LEFT JOIN public.event_attendees ea ON e.id = ea.event_id
LEFT JOIN public.profiles p ON e.host_id = p.user_id
LEFT JOIN public.groups g ON e.group_id = g.id
GROUP BY e.id, p.username, p.avatar_url, g.name;

ALTER VIEW public.events_with_details SET (security_invoker = true);

GRANT SELECT ON public.pending_reports_view TO authenticated;
GRANT SELECT ON public.active_bans_view TO authenticated;
GRANT SELECT ON public.groups_with_members TO authenticated;
GRANT SELECT ON public.events_with_details TO authenticated;

GRANT UPDATE (status, priority, reviewed_by, reviewed_at, action_taken, escalation_reason)
  ON public.reports TO authenticated;

DROP POLICY IF EXISTS "Group members viewable" ON public.group_members;
CREATE POLICY "Group members viewable"
  ON public.group_members FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_id
        AND (
          g.is_private = false
          OR g.owner_id = auth.uid()
          OR public.is_group_member(g.id, auth.uid())
        )
    )
  );

REVOKE ALL ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.award_achievement(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_achievement(UUID, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.award_achievement(UUID, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.award_achievement(UUID, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.award_game_xp(
  p_user_id UUID,
  p_game_name TEXT,
  p_score INTEGER
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_xp_amount INTEGER;
  v_ref_id UUID := gen_random_uuid();
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' AND auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'You can only award XP to yourself';
  END IF;

  IF p_game_name = 'snake' THEN
    v_xp_amount := p_score;
  ELSIF p_game_name = 'memory' THEN
    v_xp_amount := p_score;
  ELSIF p_game_name = 'trivia' THEN
    v_xp_amount := p_score;
  ELSE
    v_xp_amount := p_score;
  END IF;

  v_xp_amount := LEAST(v_xp_amount, 500);

  IF v_xp_amount > 0 THEN
    PERFORM public.award_xp(p_user_id, 'game', v_ref_id, v_xp_amount);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) FROM anon;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO service_role;
