-- 012_admin_access_permissions.sql
-- Granular email-based Sub-Admin access grants & per-section RLS permissions.

-- 1. Extend public.profiles with admin_permissions and invited_by
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS admin_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. Create public.admin_access_grants for pre-assigned & active sub-admin permissions
CREATE TABLE IF NOT EXISTS public.admin_access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'subadmin' CHECK (role IN ('subadmin', 'admin')),
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_access_grants_email
  ON public.admin_access_grants (LOWER(email));

ALTER TABLE public.admin_access_grants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_access_grants_admin_only" ON public.admin_access_grants;
CREATE POLICY "admin_access_grants_admin_only" ON public.admin_access_grants
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Permission helper function (SECURITY DEFINER to avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.has_admin_permission(perm_key TEXT)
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
        OR (
          role = 'subadmin'
          AND COALESCE((admin_permissions ->> perm_key)::BOOLEAN, FALSE) = TRUE
        )
      )
  );
$$;

-- 4. Sync grant changes immediately to existing profiles (and protect primary admin)
CREATE OR REPLACE FUNCTION public.sync_admin_grant_to_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_email TEXT;
  primary_email CONSTANT TEXT := 'kuldeepkumarncc2dbn@gmail.com';
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_email := LOWER(OLD.email);
    IF target_email = primary_email THEN
      RETURN OLD;
    END IF;
    UPDATE public.profiles
    SET role = 'user',
        admin_permissions = '{}'::jsonb,
        updated_at = NOW()
    WHERE LOWER(email) = target_email
      AND role <> 'admin';
    RETURN OLD;
  END IF;

  target_email := LOWER(NEW.email);
  IF NEW.is_active THEN
    UPDATE public.profiles
    SET role = CASE WHEN LOWER(email) = primary_email THEN 'admin' ELSE NEW.role END,
        admin_permissions = NEW.permissions,
        invited_by = COALESCE(NEW.granted_by, invited_by),
        updated_at = NOW()
    WHERE LOWER(email) = target_email;
  ELSIF target_email <> primary_email THEN
    UPDATE public.profiles
    SET role = 'user',
        admin_permissions = '{}'::jsonb,
        updated_at = NOW()
    WHERE LOWER(email) = target_email
      AND role <> 'admin';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_admin_grant_to_profile ON public.admin_access_grants;
CREATE TRIGGER trg_sync_admin_grant_to_profile
  AFTER INSERT OR UPDATE OR DELETE ON public.admin_access_grants
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_admin_grant_to_profile();

-- 5. Apply pre-assigned grants automatically on first signup (handle_new_user)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_name TEXT;
  meta_avatar TEXT;
  meta_username TEXT;
  grant_rec RECORD;
  assigned_role TEXT := 'user';
  assigned_perms JSONB := '{}'::jsonb;
  assigned_inviter UUID := NULL;
BEGIN
  meta_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    SPLIT_PART(COALESCE(NEW.email, 'builder'), '@', 1)
  );
  meta_avatar := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'avatar_url'), '');
  meta_username := LOWER(
    REGEXP_REPLACE(
      COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'username'), ''),
        SPLIT_PART(COALESCE(NEW.email, 'builder'), '@', 1)
      ),
      '[^a-zA-Z0-9_-]+',
      '-',
      'g'
    )
  ) || '-' || SUBSTRING(NEW.id::TEXT, 1, 6);

  SELECT role, permissions, granted_by
  INTO grant_rec
  FROM public.admin_access_grants
  WHERE LOWER(email) = LOWER(COALESCE(NEW.email, ''))
    AND is_active = TRUE
  LIMIT 1;

  IF FOUND THEN
    assigned_role := grant_rec.role;
    assigned_perms := COALESCE(grant_rec.permissions, '{}'::jsonb);
    assigned_inviter := grant_rec.granted_by;
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    display_name,
    avatar_url,
    username,
    role,
    admin_permissions,
    invited_by
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.id::TEXT || '@users.netlistlab.local'),
    meta_name,
    meta_name,
    meta_avatar,
    meta_username,
    assigned_role,
    assigned_perms,
    assigned_inviter
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name),
    display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name),
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    updated_at = NOW();

  IF FOUND THEN
    UPDATE public.admin_access_grants
    SET user_id = NEW.id, updated_at = NOW()
    WHERE LOWER(email) = LOWER(COALESCE(NEW.email, ''));
  END IF;

  RETURN NEW;
