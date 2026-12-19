-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 13 · ACTIVITY LOG & SEARCH  (new)
-- ═══════════════════════════════════════════════

-- ── Activity Log ──────────────────────────────
CREATE TABLE public.activity_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  action     TEXT NOT NULL,   -- 'post','like','comment','follow','join_group' etc.
  target_id  UUID,            -- nullable polymorphic reference
  meta       JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_activity_user_id ON public.activity_log(user_id, created_at DESC);

ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own activity"
  ON public.activity_log FOR SELECT USING (auth.uid() = user_id);

-- ── Search helper views ────────────────────────

-- Combined search across posts + profiles
CREATE OR REPLACE VIEW public.search_posts AS
  SELECT
    id,
    user_id,
    content,
    image_url,
    likes_count,
    comments_count,
    created_at,
    fts
  FROM public.posts
  WHERE is_draft = false AND is_archived = false;

CREATE OR REPLACE VIEW public.search_profiles AS
  SELECT
    user_id,
    username,
    display_name,
    avatar_url,
    bio,
    followers_count,
    to_tsvector('english', coalesce(username,'') || ' ' || coalesce(display_name,'') || ' ' || coalesce(bio,'')) AS fts
  FROM public.profiles;

-- Full-text search function
CREATE OR REPLACE FUNCTION public.search_all(query TEXT)
RETURNS TABLE (
  result_type TEXT,
  id UUID,
  title TEXT,
  subtitle TEXT,
  avatar_url TEXT,
  score REAL
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT 'post'::TEXT,
         p.id,
         left(p.content, 80),
         pr.username,
         pr.avatar_url,
         ts_rank(p.fts, websearch_to_tsquery('english', query)) AS score
  FROM public.posts p
  JOIN public.profiles pr ON pr.user_id = p.user_id
  WHERE p.fts @@ websearch_to_tsquery('english', query)
    AND p.is_draft = false AND p.is_archived = false

  UNION ALL

  SELECT 'profile'::TEXT,
         pr.user_id,
         coalesce(pr.display_name, pr.username),
         pr.username,
         pr.avatar_url,
         ts_rank(
           to_tsvector('english', coalesce(pr.username,'') || ' ' || coalesce(pr.display_name,'') || ' ' || coalesce(pr.bio,'')),
           websearch_to_tsquery('english', query)
         ) AS score
  FROM public.profiles pr
  WHERE to_tsvector('english', coalesce(pr.username,'') || ' ' || coalesce(pr.display_name,'') || ' ' || coalesce(pr.bio,''))
        @@ websearch_to_tsquery('english', query)

  ORDER BY score DESC
  LIMIT 30;
$$;

-- Profile search (FTS index on profiles)
CREATE INDEX idx_profiles_fts ON public.profiles
  USING GIN(to_tsvector('english', coalesce(username,'') || ' ' || coalesce(display_name,'') || ' ' || coalesce(bio,'')));
