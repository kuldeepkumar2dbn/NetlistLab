-- 013_protect_primary_admin.sql
-- Permanently protect kuldeepkumarncc2dbn@gmail.com as the primary Owner / Super Admin
-- across public.profiles, public.admin_access_grants, and public.is_admin().

-- 1. Backfill existing profile & grant if present
DO $$
DECLARE
  primary_email CONSTANT TEXT := 'kuldeepkumarncc2dbn@gmail.com';
  full_perms CONSTANT JSONB := jsonb_build_object(
    'can_moderate_projects', TRUE,
    'can_manage_banners', TRUE,
    'can_manage_news', TRUE,
    'can_manage_opportunities', TRUE,
    'can_approve_mentors', TRUE
  );
BEGIN
  UPDATE public.profiles
  SET role = 'admin',
      is_suspended = FALSE,
      admin_permissions = full_perms,
      updated_at = NOW()
  WHERE LOWER(email) = primary_email;

  INSERT INTO public.admin_access_grants (email, role, permissions, is_active)
  VALUES (primary_email, 'admin', full_perms, TRUE)
  ON CONFLICT (email) DO UPDATE SET
    role = 'admin',
    permissions = full_perms,
    is_active = TRUE,
    updated_at = NOW();
END $$;

-- 2. Update public.is_admin() to recognize role = 'admin' OR primary owner email
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = FALSE
      AND (
        role = 'admin'
        OR LOWER(COALESCE(email, '')) = 'kuldeepkumarncc2dbn@gmail.com'
      )
  );
$$;

-- 3. Trigger on public.profiles to auto-assign & lock primary owner admin
CREATE OR REPLACE FUNCTION public.protect_primary_admin_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  primary_email CONSTANT TEXT := 'kuldeepkumarncc2dbn@gmail.com';
  full_perms CONSTANT JSONB := jsonb_build_object(
    'can_moderate_projects', TRUE,
    'can_manage_banners', TRUE,
    'can_manage_news', TRUE,
    'can_manage_opportunities', TRUE,
    'can_approve_mentors', TRUE
  );
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF LOWER(COALESCE(NEW.email, '')) = primary_email THEN
      NEW.role := 'admin';
      NEW.is_suspended := FALSE;
      NEW.admin_permissions := full_perms;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF LOWER(COALESCE(OLD.email, NEW.email, '')) = primary_email THEN
      IF NEW.role IS DISTINCT FROM 'admin'
         OR NEW.is_suspended = TRUE
         OR COALESCE((NEW.admin_permissions ->> 'can_moderate_projects')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.admin_permissions ->> 'can_manage_banners')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.admin_permissions ->> 'can_manage_news')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.admin_permissions ->> 'can_manage_opportunities')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.admin_permissions ->> 'can_approve_mentors')::BOOLEAN, FALSE) = FALSE
      THEN
        RAISE EXCEPTION 'Primary owner admin account cannot be demoted or restricted'
          USING ERRCODE = '42501';
      END IF;
      NEW.email := OLD.email;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF LOWER(COALESCE(OLD.email, '')) = primary_email THEN
      RAISE EXCEPTION 'Primary owner admin account cannot be deleted or revoked'
        USING ERRCODE = '42501';
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_primary_admin_profile ON public.profiles;
CREATE TRIGGER trg_protect_primary_admin_profile
  BEFORE INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_primary_admin_profile();

-- 4. Trigger on public.admin_access_grants to block restricting/revoking primary owner
CREATE OR REPLACE FUNCTION public.protect_primary_admin_grant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  primary_email CONSTANT TEXT := 'kuldeepkumarncc2dbn@gmail.com';
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF LOWER(COALESCE(OLD.email, '')) = primary_email THEN
      RAISE EXCEPTION 'Primary owner admin cannot be modified or revoked'
        USING ERRCODE = '42501';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF LOWER(COALESCE(OLD.email, NEW.email, '')) = primary_email THEN
      IF NEW.role IS DISTINCT FROM 'admin'
         OR NEW.is_active = FALSE
         OR COALESCE((NEW.permissions ->> 'can_moderate_projects')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.permissions ->> 'can_manage_banners')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.permissions ->> 'can_manage_news')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.permissions ->> 'can_manage_opportunities')::BOOLEAN, FALSE) = FALSE
         OR COALESCE((NEW.permissions ->> 'can_approve_mentors')::BOOLEAN, FALSE) = FALSE
      THEN
        RAISE EXCEPTION 'Primary owner admin cannot be modified or revoked'
          USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_primary_admin_grant ON public.admin_access_grants;
CREATE TRIGGER trg_protect_primary_admin_grant
  BEFORE UPDATE OR DELETE ON public.admin_access_grants
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_primary_admin_grant();
