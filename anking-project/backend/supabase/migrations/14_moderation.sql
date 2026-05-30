-- ═══════════════════════════════════════════════════════════
-- COMPLETE MODERATION SYSTEM v2.0
-- File: moderation.sql
-- Includes: User Reports, Post Reports, Comment Reports, 
--          Ban System, Admin Actions, Auto-moderation
-- ═══════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────
-- 1. EXTEND PROFILES TABLE
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_banned        BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS ban_reason       TEXT,
  ADD COLUMN IF NOT EXISTS is_moderator     BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS warning_count    INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_warning_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS report_count     INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_reports_received INT DEFAULT 0;

-- ──────────────────────────────────────────────────────────
-- 2. EXTEND POSTS TABLE
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS is_removed       BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS removed_reason   TEXT,
  ADD COLUMN IF NOT EXISTS removed_by       UUID REFERENCES public.profiles(user_id),
  ADD COLUMN IF NOT EXISTS removed_at       TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS report_count     INT DEFAULT 0;

-- ──────────────────────────────────────────────────────────
-- 3. CREATE COMMENTS TABLE (if not exists)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.comments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id             UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  content             TEXT NOT NULL,
  is_removed          BOOLEAN DEFAULT false,
  removed_reason      TEXT,
  removed_by          UUID REFERENCES public.profiles(user_id),
  removed_at          TIMESTAMPTZ,
  report_count        INT DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comments_post ON public.comments(post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_user ON public.comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_removed ON public.comments(is_removed);

-- Comments RLS
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view non-removed comments"
  ON public.comments FOR SELECT
  USING (
    is_removed = false 
    OR auth.uid() = user_id 
    OR EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true))
  );

CREATE POLICY "Users can create comments"
  ON public.comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments"
  ON public.comments FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- ──────────────────────────────────────────────────────────
-- 4. REPORTS TABLE (Unified for posts, users, comments)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.reports (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id         UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  reported_post_id    UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  reported_user_id    UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  reported_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  reason              TEXT NOT NULL CHECK (reason IN (
    'spam', 'harassment', 'hate_speech', 'misinformation', 
    'adult_content', 'violence', 'impersonation', 'self_harm', 
    'copyright', 'private_info', 'threats', 'other'
  )),
  description         TEXT,
  evidence_urls       TEXT[] DEFAULT '{}',
  status              TEXT NOT NULL CHECK (status IN (
    'pending', 'reviewing', 'actioned', 'dismissed', 'escalated'
  )) DEFAULT 'pending',
  priority            INT DEFAULT 1 CHECK (priority IN (1, 2, 3)), -- 1=low, 2=medium, 3=high
  reviewed_by         UUID REFERENCES public.profiles(user_id),
  reviewed_at         TIMESTAMPTZ,
  action_taken        TEXT,
  escalation_reason   TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  
  CONSTRAINT one_target CHECK (
    ( (reported_post_id IS NOT NULL)::int
    + (reported_user_id IS NOT NULL)::int
    + (reported_comment_id IS NOT NULL)::int ) = 1
  ),
  CONSTRAINT no_self_report CHECK (reporter_id != reported_user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_reports_status_priority ON public.reports(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_post ON public.reports(reported_post_id);
CREATE INDEX IF NOT EXISTS idx_reports_user ON public.reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_reports_comment ON public.reports(reported_comment_id);
CREATE INDEX IF NOT EXISTS idx_reports_created ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_updated ON public.reports(updated_at DESC);

-- ──────────────────────────────────────────────────────────
-- 5. USER BANS TABLE
-- ──────────────────────────────────────────────────────────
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
CREATE INDEX IF NOT EXISTS idx_user_bans_active ON public.user_bans(user_id) WHERE lifted_at IS NULL AND (is_permanent = true OR expires_at > now());
CREATE INDEX IF NOT EXISTS idx_user_bans_expires ON public.user_bans(expires_at) WHERE lifted_at IS NULL;

-- ──────────────────────────────────────────────────────────
-- 6. MODERATION AUDIT LOG
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.moderation_log (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id     UUID NOT NULL REFERENCES public.profiles(user_id),
  action           TEXT NOT NULL CHECK (action IN (
    'ban_user', 'unban_user', 'warn_user', 'remove_post', 'restore_post',
    'remove_comment', 'restore_comment', 'dismiss_report', 'action_report',
    'review_report', 'update_report_priority', 'assign_moderator', 'escalate_report'
  )),
  target_user_id   UUID REFERENCES public.profiles(user_id),
  target_post_id   UUID REFERENCES public.posts(id),
  target_comment_id UUID REFERENCES public.comments(id),
  target_report_id UUID REFERENCES public.reports(id),
  reason           TEXT,
  details          TEXT,
  ip_address       INET,
  user_agent       TEXT,
  meta             JSONB DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mod_log_moderator ON public.moderation_log(moderator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mod_log_target_user ON public.moderation_log(target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mod_log_action ON public.moderation_log(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mod_log_created ON public.moderation_log(created_at DESC);

-- ──────────────────────────────────────────────────────────
-- 7. REPORT NOTES (for internal moderator communication)
-- ──────────────────────────────────────────────────────────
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

CREATE POLICY "Moderators can manage report notes"
  ON public.report_notes FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true))
  );

-- ──────────────────────────────────────────────────────────
-- 8. AUTOMATIC UPDATED_AT TRIGGERS
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ──────────────────────────────────────────────────────────
-- 9. ROW LEVEL SECURITY POLICIES
-- ──────────────────────────────────────────────────────────

-- Reports RLS
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id);

CREATE POLICY "Moderators can view all reports"
  ON public.reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
    )
  );

CREATE POLICY "Moderators can update reports"
  ON public.reports FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
    )
  );

