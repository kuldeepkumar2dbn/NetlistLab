-- 0001_initial_schema.sql
-- Universal Project Showcase Platform — Core Schema, Constraints, Indexes, and Security Triggers

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL CHECK (username ~ '^[a-z0-9_-]{3,30}$'),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 500),
  avatar_url text,
  website_url text CHECK (website_url IS NULL OR website_url ~ '^https?://'),
  github_url text CHECK (github_url IS NULL OR github_url ~ '^https?://'),
  skills text[] NOT NULL DEFAULT '{}',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_suspended boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);

-- Helper: check if current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_suspended = false
  );
$$;

-- Helper: check if current user is suspended
CREATE OR REPLACE FUNCTION public.is_not_suspended()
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
  );
$$;

-- Trigger: prevent non-admins / non-service-role from escalating role or unsuspending themselves
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended) THEN
    IF jwt_role IS DISTINCT FROM 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Insufficient privileges to modify role or suspension status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_self_escalation();

-- 2. Categories
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  description text,
  icon_name text,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Project Types & Configurable Fields (Universal Project Engine)
CREATE TABLE public.project_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  description text,
  icon_name text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.project_type_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_type_id uuid NOT NULL REFERENCES public.project_types(id) ON DELETE CASCADE,
  field_key text NOT NULL CHECK (field_key ~ '^[a-z0-9_]+$'),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 100),
  field_type text NOT NULL CHECK (field_type IN (
    'text', 'textarea', 'markdown', 'url', 'number', 'boolean',
    'select', 'multi_select', 'list', 'key_value_list',
    'asset_image', 'asset_file', 'asset_video', 'code_snippet'
  )),
  is_required boolean NOT NULL DEFAULT false,
  validation_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  display_section text NOT NULL DEFAULT 'details',
  display_order int NOT NULL DEFAULT 0,
  placeholder text,
  help_text text,
  is_filterable boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_type_id, field_key)
);

CREATE INDEX idx_ptf_type_order ON public.project_type_fields(project_type_id, display_order);

-- 4. Projects
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  project_type_id uuid NOT NULL REFERENCES public.project_types(id),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 20 AND 300),
  description text NOT NULL CHECK (char_length(description) >= 20),
  difficulty text NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'archived')),
  thumbnail_asset_id uuid,
  repo_url text CHECK (repo_url IS NULL OR repo_url ~ '^https?://'),
  live_url text CHECK (live_url IS NULL OR live_url ~ '^https?://'),
  view_count int NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00,
  rating_count int NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_status_published ON public.projects(status, published_at DESC);
CREATE INDEX idx_projects_category ON public.projects(category_id, status);
CREATE INDEX idx_projects_type ON public.projects(project_type_id, status);
CREATE INDEX idx_projects_author ON public.projects(author_id, status);
CREATE INDEX idx_projects_search ON public.projects USING GIN (
  to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(description, ''))
);

-- 5. Project Assets
CREATE TABLE public.project_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  uploader_id uuid NOT NULL REFERENCES public.profiles(id),
  asset_kind text NOT NULL CHECK (asset_kind IN ('thumbnail', 'image', 'diagram', 'document', 'video')),
  storage_bucket text NOT NULL,
  storage_path text NOT NULL,
  original_filename text NOT NULL,
  mime_type text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size > 0),
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.projects
  ADD CONSTRAINT fk_projects_thumbnail_asset
  FOREIGN KEY (thumbnail_asset_id) REFERENCES public.project_assets(id) ON DELETE SET NULL;

-- 6. Dynamic Field Values
CREATE TABLE public.project_field_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  field_id uuid NOT NULL REFERENCES public.project_type_fields(id) ON DELETE RESTRICT,
  value_text text,
  value_number numeric,
  value_boolean boolean,
  value_json jsonb,
  asset_id uuid REFERENCES public.project_assets(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, field_id)
);

CREATE INDEX idx_pfv_project ON public.project_field_values(project_id);
CREATE INDEX idx_pfv_field_text ON public.project_field_values(field_id, value_text);

-- 7. Project Steps
CREATE TABLE public.project_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  step_number int NOT NULL CHECK (step_number >= 1),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  content text NOT NULL,
  image_asset_id uuid REFERENCES public.project_assets(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, step_number)
);

-- 8. Technologies
CREATE TABLE public.technologies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  name text UNIQUE NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  category text
);

CREATE TABLE public.project_technologies (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  technology_id uuid NOT NULL REFERENCES public.technologies(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, technology_id)
);

-- 9. Comments
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_project ON public.comments(project_id, created_at);

-- 10. Ratings + Aggregate Trigger
CREATE TABLE public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

CREATE OR REPLACE FUNCTION public.recompute_project_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_project_id uuid := COALESCE(NEW.project_id, OLD.project_id);
BEGIN
  UPDATE public.projects
  SET
    rating_avg = COALESCE((SELECT ROUND(AVG(score)::numeric, 2) FROM public.ratings WHERE project_id = target_project_id), 0.00),
    rating_count = (SELECT COUNT(*) FROM public.ratings WHERE project_id = target_project_id)
  WHERE id = target_project_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_ratings_aggregate
  AFTER INSERT OR UPDATE OR DELETE ON public.ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.recompute_project_rating();

-- 11. Project Reviews (Moderation)
CREATE TABLE public.project_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id),
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected', 'changes_requested', 'unpublished')),
  feedback text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Reports
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id),
  target_type text NOT NULL CHECK (target_type IN ('project', 'comment', 'profile')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('spam', 'malicious_link', 'inappropriate', 'copyright', 'harassment', 'other')),
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  resolved_by uuid REFERENCES public.profiles(id),
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- 13. Audit Logs (Append-only)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id),
  action text NOT NULL,
  target_type text,
  target_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 14. Rate Limits (Edge Function internal)
CREATE TABLE public.rate_limits (
  key text PRIMARY KEY,
  count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);

-- Auto-create profile on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_username text;
  safe_username text;
  safe_display text;
BEGIN
  raw_username := lower(coalesce(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)));
  safe_username := regexp_replace(raw_username, '[^a-z0-9_-]', '', 'g');
  IF char_length(safe_username) < 3 THEN
    safe_username := 'user_' || substr(NEW.id::text, 1, 8);
  END IF;
  safe_display := coalesce(nullif(trim(NEW.raw_user_meta_data->>'display_name'), ''), safe_username);

  INSERT INTO public.profiles (id, username, display_name, role, is_suspended)
  VALUES (NEW.id, safe_username, left(safe_display, 80), 'user', false)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
