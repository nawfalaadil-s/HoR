-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 06 · NOTIFICATIONS  (fixed — idempotent)
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.notifications (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  actor_id           UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  type               TEXT NOT NULL CHECK (type IN ('like','comment','friend_request','follow','mention')),
  post_id            UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id         UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  friend_request_id  UUID REFERENCES public.friend_requests(id) ON DELETE CASCADE,
  read               BOOLEAN DEFAULT false,
  created_at         TIMESTAMPTZ DEFAULT now(),
  -- FIX: deduplication key
  UNIQUE NULLS NOT DISTINCT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread  ON public.notifications(user_id, read) WHERE read = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policies are idempotent (DROP IF EXISTS + CREATE)
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can mark own notifications as read" ON public.notifications;
CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- FIX: users can delete/clear their own notifications
DROP POLICY IF EXISTS "Users can delete their own notifications" ON public.notifications;
CREATE POLICY "Users can delete their own notifications"
  ON public.notifications FOR DELETE USING (auth.uid() = user_id);

-- ── Like notification (with dedup) ────────────
CREATE OR REPLACE FUNCTION public.create_like_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type, post_id)
  SELECT p.user_id, NEW.user_id, 'like', NEW.post_id
  FROM public.posts p
  WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_like_insert_notify ON public.likes;
CREATE TRIGGER after_like_insert_notify
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.create_like_notification();

-- ── Comment notification ───────────────────────
CREATE OR REPLACE FUNCTION public.create_comment_notification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, type, post_id, comment_id)
  SELECT p.user_id, NEW.user_id, 'comment', NEW.post_id, NEW.id
  FROM public.posts p
  WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id
  ON CONFLICT (user_id, actor_id, type, post_id, comment_id, friend_request_id)
    DO UPDATE SET created_at = now(), read = false;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_comment_insert_notify ON public.comments;
CREATE TRIGGER after_comment_insert_notify
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.create_comment_notification();

-- ── Friend request notification ────────────────
-- NOTE: function is defined here (not 21/22) so that a fresh 01→06→... run
-- does NOT fail with "trigger function does not exist".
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

DROP TRIGGER IF EXISTS after_friend_request_notify ON public.friend_requests;
CREATE TRIGGER after_friend_request_notify
  AFTER INSERT ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.create_friend_request_notification();

-- ── Enable Realtime (idempotent) ──────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname='public' AND tablename='notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;