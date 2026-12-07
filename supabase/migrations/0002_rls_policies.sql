-- 0002_rls_policies.sql
-- Enable RLS on every public table and configure Storage buckets + policies

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_type_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_field_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "profiles_select_public" ON public.profiles
  FOR SELECT USING (is_suspended = false OR id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_insert_self" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id AND role = 'user' AND is_suspended = false);

CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (public.is_admin());

-- CATEGORIES
CREATE POLICY "categories_select" ON public.categories
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PROJECT TYPES & FIELDS
CREATE POLICY "project_types_select" ON public.project_types
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "project_types_admin_write" ON public.project_types
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "ptf_select" ON public.project_type_fields
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "ptf_admin_write" ON public.project_type_fields
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PROJECTS
CREATE POLICY "projects_select_visible" ON public.projects
  FOR SELECT USING (status = 'published' OR author_id = auth.uid() OR public.is_admin());

CREATE POLICY "projects_insert_owner" ON public.projects
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND status IN ('draft', 'pending_review')
    AND public.is_not_suspended()
  );

CREATE POLICY "projects_update_owner_or_admin" ON public.projects
  FOR UPDATE USING (
    (auth.uid() = author_id AND public.is_not_suspended())
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = author_id
      AND status IN ('draft', 'pending_review', 'rejected')
    )
  );

CREATE POLICY "projects_delete_draft_or_admin" ON public.projects
  FOR DELETE USING (
    (auth.uid() = author_id AND status = 'draft')
    OR public.is_admin()
  );

-- PROJECT ASSETS
CREATE POLICY "assets_select_visible" ON public.project_assets
  FOR SELECT USING (
    uploader_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_assets.project_id AND p.status = 'published'
    )
  );

CREATE POLICY "assets_delete_owner_or_admin" ON public.project_assets
  FOR DELETE USING (uploader_id = auth.uid() OR public.is_admin());

-- PROJECT FIELD VALUES
CREATE POLICY "pfv_select_visible" ON public.project_field_values
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_field_values.project_id
        AND (p.status = 'published' OR p.author_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "pfv_write_owner_or_admin" ON public.project_field_values
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_field_values.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_field_values.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  );

-- PROJECT STEPS
CREATE POLICY "steps_select_visible" ON public.project_steps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_steps.project_id
        AND (p.status = 'published' OR p.author_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "steps_write_owner_or_admin" ON public.project_steps
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_steps.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_steps.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  );

-- TECHNOLOGIES
CREATE POLICY "technologies_select" ON public.technologies
  FOR SELECT USING (true);

CREATE POLICY "technologies_admin_write" ON public.technologies
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "project_technologies_select" ON public.project_technologies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_technologies.project_id
        AND (p.status = 'published' OR p.author_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "project_technologies_write" ON public.project_technologies
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_technologies.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_technologies.project_id
        AND (p.author_id = auth.uid() OR public.is_admin())
    )
  );

-- COMMENTS
CREATE POLICY "comments_select_visible" ON public.comments
  FOR SELECT USING (
    (is_hidden = false AND EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = comments.project_id AND p.status = 'published'
    ))
    OR author_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "comments_insert_auth" ON public.comments
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND public.is_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = comments.project_id AND p.status = 'published'
    )
  );

CREATE POLICY "comments_update_owner_or_admin" ON public.comments
  FOR UPDATE USING (author_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_id = auth.uid() OR public.is_admin());

CREATE POLICY "comments_delete_owner_or_admin" ON public.comments
  FOR DELETE USING (author_id = auth.uid() OR public.is_admin());

-- RATINGS
CREATE POLICY "ratings_select_public" ON public.ratings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = ratings.project_id AND p.status = 'published'
    )
    OR user_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "ratings_write_auth" ON public.ratings
  FOR ALL USING (auth.uid() = user_id AND public.is_not_suspended())
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_not_suspended()
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = ratings.project_id
        AND p.status = 'published'
        AND p.author_id <> auth.uid()
    )
  );

-- PROJECT REVIEWS
CREATE POLICY "reviews_select_owner_or_admin" ON public.project_reviews
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = project_reviews.project_id AND p.author_id = auth.uid()
    )
  );

CREATE POLICY "reviews_insert_admin" ON public.project_reviews
  FOR INSERT WITH CHECK (public.is_admin());

-- REPORTS
CREATE POLICY "reports_select_own_or_admin" ON public.reports
  FOR SELECT USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "reports_insert_auth" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id AND public.is_not_suspended());

CREATE POLICY "reports_update_admin" ON public.reports
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- AUDIT LOGS (admin read-only; inserts via service_role only)
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('uploads-quarantine', 'uploads-quarantine', false),
  ('project-media', 'project-media', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: users can only upload to their own folder in uploads-quarantine
CREATE POLICY "quarantine_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'uploads-quarantine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "quarantine_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'uploads-quarantine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: project-media readable only if project is published, or owner/admin
CREATE POLICY "project_media_select_published_or_owner" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'project-media'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.project_assets pa
        JOIN public.projects p ON p.id = pa.project_id
        WHERE pa.storage_path = storage.objects.name
          AND pa.is_verified = true
          AND (p.status = 'published' OR p.author_id = auth.uid())
      )
    )
  );
