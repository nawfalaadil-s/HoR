-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 17 · CASSIE CHATS (backend proxy table)
-- user_id is NULL for unauthenticated (guest) sessions
-- ═══════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.cassie_chats (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NULL,                              -- NULL = guest
  session_id  TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cassie_chats_session
  ON public.cassie_chats (session_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_cassie_chats_user
  ON public.cassie_chats (user_id, created_at ASC)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.cassie_chats ENABLE ROW LEVEL SECURITY;

-- Service-role key (used by Django backend) bypasses RLS.
-- Authenticated users can read their own rows via anon key.
CREATE POLICY "Users view own chats"
  ON public.cassie_chats FOR SELECT
  USING (auth.uid() = user_id);