CREATE POLICY "Moderators can delete reports"
  ON public.reports FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND is_admin = true
    )
  );

-- User Bans RLS
ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Moderators manage bans"
  ON public.user_bans FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
    )
  );

CREATE POLICY "Users can view their own bans"
  ON public.user_bans FOR SELECT
  USING (auth.uid() = user_id);

-- Moderation Log RLS
ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Moderators can view moderation log"
  ON public.moderation_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
    )
  );

CREATE POLICY "Only admins can insert moderation log"
  ON public.moderation_log FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)
    )
  );

-- ──────────────────────────────────────────────────────────
-- 10. HELPER FUNCTIONS
-- ──────────────────────────────────────────────────────────

-- Check if user is banned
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

-- Check if user is moderator or admin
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

-- Get user warning count
CREATE OR REPLACE FUNCTION public.get_warning_count(p_user_id UUID)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT warning_count INTO v_count
  FROM public.profiles
  WHERE user_id = p_user_id;
  
  RETURN COALESCE(v_count, 0);
END;
$$;

-- Update report priority based on reason
CREATE OR REPLACE FUNCTION public.get_report_priority(p_reason TEXT)
RETURNS INT LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN CASE p_reason
    WHEN 'self_harm' THEN 3
    WHEN 'threats' THEN 3
    WHEN 'violence' THEN 3
    WHEN 'harassment' THEN 2
    WHEN 'hate_speech' THEN 2
    WHEN 'private_info' THEN 2
    ELSE 1
  END;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- 11. MAIN MODERATION FUNCTIONS
-- ──────────────────────────────────────────────────────────

