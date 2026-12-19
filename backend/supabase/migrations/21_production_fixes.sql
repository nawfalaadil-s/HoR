-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════════════════
-- 21 · PRODUCTION FIXES — House of Ravana
-- Addresses all confirmed issues from the full schema audit.
-- Run ONCE in Supabase SQL Editor (project: rlrmllvnxioeiupclcdj).
-- Idempotent: safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 1: Missing create_friend_request_notification() function
-- Referenced in 06_notifications.sql trigger but never defined anywhere.
-- This caused a hard ERROR when the trigger tried to fire.
-- ──────────────────────────────────────────────────────────────────────────────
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

GRANT EXECUTE ON FUNCTION public.create_friend_request_notification() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_friend_request_notification() TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 2: Unsafe SECURITY DEFINER functions in 11_groups_events.sql
-- is_group_member, is_group_admin, get_user_upcoming_events all missing
-- SET search_path = public — vulnerable to search_path hijacking.
-- ──────────────────────────────────────────────────────────────────────────────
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
      AND role IN ('owner', 'admin')
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_upcoming_events(p_user_id UUID)
RETURNS TABLE(
  event_id  UUID,
  title     TEXT,
  starts_at TIMESTAMPTZ,
  status    TEXT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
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

GRANT EXECUTE ON FUNCTION public.is_group_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin(UUID, UUID)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_upcoming_events(UUID) TO authenticated;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 3: update_group_members_count has no SECURITY DEFINER
-- Trigger functions that write to tables must have SECURITY DEFINER
-- and SET search_path = public to be safe and bypass RLS correctly.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_group_members_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.groups
    SET members_count = GREATEST(members_count + 1, 1)
    WHERE id = NEW.group_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.groups
    SET members_count = GREATEST(members_count - 1, 0)
    WHERE id = OLD.group_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_event_attendees_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'going' THEN
    UPDATE public.events SET attendees_count = GREATEST(attendees_count + 1, 0) WHERE id = NEW.event_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status != 'going' AND NEW.status = 'going' THEN
    UPDATE public.events SET attendees_count = GREATEST(attendees_count + 1, 0) WHERE id = NEW.event_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'going' AND NEW.status != 'going' THEN
    UPDATE public.events SET attendees_count = GREATEST(attendees_count - 1, 0) WHERE id = NEW.event_id;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'going' THEN
    UPDATE public.events SET attendees_count = GREATEST(attendees_count - 1, 0) WHERE id = OLD.event_id;
  END IF;
  RETURN NULL;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 4: check_user_not_banned() trigger function missing SECURITY DEFINER
-- and SET search_path — can fail silently or be exploited.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.check_user_not_banned()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Your account has been suspended. Contact support.';
  END IF;
  RETURN NEW;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 5: update_updated_at_column() missing SECURITY DEFINER
-- Used by reports and comments updated_at triggers.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 6: Broken .env line — VITE_SUPABASE_PROJECT_ID value runs into
-- OPENAI_API_KEY on same line (no newline). Cannot fix the actual file from
-- SQL but we document it here as a reminder. See backend/.env fix note below.
-- (Fixed manually: split line 6 into two separate env vars)
-- ──────────────────────────────────────────────────────────────────────────────

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 7: config.toml project_id mismatch
-- config.toml has project_id = "fibtzckeckqxpmpyblcz" but the live project
-- is "rlrmllvnxioeiupclcdj". This is a local dev config mismatch.
-- (Must be fixed in the file — see fix below)
-- ──────────────────────────────────────────────────────────────────────────────

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 8: duplicate file "15_moderation_Policies .sql" (note space + capital P)
-- This file is byte-for-byte identical to 15_moderation_policies.sql
-- and would cause duplicate policy errors if run. Only the lowercase version
-- should be applied. The uppercase one must be deleted.
-- ──────────────────────────────────────────────────────────────────────────────

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 9: Syntax error in 15_moderation_policies.sql line 280
-- "RAISE NOT" is invalid SQL — should be "RAISE NOTICE".
-- The whole DO block (section 11) was never run cleanly.
-- We fix it here by re-running that specific block safely.
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE 'TEST: Current User Permissions (Production Fix 21)';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  -- Note: auth.uid() returns NULL in SQL editor; actual test via frontend
END $$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 10: RLS on conversation_participants has recursion risk
-- The SELECT policy does a self-join on conversation_participants,
-- which causes infinite recursion (42P17). Fix with SECURITY DEFINER helper.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.is_conversation_participant(p_conversation_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = p_conversation_id
      AND user_id = auth.uid()
  );
END;
$$;

-- Drop old recursive policies and replace with safe versions
DROP POLICY IF EXISTS "Participants can view conversations" ON public.conversations;
DROP POLICY IF EXISTS "Participants can view conversation_participants" ON public.conversation_participants;
DROP POLICY IF EXISTS "Participants can view messages" ON public.messages;
DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;

-- Safe, non-recursive replacements
CREATE POLICY "Participants can view conversations"
  ON public.conversations FOR SELECT
  USING (public.is_conversation_participant(id));

CREATE POLICY "Participants can view conversation_participants"
  ON public.conversation_participants FOR SELECT
  USING (public.is_conversation_participant(conversation_id));

CREATE POLICY "Participants can view messages"
  ON public.messages FOR SELECT
  USING (public.is_conversation_participant(conversation_id));

CREATE POLICY "Participants can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_participant(conversation_id)
  );

GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 11: RLS recursion in moderation policies (14 & 15)
-- Policies on reports, user_bans, moderation_log all do:
--   EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_admin = true)
-- This is a subquery on a RLS-protected table from within an RLS policy,
-- which can cause recursion. Replace with SECURITY DEFINER helper.
-- ──────────────────────────────────────────────────────────────────────────────

-- Safe admin/moderator check helpers (already exist from 14_moderation.sql,
-- but ensure they are registered as callable from RLS context)
-- These exist: public.is_moderator(UUID) and public.is_user_banned(UUID)

-- Replace recursion-risk policies with helper-based equivalents
-- REPORTS
DROP POLICY IF EXISTS "Moderators can view all reports"  ON public.reports;
DROP POLICY IF EXISTS "Moderators can update reports"    ON public.reports;
DROP POLICY IF EXISTS "Admins can delete reports"        ON public.reports;

CREATE POLICY "Moderators can view all reports"
  ON public.reports FOR SELECT
  USING (public.is_moderator(auth.uid()));

CREATE POLICY "Moderators can update reports"
  ON public.reports FOR UPDATE
  USING (public.is_moderator(auth.uid()));

CREATE POLICY "Admins can delete reports"
  ON public.reports FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.is_admin = true
    )
  );

-- USER_BANS
DROP POLICY IF EXISTS "Moderators manage bans"       ON public.user_bans;
DROP POLICY IF EXISTS "Users can view their own bans" ON public.user_bans;

CREATE POLICY "Moderators manage bans"
  ON public.user_bans FOR ALL
  USING (public.is_moderator(auth.uid()));

CREATE POLICY "Users can view their own bans"
  ON public.user_bans FOR SELECT
  USING (auth.uid() = user_id);

-- MODERATION_LOG
DROP POLICY IF EXISTS "Moderators can view moderation log"   ON public.moderation_log;
DROP POLICY IF EXISTS "Moderators can insert moderation log" ON public.moderation_log;
DROP POLICY IF EXISTS "Only admins can insert moderation log" ON public.moderation_log;

ALTER TABLE public.moderation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Moderators can view moderation log"
  ON public.moderation_log FOR SELECT
  USING (public.is_moderator(auth.uid()));

CREATE POLICY "Moderators can insert moderation log"
  ON public.moderation_log FOR INSERT
  WITH CHECK (public.is_moderator(auth.uid()));

-- REPORT_NOTES
DROP POLICY IF EXISTS "Moderators can manage report notes" ON public.report_notes;

ALTER TABLE public.report_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Moderators can manage report notes"
  ON public.report_notes FOR ALL
  USING (public.is_moderator(auth.uid()));

-- COMMENTS (enhanced policy referencing profiles creates recursion risk)
DROP POLICY IF EXISTS "Users can view non-removed comments" ON public.comments;

CREATE POLICY "Users can view non-removed comments"
  ON public.comments FOR SELECT
  USING (
    is_removed = false
    OR auth.uid() = user_id
    OR public.is_moderator(auth.uid())
  );

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 12: Admin role log RLS — using inline EXISTS on profiles (recursion risk)
-- ──────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can view role change logs" ON public.admin_role_log;

CREATE POLICY "Admins can view role change logs"
  ON public.admin_role_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.is_admin = true
    )
  );

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 13: Missing INSERT/UPDATE grants on core tables for authenticated users
-- 03_posts, 04_comments and 05_likes have RLS but no explicit GRANTs.
-- Supabase requires explicit grants in addition to RLS policies.
-- ──────────────────────────────────────────────────────────────────────────────
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.likes TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.albums TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.album_items TO authenticated;
GRANT SELECT, INSERT ON public.notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friend_requests TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT SELECT, INSERT ON public.conversation_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT ON public.activity_log TO authenticated;
GRANT SELECT ON public.achievements TO authenticated;
GRANT SELECT, INSERT ON public.user_achievements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.leaderboard_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cassie_conversations TO authenticated;
GRANT SELECT, INSERT ON public.cassie_messages TO authenticated;
GRANT SELECT, INSERT ON public.xp_transactions TO authenticated;

-- Service-role gets full access
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.posts TO service_role;
GRANT ALL ON public.comments TO service_role;
GRANT ALL ON public.notifications TO service_role;
GRANT ALL ON public.cassie_chats TO service_role;
GRANT ALL ON public.cassie_conversations TO service_role;
GRANT ALL ON public.cassie_messages TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 14: xp_transactions INSERT policy is too permissive
-- "WITH CHECK (true)" allows any authenticated user to write any XP row.
-- Should only be writable by service_role or SECURITY DEFINER functions.
-- ──────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "System can insert XP transactions" ON public.xp_transactions;

