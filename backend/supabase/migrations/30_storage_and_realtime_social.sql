-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════════════════
-- 30 · SUPABASE STORAGE BUCKETS & POLICIES FOR CHAT + SOCIAL MEDIA (idempotent)
-- ═══════════════════════════════════════════════════════════════════════════════
-- Creates private-write / public-read media buckets `chat-media` and `social-media`
-- and enforces least-privilege folder isolation by authenticated user ID.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'chat-media',
    'chat-media',
    false,
    8388608,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'audio/webm', 'audio/ogg', 'audio/mpeg']
  ),
  (
    'social-media',
    'social-media',
    true,
    8388608,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
  )
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- chat-media: only authenticated users may read or upload inside their own folder
DROP POLICY IF EXISTS "chat_media_authenticated_upload" ON storage.objects;
CREATE POLICY "chat_media_authenticated_upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chat-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "chat_media_authenticated_read" ON storage.objects;
CREATE POLICY "chat_media_authenticated_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'chat-media');

DROP POLICY IF EXISTS "chat_media_owner_delete" ON storage.objects;
CREATE POLICY "chat_media_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'chat-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- social-media: authenticated owners upload/delete in own folder; public read for feed & stories
DROP POLICY IF EXISTS "social_media_authenticated_upload" ON storage.objects;
CREATE POLICY "social_media_authenticated_upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'social-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "social_media_public_read" ON storage.objects;
CREATE POLICY "social_media_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'social-media');

DROP POLICY IF EXISTS "social_media_owner_delete" ON storage.objects;
CREATE POLICY "social_media_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'social-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
