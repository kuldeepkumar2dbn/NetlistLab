-- 0004_roadmaps_ideas_teams_mentors.sql
-- Phase 2: Learning Roadmaps, Project Ideas Library, Team Formation, Mentor Connect, Notifications
-- Strictly additive & non-destructive migration.

-- 1. Learning Roadmaps
CREATE TABLE public.roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  description text NOT NULL,
  category_slug text,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.roadmap_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  stage_order int NOT NULL CHECK (stage_order >= 1),
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
  objectives text[] NOT NULL DEFAULT '{}',
  topics text[] NOT NULL DEFAULT '{}',
  practical_assignment text,
  recommended_project_slugs text[] NOT NULL DEFAULT '{}',
  UNIQUE (roadmap_id, stage_order)
);

CREATE TABLE public.user_roadmap_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL REFERENCES public.roadmap_stages(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, stage_id)
);

-- 2. Project Ideas Library
CREATE TABLE public.project_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  category_slug text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  required_skills text[] NOT NULL DEFAULT '{}',
  required_tools text[] NOT NULL DEFAULT '{}',
  estimated_hours int CHECK (estimated_hours IS NULL OR estimated_hours > 0),
  learning_objectives text[] NOT NULL DEFAULT '{}',
  suggested_implementation text NOT NULL,
  expected_outcome text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.saved_ideas (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  idea_id uuid NOT NULL REFERENCES public.project_ideas(id) ON DELETE CASCADE,
  converted_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idea_id)
);

-- 3. Team Formation & Collaboration
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 600),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_slug text,
  needed_skills text[] NOT NULL DEFAULT '{}',
  experience_level text NOT NULL DEFAULT 'intermediate' CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
  status text NOT NULL DEFAULT 'recruiting' CHECK (status IN ('recruiting', 'active', 'completed', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.team_members (
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'contributor' CHECK (role IN ('owner', 'contributor')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, user_id)
);

CREATE TABLE public.team_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, recipient_id)
);

CREATE TABLE public.project_teams (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, team_id)
);

-- 4. Mentor Connect
CREATE TABLE public.mentor_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline text NOT NULL CHECK (char_length(headline) BETWEEN 5 AND 120),
  expertise_areas text[] NOT NULL DEFAULT '{}',
  bio text NOT NULL CHECK (char_length(bio) BETWEEN 10 AND 800),
  availability text NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'limited', 'unavailable')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.mentorship_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  mentee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic text NOT NULL CHECK (char_length(topic) BETWEEN 5 AND 160),
  message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 1000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (mentor_id <> mentee_id)
);

CREATE TABLE public.mentor_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(comment) BETWEEN 5 AND 800),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (mentor_id, reviewer_id)
);

-- 5. Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);

-- 6. Enable RLS & Policies on all 13 new tables
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roadmap_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Roadmaps (Admin-managed, public read when published)
CREATE POLICY "roadmaps_select" ON public.roadmaps
  FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "roadmaps_admin_write" ON public.roadmaps
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "roadmap_stages_select" ON public.roadmap_stages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_stages.roadmap_id AND (r.is_published = true OR public.is_admin()))
  );
CREATE POLICY "roadmap_stages_admin_write" ON public.roadmap_stages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "roadmap_progress_owner" ON public.user_roadmap_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Ideas
CREATE POLICY "ideas_select" ON public.project_ideas
  FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "ideas_admin_write" ON public.project_ideas
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "saved_ideas_owner" ON public.saved_ideas
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Teams
CREATE POLICY "teams_select" ON public.teams FOR SELECT USING (true);
CREATE POLICY "teams_insert_auth" ON public.teams
  FOR INSERT WITH CHECK (auth.uid() = owner_id AND public.is_not_suspended());
CREATE POLICY "teams_update_owner_or_admin" ON public.teams
  FOR UPDATE USING (auth.uid() = owner_id OR public.is_admin());
CREATE POLICY "teams_delete_owner_or_admin" ON public.teams
  FOR DELETE USING (auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "team_members_select" ON public.team_members FOR SELECT USING (true);
CREATE POLICY "team_members_owner_write" ON public.team_members
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_members.team_id AND t.owner_id = auth.uid())
    OR auth.uid() = user_id
    OR public.is_admin()
  );

CREATE POLICY "team_invitations_participants" ON public.team_invitations
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id OR public.is_admin());
CREATE POLICY "team_invitations_insert_sender" ON public.team_invitations
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_not_suspended());
CREATE POLICY "team_invitations_update_recipient" ON public.team_invitations
  FOR UPDATE USING (auth.uid() = recipient_id OR auth.uid() = sender_id OR public.is_admin());

CREATE POLICY "project_teams_select" ON public.project_teams FOR SELECT USING (true);
CREATE POLICY "project_teams_owner_write" ON public.project_teams
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_teams.project_id AND p.author_id = auth.uid())
    OR public.is_admin()
  );

-- Mentors
CREATE POLICY "mentor_profiles_select" ON public.mentor_profiles
  FOR SELECT USING (is_active = true OR auth.uid() = user_id OR public.is_admin());
CREATE POLICY "mentor_profiles_owner_write" ON public.mentor_profiles
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "mentorship_requests_participants" ON public.mentorship_requests
  FOR SELECT USING (auth.uid() = mentor_id OR auth.uid() = mentee_id OR public.is_admin());
CREATE POLICY "mentorship_requests_insert" ON public.mentorship_requests
  FOR INSERT WITH CHECK (auth.uid() = mentee_id AND public.is_not_suspended());
CREATE POLICY "mentorship_requests_update" ON public.mentorship_requests
  FOR UPDATE USING (auth.uid() = mentor_id OR auth.uid() = mentee_id OR public.is_admin());

CREATE POLICY "mentor_reviews_select" ON public.mentor_reviews FOR SELECT USING (true);
CREATE POLICY "mentor_reviews_write" ON public.mentor_reviews
  FOR ALL USING (auth.uid() = reviewer_id OR public.is_admin())
  WITH CHECK (auth.uid() = reviewer_id AND public.is_not_suspended());

-- Notifications
CREATE POLICY "notifications_owner" ON public.notifications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
