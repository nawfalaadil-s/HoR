-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════════════════
-- 27 · REMEDIATION RLS, PRIVACY & MESSAGING SECURITY (idempotent)
-- ═══════════════════════════════════════════════════════════════════════════════
-- Reconciles regressions and gaps from migrations 01-26:
--   1. Restores admin_role_log audit insertion inside update_user_role() (lost in 26).
--   2. Adds privacy & Cassie consent columns on public.profiles + user_blocks table.
--   3. Protects moderation/admin columns on public.profiles via column-level SELECT
--      revocation + scoped get_my_profile() and admin_list_profiles() RPCs.
--   4. Fixes conversation bootstrap deadlock after 26 dropped self-join policy via
--      atomic create_direct_conversation() RPC.
--   5. Enforces server-side is_banned checks across social RLS write policies.
--   6. Enforces is_private and user_blocks visibility on posts and friend requests.
--   7. Adds Cassie chat deletion policy for authenticated users and missing indexes.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. PROFILE PRIVACY & CASSIE CONSENT COLUMNS ─────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='is_private') THEN
    ALTER TABLE public.profiles ADD COLUMN is_private BOOLEAN NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='allow_messages_from') THEN
    ALTER TABLE public.profiles ADD COLUMN allow_messages_from TEXT NOT NULL DEFAULT 'everyone'
      CHECK (allow_messages_from IN ('everyone', 'followers', 'friends', 'none'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='cassie_memory_consent') THEN
    ALTER TABLE public.profiles ADD COLUMN cassie_memory_consent BOOLEAN NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='cassie_retention_days') THEN
    ALTER TABLE public.profiles ADD COLUMN cassie_retention_days INTEGER NOT NULL DEFAULT 30
      CHECK (cassie_retention_days BETWEEN 1 AND 365);
  END IF;
END $$;

-- ── 2. LEAST-PRIVILEGE COLUMN GRANTS ON PROFILES (SELECT + UPDATE) ──────────────
REVOKE UPDATE ON public.profiles FROM PUBLIC;
REVOKE UPDATE ON public.profiles FROM anon;
REVOKE UPDATE ON public.profiles FROM authenticated;

GRANT UPDATE (
  username, display_name, avatar_url, bio, website, language, theme,
  is_private, allow_messages_from, cassie_memory_consent, cassie_retention_days
) ON public.profiles TO authenticated;

REVOKE SELECT ON public.profiles FROM PUBLIC;
REVOKE SELECT ON public.profiles FROM anon;
REVOKE SELECT ON public.profiles FROM authenticated;

GRANT SELECT (
  user_id, username, display_name, avatar_url, bio, is_verified, is_private,
  followers_count, following_count, posts_count, xp, level, created_at
) ON public.profiles TO anon;

GRANT SELECT (
  user_id, username, display_name, avatar_url, bio, website, language, theme,
  is_verified, is_private, allow_messages_from, cassie_memory_consent,
  cassie_retention_days, followers_count, following_count, posts_count,
  xp, level, login_streak, last_login_date, created_at, updated_at
) ON public.profiles TO authenticated;

GRANT ALL ON public.profiles TO service_role;

-- Own full profile (including own is_admin, is_moderator, is_banned, ban_reason)
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS SETOF public.profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM public.profiles
  WHERE user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_profile() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO service_role;

