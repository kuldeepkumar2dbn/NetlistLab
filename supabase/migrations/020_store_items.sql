-- =============================================================================
-- Migration 020: NetlistLab Store Items & store-images Storage Bucket
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.store_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL,
  price_inr integer NOT NULL CHECK (price_inr >= 0),
  compare_at_price_inr integer CHECK (compare_at_price_inr IS NULL OR compare_at_price_inr >= 0),
  stock_status text NOT NULL DEFAULT 'in_stock' CHECK (stock_status IN ('in_stock', 'low_stock', 'out_of_stock')),
  stock_qty integer CHECK (stock_qty IS NULL OR stock_qty >= 0),
  short_description text NOT NULL DEFAULT '',
  content_details text NOT NULL DEFAULT '',
  kit_contents text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  is_listed boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_items_listed_created
  ON public.store_items (is_listed, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_items_category
  ON public.store_items (category);

ALTER TABLE public.store_items ENABLE ROW LEVEL SECURITY;

-- Public can read only listed items
DROP POLICY IF EXISTS "store_items_public_select" ON public.store_items;
CREATE POLICY "store_items_public_select"
  ON public.store_items
  FOR SELECT
  TO anon, authenticated
  USING (is_listed = true OR public.has_admin_permission('can_manage_store'));

-- Admins and permitted sub-admins can insert, update, and delete all store items
DROP POLICY IF EXISTS "store_items_admin_insert" ON public.store_items;
CREATE POLICY "store_items_admin_insert"
  ON public.store_items
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_admin_permission('can_manage_store'));

DROP POLICY IF EXISTS "store_items_admin_update" ON public.store_items;
CREATE POLICY "store_items_admin_update"
  ON public.store_items
  FOR UPDATE
  TO authenticated
  USING (public.has_admin_permission('can_manage_store'))
  WITH CHECK (public.has_admin_permission('can_manage_store'));

DROP POLICY IF EXISTS "store_items_admin_delete" ON public.store_items;
CREATE POLICY "store_items_admin_delete"
  ON public.store_items
  FOR DELETE
  TO authenticated
  USING (public.has_admin_permission('can_manage_store'));

-- Storage bucket: store-images (public read, admin/subadmin upload & delete, 5 MB max, image MIME only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'store-images',
  'store-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "store_images_public_read" ON storage.objects;
CREATE POLICY "store_images_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'store-images');

DROP POLICY IF EXISTS "store_images_admin_insert" ON storage.objects;
CREATE POLICY "store_images_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'store-images'
    AND public.has_admin_permission('can_manage_store')
  );

DROP POLICY IF EXISTS "store_images_admin_delete" ON storage.objects;
CREATE POLICY "store_images_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'store-images'
    AND public.has_admin_permission('can_manage_store')
  );
