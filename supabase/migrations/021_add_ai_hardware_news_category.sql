-- =============================================================================
-- Migration 021: Optimize News Category Queries & Support "AI & Hardware"
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_news_category_published_created
  ON public.news (category, is_published, created_at DESC);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'news'
      AND constraint_name = 'news_category_check'
  ) THEN
    ALTER TABLE public.news DROP CONSTRAINT news_category_check;
    ALTER TABLE public.news ADD CONSTRAINT news_category_check CHECK (
      category IN (
        'Hardware & Chips',
        'AI & Hardware',
        'AI & Models',
        'Robotics & IoT',
        'Web & DevTools',
        'Engineering'
      )
    );
  END IF;
END $$;
