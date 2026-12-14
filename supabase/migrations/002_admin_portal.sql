-- NetlistLab: Admin Portal Moderation, Site Banners & Audit Logs
-- Idempotent SQL migration — safe to run directly in the Supabase SQL Editor.

-- 1. Extend public.projects with moderation & featured columns
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'pending'
  CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged'));
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderation_note TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS featured_order INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_projects_moderation_status ON public.projects (moderation_status);
CREATE INDEX IF NOT EXISTS idx_projects_is_featured ON public.projects (is_featured, featured_order);

-- 2. Site Banners table (notice_bar, trending_marquee, promo_banner)
CREATE TABLE IF NOT EXISTS public.site_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot TEXT UNIQUE NOT NULL CHECK (slot IN ('notice_bar', 'trending_marquee', 'promo_banner')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  title TEXT,
  message TEXT NOT NULL,
  cta_label TEXT,
  cta_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Seed default banner rows idempotently
INSERT INTO public.site_banners (slot, is_active, message, cta_label, cta_url)
VALUES
  (
    'notice_bar',
    TRUE,
    'NetlistLab Hardware Showcase Challenge — Submit your ESP32, STM32, or Arduino build with a Wokwi or 100 MB Demo Video.',
    'Submit Build',
    '/submit'
  ),
  (
    'trending_marquee',
    TRUE,
    'Featured Engineering Builds & Interactive Circuit Simulations',
    'Explore All',
    '/explore'
  ),
  (
    'promo_banner',
    FALSE,
    'Wokwi & Tinkercad Live Embeds are active — link interactive simulations directly in your project docs.',
    'Try It Now',
    '/submit'
  )
ON CONFLICT (slot) DO NOTHING;

-- 3. Admin Audit Logs table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON public.admin_audit_logs (created_at DESC);

-- 4. Enable RLS & enforce strict admin/public policies
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Projects: public sees approved/published projects + owners see their own + admins see all
DROP POLICY IF EXISTS "projects_select_visible" ON public.projects;
CREATE POLICY "projects_select_visible" ON public.projects
  FOR SELECT
  USING (
    moderation_status = 'approved'
    OR status = 'published'
    OR author_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "projects_admin_update" ON public.projects;
CREATE POLICY "projects_admin_update" ON public.projects
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "projects_admin_delete" ON public.projects;
CREATE POLICY "projects_admin_delete" ON public.projects
  FOR DELETE
  USING (public.is_admin());

-- Site Banners: public reads active banners; only admins manage all banners
DROP POLICY IF EXISTS "site_banners_select_active" ON public.site_banners;
CREATE POLICY "site_banners_select_active" ON public.site_banners
  FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "site_banners_admin_write" ON public.site_banners;
CREATE POLICY "site_banners_admin_write" ON public.site_banners
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Admin Audit Logs: strictly admin-only read/write
DROP POLICY IF EXISTS "admin_audit_logs_admin_select" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_select" ON public.admin_audit_logs
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_audit_logs_admin_insert" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_insert" ON public.admin_audit_logs
  FOR INSERT
  WITH CHECK (public.is_admin());
