-- 011_mentor_avatar_photo.sql
-- Add avatar_url to public.mentor_applications and configure the public
-- 'mentor-avatars' storage bucket (JPG, PNG, WebP up to 3 MB).

ALTER TABLE public.mentor_applications
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mentor-avatars',
  'mentor-avatars',
  TRUE,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 3145728,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "mentor_avatars_public_read" ON storage.objects;
CREATE POLICY "mentor_avatars_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'mentor-avatars');

DROP POLICY IF EXISTS "mentor_avatars_auth_insert" ON storage.objects;
CREATE POLICY "mentor_avatars_auth_insert" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'mentor-avatars'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "mentor_avatars_auth_update" ON storage.objects;
CREATE POLICY "mentor_avatars_auth_update" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'mentor-avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'mentor-avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "mentor_avatars_auth_delete" ON storage.objects;
CREATE POLICY "mentor_avatars_auth_delete" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'mentor-avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
