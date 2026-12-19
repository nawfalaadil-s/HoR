-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════
-- COMPLETE MODERATION SYSTEM v2.1 (Supabase Compatible)
-- Fixed: Added column existence checks
-- ═══════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────
-- 1. EXTEND PROFILES TABLE (Safe - checks existence)
-- ──────────────────────────────────────────────────────────
DO $$ 
BEGIN
  -- Add columns if they don't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_banned') THEN
    ALTER TABLE public.profiles ADD COLUMN is_banned BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'ban_reason') THEN
    ALTER TABLE public.profiles ADD COLUMN ban_reason TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_moderator') THEN
    ALTER TABLE public.profiles ADD COLUMN is_moderator BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'warning_count') THEN
    ALTER TABLE public.profiles ADD COLUMN warning_count INT DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'last_warning_at') THEN
    ALTER TABLE public.profiles ADD COLUMN last_warning_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'report_count') THEN
    ALTER TABLE public.profiles ADD COLUMN report_count INT DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'total_reports_received') THEN
    ALTER TABLE public.profiles ADD COLUMN total_reports_received INT DEFAULT 0;
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────
-- 2. EXTEND POSTS TABLE (Safe - checks existence)
-- ──────────────────────────────────────────────────────────
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'is_removed') THEN
    ALTER TABLE public.posts ADD COLUMN is_removed BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'removed_reason') THEN
    ALTER TABLE public.posts ADD COLUMN removed_reason TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'removed_by') THEN
    ALTER TABLE public.posts ADD COLUMN removed_by UUID REFERENCES public.profiles(user_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'removed_at') THEN
    ALTER TABLE public.posts ADD COLUMN removed_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'report_count') THEN
    ALTER TABLE public.posts ADD COLUMN report_count INT DEFAULT 0;
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────
-- 3. CREATE COMMENTS TABLE (if not exists) + ADD MISSING COLUMNS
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

-- Add moderation columns to existing comments table (created by migration 04)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'is_removed') THEN
    ALTER TABLE public.comments ADD COLUMN is_removed BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'removed_reason') THEN
    ALTER TABLE public.comments ADD COLUMN removed_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'removed_by') THEN
    ALTER TABLE public.comments ADD COLUMN removed_by UUID REFERENCES public.profiles(user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'removed_at') THEN
    ALTER TABLE public.comments ADD COLUMN removed_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comments' AND column_name = 'report_count') THEN
    ALTER TABLE public.comments ADD COLUMN report_count INT DEFAULT 0;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_comments_post ON public.comments(post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_user ON public.comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_removed ON public.comments(is_removed);

-- Comments RLS (safe to run multiple times)
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'comments' AND policyname = 'Users can view non-removed comments') THEN
    CREATE POLICY "Users can view non-removed comments" ON public.comments FOR SELECT
      USING (is_removed = false OR auth.uid() = user_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'comments' AND policyname = 'Users can create comments') THEN
    CREATE POLICY "Users can create comments" ON public.comments FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'comments' AND policyname = 'Users can update own comments') THEN
    CREATE POLICY "Users can update own comments" ON public.comments FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'comments' AND policyname = 'Users can delete own comments') THEN
    CREATE POLICY "Users can delete own comments" ON public.comments FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────
-- 4. REPORTS TABLE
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
  priority            INT DEFAULT 1,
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

CREATE INDEX IF NOT EXISTS idx_reports_status_priority ON public.reports(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_post ON public.reports(reported_post_id);
CREATE INDEX IF NOT EXISTS idx_reports_user ON public.reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_reports_comment ON public.reports(reported_comment_id);
CREATE INDEX IF NOT EXISTS idx_reports_created ON public.reports(created_at DESC);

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
CREATE INDEX IF NOT EXISTS idx_user_bans_active ON public.user_bans(user_id);

-- ──────────────────────────────────────────────────────────
-- 6. MODERATION AUDIT LOG
-- ──────────────────────────────────────────────────────────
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

-- ──────────────────────────────────────────────────────────
-- 7. REPORT NOTES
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

-- ──────────────────────────────────────────────────────────
-- 8. UPDATED_AT TRIGGER FUNCTION
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to reports
DROP TRIGGER IF EXISTS update_reports_updated_at ON public.reports;
CREATE TRIGGER update_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Apply trigger to comments
DROP TRIGGER IF EXISTS update_comments_updated_at ON public.comments;
CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ──────────────────────────────────────────────────────────
-- 9. ROW LEVEL SECURITY POLICIES
-- ──────────────────────────────────────────────────────────

-- Reports RLS
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'reports' AND policyname = 'Users can create reports') THEN
    CREATE POLICY "Users can create reports" ON public.reports FOR INSERT
      WITH CHECK (auth.uid() = reporter_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'reports' AND policyname = 'Users can view their own reports') THEN
    CREATE POLICY "Users can view their own reports" ON public.reports FOR SELECT
      USING (auth.uid() = reporter_id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'reports' AND policyname = 'Moderators can view all reports') THEN
    CREATE POLICY "Moderators can view all reports" ON public.reports FOR SELECT
      USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)));
  END IF;
