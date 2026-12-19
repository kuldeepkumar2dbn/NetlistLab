-- =============================================================================
-- Migration 023: Organization / Startup Onboarding & Direct Opportunity Posting
-- =============================================================================

-- 1. Permission helper for full admins OR subadmins with can_manage_opportunities
CREATE OR REPLACE FUNCTION public.can_manage_opportunities()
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
      AND COALESCE((p.admin_permissions->>'can_manage_opportunities')::boolean, FALSE) = TRUE
  );
$$;

-- 2. Helper to extract normalized hostname domain from an email or URL
CREATE OR REPLACE FUNCTION public.extract_domain_from_email(p_email TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT NULLIF(lower(trim(regexp_replace(split_part(COALESCE(p_email, ''), '@', 2), '^www\.', ''))), '');
$$;

CREATE OR REPLACE FUNCTION public.extract_domain_from_url(p_url TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT NULLIF(
    lower(
      trim(
        regexp_replace(
          regexp_replace(
            split_part(
              regexp_replace(COALESCE(p_url, ''), '^https?://', '', 'i'),
              '/',
              1
            ),
            ':.*$',
            ''
          ),
          '^www\.',
          ''
        )
      )
    ),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.is_generic_email_domain(p_domain TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(COALESCE(p_domain, '')) = ANY (ARRAY[
    'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com',
    'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com',
    'aol.com', 'zoho.com', 'yandex.com', 'mail.com', 'gmx.com', 'rediffmail.com',
    'github.com', 'linkedin.com'
  ]);
$$;

-- 3. Create public.organizations table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  entity_type TEXT NOT NULL CHECK (
    entity_type IN ('pvt_ltd', 'llp', 'proprietorship', 'early_startup', 'college_lab')
  ),
  website_url TEXT,
  linkedin_url TEXT,
  location TEXT NOT NULL,
  team_size TEXT NOT NULL CHECK (team_size IN ('1-10', '11-50', '51-200', '200+')),
  short_bio TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_role TEXT NOT NULL,
  work_email TEXT NOT NULL,
  contact_linkedin_url TEXT,
  contact_phone TEXT,
  registration_id TEXT,
  verification_doc_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'verified_company', 'emerging_startup', 'rejected')
  ),
  is_domain_matched BOOLEAN NOT NULL DEFAULT FALSE,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organizations_owner
  ON public.organizations (owner_id);

CREATE INDEX IF NOT EXISTS idx_organizations_status_created
  ON public.organizations (verification_status, created_at DESC);

-- Server-side trigger: auto-compute is_domain_matched and guard protected fields
CREATE OR REPLACE FUNCTION public.organizations_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email_domain TEXT;
  v_site_domain TEXT;
BEGIN
  v_email_domain := public.extract_domain_from_email(NEW.work_email);
  v_site_domain := public.extract_domain_from_url(NEW.website_url);

  IF v_email_domain IS NOT NULL
     AND v_site_domain IS NOT NULL
     AND NOT public.is_generic_email_domain(v_email_domain)
     AND NOT public.is_generic_email_domain(v_site_domain)
     AND (
       v_email_domain = v_site_domain
       OR v_email_domain LIKE ('%.' || v_site_domain)
       OR v_site_domain LIKE ('%.' || v_email_domain)
     ) THEN
    NEW.is_domain_matched := TRUE;
  ELSE
    NEW.is_domain_matched := FALSE;
  END IF;

  NEW.updated_at := NOW();

  -- Non-reviewers cannot self-modify verification_status or admin_notes
  IF TG_OP = 'INSERT' THEN
    IF NOT public.can_manage_opportunities() THEN
      NEW.verification_status := 'pending';
      NEW.admin_notes := NULL;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT public.can_manage_opportunities() THEN
      NEW.verification_status := OLD.verification_status;
      NEW.admin_notes := OLD.admin_notes;
      NEW.owner_id := OLD.owner_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organizations_before_write ON public.organizations;
CREATE TRIGGER trg_organizations_before_write
  BEFORE INSERT OR UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.organizations_before_write();

-- 4. Enable RLS on public.organizations
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orgs_select_own_or_reviewer" ON public.organizations;
CREATE POLICY "orgs_select_own_or_reviewer" ON public.organizations
  FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.can_manage_opportunities()
  );

DROP POLICY IF EXISTS "orgs_insert_own" ON public.organizations;
CREATE POLICY "orgs_insert_own" ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND verification_status = 'pending'
  );

DROP POLICY IF EXISTS "orgs_update_own_or_reviewer" ON public.organizations;
CREATE POLICY "orgs_update_own_or_reviewer" ON public.organizations
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.can_manage_opportunities()
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR public.can_manage_opportunities()
  );

DROP POLICY IF EXISTS "orgs_delete_admin" ON public.organizations;
CREATE POLICY "orgs_delete_admin" ON public.organizations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5. Extend public.opportunities for direct organization posting & approval workflow
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS compensation_type TEXT,
  ADD COLUMN IF NOT EXISTS compensation_range TEXT,
  ADD COLUMN IF NOT EXISTS apply_email TEXT,
  ADD COLUMN IF NOT EXISTS anti_scam_confirmed BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_approval_status_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_approval_status_check
  CHECK (approval_status IN ('pending', 'approved', 'rejected'));

ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_compensation_type_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_compensation_type_check
  CHECK (
    compensation_type IS NULL
    OR compensation_type IN ('paid', 'unpaid', 'stipend', 'freelance_budget')
  );

