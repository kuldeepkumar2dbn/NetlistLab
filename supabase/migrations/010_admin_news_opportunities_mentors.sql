-- 010_admin_news_opportunities_mentors.sql
-- Admin News Manager, Opportunities Manager, and Mentor Applications (with subadmin support)
-- Idempotent migration: creates tables if missing and ensures all queried columns exist
-- before creating indexes or RLS policies.

-- 1. Support 'user', 'subadmin', and 'admin' roles on public.profiles + helper
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'subadmin', 'admin'));

CREATE OR REPLACE FUNCTION public.is_admin_or_subadmin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = FALSE
      AND role IN ('admin', 'subadmin')
  );
$$;

-- 2. public.news (Admin-only write; public read for published rows)
CREATE TABLE IF NOT EXISTS public.news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 200),
  slug TEXT UNIQUE NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Engineering',
  source_name TEXT NOT NULL DEFAULT 'NetlistLab',
  source_url TEXT CHECK (source_url IS NULL OR source_url ~ '^https://'),
  image_url TEXT,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.news
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS summary TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Engineering',
  ADD COLUMN IF NOT EXISTS source_name TEXT NOT NULL DEFAULT 'NetlistLab',
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_news_published_created
  ON public.news (is_published, created_at DESC);

ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "news_select_published" ON public.news;
CREATE POLICY "news_select_published" ON public.news
  FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "news_admin_insert" ON public.news;
CREATE POLICY "news_admin_insert" ON public.news
  FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "news_admin_update" ON public.news;
CREATE POLICY "news_admin_update" ON public.news
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "news_admin_delete" ON public.news;
CREATE POLICY "news_admin_delete" ON public.news
  FOR DELETE
  USING (public.is_admin());

-- 3. public.opportunities (Jobs, Internships, Freelancing + legacy compatibility)
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  opportunity_type TEXT NOT NULL DEFAULT 'internship',
  organization TEXT NOT NULL DEFAULT 'NetlistLab Partner',
  location_mode TEXT NOT NULL DEFAULT 'remote',
  location TEXT NOT NULL DEFAULT 'Remote',
  compensation TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL DEFAULT '',
  apply_url TEXT,
  deadline DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  posted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS opportunity_type TEXT NOT NULL DEFAULT 'internship',
  ADD COLUMN IF NOT EXISTS organization TEXT NOT NULL DEFAULT 'NetlistLab Partner',
  ADD COLUMN IF NOT EXISTS location_mode TEXT NOT NULL DEFAULT 'remote',
  ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT 'Remote',
  ADD COLUMN IF NOT EXISTS compensation TEXT,
  ADD COLUMN IF NOT EXISTS skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS required_skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS apply_url TEXT,
  ADD COLUMN IF NOT EXISTS deadline DATE,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS posted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.opportunities ALTER COLUMN posted_by DROP NOT NULL;

ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_location_mode_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_location_mode_check
  CHECK (location_mode IN ('remote', 'onsite', 'hybrid'));

ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_opportunity_type_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_opportunity_type_check
  CHECK (
    opportunity_type IN (
      'job',
      'internship',
      'freelancing',
      'entry_level',
      'collaboration',
      'competition',
      'hackathon'
    )
  );

CREATE INDEX IF NOT EXISTS idx_opportunities_active_type
  ON public.opportunities (is_active, opportunity_type, created_at DESC);

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "opportunities_select_active" ON public.opportunities;
CREATE POLICY "opportunities_select_active" ON public.opportunities
  FOR SELECT
  USING (is_active = TRUE OR is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "opportunities_admin_write" ON public.opportunities;
CREATE POLICY "opportunities_admin_write" ON public.opportunities
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. public.mentor_applications (Public apply, approved read, Admin & Sub-Admin review)
CREATE TABLE IF NOT EXISTS public.mentor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  domain TEXT NOT NULL,
  qualifications TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  experience_details TEXT NOT NULL DEFAULT '',
  featured_projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  portfolio_url TEXT CHECK (portfolio_url IS NULL OR portfolio_url ~ '^https://'),
  linkedin_url TEXT CHECK (linkedin_url IS NULL OR linkedin_url ~ '^https://'),
  bio TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mentor_applications
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS headline TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS domain TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS qualifications TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS experience_years INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS experience_details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS featured_projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS portfolio_url TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_mentor_applications_status
  ON public.mentor_applications (status, created_at DESC);

ALTER TABLE public.mentor_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mentor_apps_select" ON public.mentor_applications;
CREATE POLICY "mentor_apps_select" ON public.mentor_applications
  FOR SELECT
  USING (
    status = 'approved'
    OR auth.uid() = user_id
    OR public.is_admin_or_subadmin()
  );

DROP POLICY IF EXISTS "mentor_apps_insert_self" ON public.mentor_applications;
CREATE POLICY "mentor_apps_insert_self" ON public.mentor_applications
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "mentor_apps_update_self_or_reviewer" ON public.mentor_applications;
CREATE POLICY "mentor_apps_update_self_or_reviewer" ON public.mentor_applications
  FOR UPDATE
  USING (
    (auth.uid() = user_id AND status = 'pending')
    OR public.is_admin_or_subadmin()
  )
  WITH CHECK (
    (auth.uid() = user_id AND status = 'pending')
    OR public.is_admin_or_subadmin()
  );