-- Moderator/admin paginated profile listing (never accessible to regular users)
CREATE OR REPLACE FUNCTION public.admin_list_profiles(
  p_search TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS SETOF public.profiles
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
  SELECT *
  FROM public.profiles p
  WHERE (
    p_search IS NULL
    OR btrim(p_search) = ''
    OR p.username ILIKE ('%' || replace(replace(btrim(p_search), '%', '\%'), '_', '\_') || '%')
    OR COALESCE(p.display_name, '') ILIKE ('%' || replace(replace(btrim(p_search), '%', '\%'), '_', '\_') || '%')
  )
  ORDER BY p.created_at DESC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_profiles(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_profiles(TEXT, INTEGER, INTEGER) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles(TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles(TEXT, INTEGER, INTEGER) TO service_role;

-- ── 3. RESTORE update_user_role() AUDIT TRAIL LOST IN MIGRATION 26 ──────────────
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
    'is_admin',     COALESCE(p_is_admin, (v_old_state ->> 'is_admin')::boolean),
    'is_moderator', COALESCE(p_is_moderator, (v_old_state ->> 'is_moderator')::boolean)
  );

  IF p_is_admin IS NOT NULL AND p_is_admin IS DISTINCT FROM (v_old_state ->> 'is_admin')::boolean THEN
    INSERT INTO public.admin_role_log
      (target_user_id, changed_by, action, previous_state, new_state, reason)
    VALUES (
      p_user_id, v_caller_id,
      CASE WHEN p_is_admin THEN 'grant_admin' ELSE 'revoke_admin' END,
      v_old_state, v_new_state, p_reason
    );
  END IF;

  IF p_is_moderator IS NOT NULL AND p_is_moderator IS DISTINCT FROM (v_old_state ->> 'is_moderator')::boolean THEN
    INSERT INTO public.admin_role_log
      (target_user_id, changed_by, action, previous_state, new_state, reason)
    VALUES (
      p_user_id, v_caller_id,
      CASE WHEN p_is_moderator THEN 'grant_moderator' ELSE 'revoke_moderator' END,
      v_old_state, v_new_state, p_reason
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO service_role;

-- Replace direct profiles.is_admin subquery with SECURITY DEFINER helper so column-level SELECT revocation works
DROP POLICY IF EXISTS "Admins can view role change logs" ON public.admin_role_log;
CREATE POLICY "Admins can view role change logs"
  ON public.admin_role_log FOR SELECT
  TO authenticated
  USING (public.is_admin());

GRANT SELECT ON public.admin_role_log TO authenticated;
GRANT ALL ON public.admin_role_log TO service_role;

-- ── 4. USER BLOCKS TABLE & HELPERS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT no_self_block CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks(blocked_id);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own blocks" ON public.user_blocks;
CREATE POLICY "Users can view own blocks"
  ON public.user_blocks FOR SELECT
  TO authenticated
  USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users can block others" ON public.user_blocks;
CREATE POLICY "Users can block others"
  ON public.user_blocks FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = blocker_id
    AND NOT public.is_user_banned(auth.uid())
  );

DROP POLICY IF EXISTS "Users can unblock others" ON public.user_blocks;
CREATE POLICY "Users can unblock others"
  ON public.user_blocks FOR DELETE
  TO authenticated
  USING (auth.uid() = blocker_id);

GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;

CREATE OR REPLACE FUNCTION public.is_blocked_between(p_user_a UUID, p_user_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks ub
    WHERE (ub.blocker_id = p_user_a AND ub.blocked_id = p_user_b)
       OR (ub.blocker_id = p_user_b AND ub.blocked_id = p_user_a)
  );
$$;

REVOKE ALL ON FUNCTION public.is_blocked_between(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(UUID, UUID) TO service_role;

-- ── 5. ATOMIC DIRECT CONVERSATION BOOTSTRAP RPC ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.create_direct_conversation(p_other_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_conv_id UUID;
  v_allow TEXT;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_other_user_id IS NULL OR p_other_user_id = v_me THEN
    RAISE EXCEPTION 'Cannot start a conversation with yourself';
  END IF;

  IF public.is_user_banned(v_me) THEN
    RAISE EXCEPTION 'Your account has been suspended';
  END IF;

  IF public.is_blocked_between(v_me, p_other_user_id) THEN
    RAISE EXCEPTION 'Cannot message this user';
  END IF;

  SELECT allow_messages_from INTO v_allow
  FROM public.profiles
  WHERE user_id = p_other_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  IF v_allow = 'none' THEN
    RAISE EXCEPTION 'This user does not accept direct messages';
  ELSIF v_allow = 'followers' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.follows WHERE follower_id = v_me AND following_id = p_other_user_id
    ) AND NOT EXISTS (
      SELECT 1 FROM public.follows WHERE follower_id = p_other_user_id AND following_id = v_me
    ) THEN
      RAISE EXCEPTION 'Only followers can message this user';
    END IF;
  ELSIF v_allow = 'friends' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.friend_requests
      WHERE status = 'accepted'
        AND ((sender_id = v_me AND receiver_id = p_other_user_id)
          OR (sender_id = p_other_user_id AND receiver_id = v_me))
    ) THEN
      RAISE EXCEPTION 'Only friends can message this user';
    END IF;
  END IF;

  -- Reuse existing 2-party conversation if present
  SELECT cp1.conversation_id INTO v_conv_id
  FROM public.conversation_participants cp1
  JOIN public.conversation_participants cp2
    ON cp1.conversation_id = cp2.conversation_id
  WHERE cp1.user_id = v_me
    AND cp2.user_id = p_other_user_id
    AND (
      SELECT COUNT(*) FROM public.conversation_participants cp_all
      WHERE cp_all.conversation_id = cp1.conversation_id
    ) = 2
  LIMIT 1;

  IF v_conv_id IS NOT NULL THEN
    RETURN v_conv_id;
  END IF;

  INSERT INTO public.conversations DEFAULT VALUES RETURNING id INTO v_conv_id;

  INSERT INTO public.conversation_participants (conversation_id, user_id)
  VALUES (v_conv_id, v_me), (v_conv_id, p_other_user_id)
  ON CONFLICT (conversation_id, user_id) DO NOTHING;

  RETURN v_conv_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_direct_conversation(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_direct_conversation(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_direct_conversation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_direct_conversation(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.is_following(p_follower_id UUID, p_following_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_follower_id IS NULL OR p_following_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.follows f
      WHERE f.follower_id = p_follower_id AND f.following_id = p_following_id
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_following(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_following(UUID, UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.is_following(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_following(UUID, UUID) TO service_role;

-- ── 6. SERVER-SIDE BAN & PRIVACY ENFORCEMENT IN RLS POLICIES ────────────────────

-- Posts: private account visibility + block check + ban check on writes
DROP POLICY IF EXISTS "Users can view published posts" ON public.posts;
DROP POLICY IF EXISTS "Published posts viewable" ON public.posts;
DROP POLICY IF EXISTS "Published posts viewable by everyone" ON public.posts;
CREATE POLICY "Published posts viewable"
  ON public.posts FOR SELECT
  USING (
    is_draft = false
    AND is_archived = false
    AND (
      auth.uid() = user_id
      OR public.is_moderator(auth.uid())
      OR (
        is_removed = false
        AND (auth.uid() IS NULL OR NOT public.is_blocked_between(auth.uid(), user_id))
        AND (
          EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.user_id = posts.user_id AND p.is_private = false
          )
          OR public.is_following(auth.uid(), posts.user_id)
        )
      )
    )
  );

DROP POLICY IF EXISTS "Users can insert their own posts" ON public.posts;
CREATE POLICY "Users can insert their own posts"
  ON public.posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

DROP POLICY IF EXISTS "Users can update their own posts" ON public.posts;
CREATE POLICY "Users can update their own posts"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own posts" ON public.posts;
CREATE POLICY "Users can delete their own posts"
  ON public.posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

-- Comments: ban check on writes
DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
DROP POLICY IF EXISTS "Users can insert their own comments" ON public.comments;
CREATE POLICY "Users can create comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

DROP POLICY IF EXISTS "Users can update own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON public.comments;
CREATE POLICY "Users can update own comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

-- Likes & Bookmarks: ban check on writes
DROP POLICY IF EXISTS "Users can insert their own likes" ON public.likes;
DROP POLICY IF EXISTS "Users can like posts" ON public.likes;
CREATE POLICY "Users can like posts"
  ON public.likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

DROP POLICY IF EXISTS "Users can bookmark posts" ON public.bookmarks;
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can bookmark posts"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_banned(auth.uid()));

-- Follows & Friend Requests: block + ban checks
DROP POLICY IF EXISTS "Users can follow others" ON public.follows;
CREATE POLICY "Users can follow others"
  ON public.follows FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = follower_id
    AND NOT public.is_user_banned(auth.uid())
    AND NOT public.is_blocked_between(auth.uid(), following_id)
  );

DROP POLICY IF EXISTS "Users can send friend requests" ON public.friend_requests;
CREATE POLICY "Users can send friend requests"
  ON public.friend_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND sender_id <> receiver_id
    AND NOT public.is_user_banned(auth.uid())
    AND NOT public.is_blocked_between(auth.uid(), receiver_id)
  );

-- Messaging: ban check on conversation/participant/message writes
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND NOT public.is_user_banned(auth.uid()));

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_user_banned(auth.uid())
    AND public.is_conversation_participant(conversation_id)
  );

-- Cassie chats: allow users to delete their own chat history (GDPR/DPDP erasure)
DROP POLICY IF EXISTS "Users can delete own cassie chats" ON public.cassie_chats;
CREATE POLICY "Users can delete own cassie chats"
  ON public.cassie_chats FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT DELETE ON public.cassie_chats TO authenticated;

-- ── 7. PERFORMANCE INDEXES ──────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_status ON public.friend_requests(sender_id, status);
CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver_status ON public.friend_requests(receiver_id, status);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_created ON public.bookmarks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cassie_chats_user_session ON public.cassie_chats(user_id, session_id, created_at);
