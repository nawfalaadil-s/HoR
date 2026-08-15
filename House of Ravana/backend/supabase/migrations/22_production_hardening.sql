-- ═══════════════════════════════════════════════════════════════════════════════
-- 22 · PRODUCTION HARDENING — House of Ravana (v2)
-- Project: rlrmllvnxioeiupclcdj
--
-- Live-confirmed issues fixed:
--   1. Missing tables (notifications, reports, user_bans, moderation_log, report_notes)
--   2. Missing moderation columns on profiles/posts/comments (14/15 never applied)
--   3. Live 42P17 infinite recursion in conversations/group_members/events
--   4. Client-side XP injection (award_* for arbitrary users)
--   5. Missing storage buckets + update policies
--   6. create_friend_request_notification() was only defined in 21+ (fresh-chain bug)
--   7. Realtime publication gaps
--   8. Missing grants / unsafe SECURITY DEFINER functions
--
-- Correct ordering: COLUMNS → HELPERS → TABLES → POLICIES → RPCs
-- Idempotent: safe to re-run. Does NOT drop or delete data.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────────
-- 0. ADD MISSING MODERATION COLUMNS (must run BEFORE function creation)
-- ────────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  -- profiles
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='is_banned') THEN
    ALTER TABLE public.profiles ADD COLUMN is_banned BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='ban_reason') THEN
    ALTER TABLE public.profiles ADD COLUMN ban_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='is_moderator') THEN
    ALTER TABLE public.profiles ADD COLUMN is_moderator BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='warning_count') THEN
    ALTER TABLE public.profiles ADD COLUMN warning_count INT DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='last_warning_at') THEN
    ALTER TABLE public.profiles ADD COLUMN last_warning_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='report_count') THEN
    ALTER TABLE public.profiles ADD COLUMN report_count INT DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='total_reports_received') THEN
    ALTER TABLE public.profiles ADD COLUMN total_reports_received INT DEFAULT 0;
  END IF;

  -- posts
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='posts' AND column_name='is_removed') THEN
    ALTER TABLE public.posts ADD COLUMN is_removed BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='posts' AND column_name='removed_reason') THEN
    ALTER TABLE public.posts ADD COLUMN removed_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='posts' AND column_name='removed_by') THEN
    ALTER TABLE public.posts ADD COLUMN removed_by UUID REFERENCES public.profiles(user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='posts' AND column_name='removed_at') THEN
    ALTER TABLE public.posts ADD COLUMN removed_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='posts' AND column_name='report_count') THEN
    ALTER TABLE public.posts ADD COLUMN report_count INT DEFAULT 0;
  END IF;

  -- comments
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='comments' AND column_name='is_removed') THEN
    ALTER TABLE public.comments ADD COLUMN is_removed BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='comments' AND column_name='removed_reason') THEN
    ALTER TABLE public.comments ADD COLUMN removed_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='comments' AND column_name='removed_by') THEN
    ALTER TABLE public.comments ADD COLUMN removed_by UUID REFERENCES public.profiles(user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='comments' AND column_name='removed_at') THEN
    ALTER TABLE public.comments ADD COLUMN removed_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='comments' AND column_name='report_count') THEN
    ALTER TABLE public.comments ADD COLUMN report_count INT DEFAULT 0;
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────────
-- 1. SAFE SECURITY-DEFINER HELPERS (SECURITY DEFINER + SET search_path = public)
-- ────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND is_admin = true
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_moderator_user()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
  );
END;
$$;

