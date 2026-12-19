-- =============================================================================
-- Migration 024: News Inline Images Bucket & Admin/Subadmin News RLS Policies
-- =============================================================================

-- 1. Permission helper: full admin OR active subadmin with can_manage_news = true
CREATE OR REPLACE FUNCTION public.can_manage_news()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_suspended = FALSE
      AND p.role = 'subadmin'
      AND COALESCE((p.admin_permissions->>'can_manage_news')::boolean, FALSE) = TRUE
  );
$$;

-- 2. Create public 'news-images' bucket (PNG, JPG, WebP, GIF up to 5 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'news-images',
  'news-images',
  TRUE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "news_images_public_read" ON storage.objects;
CREATE POLICY "news_images_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'news-images');

DROP POLICY IF EXISTS "news_images_admin_insert" ON storage.objects;
CREATE POLICY "news_images_admin_insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'news-images' AND public.can_manage_news());

DROP POLICY IF EXISTS "news_images_admin_update" ON storage.objects;
CREATE POLICY "news_images_admin_update" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'news-images' AND public.can_manage_news())
  WITH CHECK (bucket_id = 'news-images' AND public.can_manage_news());

DROP POLICY IF EXISTS "news_images_admin_delete" ON storage.objects;
CREATE POLICY "news_images_admin_delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'news-images' AND public.can_manage_news());

-- Also ensure banner-images bucket allows GIFs & subadmins with can_manage_news
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
WHERE id = 'banner-images';

DROP POLICY IF EXISTS "banner_images_admin_insert" ON storage.objects;
CREATE POLICY "banner_images_admin_insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'banner-images'
    AND (public.is_admin() OR public.can_manage_news())
  );

-- 3. Update public.news RLS so both admin and subadmin (can_manage_news) can publish/edit/delete
DROP POLICY IF EXISTS "news_select_published" ON public.news;
CREATE POLICY "news_select_published" ON public.news
  FOR SELECT
  USING (is_published = TRUE OR public.can_manage_news());

DROP POLICY IF EXISTS "news_admin_insert" ON public.news;
CREATE POLICY "news_admin_insert" ON public.news
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_news());

DROP POLICY IF EXISTS "news_admin_update" ON public.news;
CREATE POLICY "news_admin_update" ON public.news
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_news())
  WITH CHECK (public.can_manage_news());

DROP POLICY IF EXISTS "news_admin_delete" ON public.news;
CREATE POLICY "news_admin_delete" ON public.news
  FOR DELETE
  TO authenticated
  USING (public.can_manage_news());
