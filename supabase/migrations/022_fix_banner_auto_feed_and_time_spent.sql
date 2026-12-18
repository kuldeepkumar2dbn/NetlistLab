-- =============================================================================
-- Migration 022: Fix Banner Auto-Feed UUID Handling & User Time Spent Analytics
-- =============================================================================
-- Safe, idempotent migration:
-- 1. Adds optional non-UUID `slug` column to `public.site_banners` and ensures
--    auto-feed rows exist with Postgres-generated UUIDs (`gen_random_uuid()`).
-- 2. Deduplicates any duplicate auto-feed banner rows and adds a partial unique
--    index so (placement, banner_type) is unique for auto-feed slots.
-- 3. Extends `public.get_admin_data_matrix(days_back)` with:
--      - summary.total_time_spent_sec
--      - active_users_time (aggregated per-user time spent for admins/subadmins)
-- 4. Adds a safe `public.record_analytics_event(...)` SECURITY DEFINER RPC
--    that derives `user_id` strictly from `auth.uid()` (never client-supplied)
--    so dwell/heartbeat tracking always works even if the edge function is
--    unreachable.
-- =============================================================================

-- 1. Ensure site_banners has a non-UUID slug column for semantic identifiers
ALTER TABLE public.site_banners
  ADD COLUMN IF NOT EXISTS slug TEXT;

-- Clean up duplicate auto-feed rows (keep the most recently updated row)
DELETE FROM public.site_banners a
USING public.site_banners b
WHERE a.slot IS NULL
  AND b.slot IS NULL
  AND a.placement = b.placement
  AND a.banner_type = b.banner_type
  AND a.banner_type IN ('auto_trending', 'auto_latest_news')
  AND (
    a.updated_at < b.updated_at
    OR (a.updated_at = b.updated_at AND a.id::text < b.id::text)
  );

-- Backfill semantic slugs on auto-feed rows
UPDATE public.site_banners
SET slug = CASE
  WHEN placement = 'explore' AND banner_type = 'auto_trending' THEN 'explore-auto-trending'
  WHEN placement = 'news' AND banner_type = 'auto_latest_news' THEN 'news-auto-latest'
  ELSE slug
END
WHERE slot IS NULL
  AND banner_type IN ('auto_trending', 'auto_latest_news')
  AND (slug IS NULL OR slug = '');

-- Seed default auto-feed rows using Postgres-generated UUIDs if missing
INSERT INTO public.site_banners (slug, placement, banner_type, title, subtitle, message, is_active, sort_order)
SELECT
  'explore-auto-trending',
  'explore',
  'auto_trending',
  'Trending in Last 24 Hours',
  'Auto-curated top viewed builds',
  'Auto-Show Trending Projects (Highest Views in 24 Hours)',
  TRUE,
  0
WHERE NOT EXISTS (
  SELECT 1
  FROM public.site_banners
  WHERE slot IS NULL
    AND placement = 'explore'
    AND banner_type = 'auto_trending'
);

INSERT INTO public.site_banners (slug, placement, banner_type, title, subtitle, message, is_active, sort_order)
SELECT
  'news-auto-latest',
  'news',
  'auto_latest_news',
  'Latest Engineering & Tech News',
  'Auto-curated newly added briefs',
  'Auto-Show Newly Added News',
  TRUE,
  0
WHERE NOT EXISTS (
  SELECT 1
  FROM public.site_banners
  WHERE slot IS NULL
    AND placement = 'news'
    AND banner_type = 'auto_latest_news'
);

-- Enforce uniqueness for auto-feed rows per placement
CREATE UNIQUE INDEX IF NOT EXISTS uq_site_banners_auto_feed
  ON public.site_banners (placement, banner_type)
  WHERE slot IS NULL AND banner_type IN ('auto_trending', 'auto_latest_news');

-- 2. Index to speed up per-user time-spent aggregation in Data Matrix
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_dwell
  ON public.analytics_events (user_id, event_type, created_at DESC)
  WHERE user_id IS NOT NULL;

