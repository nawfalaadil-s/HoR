-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════
-- 23 · FIX POSTS + MESSAGING RLS  (targeted · idempotent)
-- ═══════════════════════════════════════════════════════════════════
-- Scope: the two confirmed production RLS blockers only.
--   • public.posts            — ensure the per-owner INSERT policy exists
--                                (migration 03's canonical definition).
--   • public.conversations    — missing INSERT policy → every bootstrap
--                                INSERT failed with 42501 RLS. Add an
--                                authenticated-only INSERT policy.
--   • public.conversation_participants — add participant policies needed
--                                to actually USE a conversation from the
--                                client (bootstrap the other participant,
--                                mark-as-read last_read_at).
--
-- Deliberately NOT touched: migration 19 / Likes / XP, notifications,
-- profiles.is_admin, moderation tables, or any working policy.
--
-- Safe to run repeatedly (DROP POLICY IF EXISTS + CREATE per policy).
-- NO USING(true) / WITH CHECK(true); anonymous stays denied.
-- ───────────────────────────────────────────────────────────────────

-- ───────────────────────────────────────────────────────────────────
-- 1. POSTS — INSERT (own posts only)
--    Root cause of the recorded `posts` INSERT 403: deployed DBs ran
--    without the per-owner INSERT policy (or with a mismatched one).
--    Re-creates migration 03's canonical definition idempotently.
-- ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can insert their own posts" ON public.posts;
CREATE POLICY "Users can insert their own posts"
  ON public.posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ───────────────────────────────────────────────────────────────────
-- 2. CONVERSATIONS — INSERT (authenticated bootstrap)
--    Migration 09 only created a SELECT policy; 21/22 never added an
--    INSERT policy, so no user could ever create a conversation (403).
-- ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ───────────────────────────────────────────────────────────────────
-- 3. CONVERSATION PARTICIPANTS — secure bootstrap + usage
--    (a) Creator (already a participant) can add the other participant.
--        Bounded: only current members may add; readers are still gated
--        by the participant-only SELECT policies.
-- ───────────────────────────────────────────────────────────────────

-- Participant helper (re-declared identically to migrations 21/22 so
-- this file is self-contained on databases missing the hardening pass).
CREATE OR REPLACE FUNCTION public.is_conversation_participant(p_conversation_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = p_conversation_id AND user_id = auth.uid()
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO service_role;

DROP POLICY IF EXISTS "Participants can add conversation participants" ON public.conversation_participants;
CREATE POLICY "Participants can add conversation participants"
  ON public.conversation_participants FOR INSERT
  WITH CHECK (
    public.is_conversation_participant(conversation_id)
    AND auth.uid() <> user_id
  );

-- (b) Participants can update their own row (mark-as-read last_read_at).
DROP POLICY IF EXISTS "Users can update their own participation" ON public.conversation_participants;
CREATE POLICY "Users can update their own participation"
  ON public.conversation_participants FOR UPDATE
  USING (auth.uid() = user_id);

-- ═══════════════════════════════════════════════════════════════════
-- END · verify with:
--   SELECT schemaname, tablename, policyname, cmd, permissive, qual, with_check
--   FROM pg_policies
--   WHERE tablename IN ('posts','conversations','conversation_participants')
--   ORDER BY tablename, cmd;
-- ═══════════════════════════════════════════════════════════════════