-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 02 · FRIEND REQUESTS  (fixed)
-- ═══════════════════════════════════════════════

CREATE TABLE public.friend_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status      TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected')) DEFAULT 'pending',
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (sender_id, receiver_id),
  -- FIX: prevent self-requests
  CONSTRAINT no_self_request CHECK (sender_id != receiver_id)
);

CREATE INDEX idx_friend_requests_sender   ON public.friend_requests(sender_id);
CREATE INDEX idx_friend_requests_receiver ON public.friend_requests(receiver_id, status);
CREATE INDEX idx_friend_requests_status   ON public.friend_requests(status);

ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own friend requests"
  ON public.friend_requests FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can send friend requests"
  ON public.friend_requests FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Receivers can accept/reject requests"
  ON public.friend_requests FOR UPDATE
  USING (auth.uid() = receiver_id);

-- FIX: senders can cancel their own pending request
CREATE POLICY "Senders can cancel pending requests"
  ON public.friend_requests FOR DELETE
  USING (auth.uid() = sender_id AND status = 'pending');

CREATE TRIGGER friend_requests_updated_at
  BEFORE UPDATE ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- NOTE: create_friend_request_notification() is defined in 06_notifications.sql
-- after the notifications table is created. The trigger is also added there.