-- 3. Secure RPC for heartbeat / dwell event ingestion (always trusts auth.uid())
CREATE OR REPLACE FUNCTION public.record_analytics_event(
  p_session_id text,
  p_event_type text,
  p_path text,
  p_target_label text DEFAULT NULL,
  p_duration_sec integer DEFAULT 0,
  p_device_type text DEFAULT 'desktop',
  p_theme_mode text DEFAULT 'light',
  p_referrer_source text DEFAULT 'direct'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id text := left(trim(COALESCE(p_session_id, '')), 100);
  v_event_type text := trim(COALESCE(p_event_type, ''));
  v_path text := left(trim(COALESCE(p_path, '/')), 240);
  v_target_label text := NULLIF(left(trim(COALESCE(p_target_label, '')), 160), '');
  v_duration integer := GREATEST(0, LEAST(1800, COALESCE(p_duration_sec, 0)));
  v_device text := CASE
    WHEN p_device_type IN ('mobile', 'tablet', 'desktop') THEN p_device_type
    ELSE 'desktop'
  END;
  v_theme text := CASE
    WHEN p_theme_mode IN ('light', 'dark') THEN p_theme_mode
    ELSE 'light'
  END;
  v_referrer text := left(COALESCE(NULLIF(trim(COALESCE(p_referrer_source, '')), ''), 'direct'), 80);
BEGIN
  IF char_length(v_session_id) < 8 THEN
    RETURN;
  END IF;

  IF v_event_type NOT IN ('page_dwell', 'search_query', 'project_action', 'funnel_step') THEN
    RETURN;
  END IF;

  IF v_path NOT LIKE '/%' OR v_path LIKE '/admin%' THEN
    RETURN;
  END IF;

  IF v_event_type = 'page_dwell' AND v_duration < 2 THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics_events (
    session_id,
    user_id,
    event_type,
    path,
    target_label,
    duration_sec,
    device_type,
    theme_mode,
    referrer_source
  ) VALUES (
    v_session_id,
    auth.uid(),
    v_event_type,
    v_path,
    v_target_label,
    v_duration,
    v_device,
    v_theme,
    v_referrer
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_analytics_event(text, text, text, text, integer, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_analytics_event(text, text, text, text, integer, text, text, text) TO anon, authenticated;

-- 4. Upgrade get_admin_data_matrix to include total_time_spent_sec and active_users_time
CREATE OR REPLACE FUNCTION public.get_admin_data_matrix(days_back integer DEFAULT 7)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(COALESCE(days_back, 7), 90));
  v_since timestamptz := now() - (v_days || ' days')::interval;
  v_total_views bigint := 0;
  v_unique_sessions bigint := 0;
  v_logged_in_users bigint := 0;
  v_guest_sessions bigint := 0;
  v_avg_duration integer := 0;
  v_total_time_spent bigint := 0;
  v_submit_started bigint := 0;
  v_submit_completed bigint := 0;
  v_conversion_rate numeric := 0;
  v_page_matrix jsonb := '[]'::jsonb;
  v_active_users_time jsonb := '[]'::jsonb;
  v_daily_trend jsonb := '[]'::jsonb;
  v_feature_engagement jsonb := '[]'::jsonb;
  v_top_searches jsonb := '[]'::jsonb;
  v_devices jsonb := '[]'::jsonb;
  v_themes jsonb := '[]'::jsonb;
  v_referrers jsonb := '[]'::jsonb;
BEGIN
  IF NOT (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'subadmin'
        AND p.is_suspended = false
        AND COALESCE((p.admin_permissions->>'can_view_analytics')::boolean, false) = true
    )
  ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  -- Summary KPIs
  SELECT
    COUNT(*) FILTER (WHERE event_type = 'page_dwell'),
    COUNT(DISTINCT session_id),
    COUNT(DISTINCT user_id) FILTER (WHERE user_id IS NOT NULL),
    COUNT(DISTINCT session_id) FILTER (WHERE user_id IS NULL),
    COALESCE(ROUND(AVG(duration_sec) FILTER (WHERE event_type = 'page_dwell'))::integer, 0),
    COALESCE(SUM(duration_sec) FILTER (WHERE event_type = 'page_dwell'), 0)
  INTO
    v_total_views,
    v_unique_sessions,
    v_logged_in_users,
    v_guest_sessions,
    v_avg_duration,
    v_total_time_spent
  FROM public.analytics_events
  WHERE created_at >= v_since;

  SELECT
    COUNT(*) FILTER (WHERE event_type = 'funnel_step' AND target_label = 'submit_started'),
    COUNT(*) FILTER (WHERE event_type = 'funnel_step' AND target_label = 'submit_completed')
  INTO v_submit_started, v_submit_completed
  FROM public.analytics_events
  WHERE created_at >= v_since;

  IF v_submit_started > 0 THEN
    v_conversion_rate := ROUND((v_submit_completed::numeric / v_submit_started::numeric) * 100, 1);
  ELSE
    v_conversion_rate := 0;
  END IF;

  -- Page Time & Attention Matrix
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_page_matrix
  FROM (
    SELECT
      path,
      COUNT(*) AS views,
      COUNT(DISTINCT session_id) AS unique_visitors,
      COALESCE(ROUND(AVG(duration_sec))::integer, 0) AS avg_dwell_sec,
      COALESCE(SUM(duration_sec), 0) AS total_dwell_sec
    FROM public.analytics_events
    WHERE created_at >= v_since
      AND event_type = 'page_dwell'
    GROUP BY path
    ORDER BY total_dwell_sec DESC
    LIMIT 25
  ) t;

  -- Active Authenticated Users Time Spent (Admin/Subadmin with can_view_analytics)
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_active_users_time
  FROM (
    SELECT
      e.user_id,
      COALESCE(NULLIF(p.username, ''), NULLIF(p.display_name, ''), NULLIF(p.full_name, ''), 'member') AS handle,
      COALESCE(NULLIF(p.display_name, ''), NULLIF(p.full_name, ''), NULLIF(p.username, ''), 'Member') AS display_name,
      COUNT(*) FILTER (WHERE e.event_type = 'page_dwell') AS views,
      COUNT(DISTINCT e.session_id) AS sessions,
      COALESCE(SUM(e.duration_sec) FILTER (WHERE e.event_type = 'page_dwell'), 0) AS total_time_sec,
      MAX(e.created_at) AS last_active_at
    FROM public.analytics_events e
    LEFT JOIN public.profiles p ON p.id = e.user_id
    WHERE e.created_at >= v_since
      AND e.user_id IS NOT NULL
    GROUP BY e.user_id, p.username, p.display_name, p.full_name
    ORDER BY total_time_sec DESC, last_active_at DESC
    LIMIT 50
  ) t;

  -- Daily Trend
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.day ASC), '[]'::jsonb)
  INTO v_daily_trend
  FROM (
    SELECT
      to_char(d::date, 'YYYY-MM-DD') AS day,
      COALESCE(COUNT(e.id) FILTER (WHERE e.event_type = 'page_dwell'), 0) AS views,
      COALESCE(COUNT(DISTINCT e.session_id), 0) AS unique_sessions
    FROM generate_series(
      (now() - ((v_days - 1) || ' days')::interval)::date,
      now()::date,
      '1 day'::interval
    ) AS d
    LEFT JOIN public.analytics_events e
      ON e.created_at::date = d::date
      AND e.created_at >= v_since
    GROUP BY d::date
  ) t;

  -- Feature Engagement
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_feature_engagement
  FROM (
    SELECT
      target_label,
      COUNT(*) AS count
    FROM public.analytics_events
    WHERE created_at >= v_since
      AND event_type IN ('project_action', 'funnel_step')
      AND target_label IS NOT NULL
    GROUP BY target_label
    ORDER BY count DESC
    LIMIT 12
  ) t;

  -- Top Searches (duration_sec = 1 denotes zero-result search; 0 denotes matched search)
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_searches
  FROM (
    SELECT
      lower(trim(target_label)) AS query,
      COUNT(*) AS count,
      BOOL_OR(duration_sec = 1) AS zero_results
    FROM public.analytics_events
    WHERE created_at >= v_since
      AND event_type = 'search_query'
      AND target_label IS NOT NULL
      AND char_length(trim(target_label)) > 0
    GROUP BY lower(trim(target_label))
    ORDER BY count DESC
    LIMIT 12
  ) t;

  -- Device Breakdown
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_devices
  FROM (
    SELECT device_type AS label, COUNT(DISTINCT session_id) AS count
    FROM public.analytics_events
    WHERE created_at >= v_since
    GROUP BY device_type
    ORDER BY count DESC
  ) t;

  -- Theme Breakdown
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_themes
  FROM (
    SELECT theme_mode AS label, COUNT(DISTINCT session_id) AS count
    FROM public.analytics_events
    WHERE created_at >= v_since
    GROUP BY theme_mode
    ORDER BY count DESC
  ) t;

  -- Top Referrers
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_referrers
  FROM (
    SELECT referrer_source AS label, COUNT(DISTINCT session_id) AS count
    FROM public.analytics_events
    WHERE created_at >= v_since
    GROUP BY referrer_source
    ORDER BY count DESC
    LIMIT 8
  ) t;

  RETURN jsonb_build_object(
    'summary', jsonb_build_object(
      'total_views', v_total_views,
      'unique_sessions', v_unique_sessions,
      'logged_in_users', v_logged_in_users,
      'guest_sessions', v_guest_sessions,
      'avg_session_duration_sec', v_avg_duration,
      'total_time_spent_sec', v_total_time_spent,
      'submit_conversion_rate', v_conversion_rate
    ),
    'page_matrix', v_page_matrix,
    'active_users_time', v_active_users_time,
    'daily_trend', v_daily_trend,
    'feature_engagement', v_feature_engagement,
    'top_searches', v_top_searches,
    'device_and_theme', jsonb_build_object(
      'devices', v_devices,
      'themes', v_themes,
      'referrers', v_referrers
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_data_matrix(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_data_matrix(integer) TO authenticated;
