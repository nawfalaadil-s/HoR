-- ═══════════════════════════════════════════════════════════════════
-- 25 · RLS CORRECTIONS  (targeted · idempotent · safe to re-run)
-- ═══════════════════════════════════════════════════════════════════
-- Two defects confirmed by live testing on 2026-09-26. Each fix is
-- independently idempotent (DROP POLICY IF EXISTS / DROP TRIGGER IF
-- EXISTS + CREATE). No USING(true) / WITH CHECK(true): anonymous and
-- cross-user access stay denied.
--
-- ───────────────────────────────────────────────────────────────────
-- SECTION 1 — MESSAGING BOOTSTRAP CANNOT SELF-START
--
-- Root cause (confirmed live): an authenticated INSERT into
-- public.conversations fails with
--   42501  new row violates row-level security policy for table
--          "conversations"
-- Migrations 09/21/22 only ever created a *SELECT* policy on
-- conversations, so no client can create a conversation and the whole
-- messaging feature is unreachable.
--
-- Migration 23 adds the conversations INSERT policy, but on its own it
-- is NOT sufficient to guarantee a working bootstrap:
--
--   * 23 creates "Participants can add conversation participants" with
--       WITH CHECK ( is_conversation_participant(conversation_id)
--                   AND auth.uid() <> user_id )
--     which cannot be satisfied by the conversation's creator, because
--     the creator is not yet a participant and IS the proposed user_id.
--   * There is no trigger anywhere in 01-24 that inserts the creator
--     into conversation_participants (the only triggers on
--     conversations are BEFORE UPDATE ... updated_at).
--   * So the creator's own first row depends entirely on
--     "Users can join conversations" (WITH CHECK auth.uid() = user_id)
--     created by migration 22 — a policy 23 neither creates nor
--     verifies. If 22 is absent the feature stays dead after applying 23.
--
-- Fix: close the loop with a SECURITY DEFINER trigger that adds the
-- creator as the first participant at conversation-creation time.
-- This is deliberately used INSTEAD of re-adding a self-join policy:
--   WITH CHECK (auth.uid() = user_id) would let ANY authenticated user
--   insert themselves into ANY conversation id they learn, and
--   is_conversation_participant() would then grant them read access to
--   that conversation's messages. The trigger avoids that hole entirely.
--
-- Resulting flow:
--   1. INSERT conversations            -> allowed (policy below)
--   2. AFTER INSERT trigger            -> creator added as participant
--   3. INSERT conversation_participants (other user) -> allowed, creator
--      is now a participant and auth.uid() <> user_id
--   4. INSERT messages                 -> allowed by migration 22's
--      "Participants can send messages" (requires participant)
-- ───────────────────────────────────────────────────────────────────

-- 1a. conversations INSERT (the actual blocker)
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- 1b. participant helper (re-declared identically to 21/22/23 so this
--     file is self-contained)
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

-- 1c. creator -> first participant (SECURITY DEFINER so the insert is
--     not itself re-checked against participant RLS)
CREATE OR REPLACE FUNCTION public.add_conversation_creator_as_participant()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO public.conversation_participants (conversation_id, user_id)
    VALUES (NEW.id, auth.uid())
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS conversations_add_creator_participant ON public.conversations;
CREATE TRIGGER conversations_add_creator_participant
  AFTER INSERT ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.add_conversation_creator_as_participant();

-- 1d. keep 23's participant policies present (recreate idempotently)
DROP POLICY IF EXISTS "Participants can add conversation participants" ON public.conversation_participants;
CREATE POLICY "Participants can add conversation participants"
  ON public.conversation_participants FOR INSERT
  WITH CHECK (
    public.is_conversation_participant(conversation_id)
    AND auth.uid() <> user_id
  );

DROP POLICY IF EXISTS "Users can update their own participation" ON public.conversation_participants;
CREATE POLICY "Users can update their own participation"
  ON public.conversation_participants FOR UPDATE
  USING (auth.uid() = user_id);

-- ───────────────────────────────────────────────────────────────────
-- SECTION 2 — PRIVATE groups / events CANNOT BE CREATED (over-restrictive)
--
-- Confirmed live, same authenticated owner, payload differing only in
-- the privacy flag:
--   INSERT groups  (owner_id = auth.uid(), is_private = false) -> 201
--   INSERT groups  (owner_id = auth.uid(), is_private = true ) -> 403 42501
--   INSERT events  (host_id  = auth.uid(), is_private = false) -> 201
--   INSERT events  (host_id  = auth.uid(), is_private = true ) -> 403 42501
--
-- The live INSERT policies are therefore stricter than the repository
-- definition in 11_groups_events.sql:
--   line 145-147  WITH CHECK (auth.uid() = owner_id)
--   line 242-245  WITH CHECK (auth.uid() = host_id)
-- neither of which references is_private. The rest of the schema
-- clearly intends private groups/events to exist: is_private columns
-- default to false, and "Members can view private groups" /
-- "is_group_member" exist to serve them.
--
-- This is a functional restriction, not a security hole. The fix keeps
-- the owner check, so a user still cannot create a row owned by anyone
-- else, and public creation is unaffected.
-- ───────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.groups;
CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
CREATE POLICY "Authenticated users can create events"
  ON public.events FOR INSERT
  WITH CHECK (auth.uid() = host_id);

-- ═══════════════════════════════════════════════════════════════════
-- END · verify with:
--   SELECT tablename, policyname, cmd, with_check
--   FROM pg_policies
--   WHERE tablename IN ('conversations','conversation_participants',
--                       'groups','events')
--   ORDER BY tablename, cmd;
--
--   SELECT tgname FROM pg_trigger
--   WHERE tgrelid = 'public.conversations'::regclass AND NOT tgisinternal;
--
-- Then re-run the live checks:
--   1. INSERT conversations            {}                      -> 201
--   2. SELECT conversation_participants for that id            -> 1 row (you)
--   3. INSERT conversation_participants (other user)            -> 201
--   4. INSERT messages                 {conversation_id, sender_id, content}
--                                                             -> 201
--   5. INSERT groups / events          is_private = true      -> 201
-- ═══════════════════════════════════════════════════════════════════