-- Create a report (user-friendly wrapper)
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
  
  -- Validate inputs
  IF v_reporter_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Check for duplicate reports (prevent spam)
  IF EXISTS (
    SELECT 1 FROM public.reports
    WHERE reporter_id = v_reporter_id
      AND (reported_post_id = p_post_id OR (p_post_id IS NULL AND reported_post_id IS NULL))
      AND (reported_user_id = p_user_id OR (p_user_id IS NULL AND reported_user_id IS NULL))
      AND (reported_comment_id = p_comment_id OR (p_comment_id IS NULL AND reported_comment_id IS NULL))
      AND created_at > now() - interval '1 hour'
      AND status IN ('pending', 'reviewing')
  ) THEN
    RAISE EXCEPTION 'You have already reported this content recently. Please wait before reporting again.';
  END IF;
  
  -- Calculate priority
  v_priority := public.get_report_priority(p_reason);
  
  -- Create report
  INSERT INTO public.reports (
    reporter_id, reported_post_id, reported_user_id, 
    reported_comment_id, reason, description, evidence_urls, priority
  ) VALUES (
    v_reporter_id, p_post_id, p_user_id, 
    p_comment_id, p_reason, p_description, p_evidence_urls, v_priority
  ) RETURNING id INTO v_report_id;
  
  -- Update reporter's report count
  UPDATE public.profiles 
  SET report_count = report_count + 1 
  WHERE user_id = v_reporter_id;
  
  -- Update target's received report count
  IF p_user_id IS NOT NULL THEN
    UPDATE public.profiles 
    SET total_reports_received = total_reports_received + 1 
    WHERE user_id = p_user_id;
  ELSIF p_post_id IS NOT NULL THEN
    UPDATE public.posts 
    SET report_count = report_count + 1 
    WHERE id = p_post_id;
  ELSIF p_comment_id IS NOT NULL THEN
    UPDATE public.comments 
    SET report_count = report_count + 1 
    WHERE id = p_comment_id;
  END IF;
  
  -- Auto-escalate if user has multiple reports
  IF p_user_id IS NOT NULL AND (
    SELECT total_reports_received >= 5 
    FROM public.profiles 
    WHERE user_id = p_user_id
  ) THEN
    UPDATE public.reports 
    SET priority = 3, escalation_reason = 'User has 5+ total reports'
    WHERE id = v_report_id;
  END IF;
  
  RETURN v_report_id;
END;
$$;

-- Ban a user
CREATE OR REPLACE FUNCTION public.ban_user(
  p_user_id UUID,
  p_reason TEXT,
  p_permanent BOOLEAN DEFAULT false,
  p_expires_at TIMESTAMPTZ DEFAULT NULL,
  p_report_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
  v_is_admin BOOLEAN;
  v_is_moderator BOOLEAN;
  v_current_banned BOOLEAN;
BEGIN
  -- Check permissions
  SELECT is_admin, is_moderator INTO v_is_admin, v_is_moderator
  FROM public.profiles WHERE user_id = v_mod_id;
  
  IF NOT (v_is_admin OR v_is_moderator) THEN
    RAISE EXCEPTION 'Unauthorized: Only moderators can ban users';
  END IF;
  
  -- Only admins can issue permanent bans
  IF p_permanent = true AND NOT v_is_admin THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can issue permanent bans';
  END IF;
  
  -- Check if user is already banned
  SELECT is_banned INTO v_current_banned
  FROM public.profiles WHERE user_id = p_user_id;
  
  IF v_current_banned THEN
    RAISE EXCEPTION 'User is already banned';
  END IF;
  
  -- Set expiration for non-permanent bans if not specified
  IF NOT p_permanent AND p_expires_at IS NULL THEN
    p_expires_at := now() + interval '7 days';
  END IF;
  
  -- Update profile
  UPDATE public.profiles 
  SET is_banned = true, ban_reason = p_reason 
  WHERE user_id = p_user_id;
  
  -- Create ban record
  INSERT INTO public.user_bans (user_id, banned_by, reason, is_permanent, expires_at, report_id, notes)
  VALUES (p_user_id, v_mod_id, p_reason, p_permanent, p_expires_at, p_report_id, p_notes);
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason, details, meta)
  VALUES (v_mod_id, 'ban_user', p_user_id, p_reason, p_notes, jsonb_build_object(
    'permanent', p_permanent,
    'expires_at', p_expires_at,
    'report_id', p_report_id
  ));
