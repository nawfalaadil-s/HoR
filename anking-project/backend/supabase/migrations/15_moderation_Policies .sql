-- ═══════════════════════════════════════════════════════════════════════
-- 15_MODERATION_RLS_POLICIES.sql
-- Complete Row Level Security Policies for Moderation System
-- Run this file in Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════════════════

-- ============================================================================
-- SECTION 1: ENABLE RLS ON ALL TABLES
-- ============================================================================

-- Enable RLS on moderation tables
ALTER TABLE IF EXISTS public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_bans ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.moderation_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.report_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.comments ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SECTION 2: DROP EXISTING POLICIES (to avoid conflicts)
-- ============================================================================

-- Drop reports policies
DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.reports;
DROP POLICY IF EXISTS "Moderators can view all reports" ON public.reports;
DROP POLICY IF EXISTS "Moderators can update reports" ON public.reports;
DROP POLICY IF EXISTS "Moderators can delete reports" ON public.reports;
DROP POLICY IF EXISTS "Admins can delete reports" ON public.reports;

-- Drop user_bans policies
DROP POLICY IF EXISTS "Moderators manage bans" ON public.user_bans;
DROP POLICY IF EXISTS "Users can view their own bans" ON public.user_bans;
DROP POLICY IF EXISTS "Admins manage bans" ON public.user_bans;

-- Drop moderation_log policies
DROP POLICY IF EXISTS "Moderators can view moderation log" ON public.moderation_log;
DROP POLICY IF EXISTS "Only admins can insert moderation log" ON public.moderation_log;

-- Drop report_notes policies
DROP POLICY IF EXISTS "Moderators can manage report notes" ON public.report_notes;
DROP POLICY IF EXISTS "Admins can manage report notes" ON public.report_notes;

-- Drop comments policies (if they exist)
DROP POLICY IF EXISTS "Users can view non-removed comments" ON public.comments;
DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
DROP POLICY IF EXISTS "Users can update own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON public.comments;
DROP POLICY IF EXISTS "Moderators can view all comments" ON public.comments;

-- ============================================================================
-- SECTION 3: REPORTS TABLE POLICIES
-- ============================================================================

-- Policy 1: Any authenticated user can create a report
CREATE POLICY "Users can create reports"
  ON public.reports
  FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

-- Policy 2: Users can view their own reports
CREATE POLICY "Users can view their own reports"
  ON public.reports
  FOR SELECT
  USING (auth.uid() = reporter_id);

-- Policy 3: Moderators and admins can view all reports
CREATE POLICY "Moderators can view all reports"
  ON public.reports
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- Policy 4: Moderators and admins can update reports
CREATE POLICY "Moderators can update reports"
  ON public.reports
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- Policy 5: Only admins can delete reports
CREATE POLICY "Admins can delete reports"
  ON public.reports
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND is_admin = true
    )
  );

-- ============================================================================
-- SECTION 4: USER BANS TABLE POLICIES
-- ============================================================================

