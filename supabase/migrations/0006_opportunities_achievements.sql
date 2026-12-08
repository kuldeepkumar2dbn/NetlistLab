-- 0006_opportunities_achievements.sql
-- Phase 4: Resume Builder support, Opportunities, Recruiter Access, Achievements & Certificates
-- Strictly additive & non-destructive migration.

-- 1. Add recruiter flag to profiles & guard against self-escalation
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_recruiter boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
    OR NEW.is_recruiter IS DISTINCT FROM OLD.is_recruiter
  ) THEN
    IF jwt_role IS DISTINCT FROM 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Insufficient privileges to modify role, recruiter status, or suspension status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_recruiter_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = false
      AND (is_recruiter = true OR role = 'admin')
  );
$$;

-- 2. Organizations
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  website_url text CHECK (website_url IS NULL OR website_url ~ '^https?://'),
  description text,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Opportunities (Internships, Entry-level jobs, Collaborations, Competitions, Hackathons)
CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 140),
  opportunity_type text NOT NULL CHECK (opportunity_type IN (
    'internship', 'entry_level', 'collaboration', 'competition', 'hackathon'
  )),
  description text NOT NULL,
  location text NOT NULL DEFAULT 'Remote',
  required_skills text[] NOT NULL DEFAULT '{}',
  apply_url text CHECK (apply_url IS NULL OR apply_url ~ '^https?://'),
  deadline timestamptz,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_opportunities_type ON public.opportunities(opportunity_type, is_published, created_at DESC);

-- 4. Opportunity Applications (Private to applicant + posting org/admin)
CREATE TABLE public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note text CHECK (note IS NULL OR char_length(note) <= 1000),
  consent_shared boolean NOT NULL DEFAULT true CHECK (consent_shared = true),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewing', 'shortlisted', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, applicant_id)
);

-- 5. Achievements & Platform-Scoped Certificates
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_key text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_key)
);

CREATE TABLE public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_code text UNIQUE NOT NULL CHECK (verification_code ~ '^[A-Z0-9-]{8,32}$'),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category_label text NOT NULL,
  scope_note text NOT NULL DEFAULT 'Issued for verified platform milestone completion; not an external academic accreditation.',
  issued_by uuid REFERENCES public.profiles(id),
  is_revoked boolean NOT NULL DEFAULT false,
  issued_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Enable RLS & Policies on all 5 new tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "organizations_select" ON public.organizations FOR SELECT USING (true);
CREATE POLICY "organizations_write" ON public.organizations
  FOR ALL USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "opportunities_select" ON public.opportunities
  FOR SELECT USING (is_published = true OR created_by = auth.uid() OR public.is_admin());
CREATE POLICY "opportunities_write" ON public.opportunities
  FOR ALL USING (public.is_recruiter_or_admin() AND (created_by = auth.uid() OR public.is_admin()))
  WITH CHECK (public.is_recruiter_or_admin() AND created_by = auth.uid());

CREATE POLICY "applications_select_participants" ON public.opportunity_applications
  FOR SELECT USING (
    applicant_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_applications.opportunity_id AND o.created_by = auth.uid()
    )
  );
CREATE POLICY "applications_insert_auth" ON public.opportunity_applications
  FOR INSERT WITH CHECK (auth.uid() = applicant_id AND public.is_not_suspended() AND consent_shared = true);

CREATE POLICY "achievements_select_public" ON public.achievements FOR SELECT USING (true);
CREATE POLICY "achievements_admin_write" ON public.achievements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "certificates_select_public" ON public.certificates FOR SELECT USING (true);
CREATE POLICY "certificates_admin_write" ON public.certificates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
