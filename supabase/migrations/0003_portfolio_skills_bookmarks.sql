-- 0003_portfolio_skills_bookmarks.sql
-- Phase 1: Personal Portfolio Builder, Skill-Based Profiles, Bookmarks, and Creator Following
-- Strictly additive & non-destructive migration.

-- 1. Extend profiles with portfolio & privacy fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS headline text CHECK (headline IS NULL OR char_length(headline) <= 120),
  ADD COLUMN IF NOT EXISTS linkedin_url text CHECK (linkedin_url IS NULL OR linkedin_url ~ '^https?://'),
  ADD COLUMN IF NOT EXISTS collaboration_status text NOT NULL DEFAULT 'open'
    CHECK (collaboration_status IN ('open', 'busy', 'not_looking')),
  ADD COLUMN IF NOT EXISTS open_to_opportunities boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS portfolio_visibility jsonb NOT NULL DEFAULT
    '{"show_education": true, "show_experience": true, "show_skills": true, "show_certificates": true}'::jsonb,
  ADD COLUMN IF NOT EXISTS featured_project_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS resume_asset_path text;

-- 2. Education History
CREATE TABLE public.profile_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution text NOT NULL CHECK (char_length(institution) BETWEEN 2 AND 120),
  degree text NOT NULL CHECK (char_length(degree) BETWEEN 2 AND 120),
  field_of_study text CHECK (field_of_study IS NULL OR char_length(field_of_study) <= 120),
  start_year int NOT NULL CHECK (start_year BETWEEN 1950 AND 2100),
  end_year int CHECK (end_year IS NULL OR end_year BETWEEN 1950 AND 2100),
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profile_education_profile ON public.profile_education(profile_id, start_year DESC);

-- 3. Experience History
CREATE TABLE public.profile_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization text NOT NULL CHECK (char_length(organization) BETWEEN 2 AND 120),
  role_title text NOT NULL CHECK (char_length(role_title) BETWEEN 2 AND 120),
  description text CHECK (description IS NULL OR char_length(description) <= 1000),
  start_date date NOT NULL,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profile_experience_profile ON public.profile_experience(profile_id, start_date DESC);

-- 4. Structured Skill-Based Profiles
CREATE TABLE public.user_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name text NOT NULL CHECK (char_length(skill_name) BETWEEN 1 AND 60),
  category text NOT NULL DEFAULT 'technical' CHECK (category IN ('technical', 'soft', 'tool')),
  proficiency text NOT NULL DEFAULT 'intermediate'
    CHECK (proficiency IN ('beginner', 'intermediate', 'advanced', 'expert')),
  verification_status text NOT NULL DEFAULT 'self_reported'
    CHECK (verification_status IN ('self_reported', 'evidence_linked', 'admin_reviewed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, skill_name)
);

CREATE INDEX idx_user_skills_profile ON public.user_skills(profile_id);
CREATE INDEX idx_user_skills_name ON public.user_skills(lower(skill_name));

-- Trigger: prevent non-admins from self-assigning 'admin_reviewed' skill status
CREATE OR REPLACE FUNCTION public.guard_user_skill_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF NEW.verification_status = 'admin_reviewed' THEN
    IF jwt_role IS DISTINCT FROM 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators can mark a skill as admin_reviewed'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_user_skills_verification_guard
  BEFORE INSERT OR UPDATE ON public.user_skills
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_user_skill_verification();

-- 5. Skill-to-Project Evidence Links
CREATE TABLE public.user_skill_evidence (
  user_skill_id uuid NOT NULL REFERENCES public.user_skills(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_skill_id, project_id)
);

-- 6. Project Bookmarks
CREATE TABLE public.project_bookmarks (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, project_id)
);

CREATE INDEX idx_project_bookmarks_user ON public.project_bookmarks(user_id, created_at DESC);

-- 7. Creator Following
CREATE TABLE public.user_follows (
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX idx_user_follows_following ON public.user_follows(following_id);

-- 8. Enable RLS & Policies on all new tables
ALTER TABLE public.profile_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;

-- Education Policies
CREATE POLICY "education_select_public" ON public.profile_education
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_education.profile_id
        AND (p.is_suspended = false OR p.id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "education_write_owner" ON public.profile_education
  FOR ALL USING (auth.uid() = profile_id OR public.is_admin())
  WITH CHECK (auth.uid() = profile_id OR public.is_admin());

-- Experience Policies
CREATE POLICY "experience_select_public" ON public.profile_experience
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_experience.profile_id
        AND (p.is_suspended = false OR p.id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "experience_write_owner" ON public.profile_experience
  FOR ALL USING (auth.uid() = profile_id OR public.is_admin())
  WITH CHECK (auth.uid() = profile_id OR public.is_admin());

-- User Skills Policies
CREATE POLICY "user_skills_select_public" ON public.user_skills
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = user_skills.profile_id
        AND (p.is_suspended = false OR p.id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "user_skills_write_owner" ON public.user_skills
  FOR ALL USING (auth.uid() = profile_id OR public.is_admin())
  WITH CHECK (auth.uid() = profile_id OR public.is_admin());

-- Skill Evidence Policies (only linkable to projects owned by the user)
CREATE POLICY "skill_evidence_select_public" ON public.user_skill_evidence
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_skills us
      JOIN public.profiles p ON p.id = us.profile_id
      WHERE us.id = user_skill_evidence.user_skill_id
        AND (p.is_suspended = false OR p.id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "skill_evidence_write_owner" ON public.user_skill_evidence
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_skills us
      WHERE us.id = user_skill_evidence.user_skill_id AND us.profile_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_skills us
      JOIN public.projects pr ON pr.id = user_skill_evidence.project_id
      WHERE us.id = user_skill_evidence.user_skill_id
        AND us.profile_id = auth.uid()
        AND pr.author_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Bookmarks Policies (private to owner)
CREATE POLICY "bookmarks_owner_all" ON public.project_bookmarks
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Follows Policies
CREATE POLICY "follows_select_public" ON public.user_follows
  FOR SELECT USING (true);

CREATE POLICY "follows_write_owner" ON public.user_follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id AND public.is_not_suspended());

CREATE POLICY "follows_delete_owner" ON public.user_follows
  FOR DELETE USING (auth.uid() = follower_id OR public.is_admin());
