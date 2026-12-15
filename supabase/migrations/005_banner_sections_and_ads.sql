-- 005_banner_sections_and_ads.sql
-- Ensure view-tracking columns exist on public.projects, extend public.site_banners
-- for Explore & News banner placements, add 24h trending view tracking & RPCs,
-- and configure the public 'banner-images' storage bucket for admin ad uploads.

-- 0. Ensure required view & ranking columns exist on public.projects before any function/query
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS views_24h INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 1. Extend public.site_banners safely
ALTER TABLE public.site_banners ALTER COLUMN slot DROP NOT NULL;

ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS subtitle TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS message TEXT NOT NULL DEFAULT '';
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS cta_label TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS cta_url TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS placement TEXT NOT NULL DEFAULT 'explore'
  CHECK (placement IN ('explore', 'news'));
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS banner_type TEXT NOT NULL DEFAULT 'custom_ad'
  CHECK (banner_type IN ('auto_trending', 'auto_latest_news', 'manual_project', 'custom_ad'));
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS link_url TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- Make message optional for auto/project-linked banner slides
ALTER TABLE public.site_banners ALTER COLUMN message SET DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_site_banners_placement_active
  ON public.site_banners (placement, is_active, sort_order);

-- Seed default auto-feed rows for Explore & News placements idempotently
INSERT INTO public.site_banners (placement, banner_type, title, subtitle, message, is_active, sort_order)
SELECT 'explore', 'auto_trending', 'Trending in Last 24 Hours', 'Auto-curated top viewed builds', 'Auto-Show Trending Projects (Highest Views in 24 Hours)', TRUE, 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.site_banners WHERE placement = 'explore' AND banner_type = 'auto_trending'
);

INSERT INTO public.site_banners (placement, banner_type, title, subtitle, message, is_active, sort_order)
SELECT 'news', 'auto_latest_news', 'Latest Engineering & Tech News', 'Auto-curated newly added briefs', 'Auto-Show Newly Added News', TRUE, 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.site_banners WHERE placement = 'news' AND banner_type = 'auto_latest_news'
);

-- 2. 24-hour view tracking on public.projects
CREATE TABLE IF NOT EXISTS public.project_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_views_recent
  ON public.project_views (project_id, viewed_at DESC);

ALTER TABLE public.project_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "project_views_public_insert" ON public.project_views;
CREATE POLICY "project_views_public_insert" ON public.project_views
  FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "project_views_admin_select" ON public.project_views;
CREATE POLICY "project_views_admin_select" ON public.project_views
  FOR SELECT
  USING (public.is_admin());

-- RPC to safely increment view_count / views_24h and log a timestamped view
CREATE OR REPLACE FUNCTION public.increment_project_view(target_project_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.projects
  SET
    view_count = COALESCE(view_count, 0) + 1,
    views_24h = COALESCE(views_24h, 0) + 1
  WHERE id = target_project_id;

  IF FOUND THEN
    INSERT INTO public.project_views (project_id, viewed_at)
    VALUES (target_project_id, NOW());
  END IF;
END;
$$;

-- RPC to fetch top trending projects over the last 24 hours (with graceful fallback)
CREATE OR REPLACE FUNCTION public.get_trending_projects_24h(limit_count INTEGER DEFAULT 6)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  title TEXT,
  summary TEXT,
  thumbnail_url TEXT,
  view_count INTEGER,
  views_24h_count BIGINT,
  rating_avg NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  WITH recent_views AS (
    SELECT project_id, COUNT(*)::BIGINT AS cnt
    FROM public.project_views
    WHERE viewed_at >= NOW() - INTERVAL '24 hours'
    GROUP BY project_id
  )
  SELECT
    p.id,
    p.slug,
    p.title,
    p.summary,
    NULL::TEXT AS thumbnail_url,
    COALESCE(p.view_count, 0) AS view_count,
    GREATEST(COALESCE(rv.cnt, 0), COALESCE(p.views_24h, 0)::BIGINT) AS views_24h_count,
    COALESCE(p.rating_avg, 0.00) AS rating_avg
  FROM public.projects p
  LEFT JOIN recent_views rv ON rv.project_id = p.id
  WHERE p.moderation_status = 'approved'
  ORDER BY
    GREATEST(COALESCE(rv.cnt, 0), COALESCE(p.views_24h, 0)::BIGINT) DESC,
    COALESCE(p.view_count, 0) DESC,
    COALESCE(p.rating_avg, 0.00) DESC,
    p.created_at DESC NULLS LAST
  LIMIT GREATEST(limit_count, 1);
$$;

-- 3. Public storage bucket for admin banner image uploads (PNG, JPG, WebP up to 5 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'banner-images',
  'banner-images',
  TRUE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

DROP POLICY IF EXISTS "banner_images_public_read" ON storage.objects;
CREATE POLICY "banner_images_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'banner-images');

DROP POLICY IF EXISTS "banner_images_admin_insert" ON storage.objects;
CREATE POLICY "banner_images_admin_insert" ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'banner-images' AND public.is_admin());

DROP POLICY IF EXISTS "banner_images_admin_update" ON storage.objects;
CREATE POLICY "banner_images_admin_update" ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'banner-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'banner-images' AND public.is_admin());

DROP POLICY IF EXISTS "banner_images_admin_delete" ON storage.objects;
CREATE POLICY "banner_images_admin_delete" ON storage.objects
  FOR DELETE
  USING (bucket_id = 'banner-images' AND public.is_admin());