END;
$$;

-- 6. Update RLS policies across admin-managed tables using has_admin_permission(...)

-- Projects moderation
DROP POLICY IF EXISTS "projects_admin_update" ON public.projects;
CREATE POLICY "projects_admin_update" ON public.projects
  FOR UPDATE
  USING (public.has_admin_permission('can_moderate_projects'))
  WITH CHECK (public.has_admin_permission('can_moderate_projects'));

DROP POLICY IF EXISTS "projects_admin_delete" ON public.projects;
CREATE POLICY "projects_admin_delete" ON public.projects
  FOR DELETE
  USING (public.has_admin_permission('can_moderate_projects'));

-- Site Banners
DROP POLICY IF EXISTS "site_banners_admin_write" ON public.site_banners;
CREATE POLICY "site_banners_admin_write" ON public.site_banners
  FOR ALL
  USING (public.has_admin_permission('can_manage_banners'))
  WITH CHECK (public.has_admin_permission('can_manage_banners'));

-- News
DROP POLICY IF EXISTS "news_select_published" ON public.news;
CREATE POLICY "news_select_published" ON public.news
  FOR SELECT
  USING (is_published = TRUE OR public.has_admin_permission('can_manage_news'));

DROP POLICY IF EXISTS "news_admin_insert" ON public.news;
CREATE POLICY "news_admin_insert" ON public.news
  FOR INSERT
  WITH CHECK (public.has_admin_permission('can_manage_news'));

DROP POLICY IF EXISTS "news_admin_update" ON public.news;
CREATE POLICY "news_admin_update" ON public.news
  FOR UPDATE
  USING (public.has_admin_permission('can_manage_news'))
  WITH CHECK (public.has_admin_permission('can_manage_news'));

DROP POLICY IF EXISTS "news_admin_delete" ON public.news;
CREATE POLICY "news_admin_delete" ON public.news
  FOR DELETE
  USING (public.has_admin_permission('can_manage_news'));

-- Opportunities
DROP POLICY IF EXISTS "opportunities_select_active" ON public.opportunities;
CREATE POLICY "opportunities_select_active" ON public.opportunities
  FOR SELECT
  USING (is_active = TRUE OR is_published = TRUE OR public.has_admin_permission('can_manage_opportunities'));

DROP POLICY IF EXISTS "opportunities_admin_write" ON public.opportunities;
CREATE POLICY "opportunities_admin_write" ON public.opportunities
  FOR ALL
  USING (public.has_admin_permission('can_manage_opportunities'))
  WITH CHECK (public.has_admin_permission('can_manage_opportunities'));

-- Mentor Applications
DROP POLICY IF EXISTS "mentor_apps_select" ON public.mentor_applications;
CREATE POLICY "mentor_apps_select" ON public.mentor_applications
  FOR SELECT
  USING (
    status = 'approved'
    OR auth.uid() = user_id
    OR public.has_admin_permission('can_approve_mentors')
  );

DROP POLICY IF EXISTS "mentor_apps_update_self_or_reviewer" ON public.mentor_applications;
CREATE POLICY "mentor_apps_update_self_or_reviewer" ON public.mentor_applications
  FOR UPDATE
  USING (
    (auth.uid() = user_id AND status = 'pending')
    OR public.has_admin_permission('can_approve_mentors')
  )
  WITH CHECK (
    (auth.uid() = user_id AND status = 'pending')
    OR public.has_admin_permission('can_approve_mentors')
  );