-- Policy 1: Moderators and admins can manage bans (SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Moderators manage bans"
  ON public.user_bans
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- Policy 2: Users can view their own ban records
CREATE POLICY "Users can view their own bans"
  ON public.user_bans
  FOR SELECT
  USING (auth.uid() = user_id);

-- ============================================================================
-- SECTION 5: MODERATION LOG TABLE POLICIES
-- ============================================================================

-- Policy 1: Moderators and admins can view the moderation log
CREATE POLICY "Moderators can view moderation log"
  ON public.moderation_log
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- Policy 2: Only moderators and admins can insert into moderation log
CREATE POLICY "Moderators can insert moderation log"
  ON public.moderation_log
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- ============================================================================
-- SECTION 6: REPORT NOTES TABLE POLICIES
-- ============================================================================

-- Policy 1: Moderators and admins can manage report notes (ALL operations)
CREATE POLICY "Moderators can manage report notes"
  ON public.report_notes
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- ============================================================================
-- SECTION 7: COMMENTS TABLE POLICIES (Enhanced for moderation)
-- ============================================================================

-- Policy 1: Users can view non-removed comments
CREATE POLICY "Users can view non-removed comments"
  ON public.comments
  FOR SELECT
  USING (
    is_removed = false 
    OR auth.uid() = user_id 
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );

-- Policy 2: Users can create comments
CREATE POLICY "Users can create comments"
  ON public.comments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy 3: Users can update their own comments
CREATE POLICY "Users can update own comments"
  ON public.comments
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy 4: Users can delete their own comments
CREATE POLICY "Users can delete own comments"
  ON public.comments
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- SECTION 8: POSTS TABLE POLICIES (Update to handle removed posts)
-- ============================================================================

-- Drop existing posts policies if they conflict
DROP POLICY IF EXISTS "Published posts viewable by everyone" ON public.posts;
DROP POLICY IF EXISTS "Published posts viewable" ON public.posts;
DROP POLICY IF EXISTS "Users can view published posts" ON public.posts;

-- Create updated posts policy that hides removed content
CREATE POLICY "Users can view published posts"
  ON public.posts
  FOR SELECT
  USING (
    is_draft = false 
    AND is_archived = false 
    AND (
      is_removed = false 
      OR auth.uid() = user_id 
      OR EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid() 
        AND (is_admin = true OR is_moderator = true)
      )
    )
  );

-- ============================================================================
-- SECTION 9: VERIFICATION QUERIES
-- ============================================================================

-- This will show all policies that were created
DO $$
DECLARE
  policy_count INTEGER;
  table_name TEXT;
BEGIN
  RAISE NOTICE '╔══════════════════════════════════════════════════════════════╗';
  RAISE NOTICE '║           MODERATION RLS POLICIES INSTALLED                  ║';
  RAISE NOTICE '╚══════════════════════════════════════════════════════════════╝';
  
  FOR table_name IN (SELECT unnest(ARRAY['reports', 'user_bans', 'moderation_log', 'report_notes', 'comments']))
  LOOP
    SELECT COUNT(*) INTO policy_count 
    FROM pg_policies 
    WHERE tablename = table_name AND schemaname = 'public';
    
    RAISE NOTICE '✅ %: % policies active', table_name, policy_count;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE 'Total policies created: %', (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('reports', 'user_bans', 'moderation_log', 'report_notes', 'comments'));
END $$;

-- ============================================================================
-- SECTION 10: GRANT PERMISSIONS
-- ============================================================================

-- Grant table permissions to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_bans TO authenticated;
GRANT SELECT, INSERT ON public.moderation_log TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;

-- Grant sequence permissions if any sequences exist
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- SECTION 11: TEST FUNCTIONS (Optional - uncomment to test)
-- ============================================================================

-- Test function to check if current user is moderator
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOT '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE 'TEST: Current User Permissions';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  
  IF public.is_moderator(auth.uid()) THEN
    RAISE NOTICE '✅ Current user has MODERATOR privileges';
  ELSE
    RAISE NOTICE '⚠️ Current user does NOT have moderator privileges';
    RAISE NOTICE '   Run: UPDATE profiles SET is_moderator = true WHERE user_id = auth.uid();';
  END IF;
  
  IF public.is_user_banned(auth.uid()) THEN
    RAISE NOTICE '⚠️ Current user is BANNED';
  ELSE
    RAISE NOTICE '✅ Current user is NOT banned';
  END IF;
END $$;

-- ============================================================================
-- SECTION 12: HOW TO MAKE A USER ADMIN OR MODERATOR
-- ============================================================================

-- Instructions:
-- To make your user an ADMIN (full permissions):
-- UPDATE public.profiles SET is_admin = true, is_moderator = true WHERE user_id = 'YOUR-USER-ID-HERE';

-- To make your user a MODERATOR (can moderate but not permanent bans):
-- UPDATE public.profiles SET is_moderator = true WHERE user_id = 'YOUR-USER-ID-HERE';

-- To find your user ID:
-- SELECT id, email, username FROM auth.users LIMIT 5;

-- ============================================================================
-- END OF RLS POLICIES
-- ============================================================================