END $$;

-- User Bans RLS
ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_bans' AND policyname = 'Moderators manage bans') THEN
    CREATE POLICY "Moderators manage bans" ON public.user_bans FOR ALL
      USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND (is_admin = true OR is_moderator = true)));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_bans' AND policyname = 'Users can view their own bans') THEN
    CREATE POLICY "Users can view their own bans" ON public.user_bans FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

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

-- Check if user is moderator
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

-- ──────────────────────────────────────────────────────────
-- 11. MAIN MODERATION FUNCTIONS
-- ──────────────────────────────────────────────────────────

-- Create a report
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
  
  -- Set priority based on reason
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
  
  -- Update report counts
  IF p_user_id IS NOT NULL THEN
    UPDATE public.profiles SET total_reports_received = total_reports_received + 1 WHERE user_id = p_user_id;
  ELSIF p_post_id IS NOT NULL THEN
    UPDATE public.posts SET report_count = report_count + 1 WHERE id = p_post_id;
  ELSIF p_comment_id IS NOT NULL THEN
    UPDATE public.comments SET report_count = report_count + 1 WHERE id = p_comment_id;
  END IF;
  
  RETURN v_report_id;
END;
$$;

-- Ban a user (simplified version to avoid errors)
CREATE OR REPLACE FUNCTION public.ban_user(
  p_user_id UUID,
  p_reason TEXT,
  p_permanent BOOLEAN DEFAULT false,
  p_expires_at TIMESTAMPTZ DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check if moderator
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Check if permanent and admin
  IF p_permanent = true AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_mod_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Only admins can issue permanent bans';
  END IF;
  
  -- Set expiration if not set
  IF NOT p_permanent AND p_expires_at IS NULL THEN
    p_expires_at := now() + interval '7 days';
  END IF;
  
  -- Ban user
  UPDATE public.profiles SET is_banned = true, ban_reason = p_reason WHERE user_id = p_user_id;
  
  -- Insert ban record
  INSERT INTO public.user_bans (user_id, banned_by, reason, is_permanent, expires_at)
  VALUES (p_user_id, v_mod_id, p_reason, p_permanent, p_expires_at);
  
  -- Log action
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

-- Prevent banned users from creating content
CREATE OR REPLACE FUNCTION public.check_user_not_banned()
RETURNS TRIGGER AS $$
BEGIN
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Your account has been banned';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply ban check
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

-- ──────────────────────────────────────────────────────────
-- 12. UPDATE POSTS RLS (Safe version)
-- ──────────────────────────────────────────────────────────

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Published posts viewable by everyone" ON public.posts;
DROP POLICY IF EXISTS "Published posts viewable" ON public.posts;

-- Create new policy
CREATE POLICY "Published posts viewable" ON public.posts FOR SELECT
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
-- 13. MODERATION DASHBOARD VIEWS
-- ──────────────────────────────────────────────────────────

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

-- ──────────────────────────────────────────────────────────
-- 14. GRANT PERMISSIONS (Least-privilege: SELECT & INSERT only)
--     UPDATE/DELETE handled via RLS policies and SECURITY DEFINER functions
-- ──────────────────────────────────────────────────────────
GRANT SELECT, INSERT ON public.reports TO authenticated;
GRANT SELECT ON public.user_bans TO authenticated;
GRANT SELECT, INSERT ON public.moderation_log TO authenticated;
GRANT SELECT, INSERT ON public.comments TO authenticated;
GRANT SELECT, INSERT ON public.report_notes TO authenticated;

GRANT SELECT ON public.pending_reports_view TO authenticated;
GRANT SELECT ON public.active_bans_view TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_report TO authenticated;
GRANT EXECUTE ON FUNCTION public.ban_user TO authenticated;
GRANT EXECUTE ON FUNCTION public.unban_user TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_post TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_post TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_user_banned TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_moderator TO authenticated;

-- ═══════════════════════════════════════════════════════════
-- END OF FIXED MODERATION.SQL
-- ═══════════════════════════════════════════════════════════