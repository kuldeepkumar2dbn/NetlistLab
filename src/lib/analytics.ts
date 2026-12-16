import { isSupabaseConfigured, supabase } from './supabase';

export type AnalyticsEventType =
  | 'page_dwell'
  | 'search_query'
  | 'project_action'
  | 'funnel_step';

const SESSION_KEY = 'netlistlab_analytics_session_v1';

function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `anon-${Date.now().toString(36)}`;
  }
}

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getThemeMode(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function getReferrerSource(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  try {
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (!host || host.includes('netlistlab.com') || host === window.location.hostname) {
      return 'direct';
    }
    if (host.includes('google.')) return 'google';
    if (host.includes('linkedin.')) return 'linkedin';
    if (host.includes('instagram.')) return 'instagram';
    if (host.includes('discord.')) return 'discord';
    if (host.includes('github.')) return 'github';
    if (host.includes('t.co') || host.includes('x.com') || host.includes('twitter.')) return 'x';
    return host.slice(0, 80);
  } catch {
    return 'direct';
  }
}

export function normalizeAnalyticsPath(pathname: string): string {
  const clean = (pathname || '/').split('?')[0]!.slice(0, 240);
  if (clean.startsWith('/projects/') && clean.length > '/projects/'.length) {
    return '/projects/[slug]';
  }
  if (clean.startsWith('/categories/') && clean.length > '/categories/'.length) {
    return '/categories/[slug]';
  }
  if (clean.startsWith('/profile/') && clean.length > '/profile/'.length) {
    return '/profile/[username]';
  }
  if (clean.startsWith('/u/') && clean.length > '/u/'.length) {
    return '/u/[username]';
  }
  if (clean.startsWith('/news/') && clean.length > '/news/'.length) {
    return '/news/[slug]';
  }
  return clean || '/';
}

let cachedAccessToken: string | null = null;

export function setAnalyticsAccessToken(token: string | null) {
  cachedAccessToken = token;
}

export function sendAnalyticsPayload(payload: {
  event_type: AnalyticsEventType;
  path: string;
  target_label?: string | null;
  duration_sec?: number;
}) {
  if (typeof window === 'undefined') return;
  const normalizedPath = normalizeAnalyticsPath(payload.path);
  if (normalizedPath.startsWith('/admin')) return;

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return;

  const duration = Math.max(0, Math.min(1800, Math.round(payload.duration_sec ?? 0)));
  if (payload.event_type === 'page_dwell' && duration < 2) return;

  const body = JSON.stringify({
    session_id: getSessionId(),
    event_type: payload.event_type,
    path: normalizedPath,
    target_label: payload.target_label ? payload.target_label.slice(0, 160) : null,
    duration_sec: duration,
    device_type: getDeviceType(),
    theme_mode: getThemeMode(),
    referrer_source: getReferrerSource(),
  });

  const endpoint = `${supabaseUrl}/functions/v1/analytics-ingest`;

  try {
    if (!cachedAccessToken && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
      const ok = navigator.sendBeacon(`${endpoint}?apikey=${encodeURIComponent(supabaseAnonKey)}`, blob);
      if (ok) return;
    }

    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        ...(cachedAccessToken ? { Authorization: `Bearer ${cachedAccessToken}` } : {}),
      },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never block UI on analytics failure
  }
}

export function trackEvent(
  eventType: AnalyticsEventType,
  targetLabel: string,
  path?: string,
  durationSec = 0,
) {
  const currentPath =
    path ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  sendAnalyticsPayload({
    event_type: eventType,
    path: currentPath,
    target_label: targetLabel,
    duration_sec: durationSec,
  });
}

export interface DataMatrixSummary {
  total_views: number;
  unique_sessions: number;
  logged_in_users: number;
  guest_sessions: number;
  avg_session_duration_sec: number;
  submit_conversion_rate: number;
}

export interface DataMatrixPageRow {
  path: string;
  views: number;
  unique_visitors: number;
  avg_dwell_sec: number;
  total_dwell_sec: number;
}

export interface DataMatrixDailyPoint {
  day: string;
  views: number;
  unique_sessions: number;
}

export interface DataMatrixFeatureRow {
  target_label: string;
  count: number;
}

export interface DataMatrixSearchRow {
  query: string;
  count: number;
  zero_results: boolean;
}

export interface DataMatrixBreakdownItem {
  label: string;
  count: number;
}

export interface AdminDataMatrixResponse {
  summary: DataMatrixSummary;
  page_matrix: DataMatrixPageRow[];
  daily_trend: DataMatrixDailyPoint[];
  feature_engagement: DataMatrixFeatureRow[];
  top_searches: DataMatrixSearchRow[];
  device_and_theme: {
    devices: DataMatrixBreakdownItem[];
    themes: DataMatrixBreakdownItem[];
    referrers: DataMatrixBreakdownItem[];
  };
}

export async function fetchAdminDataMatrix(daysBack: number): Promise<AdminDataMatrixResponse> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      summary: {
        total_views: 0,
        unique_sessions: 0,
        logged_in_users: 0,
        guest_sessions: 0,
        avg_session_duration_sec: 0,
        submit_conversion_rate: 0,
      },
      page_matrix: [],
      daily_trend: [],
      feature_engagement: [],
      top_searches: [],
      device_and_theme: {
        devices: [],
        themes: [],
        referrers: [],
      },
    };
  }

  const { data, error } = await supabase.rpc('get_admin_data_matrix', {
    days_back: daysBack,
  });

  if (error) {
    throw new Error(error.message || 'Unable to load Data Matrix analytics.');
  }

  return data as AdminDataMatrixResponse;
}
