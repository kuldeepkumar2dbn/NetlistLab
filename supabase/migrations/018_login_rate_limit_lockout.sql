-- =============================================================================
-- Migration 018: Composite Email+IP & IP-Flood Login Brute-Force Protection
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.login_attempt_limits (
  attempt_key text PRIMARY KEY,
  failed_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_attempt_at timestamptz NOT NULL DEFAULT now()
);

-- Strict Privacy: Enable RLS with zero public policies (service_role / SECURITY DEFINER only)
ALTER TABLE public.login_attempt_limits ENABLE ROW LEVEL SECURITY;

-- 1. Check whether either email+IP (5 attempts) or IP-flood (20 attempts) is currently locked
CREATE OR REPLACE FUNCTION public.check_login_lockout(p_email text, p_ip text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_combo_key text := 'combo:' || lower(trim(COALESCE(p_email, ''))) || ':' || trim(COALESCE(p_ip, 'unknown'));
  v_ip_key text := 'ip:' || trim(COALESCE(p_ip, 'unknown'));
  v_combo RECORD;
  v_ip RECORD;
  v_max_locked_until timestamptz := NULL;
  v_retry_sec integer := 0;
  v_combo_failed integer := 0;
BEGIN
  SELECT failed_count, locked_until, last_attempt_at
  INTO v_combo
  FROM public.login_attempt_limits
  WHERE attempt_key = v_combo_key;

  SELECT failed_count, locked_until, last_attempt_at
  INTO v_ip
  FROM public.login_attempt_limits
  WHERE attempt_key = v_ip_key;

  IF v_combo.locked_until IS NOT NULL AND v_combo.locked_until > now() THEN
    v_max_locked_until := v_combo.locked_until;
  END IF;

  IF v_ip.locked_until IS NOT NULL AND v_ip.locked_until > now() THEN
    IF v_max_locked_until IS NULL OR v_ip.locked_until > v_max_locked_until THEN
      v_max_locked_until := v_ip.locked_until;
    END IF;
  END IF;

  IF v_max_locked_until IS NOT NULL THEN
    v_retry_sec := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_max_locked_until - now())))::integer);
    RETURN jsonb_build_object(
      'locked', true,
      'retry_after_sec', v_retry_sec,
      'attempts_remaining', 0
    );
  END IF;

  IF v_combo.attempt_key IS NOT NULL
     AND v_combo.last_attempt_at >= now() - interval '15 minutes'
     AND (v_combo.locked_until IS NULL OR v_combo.locked_until <= now())
  THEN
    -- If a previous lock already expired, treat failed_count as 0
    IF v_combo.locked_until IS NOT NULL AND v_combo.locked_until <= now() THEN
      v_combo_failed := 0;
    ELSE
      v_combo_failed := COALESCE(v_combo.failed_count, 0);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'locked', false,
    'retry_after_sec', 0,
    'attempts_remaining', GREATEST(0, 5 - v_combo_failed)
  );
END;
$$;

-- 2. Atomically record a failed login attempt for both email+IP (threshold 5) and IP-only (threshold 20)
CREATE OR REPLACE FUNCTION public.record_failed_login(p_email text, p_ip text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_combo_key text := 'combo:' || lower(trim(COALESCE(p_email, ''))) || ':' || trim(COALESCE(p_ip, 'unknown'));
  v_ip_key text := 'ip:' || trim(COALESCE(p_ip, 'unknown'));
  v_combo_count integer := 0;
  v_ip_count integer := 0;
  v_combo_locked_until timestamptz := NULL;
  v_ip_locked_until timestamptz := NULL;
  v_is_locked boolean := false;
  v_retry_sec integer := 0;
BEGIN
  -- Upsert & increment combo (email + IP) counter
  INSERT INTO public.login_attempt_limits (attempt_key, failed_count, locked_until, last_attempt_at)
  VALUES (v_combo_key, 1, NULL, now())
  ON CONFLICT (attempt_key) DO UPDATE
  SET
    failed_count = CASE
      WHEN public.login_attempt_limits.locked_until IS NOT NULL AND public.login_attempt_limits.locked_until <= now() THEN 1
      WHEN public.login_attempt_limits.last_attempt_at < now() - interval '15 minutes' THEN 1
      ELSE public.login_attempt_limits.failed_count + 1
    END,
    locked_until = CASE
      WHEN (
        CASE
          WHEN public.login_attempt_limits.locked_until IS NOT NULL AND public.login_attempt_limits.locked_until <= now() THEN 1
          WHEN public.login_attempt_limits.last_attempt_at < now() - interval '15 minutes' THEN 1
          ELSE public.login_attempt_limits.failed_count + 1
        END
      ) >= 5 THEN now() + interval '3 minutes'
      ELSE NULL
    END,
    last_attempt_at = now()
  RETURNING failed_count, locked_until INTO v_combo_count, v_combo_locked_until;

  -- Upsert & increment IP-only flood counter (threshold 20)
  INSERT INTO public.login_attempt_limits (attempt_key, failed_count, locked_until, last_attempt_at)
  VALUES (v_ip_key, 1, NULL, now())
  ON CONFLICT (attempt_key) DO UPDATE
  SET
    failed_count = CASE
      WHEN public.login_attempt_limits.locked_until IS NOT NULL AND public.login_attempt_limits.locked_until <= now() THEN 1
      WHEN public.login_attempt_limits.last_attempt_at < now() - interval '15 minutes' THEN 1
      ELSE public.login_attempt_limits.failed_count + 1
    END,
    locked_until = CASE
      WHEN (
        CASE
          WHEN public.login_attempt_limits.locked_until IS NOT NULL AND public.login_attempt_limits.locked_until <= now() THEN 1
          WHEN public.login_attempt_limits.last_attempt_at < now() - interval '15 minutes' THEN 1
          ELSE public.login_attempt_limits.failed_count + 1
        END
      ) >= 20 THEN now() + interval '3 minutes'
      ELSE NULL
    END,
    last_attempt_at = now()
  RETURNING failed_count, locked_until INTO v_ip_count, v_ip_locked_until;

  IF (v_combo_locked_until IS NOT NULL AND v_combo_locked_until > now())
     OR (v_ip_locked_until IS NOT NULL AND v_ip_locked_until > now())
  THEN
    v_is_locked := true;
    v_retry_sec := 180;
  END IF;

  RETURN jsonb_build_object(
    'locked', v_is_locked,
    'retry_after_sec', v_retry_sec,
    'attempts_remaining', CASE WHEN v_is_locked THEN 0 ELSE GREATEST(0, 5 - v_combo_count) END
  );
END;
$$;

-- 3. Clear combo attempts upon successful login
CREATE OR REPLACE FUNCTION public.clear_login_attempts(p_email text, p_ip text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_combo_key text := 'combo:' || lower(trim(COALESCE(p_email, ''))) || ':' || trim(COALESCE(p_ip, 'unknown'));
BEGIN
  UPDATE public.login_attempt_limits
  SET failed_count = 0,
      locked_until = NULL,
      last_attempt_at = now()
  WHERE attempt_key = v_combo_key;
END;
$$;

REVOKE ALL ON FUNCTION public.check_login_lockout(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_failed_login(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_login_attempts(text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.check_login_lockout(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_failed_login(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.clear_login_attempts(text, text) TO service_role;
