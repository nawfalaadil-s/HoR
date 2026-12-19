-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 16 · CASSIE AI CHAT HISTORY
-- ═══════════════════════════════════════════════

-- Store Cassie AI conversations with full history
CREATE TABLE public.cassie_conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title       TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.cassie_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.cassie_conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content         TEXT NOT NULL,
  tokens_used     INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_cassie_conversations_user ON public.cassie_conversations(user_id, updated_at DESC);
CREATE INDEX idx_cassie_messages_conversation ON public.cassie_messages(conversation_id, created_at ASC);

-- Enable RLS
ALTER TABLE public.cassie_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cassie_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own conversations
CREATE POLICY "Users can view own conversations"
  ON public.cassie_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own conversations"
  ON public.cassie_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON public.cassie_conversations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
  ON public.cassie_conversations FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own messages"
  ON public.cassie_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cassie_conversations cc
      WHERE cc.id = conversation_id AND cc.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in own conversations"
  ON public.cassie_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cassie_conversations cc
      WHERE cc.id = conversation_id AND cc.user_id = auth.uid()
    )
  );

-- Auto-update conversation timestamp on new message
CREATE TRIGGER cassie_conversations_updated_at
  BEFORE UPDATE ON public.cassie_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.bump_cassie_conversation_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.cassie_conversations SET updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER cassie_messages_bump_conversation
  AFTER INSERT ON public.cassie_messages
  FOR EACH ROW EXECUTE FUNCTION public.bump_cassie_conversation_updated_at();

-- Function to get conversation with messages
CREATE OR REPLACE FUNCTION public.get_cassie_conversation(p_conversation_id UUID)
RETURNS TABLE (
  conversation_id UUID,
  conversation_title TEXT,
  message_id UUID,
  role TEXT,
  content TEXT,
  created_at TIMESTAMPTZ
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cc.id,
    cc.title,
    cm.id,
    cm.role,
    cm.content,
    cm.created_at
  FROM public.cassie_conversations cc
  LEFT JOIN public.cassie_messages cm ON cm.conversation_id = cc.id
  WHERE cc.id = p_conversation_id AND cc.user_id = auth.uid()
  ORDER BY cm.created_at ASC;
END;
$$;