CREATE INDEX IF NOT EXISTS idx_opportunities_approval_status
  ON public.opportunities (approval_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_opportunities_org_id
  ON public.opportunities (organization_id);

-- Update opportunities RLS policies
DROP POLICY IF EXISTS "opportunities_select_active" ON public.opportunities;
CREATE POLICY "opportunities_select_active" ON public.opportunities
  FOR SELECT
  USING (
    ((is_active = TRUE OR is_published = TRUE) AND approval_status = 'approved')
    OR public.can_manage_opportunities()
    OR (
      auth.uid() IS NOT NULL
      AND (
        posted_by = auth.uid()
        OR created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.organizations o
          WHERE o.id = opportunities.organization_id
            AND o.owner_id = auth.uid()
        )
      )
    )
  );

DROP POLICY IF EXISTS "opportunities_org_insert_pending" ON public.opportunities;
CREATE POLICY "opportunities_org_insert_pending" ON public.opportunities
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_manage_opportunities()
    OR (
      approval_status = 'pending'
      AND is_active = FALSE
      AND is_published = FALSE
      AND organization_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = organization_id
          AND o.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "opportunities_admin_write" ON public.opportunities;
DROP POLICY IF EXISTS "opportunities_admin_update" ON public.opportunities;
CREATE POLICY "opportunities_admin_update" ON public.opportunities
  FOR UPDATE
  TO authenticated
  USING (public.can_manage_opportunities())
  WITH CHECK (public.can_manage_opportunities());

DROP POLICY IF EXISTS "opportunities_admin_delete" ON public.opportunities;
CREATE POLICY "opportunities_admin_delete" ON public.opportunities
  FOR DELETE
  TO authenticated
  USING (public.can_manage_opportunities());

-- 6. Safe RPC for Admin/Subadmin review queue (redacts contact_phone & verification_doc_path for subadmins)
CREATE OR REPLACE FUNCTION public.get_organizations_for_review()
RETURNS TABLE (
  id UUID,
  owner_id UUID,
  name TEXT,
  slug TEXT,
  logo_url TEXT,
  entity_type TEXT,
  website_url TEXT,
  linkedin_url TEXT,
  location TEXT,
  team_size TEXT,
  short_bio TEXT,
  contact_name TEXT,
  contact_role TEXT,
  work_email TEXT,
  contact_linkedin_url TEXT,
  contact_phone TEXT,
  registration_id TEXT,
  verification_doc_path TEXT,
  verification_status TEXT,
  is_domain_matched BOOLEAN,
  admin_notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_full_admin BOOLEAN := public.is_admin();
BEGIN
  IF NOT public.can_manage_opportunities() THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.owner_id,
    o.name,
    o.slug,
    o.logo_url,
    o.entity_type,
    o.website_url,
    o.linkedin_url,
    o.location,
    o.team_size,
    o.short_bio,
    o.contact_name,
    o.contact_role,
    o.work_email,
    o.contact_linkedin_url,
    CASE WHEN v_is_full_admin THEN o.contact_phone ELSE NULL END AS contact_phone,
    o.registration_id,
    CASE WHEN v_is_full_admin THEN o.verification_doc_path ELSE NULL END AS verification_doc_path,
    o.verification_status,
    o.is_domain_matched,
    o.admin_notes,
    o.created_at,
    o.updated_at
  FROM public.organizations o
  ORDER BY
    CASE o.verification_status WHEN 'pending' THEN 0 ELSE 1 END,
    o.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_organizations_for_review() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_organizations_for_review() TO authenticated;

-- 7. Public non-PII RPC for displaying Verified Company / Emerging Team badges on /opportunities
CREATE OR REPLACE FUNCTION public.get_public_organization_badges()
RETURNS TABLE (
  id UUID,
  name TEXT,
  slug TEXT,
  logo_url TEXT,
  entity_type TEXT,
  website_url TEXT,
  verification_status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.id,
    o.name,
    o.slug,
    o.logo_url,
    o.entity_type,
    o.website_url,
    o.verification_status
  FROM public.organizations o
  WHERE o.verification_status IN ('verified_company', 'emerging_startup');
$$;

REVOKE ALL ON FUNCTION public.get_public_organization_badges() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_organization_badges() TO anon, authenticated;

-- 8. Private Supabase Storage bucket for org verification docs (NO public read)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'org-verification-docs',
  'org-verification-docs',
  FALSE,
  5242880,
  ARRAY['application/pdf', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/png', 'image/jpeg'];

DROP POLICY IF EXISTS "org_docs_owner_or_admin_select" ON storage.objects;
CREATE POLICY "org_docs_owner_or_admin_select" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'org-verification-docs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "org_docs_owner_insert" ON storage.objects;
CREATE POLICY "org_docs_owner_insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'org-verification-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "org_docs_admin_delete" ON storage.objects;
CREATE POLICY "org_docs_admin_delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'org-verification-docs'
    AND public.is_admin()
  );