END;
$$;

-- Unban a user
CREATE OR REPLACE FUNCTION public.unban_user(
  p_user_id UUID,
  p_reason TEXT DEFAULT 'Manual unban'
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Unban user
  UPDATE public.profiles 
  SET is_banned = false, ban_reason = NULL 
  WHERE user_id = p_user_id;
  
  -- Update ban record
  UPDATE public.user_bans 
  SET lifted_at = now(), lifted_by = v_mod_id, lift_reason = p_reason
  WHERE user_id = p_user_id AND lifted_at IS NULL;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason, details)
  VALUES (v_mod_id, 'unban_user', p_user_id, p_reason, 'User unbanned');
END;
$$;

-- Warn a user
CREATE OR REPLACE FUNCTION public.warn_user(
  p_user_id UUID,
  p_reason TEXT
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
  v_warning_count INT;
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Increment warning count
  UPDATE public.profiles 
  SET warning_count = warning_count + 1, last_warning_at = now()
  WHERE user_id = p_user_id
  RETURNING warning_count INTO v_warning_count;
  
  -- Auto-ban after 3 warnings
  IF v_warning_count >= 3 THEN
    PERFORM public.ban_user(p_user_id, 'Auto-banned after 3 warnings', false, now() + interval '14 days');
  END IF;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_user_id, reason, meta)
  VALUES (v_mod_id, 'warn_user', p_user_id, p_reason, jsonb_build_object(
    'warning_count', v_warning_count,
    'auto_banned', (v_warning_count >= 3)
  ));
END;
$$;

-- Remove a post
CREATE OR REPLACE FUNCTION public.remove_post(
  p_post_id UUID,
  p_reason TEXT
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Remove post
  UPDATE public.posts
  SET is_removed = true, removed_reason = p_reason, removed_by = v_mod_id, removed_at = now()
  WHERE id = p_post_id;
  
  -- Log action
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
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Restore post
  UPDATE public.posts
  SET is_removed = false, removed_reason = NULL, removed_by = NULL, removed_at = NULL
  WHERE id = p_post_id;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_post_id, reason)
  VALUES (v_mod_id, 'restore_post', p_post_id, 'Post restored by moderator');
END;
$$;

-- Remove a comment
CREATE OR REPLACE FUNCTION public.remove_comment(
  p_comment_id UUID,
  p_reason TEXT
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Remove comment
  UPDATE public.comments
  SET is_removed = true, removed_reason = p_reason, removed_by = v_mod_id, removed_at = now()
  WHERE id = p_comment_id;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_comment_id, reason)
  VALUES (v_mod_id, 'remove_comment', p_comment_id, p_reason);
END;
$$;

-- Restore a comment
CREATE OR REPLACE FUNCTION public.restore_comment(p_comment_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Restore comment
  UPDATE public.comments
  SET is_removed = false, removed_reason = NULL, removed_by = NULL, removed_at = NULL
  WHERE id = p_comment_id;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_comment_id, reason)
  VALUES (v_mod_id, 'restore_comment', p_comment_id, 'Comment restored by moderator');
END;
$$;

