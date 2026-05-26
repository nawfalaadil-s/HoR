-- ═══════════════════════════════════════════════════════════
-- 14 · MODERATION SYSTEM
-- ═══════════════════════════════════════════════════════════

-- ── Extend profiles ────────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_banned   BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS ban_reason  TEXT;

-- ── Extend posts ───────────────────────────────────────────
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS is_removed      BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS removed_reason  TEXT,
  ADD COLUMN IF NOT EXISTS removed_by      UUID REFERENCES public.profiles(user_id);

-- ── Reports ────────────────────────────────────────────────
CREATE TABLE public.reports (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id         UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  -- exactly one target per report
  reported_post_id    UUID REFERENCES public.posts(id)    ON DELETE CASCADE,
  reported_user_id    UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  reported_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  reason              TEXT NOT NULL CHECK (reason IN (
    'spam','harassment','hate_speech','misinformation','adult_content','violence','other'
  )),
  description         TEXT,
  status              TEXT NOT NULL CHECK (status IN (
    'pending','reviewing','actioned','dismissed'
  )) DEFAULT 'pending',
  reviewed_by         UUID REFERENCES public.profiles(user_id),
  reviewed_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT one_target CHECK (
    ( (reported_post_id    IS NOT NULL)::int
    + (reported_user_id    IS NOT NULL)::int
    + (reported_comment_id IS NOT NULL)::int ) = 1
  ),
  CONSTRAINT no_self_report CHECK (reporter_id != reported_user_id)
);

CREATE INDEX idx_reports_status     ON public.reports(status, created_at DESC);
CREATE INDEX idx_reports_reporter   ON public.reports(reporter_id);
CREATE INDEX idx_reports_post       ON public.reports(reported_post_id);
CREATE INDEX idx_reports_user       ON public.reports(reported_user_id);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Users can file and view their own reports
CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id);

-- Admins can see and update all reports
CREATE POLICY "Admins can view all reports"
  ON public.reports FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Admins can update reports"
  ON public.reports FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
  );

-- ── User bans ──────────────────────────────────────────────
CREATE TABLE public.user_bans (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  banned_by    UUID NOT NULL REFERENCES public.profiles(user_id),
  reason       TEXT NOT NULL,
  is_permanent BOOLEAN DEFAULT false,
  expires_at   TIMESTAMPTZ,
  lifted_at    TIMESTAMPTZ,
  lifted_by    UUID REFERENCES public.profiles(user_id),
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_user_bans_user ON public.user_bans(user_id, created_at DESC);

ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage bans"
  ON public.user_bans FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Users can view their own bans"
  ON public.user_bans FOR SELECT
  USING (auth.uid() = user_id);

-- ── Moderation audit log ───────────────────────────────────
CREATE TABLE public.moderation_log (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id     UUID NOT NULL REFERENCES public.profiles(user_id),
  action           TEXT NOT NULL CHECK (action IN (
    'ban_user','unban_user','remove_post','restore_post',
    'remove_comment','dismiss_report','action_report','warn_user'
  )),
  target_user_id   UUID REFERENCES public.profiles(user_id),
  target_post_id   UUID REFERENCES public.posts(id),
  target_report_id UUID REFERENCES public.reports(id),
  reason           TEXT,
  meta             JSONB DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_mod_log_moderator ON public.moderation_log(moderator_id, created_at DESC);
CREATE INDEX idx_mod_log_target    ON public.moderation_log(target_user_id, created_at DESC);

ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view moderation log"
  ON public.moderation_log FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
  );

-- ── Helper functions ───────────────────────────────────────

-- Ban a user
CREATE OR REPLACE FUNCTION public.ban_user(
  p_user_id    UUID,
  p_reason     TEXT,
  p_permanent  BOOLEAN DEFAULT false,
  p_expires_at TIMESTAMPTZ DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_mod_id UUID := auth.uid();
BEGIN
  -- must be admin
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_mod_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Unauthorized';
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
DECLARE v_mod_id UUID := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_mod_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  UPDATE public.profiles SET is_banned = false, ban_reason = NULL WHERE user_id = p_user_id;
  UPDATE public.user_bans SET lifted_at = now(), lifted_by = v_mod_id
    WHERE user_id = p_user_id AND lifted_at IS NULL;
  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason)
    VALUES (v_mod_id, 'unban_user', p_user_id, p_reason);
END;
$$;

-- Remove a post
CREATE OR REPLACE FUNCTION public.remove_post(p_post_id UUID, p_reason TEXT)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_mod_id UUID := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_mod_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  UPDATE public.posts
    SET is_removed = true, removed_reason = p_reason, removed_by = v_mod_id
    WHERE id = p_post_id;
  INSERT INTO public.moderation_log (moderator_id, action, target_post_id, reason)
    VALUES (v_mod_id, 'remove_post', p_post_id, p_reason);
END;
$$;

-- Restore a post
CREATE OR REPLACE FUNCTION public.restore_post(p_post_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_mod_id UUID := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_mod_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  UPDATE public.posts
    SET is_removed = false, removed_reason = NULL, removed_by = NULL
    WHERE id = p_post_id;
  INSERT INTO public.moderation_log (moderator_id, action, target_post_id, reason)
    VALUES (v_mod_id, 'restore_post', p_post_id, 'Post restored by moderator');
END;
$$;

-- Update posts RLS to hide removed posts from non-owners/non-admins
DROP POLICY IF EXISTS "Published posts viewable by everyone" ON public.posts;
CREATE POLICY "Published posts viewable"
  ON public.posts FOR SELECT
  USING (
    is_draft = false
    AND is_archived = false
    AND (
      is_removed = false
      OR auth.uid() = user_id
      OR EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
    )
  );

-- Auto-expire bans via pg_cron (add this if pg_cron is enabled on your Supabase plan)
-- SELECT cron.schedule('expire-bans','0 * * * *','UPDATE public.profiles SET is_banned=false,ban_reason=NULL FROM public.user_bans WHERE public.user_bans.user_id=public.profiles.user_id AND public.user_bans.is_permanent=false AND public.user_bans.expires_at < now() AND public.user_bans.lifted_at IS NULL');
