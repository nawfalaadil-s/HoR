-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 10 · BOOKMARKS & ALBUMS  (new)
-- ═══════════════════════════════════════════════

-- ── Bookmarks ─────────────────────────────────
CREATE TABLE public.bookmarks (
  post_id    UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX idx_bookmarks_user_id ON public.bookmarks(user_id, created_at DESC);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own bookmarks"
  ON public.bookmarks FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can bookmark posts"
  ON public.bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove bookmarks"
  ON public.bookmarks FOR DELETE USING (auth.uid() = user_id);

-- ── Albums ────────────────────────────────────
CREATE TABLE public.albums (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  cover_url   TEXT,
  is_public   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.album_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id   UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  image_url  TEXT NOT NULL,
  caption    TEXT,
  position   INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_albums_user_id    ON public.albums(user_id);
CREATE INDEX idx_album_items_album ON public.album_items(album_id, position);

ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public albums viewable by all"
  ON public.albums FOR SELECT USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can manage own albums"
  ON public.albums FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own albums"
  ON public.albums FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own albums"
  ON public.albums FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Album items visible if album visible"
  ON public.album_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.albums a
      WHERE a.id = album_id AND (a.is_public = true OR a.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can add items to own albums"
  ON public.album_items FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_id AND a.user_id = auth.uid())
  );

CREATE POLICY "Users can delete items from own albums"
  ON public.album_items FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_id AND a.user_id = auth.uid())
  );

CREATE TRIGGER albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