-- Is user banned?  (used by ban triggers)
CREATE OR REPLACE FUNCTION public.is_user_banned(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_is_banned BOOLEAN;
BEGIN
  SELECT is_banned INTO v_is_banned
  FROM public.profiles
  WHERE user_id = p_user_id;
  RETURN COALESCE(v_is_banned, false);
END;
$$;

-- Is user moderator/admin?  (used by moderation RPCs)
CREATE OR REPLACE FUNCTION public.is_moderator(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_is_mod BOOLEAN;
BEGIN
  SELECT (is_admin OR is_moderator) INTO v_is_mod
  FROM public.profiles
  WHERE user_id = p_user_id;
  RETURN COALESCE(v_is_mod, false);
END;
$$;

-- Conversation / message participant helper
CREATE OR REPLACE FUNCTION public.is_conversation_participant(p_conversation_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = p_conversation_id AND user_id = auth.uid()
  );
END;
$$;

-- Group membership helper
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id UUID, p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = p_user_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_group_admin(p_group_id UUID, p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id
      AND user_id = p_user_id
      AND role IN ('owner','admin')
  );
END;
$$;

-- Event accessibility helper
CREATE OR REPLACE FUNCTION public.is_event_accessible(p_event_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_is_private BOOLEAN;
  v_host_id    UUID;
  v_group_id   UUID;
BEGIN
  SELECT e.is_private, e.host_id, e.group_id
    INTO v_is_private, v_host_id, v_group_id
  FROM public.events e
  WHERE e.id = p_event_id;

  IF v_is_private IS NULL THEN RETURN false; END IF;

  IF v_host_id = auth.uid() THEN RETURN true; END IF;

  IF NOT v_is_private THEN RETURN true; END IF;

  IF v_group_id IS NOT NULL AND public.is_group_member(v_group_id, auth.uid()) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- RSVP capacity helper
CREATE OR REPLACE FUNCTION public.can_rsvp(p_event_id UUID, p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_max      INTEGER;
  v_count    INTEGER;
  v_private  BOOLEAN;
  v_group_id UUID;
  v_found    BOOLEAN;
BEGIN
  SELECT e.max_attendees, e.attendees_count, e.is_private, e.group_id
    INTO v_max, v_count, v_private, v_group_id
  FROM public.events e
  WHERE e.id = p_event_id;
  v_found := FOUND;

  IF NOT v_found THEN RETURN false; END IF;

  IF v_max IS NOT NULL AND v_count >= v_max THEN RETURN false; END IF;

  IF v_private AND v_group_id IS NOT NULL AND NOT public.is_group_member(v_group_id, p_user_id) THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;
GRANT EXECUTE ON FUNCTION public.is_moderator_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_moderator_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.is_user_banned(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_user_banned(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_moderator(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_moderator(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_group_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_member(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_group_admin(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_event_accessible(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_event_accessible(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.can_rsvp(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_rsvp(UUID, UUID) TO service_role;

-- ────────────────────────────────────────────────────────────────────────────────
-- 2. CREATE MISSING TABLES (idempotent)
-- ────────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.notifications (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  actor_id           UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  type               TEXT NOT NULL CHECK (type IN ('like','comment','friend_request','follow','mention')),
  post_id            UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id         UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  friend_request_id  UUID REFERENCES public.friend_requests(id) ON DELETE CASCADE,
  read               BOOLEAN DEFAULT false,
  created_at         TIMESTAMPTZ DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread  ON public.notifications(user_id, read) WHERE read = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can mark own notifications as read" ON public.notifications;
CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
-- Only internal SECURITY DEFINER functions may insert; direct client blocked
CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (false);

-- Reports
CREATE TABLE IF NOT EXISTS public.reports (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id         UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  reported_post_id    UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  reported_user_id    UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  reported_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  reason              TEXT NOT NULL CHECK (reason IN (
    'spam','harassment','hate_speech','misinformation',
    'adult_content','violence','impersonation','self_harm',
    'copyright','private_info','threats','other'
  )),
  description         TEXT,
  evidence_urls       TEXT[] DEFAULT '{}',
  status              TEXT NOT NULL CHECK (status IN (
    'pending','reviewing','actioned','dismissed','escalated'
  )) DEFAULT 'pending',
  priority            INT DEFAULT 1,
  reviewed_by         UUID REFERENCES public.profiles(user_id),
  reviewed_at         TIMESTAMPTZ,
  action_taken        TEXT,
  escalation_reason   TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT one_target CHECK (
    ((reported_post_id IS NOT NULL)::int
   + (reported_user_id IS NOT NULL)::int
   + (reported_comment_id IS NOT NULL)::int) = 1
  ),
  CONSTRAINT no_self_report CHECK (reporter_id != reported_user_id)
);

CREATE INDEX IF NOT EXISTS idx_reports_status_priority ON public.reports(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter      ON public.reports(reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_post          ON public.reports(reported_post_id);
CREATE INDEX IF NOT EXISTS idx_reports_user          ON public.reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_reports_comment       ON public.reports(reported_comment_id);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Users can view their own reports" ON public.reports;
CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Moderators can view all reports" ON public.reports;
CREATE POLICY "Moderators can view all reports"
  ON public.reports FOR SELECT
  USING (public.is_moderator_user());

DROP POLICY IF EXISTS "Moderators can update reports" ON public.reports;
CREATE POLICY "Moderators can update reports"
  ON public.reports FOR UPDATE
  USING (public.is_moderator_user());

DROP POLICY IF EXISTS "Admins can delete reports" ON public.reports;
CREATE POLICY "Admins can delete reports"
  ON public.reports FOR DELETE
  USING (public.is_admin());

-- User bans
CREATE TABLE IF NOT EXISTS public.user_bans (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  banned_by        UUID NOT NULL REFERENCES public.profiles(user_id),
  reason           TEXT NOT NULL,
  report_id        UUID REFERENCES public.reports(id),
  is_permanent     BOOLEAN DEFAULT false,
  expires_at       TIMESTAMPTZ,
  lifted_at        TIMESTAMPTZ,
  lifted_by        UUID REFERENCES public.profiles(user_id),
  lift_reason      TEXT,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_bans_user ON public.user_bans(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_bans_active ON public.user_bans(user_id)
  WHERE lifted_at IS NULL AND (is_permanent = true OR expires_at > now());

ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Moderators manage bans" ON public.user_bans;
CREATE POLICY "Moderators manage bans"
  ON public.user_bans FOR ALL
  USING (public.is_moderator_user());

DROP POLICY IF EXISTS "Users can view their own bans" ON public.user_bans;
CREATE POLICY "Users can view their own bans"
  ON public.user_bans FOR SELECT
  USING (auth.uid() = user_id);

-- Moderation log
CREATE TABLE IF NOT EXISTS public.moderation_log (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id     UUID NOT NULL REFERENCES public.profiles(user_id),
  action           TEXT NOT NULL,
  target_user_id   UUID REFERENCES public.profiles(user_id),
  target_post_id   UUID REFERENCES public.posts(id),
  target_comment_id UUID REFERENCES public.comments(id),
  target_report_id UUID REFERENCES public.reports(id),
  reason           TEXT,
  details          TEXT,
  meta             JSONB DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mod_log_moderator ON public.moderation_log(moderator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mod_log_target_user ON public.moderation_log(target_user_id, created_at DESC);

ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Moderators can view moderation log" ON public.moderation_log;
CREATE POLICY "Moderators can view moderation log"
  ON public.moderation_log FOR SELECT
  USING (public.is_moderator_user());

DROP POLICY IF EXISTS "Moderators can insert moderation log" ON public.moderation_log;
CREATE POLICY "Moderators can insert moderation log"
  ON public.moderation_log FOR INSERT
  WITH CHECK (public.is_moderator_user());

-- Report notes
CREATE TABLE IF NOT EXISTS public.report_notes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id    UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  moderator_id UUID NOT NULL REFERENCES public.profiles(user_id),
  note         TEXT NOT NULL,
  is_private   BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_notes_report ON public.report_notes(report_id, created_at DESC);

ALTER TABLE public.report_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Moderators can manage report notes" ON public.report_notes;
CREATE POLICY "Moderators can manage report notes"
  ON public.report_notes FOR ALL
  USING (public.is_moderator_user());

-- ────────────────────────────────────────────────────────────────────────────────
-- 3. MODERATION RPC FUNCTIONS + VIEWS
-- ────────────────────────────────────────────────────────────────────────────────

-- Prevent banned users from posting/comments
CREATE OR REPLACE FUNCTION public.check_user_not_banned()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Your account has been suspended. Contact support.';
  END IF;
  RETURN NEW;
END;
$$;

-- Create a moderation report
CREATE OR REPLACE FUNCTION public.create_report(
  p_reason TEXT,
  p_description TEXT DEFAULT NULL,
  p_post_id UUID DEFAULT NULL,
  p_user_id UUID DEFAULT NULL,
  p_comment_id UUID DEFAULT NULL,
  p_evidence_urls TEXT[] DEFAULT '{}'
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_report_id UUID;
  v_reporter_id UUID;
  v_priority INT;
BEGIN
  v_reporter_id := auth.uid();

  IF v_reporter_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_priority := CASE p_reason
    WHEN 'self_harm' THEN 3
    WHEN 'threats' THEN 3
    WHEN 'violence' THEN 3
    ELSE 1
  END;

  INSERT INTO public.reports (
    reporter_id, reported_post_id, reported_user_id,
    reported_comment_id, reason, description, evidence_urls, priority
  ) VALUES (
    v_reporter_id, p_post_id, p_user_id,
    p_comment_id, p_reason, p_description, p_evidence_urls, v_priority
  ) RETURNING id INTO v_report_id;

  IF p_user_id IS NOT NULL THEN
    UPDATE public.profiles SET total_reports_received = COALESCE(total_reports_received,0) + 1 WHERE user_id = p_user_id;
  ELSIF p_post_id IS NOT NULL THEN
    UPDATE public.posts SET report_count = COALESCE(report_count,0) + 1 WHERE id = p_post_id;
  ELSIF p_comment_id IS NOT NULL THEN
    UPDATE public.comments SET report_count = COALESCE(report_count,0) + 1 WHERE id = p_comment_id;
  END IF;

  RETURN v_report_id;
END;
$$;

-- Ban a user
CREATE OR REPLACE FUNCTION public.ban_user(
  p_user_id UUID,
  p_reason TEXT,
  p_permanent BOOLEAN DEFAULT false,
  p_expires_at TIMESTAMPTZ DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_permanent = true AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can issue permanent bans';
  END IF;

  IF NOT p_permanent AND p_expires_at IS NULL THEN
    p_expires_at := now() + interval '7 days';
  END IF;

  UPDATE public.profiles SET is_banned = true, ban_reason = p_reason WHERE user_id = p_user_id;

  INSERT INTO public.user_bans (user_id, banned_by, reason, is_permanent, expires_at)
  VALUES (p_user_id, v_mod_id, p_reason, p_permanent, p_expires_at);

  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason)
  VALUES (v_mod_id, 'ban_user', p_user_id, p_reason);
END;
$$;

-- Unban a user
CREATE OR REPLACE FUNCTION public.unban_user(p_user_id UUID, p_reason TEXT DEFAULT 'Manual unban')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.profiles SET is_banned = false, ban_reason = NULL WHERE user_id = p_user_id;

  UPDATE public.user_bans SET lifted_at = now(), lifted_by = v_mod_id, lift_reason = p_reason
  WHERE user_id = p_user_id AND lifted_at IS NULL;

  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason)
  VALUES (v_mod_id, 'unban_user', p_user_id, p_reason);
END;
$$;

-- Remove a post
CREATE OR REPLACE FUNCTION public.remove_post(p_post_id UUID, p_reason TEXT)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.posts
  SET is_removed = true, removed_reason = p_reason, removed_by = v_mod_id, removed_at = now()
  WHERE id = p_post_id;

  INSERT INTO public.moderation_log (moderator_id, action, target_post_id, reason)
  VALUES (v_mod_id, 'remove_post', p_post_id, p_reason);
END;
$$;

-- Restore a post
CREATE OR REPLACE FUNCTION public.restore_post(p_post_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.posts
  SET is_removed = false, removed_reason = NULL, removed_by = NULL, removed_at = NULL
  WHERE id = p_post_id;

  INSERT INTO public.moderation_log (moderator_id, action, target_post_id, reason)
  VALUES (v_mod_id, 'restore_post', p_post_id, 'Post restored');
END;
$$;

-- Ban check triggers
DROP TRIGGER IF EXISTS check_ban_on_posts ON public.posts;
CREATE TRIGGER check_ban_on_posts
  BEFORE INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.check_user_not_banned();

DROP TRIGGER IF EXISTS check_ban_on_comments ON public.comments;
CREATE TRIGGER check_ban_on_comments
  BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.check_user_not_banned();

-- Dashboard views
CREATE OR REPLACE VIEW public.pending_reports_view AS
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

CREATE OR REPLACE VIEW public.active_bans_view AS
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

GRANT SELECT ON public.pending_reports_view TO authenticated;
GRANT SELECT ON public.active_bans_view TO authenticated;

-- ────────────────────────────────────────────────────────────────────────────────
-- 4. FIX INFINITE RECURSION (42P17) — conversations / group / events
-- ────────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Participants can view conversations" ON public.conversations;
CREATE POLICY "Participants can view conversations"
  ON public.conversations FOR SELECT
  USING (public.is_conversation_participant(id));

DROP POLICY IF EXISTS "Participants can view conversation_participants" ON public.conversation_participants;
CREATE POLICY "Participants can view conversation_participants"
  ON public.conversation_participants FOR SELECT
  USING (public.is_conversation_participant(conversation_id));

DROP POLICY IF EXISTS "Participants can view messages" ON public.messages;
CREATE POLICY "Participants can view messages"
  ON public.messages FOR SELECT
  USING (public.is_conversation_participant(conversation_id));

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_participant(conversation_id)
  );

DROP POLICY IF EXISTS "Users can join conversations" ON public.conversation_participants;
CREATE POLICY "Users can join conversations"
  ON public.conversation_participants FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage members" ON public.group_members;
CREATE POLICY "Admins can manage members"
  ON public.group_members FOR ALL
  USING (public.is_group_admin(group_id, auth.uid()));

DROP POLICY IF EXISTS "Members can view private groups" ON public.groups;
CREATE POLICY "Members can view private groups"
  ON public.groups FOR SELECT
  USING (is_private = true AND public.is_group_member(id, auth.uid()));

DROP POLICY IF EXISTS "Public events viewable" ON public.events;
DROP POLICY IF EXISTS "Group events viewable by members" ON public.events;
CREATE POLICY "Public events viewable"
  ON public.events FOR SELECT
  USING (public.is_event_accessible(id));

DROP POLICY IF EXISTS "Users can RSVP" ON public.event_attendees;
CREATE POLICY "Users can RSVP"
  ON public.event_attendees FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.can_rsvp(event_id, user_id)
  );

DROP POLICY IF EXISTS "Event attendees viewable" ON public.event_attendees;
CREATE POLICY "Event attendees viewable"
  ON public.event_attendees FOR SELECT
  USING (
    auth.uid() IN (SELECT e.host_id FROM public.events e WHERE e.id = event_id)
    OR public.is_event_accessible(event_id)
  );

-- ────────────────────────────────────────────────────────────────────────────────
-- 5. NOTIFICATION FUNCTIONS + TRIGGERS
-- ────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.create_friend_request_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type, friend_request_id)
  VALUES (NEW.receiver_id, NEW.sender_id, 'friend_request', NEW.id)
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_like_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type, post_id)
  SELECT p.user_id, NEW.user_id, 'like', NEW.post_id
  FROM public.posts p
  WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_comment_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type, post_id, comment_id)
  SELECT p.user_id, NEW.user_id, 'comment', NEW.post_id, NEW.id
  FROM public.posts p
  WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_follow_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type)
  VALUES (NEW.following_id, NEW.follower_id, 'follow')
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_friend_request_notify ON public.friend_requests;
CREATE TRIGGER after_friend_request_notify
  AFTER INSERT ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.create_friend_request_notification();

DROP TRIGGER IF EXISTS after_like_insert_notify ON public.likes;
CREATE TRIGGER after_like_insert_notify
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.create_like_notification();

DROP TRIGGER IF EXISTS after_comment_insert_notify ON public.comments;
CREATE TRIGGER after_comment_insert_notify
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.create_comment_notification();

DROP TRIGGER IF EXISTS after_follow_notify ON public.follows;
CREATE TRIGGER after_follow_notify
  AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.create_follow_notification();

-- ────────────────────────────────────────────────────────────────────────────────
-- 6. XP SECURITY — block client-side XP injection
-- ────────────────────────────────────────────────────────────────────────────────

REVOKE EXECUTE ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) FROM authenticated;
GRANT  EXECUTE ON FUNCTION public.award_xp(UUID, TEXT, UUID, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.award_game_xp(
  p_user_id   UUID,
  p_game_name TEXT,
  p_score     INTEGER
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_xp_amount INTEGER;
  v_ref_id    UUID;
  v_pg_score  INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'Cannot award XP to another user';
  END IF;

  IF p_score < 0 THEN
    RAISE EXCEPTION 'Invalid score';
  END IF;
  IF p_game_name NOT IN ('snake', 'memory', 'trivia') THEN
    RAISE EXCEPTION 'Invalid game';
  END IF;

  v_pg_score := LEAST(p_score, 500);
  v_xp_amount := v_pg_score;

  -- One award per user per game per calendar day (idempotent via unique + ON CONFLICT)
  v_ref_id := substring(
    md5(p_user_id::TEXT || '|' || p_game_name || '|' || CURRENT_DATE::TEXT)
    from 1 for 32
  )::UUID;

  IF v_xp_amount > 0 THEN
    PERFORM public.award_xp(p_user_id, 'game', v_ref_id, v_xp_amount);
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.award_game_xp(UUID, TEXT, INTEGER) TO authenticated;

REVOKE INSERT ON public.xp_transactions FROM authenticated;
GRANT  SELECT ON public.xp_transactions TO authenticated;
GRANT  ALL ON public.xp_transactions TO service_role;

DROP POLICY IF EXISTS "System can insert XP transactions" ON public.xp_transactions;
CREATE POLICY "System can insert XP transactions"
  ON public.xp_transactions FOR INSERT
  WITH CHECK (false);

-- ────────────────────────────────────────────────────────────────────────────────
-- 7. STORAGE — buckets + policies
-- ────────────────────────────────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',      'avatars',      true, 5242880,  ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('post-images',  'post-images',  true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('album-images', 'album-images', true, 10485760, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatars publicly accessible" ON storage.objects;
CREATE POLICY "Avatars publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar"
  ON storage.objects FOR UPDATE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Post images publicly accessible" ON storage.objects;
CREATE POLICY "Post images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'post-images');

DROP POLICY IF EXISTS "Users upload own post images" ON storage.objects;
CREATE POLICY "Users upload own post images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own post images" ON storage.objects;
CREATE POLICY "Users update own post images"
  ON storage.objects FOR UPDATE USING (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own post images" ON storage.objects;
CREATE POLICY "Users delete own post images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Album images publicly accessible" ON storage.objects;
CREATE POLICY "Album images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'album-images');

DROP POLICY IF EXISTS "Users upload own album images" ON storage.objects;
CREATE POLICY "Users upload own album images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own album images" ON storage.objects;
CREATE POLICY "Users update own album images"
  ON storage.objects FOR UPDATE USING (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own album images" ON storage.objects;
CREATE POLICY "Users delete own album images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ────────────────────────────────────────────────────────────────────────────────
-- 8. REALTIME — add all app tables (idempotent)
-- ────────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  tables_to_add TEXT[] := ARRAY[
    'notifications', 'follows', 'messages', 'conversations',
    'posts', 'likes', 'friend_requests', 'profiles'
  ];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables_to_add
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      RAISE NOTICE 'Added % to supabase_realtime', t;
    END IF;
  END LOOP;
END $$;

-- ────────────────────────────────────────────────────────────────────────────────
-- 9. GRANTS (safe, least-privilege)
-- ────────────────────────────────────────────────────────────────────────────────
GRANT SELECT, UPDATE (username, display_name, avatar_url, bio, website, language, theme)
  ON public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.likes TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.albums TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.album_items TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friend_requests TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;

-- Read-only for audit/achievement tables (writes happen server-side)
GRANT SELECT ON public.activity_log TO authenticated;
GRANT SELECT ON public.achievements TO authenticated;
GRANT SELECT ON public.user_achievements TO authenticated;
GRANT SELECT ON public.leaderboard_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cassie_conversations TO authenticated;
GRANT SELECT, INSERT ON public.cassie_messages TO authenticated;
GRANT SELECT ON public.xp_transactions TO authenticated;

GRANT SELECT, INSERT ON public.reports TO authenticated;
GRANT SELECT ON public.user_bans TO authenticated;
GRANT SELECT ON public.moderation_log TO authenticated;
GRANT SELECT ON public.report_notes TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_report(TEXT, TEXT, UUID, UUID, UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ban_user(UUID, TEXT, BOOLEAN, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unban_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_post(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_post(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO service_role;

GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.posts TO service_role;
GRANT ALL ON public.comments TO service_role;
GRANT ALL ON public.notifications TO service_role;
GRANT ALL ON public.cassie_chats TO service_role;
GRANT ALL ON public.cassie_conversations TO service_role;
GRANT ALL ON public.cassie_messages TO service_role;
GRANT ALL ON public.reports TO service_role;
GRANT ALL ON public.user_bans TO service_role;
GRANT ALL ON public.moderation_log TO service_role;
GRANT ALL ON public.report_notes TO service_role;
GRANT ALL ON public.conversations TO service_role;
GRANT ALL ON public.conversation_participants TO service_role;
GRANT ALL ON public.messages TO service_role;
GRANT ALL ON public.friend_requests TO service_role;
GRANT ALL ON public.follows TO service_role;
GRANT ALL ON public.groups TO service_role;
GRANT ALL ON public.group_members TO service_role;
GRANT ALL ON public.events TO service_role;
GRANT ALL ON public.event_attendees TO service_role;

-- ────────────────────────────────────────────────────────────────────────────────
-- 10. AUTHORITATIVE set_updated_at (safe SECURITY DEFINER)
-- ────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_updated_at() TO public;

-- ═══════════════════════════════════════════════════════════════════════════════
-- VERIFICATION
-- ═══════════════════════════════════════════════════════════════════════════════
DO $$
DECLARE
  r RECORD;
  missing_tables TEXT[] := ARRAY[
    'notifications','reports','user_bans','moderation_log','report_notes'
  ];
  t TEXT;
BEGIN
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE ' MIGRATION 22 VERIFICATION';
  RAISE NOTICE '═══════════════════════════════════════════════════';

  FOREACH t IN ARRAY missing_tables
  LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      RAISE NOTICE '✅ Table % exists', t;
    ELSE
      RAISE WARNING '🚨 Table % MISSING', t;
    END IF;
  END LOOP;

  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname='public' AND tablename IN ('notifications','reports','user_bans','moderation_log','report_notes')
    ORDER BY tablename, policyname
  LOOP
    RAISE NOTICE '✅ Policy on %: %', r.tablename, r.policyname;
  END LOOP;

  RAISE NOTICE '═ END OF MIGRATION 22 ═';
END $$;