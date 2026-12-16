-- =============================================================================
-- Migration 015: Privacy-Safe Admin Data Matrix Analytics
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL CHECK (char_length(session_id) BETWEEN 8 AND 100),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (
    event_type IN ('page_dwell', 'search_query', 'project_action', 'funnel_step')
  ),
  path text NOT NULL CHECK (char_length(path) BETWEEN 1 AND 240 AND path NOT LIKE '/admin%'),
  target_label text CHECK (target_label IS NULL OR char_length(target_label) <= 160),
  duration_sec integer NOT NULL DEFAULT 0 CHECK (duration_sec >= 0 AND duration_sec <= 1800),
  device_type text NOT NULL DEFAULT 'desktop' CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  theme_mode text NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light', 'dark')),
  referrer_source text NOT NULL DEFAULT 'direct' CHECK (char_length(referrer_source) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_path_type
  ON public.analytics_events (path, event_type);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created
  ON public.analytics_events (event_type, created_at DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Strict Privacy: Only admins can read or delete analytics rows
DROP POLICY IF EXISTS "Admin select analytics_events" ON public.analytics_events;
CREATE POLICY "Admin select analytics_events"
  ON public.analytics_events
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'subadmin'
        AND p.is_suspended = false
        AND COALESCE((p.admin_permissions->>'can_view_analytics')::boolean, false) = true
    )
  );

DROP POLICY IF EXISTS "Admin delete analytics_events" ON public.analytics_events;
CREATE POLICY "Admin delete analytics_events"
  ON public.analytics_events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Allow validated anonymous or authenticated event ingestion (no PII, capped duration, no /admin paths)
DROP POLICY IF EXISTS "Validated insert analytics_events" ON public.analytics_events;
CREATE POLICY "Validated insert analytics_events"
  ON public.analytics_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND path NOT LIKE '/admin%'
    AND duration_sec >= 0
    AND duration_sec <= 1800
  );

-- Fast aggregated Data Matrix RPC for Admin Portal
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
  v_submit_started bigint := 0;
  v_submit_completed bigint := 0;
  v_conversion_rate numeric := 0;
  v_page_matrix jsonb := '[]'::jsonb;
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
    COALESCE(ROUND(AVG(duration_sec) FILTER (WHERE event_type = 'page_dwell'))::integer, 0)
  INTO
    v_total_views,
    v_unique_sessions,
    v_logged_in_users,
    v_guest_sessions,
    v_avg_duration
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
      'submit_conversion_rate', v_conversion_rate
    ),
    'page_matrix', v_page_matrix,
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
