-- 004_auto_approve_rls.sql
-- Harden public.projects RLS so direct client inserts/updates by non-admins
-- can only ever set moderation_status = 'pending' (and never self-approve).
-- Auto-approval ('approved' / 'published') is strictly performed by the
-- validated server submission Edge Function (service_role) or an admin.

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Restrict direct client INSERTs: non-admins can only insert drafts or pending reviews
DROP POLICY IF EXISTS "projects_insert_owner" ON public.projects;
CREATE POLICY "projects_insert_owner" ON public.projects
  FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = author_id
      AND status IN ('draft', 'pending_review')
      AND moderation_status = 'pending'
      AND public.is_not_suspended()
    )
  );

-- Restrict direct client UPDATEs: non-admins cannot self-approve or publish directly
DROP POLICY IF EXISTS "projects_update_owner_or_admin" ON public.projects;
CREATE POLICY "projects_update_owner_or_admin" ON public.projects
  FOR UPDATE
  USING (
    (auth.uid() = author_id AND public.is_not_suspended())
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = author_id
      AND status IN ('draft', 'pending_review', 'rejected')
      AND moderation_status IN ('pending', 'rejected')
    )
  );
