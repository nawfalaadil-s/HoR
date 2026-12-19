-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 03 · POSTS  (fixed)
-- ═══════════════════════════════════════════════

CREATE TABLE public.posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  content      TEXT NOT NULL,
  image_url    TEXT,
  is_draft     BOOLEAN DEFAULT false,
  is_archived  BOOLEAN DEFAULT false,
  likes_count  INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  comments_count INTEGER NOT NULL DEFAULT 0 CHECK (comments_count >= 0),
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_posts_user_id    ON public.posts(user_id);
CREATE INDEX idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX idx_posts_feed       ON public.posts(user_id, is_draft, is_archived, created_at DESC);

-- Full-text search vector
ALTER TABLE public.posts ADD COLUMN fts tsvector
  GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;
CREATE INDEX idx_posts_fts ON public.posts USING GIN(fts);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published posts viewable by everyone"
  ON public.posts FOR SELECT USING (is_draft = false AND is_archived = false);

CREATE POLICY "Authors can view their own drafts"
  ON public.posts FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own posts"
  ON public.posts FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts"
  ON public.posts FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts"
  ON public.posts FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── Maintain profiles.posts_count ─────────────
CREATE OR REPLACE FUNCTION public.update_posts_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.is_draft = false THEN
    UPDATE public.profiles SET posts_count = posts_count + 1 WHERE user_id = NEW.user_id;
  ELSIF TG_OP = 'DELETE' AND OLD.is_draft = false THEN
    UPDATE public.profiles SET posts_count = GREATEST(posts_count - 1, 0) WHERE user_id = OLD.user_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.is_draft = true AND NEW.is_draft = false THEN
    UPDATE public.profiles SET posts_count = posts_count + 1 WHERE user_id = NEW.user_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER after_post_change
  AFTER INSERT OR UPDATE OR DELETE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.update_posts_count();
