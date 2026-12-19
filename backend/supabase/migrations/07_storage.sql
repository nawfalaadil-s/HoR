-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════
-- 07 · STORAGE  (fixed)
-- ═══════════════════════════════════════════════

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',      'avatars',      true, 5242880,  ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('post-images',  'post-images',  true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('album-images', 'album-images', true, 10485760, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- ── AVATARS ────────────────────────────────────
CREATE POLICY "Avatars publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users update own avatar"
  ON storage.objects FOR UPDATE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- FIX: users can delete own avatar
CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── POST IMAGES ────────────────────────────────
CREATE POLICY "Post images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'post-images');

CREATE POLICY "Users upload own post images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- FIX: users can delete own post images
CREATE POLICY "Users delete own post images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── ALBUM IMAGES ───────────────────────────────
CREATE POLICY "Album images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'album-images');

CREATE POLICY "Users upload own album images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own album images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