-- Action a report
CREATE OR REPLACE FUNCTION public.action_report(
  p_report_id UUID,
  p_status TEXT,
  p_action_taken TEXT,
  p_notes TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
  v_report RECORD;
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Get report details
  SELECT * INTO v_report FROM public.reports WHERE id = p_report_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report not found';
  END IF;
  
  -- Update report
  UPDATE public.reports
  SET status = p_status, reviewed_by = v_mod_id, reviewed_at = now(), action_taken = p_action_taken
  WHERE id = p_report_id;
  
  -- Auto-ban if report is actioned and targets a user with multiple reports
  IF p_status = 'actioned' AND v_report.reported_user_id IS NOT NULL THEN
    DECLARE
      v_valid_report_count INT;
    BEGIN
      SELECT COUNT(*) INTO v_valid_report_count
      FROM public.reports 
      WHERE reported_user_id = v_report.reported_user_id 
        AND status = 'actioned';
      
      IF v_valid_report_count >= 3 THEN
        PERFORM public.ban_user(
          v_report.reported_user_id, 
          'Banned due to multiple validated reports', 
          false, 
          now() + interval '14 days', 
          p_report_id,
          p_notes
        );
      ELSE
        PERFORM public.warn_user(v_report.reported_user_id, 'Multiple reports received: ' || v_report.reason);
      END IF;
    END;
  END IF;
  
  -- Auto-remove post if report is actioned and targets a post
  IF p_status = 'actioned' AND v_report.reported_post_id IS NOT NULL THEN
    PERFORM public.remove_post(v_report.reported_post_id, 'Removed due to validated report: ' || v_report.reason);
  END IF;
  
  -- Auto-remove comment if report is actioned and targets a comment
  IF p_status = 'actioned' AND v_report.reported_comment_id IS NOT NULL THEN
    PERFORM public.remove_comment(v_report.reported_comment_id, 'Removed due to validated report: ' || v_report.reason);
  END IF;
  
  -- Add note if provided
  IF p_notes IS NOT NULL THEN
    INSERT INTO public.report_notes (report_id, moderator_id, note)
    VALUES (p_report_id, v_mod_id, p_notes);
  END IF;
  
  -- Log action
  INSERT INTO public.moderation_log (moderator_id, action, target_report_id, details, meta)
  VALUES (v_mod_id, 'action_report', p_report_id, p_action_taken, jsonb_build_object(
    'status', p_status,
    'original_reason', v_report.reason,
    'notes', p_notes
  ));
END;
$$;

-- Add note to report
CREATE OR REPLACE FUNCTION public.add_report_note(
  p_report_id UUID,
  p_note TEXT,
  p_is_private BOOLEAN DEFAULT true
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
  v_note_id UUID;
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  INSERT INTO public.report_notes (report_id, moderator_id, note, is_private)
  VALUES (p_report_id, v_mod_id, p_note, p_is_private)
  RETURNING id INTO v_note_id;
  
  RETURN v_note_id;
END;
$$;

-- Get user report history (for moderators)
CREATE OR REPLACE FUNCTION public.get_user_report_history(p_user_id UUID)
RETURNS TABLE(
  report_id UUID,
  reason TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  action_taken TEXT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Check permissions
  IF NOT public.is_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  RETURN QUERY
  SELECT 
    r.id,
    r.reason,
    r.status,
    r.created_at,
    r.reviewed_at,
    r.action_taken
  FROM public.reports r
  WHERE r.reported_user_id = p_user_id
  ORDER BY r.created_at DESC;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- 12. TRIGGERS AND AUTO-MODERATION
-- ──────────────────────────────────────────────────────────

-- Auto-expire bans
CREATE OR REPLACE FUNCTION public.auto_expire_bans()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles
  SET is_banned = false, ban_reason = NULL
  WHERE user_id IN (
    SELECT ub.user_id
    FROM public.user_bans ub
    WHERE ub.is_permanent = false
      AND ub.expires_at < now()
      AND ub.lifted_at IS NULL
  );
  
  UPDATE public.user_bans
  SET lifted_at = now(), lift_reason = 'Auto-expired'
  WHERE is_permanent = false
    AND expires_at < now()
    AND lifted_at IS NULL;
END;
$$;

-- Prevent banned users from creating content
CREATE OR REPLACE FUNCTION public.check_user_not_banned()
RETURNS TRIGGER AS $$
BEGIN
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Your account has been banned. You cannot create new content.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply ban check triggers
DROP TRIGGER IF EXISTS check_ban_on_posts ON public.posts;
CREATE TRIGGER check_ban_on_posts
  BEFORE INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_not_banned();

DROP TRIGGER IF EXISTS check_ban_on_comments ON public.comments;
CREATE TRIGGER check_ban_on_comments
  BEFORE INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_not_banned();

-- Update post/comment report counts
CREATE OR REPLACE FUNCTION public.update_target_report_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment report count on target
    IF NEW.reported_post_id IS NOT NULL THEN
      UPDATE public.posts SET report_count = report_count + 1 WHERE id = NEW.reported_post_id;
    ELSIF NEW.reported_user_id IS NOT NULL THEN
      UPDATE public.profiles SET total_reports_received = total_reports_received + 1 WHERE user_id = NEW.reported_user_id;
    ELSIF NEW.reported_comment_id IS NOT NULL THEN
      UPDATE public.comments SET report_count = report_count + 1 WHERE id = NEW.reported_comment_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status AND NEW.status = 'actioned' THEN
    -- Could add logic for actioned reports if needed
    NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_report_count_trigger ON public.reports;
CREATE TRIGGER update_report_count_trigger
  AFTER INSERT ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_target_report_count();

-- ──────────────────────────────────────────────────────────
-- 13. UPDATE POSTS RLS TO HIDE REMOVED CONTENT
-- ──────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Published posts viewable by everyone" ON public.posts;
DROP POLICY IF EXISTS "Published posts viewable" ON public.posts;

CREATE POLICY "Published posts viewable"
  ON public.posts FOR SELECT
  USING (
    is_draft = false
    AND is_archived = false
    AND (
      is_removed = false
      OR auth.uid() = user_id
      OR public.is_moderator(auth.uid())
    )
  );

-- ──────────────────────────────────────────────────────────
-- 14. MODERATION DASHBOARD VIEWS
-- ──────────────────────────────────────────────────────────

-- Pending reports view with details
CREATE OR REPLACE VIEW public.pending_reports_view AS
SELECT 
  r.*,
  reporter.username as reporter_name,
  reporter.email as reporter_email,
  CASE 
    WHEN r.reported_post_id IS NOT NULL THEN 'Post'
    WHEN r.reported_user_id IS NOT NULL THEN 'User'
    WHEN r.reported_comment_id IS NOT NULL THEN 'Comment'
  END as target_type,
  COALESCE(
    (SELECT title FROM posts WHERE id = r.reported_post_id),
    (SELECT username FROM profiles WHERE user_id = r.reported_user_id),
    (SELECT content FROM comments WHERE id = r.reported_comment_id)
  ) as target_content,
  COALESCE(
    (SELECT user_id FROM posts WHERE id = r.reported_post_id),
    r.reported_user_id,
    (SELECT user_id FROM comments WHERE id = r.reported_comment_id)
  ) as target_owner_id,
  COALESCE(
    (SELECT username FROM profiles WHERE user_id = (SELECT user_id FROM posts WHERE id = r.reported_post_id)),
    (SELECT username FROM profiles WHERE user_id = r.reported_user_id),
    (SELECT username FROM profiles WHERE user_id = (SELECT user_id FROM comments WHERE id = r.reported_comment_id))
  ) as target_owner_name
FROM public.reports r
LEFT JOIN public.profiles reporter ON r.reporter_id = reporter.user_id
WHERE r.status IN ('pending', 'reviewing')
ORDER BY r.priority DESC, r.created_at ASC;

-- Active bans view
CREATE OR REPLACE VIEW public.active_bans_view AS
SELECT 
  p.user_id,
  p.username,
  p.email,
  ub.reason as ban_reason,
  ub.banned_by,
  banned_by_profile.username as banned_by_name,
  ub.is_permanent,
  ub.expires_at,
  ub.created_at as banned_at,
  CASE 
    WHEN ub.is_permanent THEN 'Permanent'
    WHEN ub.expires_at < now() THEN 'Expired'
    ELSE 'Active'
  END as ban_status,
  EXTRACT(DAY FROM (ub.expires_at - now())) as days_remaining
FROM public.profiles p
JOIN public.user_bans ub ON p.user_id = ub.user_id
LEFT JOIN public.profiles banned_by_profile ON ub.banned_by = banned_by_profile.user_id
WHERE p.is_banned = true AND ub.lifted_at IS NULL
ORDER BY ub.created_at DESC;

-- Moderation statistics view
CREATE OR REPLACE VIEW public.moderation_stats_view AS
SELECT
  (SELECT COUNT(*) FROM public.reports WHERE status = 'pending') as pending_reports,
  (SELECT COUNT(*) FROM public.reports WHERE created_at > now() - interval '24 hours') as reports_last_24h,
  (SELECT COUNT(*) FROM public.user_bans WHERE created_at > now() - interval '7 days') as bans_last_7d,
  (SELECT COUNT(*) FROM public.moderation_log WHERE created_at > now() - interval '7 days') as actions_last_7d,
  (SELECT COUNT(*) FROM public.profiles WHERE is_banned = true) as currently_banned_users,
  (SELECT AVG(EXTRACT(HOUR FROM (reviewed_at - created_at))) FROM public.reports WHERE reviewed_at IS NOT NULL) as avg_response_hours;

-- User violation history
CREATE OR REPLACE VIEW public.user_violation_history AS
SELECT 
  p.user_id,
  p.username,
  p.warning_count,
  p.total_reports_received,
  COUNT(DISTINCT ub.id) as ban_count,
  MAX(ub.created_at) as last_ban_date,
  COUNT(DISTINCT r.id) as total_reports_submitted
FROM public.profiles p
LEFT JOIN public.user_bans ub ON p.user_id = ub.user_id
LEFT JOIN public.reports r ON p.user_id = r.reporter_id
GROUP BY p.user_id, p.username, p.warning_count, p.total_reports_received
ORDER BY p.total_reports_received DESC;

-- ──────────────────────────────────────────────────────────
-- 15. GRANT PERMISSIONS
-- ──────────────────────────────────────────────────────────
GRANT ALL ON public.reports TO authenticated;
GRANT ALL ON public.user_bans TO authenticated;
GRANT ALL ON public.moderation_log TO authenticated;
GRANT ALL ON public.report_notes TO authenticated;
GRANT ALL ON public.comments TO authenticated;

GRANT SELECT ON public.pending_reports_view TO authenticated;
GRANT SELECT ON public.active_bans_view TO authenticated;
GRANT SELECT ON public.moderation_stats_view TO authenticated;
GRANT SELECT ON public.user_violation_history TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_report TO authenticated;
GRANT EXECUTE ON FUNCTION public.ban_user TO authenticated;
GRANT EXECUTE ON FUNCTION public.unban_user TO authenticated;
GRANT EXECUTE ON FUNCTION public.warn_user TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_post TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_post TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_comment TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_comment TO authenticated;
GRANT EXECUTE ON FUNCTION public.action_report TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_report_note TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_report_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_user_banned TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_moderator TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_warning_count TO authenticated;

-- ──────────────────────────────────────────────────────────
-- 16. INITIAL SETUP COMMENTS
-- ──────────────────────────────────────────────────────────

-- Make a user admin (replace with actual user ID after first user is created)
-- UPDATE public.profiles SET is_admin = true WHERE user_id = 'YOUR-ADMIN-USER-ID-HERE';

-- Make a user moderator
-- UPDATE public.profiles SET is_moderator = true WHERE user_id = 'YOUR-MODERATOR-USER-ID-HERE';

-- Optional: Schedule auto-expire bans every hour (requires pg_cron)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- SELECT cron.schedule('expire-bans', '0 * * * *', 'SELECT auto_expire_bans();');

-- ═══════════════════════════════════════════════════════════
-- END OF MODERATION.SQL
-- ═══════════════════════════════════════════════════════════