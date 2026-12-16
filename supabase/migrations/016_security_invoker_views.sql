-- 016_security_invoker_views.sql
-- Enforce PostgreSQL security_invoker = true on public_profiles and public_mentors
-- so views respect the querying user's RLS policies rather than the view creator's permissions.

ALTER VIEW IF EXISTS public.public_profiles SET (security_invoker = true);
ALTER VIEW IF EXISTS public.public_mentors SET (security_invoker = true);

-- Ensure matching RLS SELECT policies exist for invoker queries through the public views
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_profiles_invoker_select" ON public.profiles;
CREATE POLICY "public_profiles_invoker_select" ON public.profiles
  FOR SELECT
  TO anon, authenticated
  USING (is_suspended = FALSE);

ALTER TABLE public.mentor_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_mentors_invoker_select" ON public.mentor_applications;
CREATE POLICY "public_mentors_invoker_select" ON public.mentor_applications
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');
