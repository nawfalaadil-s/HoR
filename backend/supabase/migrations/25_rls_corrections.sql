-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 25 · RLS CORRECTIONS (idempotent · confirmed unapplied)
-- ═══════════════════════════════════════════════
-- Confirmed unapplied by live testing:
--   • authenticated INSERT into public.conversations fails 42501
--   • no creator→participant trigger on public.conversations
--   • INSERT into groups/events with is_private=true fails 403
--   • same payload with is_private=false succeeds
--
-- Safe to run repeatedly. No USING(true) / WITH CHECK(true).
-- Idempotent: DROP POLICY IF EXISTS + CREATE per policy.
-- ────────────────────────────────────────────────────────────────────

-- ── 1. CONVERSATIONS — INSERT (authenticated bootstrap)
--    Migration 09 only created a SELECT policy; no INSERT policy existed,
--    so no user could ever create a conversation (403).
--    This is the root cause of the messaging bootstrap failure.
--
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ── 2. CONVERSATION PARTICIPANT — creator can add other participant
--    A creator (who is already a participant via their own row) can add
--    the other participant. Bounded: only current members may add; readers
--    are still gated by the participant-only SELECT policies.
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

-- ── 3. CONVERSATION PARTICIPANT — users can update their own row (last_read_at)
DROP POLICY IF EXISTS "Users can update their own participation" ON public.conversation_participants;
CREATE POLICY "Users can update their own participation"
  ON public.conversation_participants FOR UPDATE
  USING (auth.uid() = user_id);

-- ── 4. GROUPS — private group creation
--    Allow authenticated users to create private groups (is_private = true).
DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.groups;
CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- ── 5. EVENTS — private event creation
--    Allow authenticated users to create private events (is_private = true).
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
CREATE POLICY "Authenticated users can create events"
  ON public.events FOR INSERT
  WITH CHECK (auth.uid() = host_id);

-- ── 6. VERIFICATION QUERIES
-- Run after applying:
--   SELECT schemaname, tablename, policyname, cmd, permissive, qual, with_check
--   FROM pg_policies
--   WHERE tablename IN ('conversations','conversation_participants','groups','events')
--   ORDER BY tablename, cmd;