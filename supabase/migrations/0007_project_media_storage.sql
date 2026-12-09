-- Public bucket for NetlistLab cover images, wiring diagrams, circuits, and screenshots
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-media',
  'project-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view uploaded public project media
CREATE POLICY "Public read access for project-media"
ON storage.objects
FOR SELECT
USING (bucket_id = 'project-media');

-- Allow authenticated users to upload only into their own {user_id}/ folder
CREATE POLICY "Authenticated users can upload own project-media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'project-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to delete only their own uploaded project-media
CREATE POLICY "Users can delete own project-media"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'project-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
