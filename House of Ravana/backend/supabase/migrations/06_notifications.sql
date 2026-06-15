-- ═══════════════════════════════════════════════
-- 06 · NOTIFICATIONS  (fixed)
-- ═══════════════════════════════════════════════

CREATE TABLE public.notifications (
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

CREATE INDEX idx_notifications_user_id ON public.notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread  ON public.notifications(user_id, read) WHERE read = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- FIX: users can delete/clear their own notifications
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

CREATE TRIGGER after_comment_insert_notify
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.create_comment_notification();

-- ── Friend request notification ────────────────
CREATE TRIGGER after_friend_request_notify
  AFTER INSERT ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.create_friend_request_notification();

-- ── Enable Realtime ────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
