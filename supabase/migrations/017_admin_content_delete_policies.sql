-- =============================================================================
-- Migration 017: Explicit Admin Content DELETE RLS Policies & Cascade Safety
-- =============================================================================

-- 1. Explicit FOR DELETE policies across all admin-managed content tables
DROP POLICY IF EXISTS "projects_admin_delete" ON public.projects;
CREATE POLICY "projects_admin_delete" ON public.projects
  FOR DELETE
  USING (public.has_admin_permission('can_moderate_projects'));

DROP POLICY IF EXISTS "news_admin_delete" ON public.news;
CREATE POLICY "news_admin_delete" ON public.news
  FOR DELETE
  USING (public.has_admin_permission('can_manage_news'));

DROP POLICY IF EXISTS "opportunities_admin_delete" ON public.opportunities;
CREATE POLICY "opportunities_admin_delete" ON public.opportunities
  FOR DELETE
  USING (public.has_admin_permission('can_manage_opportunities'));

DROP POLICY IF EXISTS "mentor_apps_admin_delete" ON public.mentor_applications;
CREATE POLICY "mentor_apps_admin_delete" ON public.mentor_applications
  FOR DELETE
  USING (public.has_admin_permission('can_approve_mentors'));

DROP POLICY IF EXISTS "site_banners_admin_delete" ON public.site_banners;
CREATE POLICY "site_banners_admin_delete" ON public.site_banners
  FOR DELETE
  USING (public.has_admin_permission('can_manage_banners'));

DO $$
BEGIN
  IF to_regclass('public.mentors') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "mentors_admin_delete" ON public.mentors';
    EXECUTE 'CREATE POLICY "mentors_admin_delete" ON public.mentors FOR DELETE USING (public.has_admin_permission(''can_approve_mentors''))';
  END IF;

  IF to_regclass('public.placement_banners') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.placement_banners ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "placement_banners_admin_delete" ON public.placement_banners';
    EXECUTE 'CREATE POLICY "placement_banners_admin_delete" ON public.placement_banners FOR DELETE USING (public.has_admin_permission(''can_manage_banners''))';
  END IF;
END $$;

-- 2. Ensure safe cascade / set null on foreign keys referencing public.projects(id)
DO $$
DECLARE
  fk_rec RECORD;
BEGIN
  FOR fk_rec IN
    SELECT
      tc.table_schema,
      tc.table_name,
      tc.constraint_name,
      kcu.column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND ccu.table_name = 'projects'
      AND ccu.column_name = 'id'
  LOOP
    IF fk_rec.table_name IN ('site_banners', 'placement_banners') THEN
      EXECUTE format(
        'ALTER TABLE %I.%I DROP CONSTRAINT %I, ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES public.projects(id) ON DELETE SET NULL',
        fk_rec.table_schema, fk_rec.table_name, fk_rec.constraint_name, fk_rec.constraint_name, fk_rec.column_name
      );
    ELSE
      EXECUTE format(
        'ALTER TABLE %I.%I DROP CONSTRAINT %I, ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES public.projects(id) ON DELETE CASCADE',
        fk_rec.table_schema, fk_rec.table_name, fk_rec.constraint_name, fk_rec.constraint_name, fk_rec.column_name
      );
    END IF;
  END LOOP;
END $$;
