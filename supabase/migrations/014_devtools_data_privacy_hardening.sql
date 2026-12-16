-- 014_devtools_data_privacy_hardening.sql
-- Prevent DevTools / REST API exposure of private user emails, admin_permissions,
-- invited_by, reviewed_by, and internal audit/grant records.

-- 0. Ensure all columns referenced by public_profiles and REVOKE statements exist on public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS institute TEXT,
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS collaboration_status TEXT NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS admin_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS invited_by UUID,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 1. Lock down admin_access_grants & admin_audit_logs strictly to verified full admins
ALTER TABLE public.admin_access_grants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin_access_grants_admin_only" ON public.admin_access_grants;
CREATE POLICY "admin_access_grants_admin_only" ON public.admin_access_grants
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin_audit_logs_admin_select" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_select" ON public.admin_audit_logs
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_audit_logs_admin_insert" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_insert" ON public.admin_audit_logs
  FOR INSERT
  WITH CHECK (public.is_admin() OR public.has_admin_permission('can_moderate_projects'));

-- 2. Secure public_profiles view (only safe public columns; never email, role, admin_permissions, invited_by, is_suspended)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  username,
  full_name,
  display_name,
  avatar_url,
  bio,
  institute,
  website_url,
  github_url,
  linkedin_url,
  collaboration_status,
  created_at
FROM public.profiles
WHERE is_suspended = FALSE;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- Revoke direct REST SELECT access to private email & internal invitation columns on public.profiles
REVOKE SELECT (email, invited_by) ON public.profiles FROM anon, authenticated;
REVOKE SELECT (admin_permissions, is_suspended) ON public.profiles FROM anon;

-- 3. Ensure all columns referenced by public_mentors exist on public.mentor_applications
ALTER TABLE public.mentor_applications
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS headline TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS domain TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS qualifications TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS experience_years INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS experience_details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS featured_projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS portfolio_url TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Secure public_mentors view (omits reviewed_by, reviewed_at, and private reviewer metadata)
CREATE OR REPLACE VIEW public.public_mentors AS
SELECT
  id,
  user_id,
  full_name,
  headline,
  domain,
  qualifications,
  experience_years,
  experience_details,
  featured_projects,
  portfolio_url,
  linkedin_url,
  avatar_url,
  bio,
  status,
  created_at
FROM public.mentor_applications
WHERE status = 'approved';

GRANT SELECT ON public.public_mentors TO anon, authenticated;
