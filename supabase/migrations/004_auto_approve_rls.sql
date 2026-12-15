-- 1. Define helper function safely (works whether profiles uses is_suspended, status, or neither)
CREATE OR REPLACE FUNCTION public.is_not_suspended()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND COALESCE((to_jsonb(p)->>'is_suspended')::boolean, false) = false
      AND COALESCE(to_jsonb(p)->>'status', 'active') <> 'suspended'
  );
$$;

-- 2. Enable RLS on public.projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- 3. Restrict direct client INSERTs: non-admins can only insert with moderation_status = 'pending'
DROP POLICY IF EXISTS "projects_insert_authenticated" ON public.projects;
DROP POLICY IF EXISTS "projects_insert_owner_or_admin" ON public.projects;
CREATE POLICY "projects_insert_owner_or_admin" ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = author_id
      AND COALESCE(moderation_status, 'pending') = 'pending'
      AND public.is_not_suspended()
    )
  );

-- 4. Restrict direct client UPDATEs: non-admins cannot self-approve directly
DROP POLICY IF EXISTS "projects_update_owner_or_admin" ON public.projects;
CREATE POLICY "projects_update_owner_or_admin" ON public.projects
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = author_id
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = author_id
      AND moderation_status IN ('pending', 'rejected')
      AND public.is_not_suspended()
    )
  );