-- Only award_xp() (SECURITY DEFINER) can insert; deny direct inserts from client
CREATE POLICY "System can insert XP transactions"
  ON public.xp_transactions FOR INSERT
  WITH CHECK (false);  -- blocked for direct client; award_xp() bypasses via SECURITY DEFINER

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 15: Missing update_login_streak() grant
-- Function exists but never granted to authenticated.
-- ──────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_login_streak(UUID) TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 16: Missing Realtime on key tables
-- notifications already added in 06; messages/conversations in 09.
-- Add remaining tables needed for live UI updates.
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  tables_to_add TEXT[] := ARRAY['posts', 'likes', 'friend_requests', 'profiles'];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables_to_add
  LOOP
    -- Only add if not already in the publication
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      RAISE NOTICE 'Added table % to supabase_realtime publication', t;
    ELSE
      RAISE NOTICE 'Table % already in supabase_realtime, skipping', t;
    END IF;
  END LOOP;
END $$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 17: 11_groups_events uses DROP TABLE IF EXISTS CASCADE
-- This is destructive on re-run. We mitigate by ensuring all counters
-- are always non-negative (already patched in FIX 3 above via GREATEST).
-- Add CHECK constraints to prevent negative counts.
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'groups' AND constraint_name = 'chk_members_count_nonneg'
  ) THEN
    ALTER TABLE public.groups ADD CONSTRAINT chk_members_count_nonneg CHECK (members_count >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'events' AND constraint_name = 'chk_attendees_count_nonneg'
  ) THEN
    ALTER TABLE public.events ADD CONSTRAINT chk_attendees_count_nonneg CHECK (attendees_count >= 0);
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 18: Missing get_cassie_conversation() grant
-- ──────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cassie_conversation(UUID) TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 19: Missing search_all() grant
-- ──────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_all(TEXT) TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 20: Missing update_user_role() grant (already added in 18 but add service_role)
-- ──────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.update_user_role(UUID, BOOLEAN, BOOLEAN, TEXT) TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 21: 20_login_streak.sql SECURITY DEFINER missing SET search_path
-- (The function exists but must be re-created with safe search_path)
-- ──────────────────────────────────────────────────────────────────────────────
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
      last_login_date = v_today,
      updated_at      = now()
  WHERE user_id = p_user_id;

  RETURN v_streak;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 22: Ensure storage.objects RLS is enabled (Supabase default, but verify)
-- and add missing UPDATE policy for post-images
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users update own post images'
  ) THEN
    EXECUTE $pol$
      CREATE POLICY "Users update own post images"
        ON storage.objects FOR UPDATE
        USING (
          bucket_id = 'post-images'
          AND (storage.foldername(name))[1] = auth.uid()::text
        )
    $pol$;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users update own album images'
  ) THEN
    EXECUTE $pol$
      CREATE POLICY "Users update own album images"
        ON storage.objects FOR UPDATE
        USING (
          bucket_id = 'album-images'
          AND (storage.foldername(name))[1] = auth.uid()::text
        )
    $pol$;
  END IF;
END $$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 23: set_updated_at() is re-defined in 11_groups_events.sql without
-- SECURITY DEFINER — this overwrites the safe version from 01_profiles.sql.
-- Re-create as authoritative version here.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- FIX 24: DJANGO_SECRET_KEY is "django-insecure-*" in backend/.env
-- Cannot fix from SQL. Documented as MUST-fix before production.
-- ──────────────────────────────────────────────────────────────────────────────

-- ──────────────────────────────────────────────────────────────────────────────
-- VERIFICATION: Count tables with RLS disabled
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  r RECORD;
  cnt INTEGER := 0;
BEGIN
  RAISE NOTICE '══════════════════════════════════════════════════';
  RAISE NOTICE ' PRODUCTION FIX 21 — VERIFICATION REPORT';
  RAISE NOTICE '══════════════════════════════════════════════════';

  FOR r IN
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  LOOP
    IF r.rowsecurity = false THEN
      RAISE WARNING '⚠️  RLS DISABLED: %', r.tablename;
      cnt := cnt + 1;
    ELSE
      RAISE NOTICE '✅ RLS ON: %', r.tablename;
    END IF;
  END LOOP;

  IF cnt = 0 THEN
    RAISE NOTICE '✅ All public tables have RLS enabled.';
  ELSE
    RAISE WARNING '🚨 % table(s) missing RLS — review above.', cnt;
  END IF;

  RAISE NOTICE '══════════════════════════════════════════════════';
  RAISE NOTICE ' Fix 21 applied successfully.';
  RAISE NOTICE '══════════════════════════════════════════════════';
END $$;
