-- NetlistLab Idempotent Security Hardening SQL
-- Run in Supabase SQL Editor to enforce strict RLS & Storage policies across all tables.

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public" ON public.profiles
  FOR SELECT
  USING (is_suspended = false OR id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self" ON public.profiles
  FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND role = 'user'
    AND is_suspended = false
  );

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_suspended = (SELECT p.is_suspended FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE
  USING (public.is_admin());

-- ============================================================================
-- 2. PROJECTS
-- ============================================================================
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projects_select_visible" ON public.projects;
CREATE POLICY "projects_select_visible" ON public.projects
  FOR SELECT
  USING (status = 'published' OR author_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "projects_insert_owner" ON public.projects;
CREATE POLICY "projects_insert_owner" ON public.projects
  FOR INSERT
  WITH CHECK (
    auth.uid() = author_id
    AND public.is_not_suspended()
  );

DROP POLICY IF EXISTS "projects_update_owner_or_admin" ON public.projects;
CREATE POLICY "projects_update_owner_or_admin" ON public.projects
  FOR UPDATE
  USING (
    (auth.uid() = author_id AND public.is_not_suspended())
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = author_id AND public.is_not_suspended())
  );

DROP POLICY IF EXISTS "projects_delete_owner_or_admin" ON public.projects;
CREATE POLICY "projects_delete_owner_or_admin" ON public.projects
  FOR DELETE
  USING (auth.uid() = author_id OR public.is_admin());

-- ============================================================================
-- 3. COMMUNITY THREADS & REPLIES
-- ============================================================================
ALTER TABLE public.community_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Community threads are publicly readable" ON public.community_threads;
CREATE POLICY "Community threads are publicly readable" ON public.community_threads
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create community threads" ON public.community_threads;
CREATE POLICY "Authenticated users can create community threads" ON public.community_threads
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Thread authors can update their threads" ON public.community_threads;
CREATE POLICY "Thread authors can update their threads" ON public.community_threads
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Thread authors can delete their threads" ON public.community_threads;
CREATE POLICY "Thread authors can delete their threads" ON public.community_threads
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Community replies are publicly readable" ON public.community_replies;
CREATE POLICY "Community replies are publicly readable" ON public.community_replies
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create community replies" ON public.community_replies;
CREATE POLICY "Authenticated users can create community replies" ON public.community_replies
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Reply authors or thread authors can update replies" ON public.community_replies;
CREATE POLICY "Reply authors or thread authors can update replies" ON public.community_replies
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = author_id
    OR EXISTS (
      SELECT 1 FROM public.community_threads t
      WHERE t.id = thread_id AND t.author_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = author_id
    OR EXISTS (
      SELECT 1 FROM public.community_threads t
      WHERE t.id = thread_id AND t.author_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Reply authors can delete their replies" ON public.community_replies;
CREATE POLICY "Reply authors can delete their replies" ON public.community_replies
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- ============================================================================
-- 4. NOTIFICATIONS
-- ============================================================================
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications" ON public.notifications
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 5. SUPABASE STORAGE (project-media bucket)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-media',
  'project-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read access for project-media" ON storage.objects;
CREATE POLICY "Public read access for project-media" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'project-media');

DROP POLICY IF EXISTS "Authenticated users can upload own project-media" ON storage.objects;
CREATE POLICY "Authenticated users can upload own project-media" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own project-media" ON storage.objects;
CREATE POLICY "Users can update own project-media" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own project-media" ON storage.objects;
CREATE POLICY "Users can delete own project-media" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 6. SUPABASE STORAGE (project-videos bucket — 100 MB MP4/WebM)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-videos',
  'project-videos',
  true,
  104857600,
  ARRAY['video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 104857600,
  allowed_mime_types = ARRAY['video/mp4', 'video/webm'];

DROP POLICY IF EXISTS "Public read access for project-videos" ON storage.objects;
CREATE POLICY "Public read access for project-videos" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'project-videos');

DROP POLICY IF EXISTS "Authenticated users can upload own project-videos" ON storage.objects;
CREATE POLICY "Authenticated users can upload own project-videos" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own project-videos" ON storage.objects;
CREATE POLICY "Users can update own project-videos" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own project-videos" ON storage.objects;
CREATE POLICY "Users can delete own project-videos" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
