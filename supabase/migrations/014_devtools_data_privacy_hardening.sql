-- 014_devtools_data_privacy_hardening.sql
-- Prevent DevTools / REST API exposure of private user emails, admin_permissions,
-- invited_by, reviewed_by, and internal audit/grant records.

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

-- 3. Secure public_mentors view (omits reviewed_by, reviewed_at, and private reviewer metadata)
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
