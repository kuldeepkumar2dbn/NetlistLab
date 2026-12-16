import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getClients } from '../_shared/security.ts';

const ALLOWED_EVENTS = new Set([
  'page_dwell',
  'search_query',
  'project_action',
  'funnel_step',
]);
const ALLOWED_DEVICES = new Set(['mobile', 'tablet', 'desktop']);
const ALLOWED_THEMES = new Set(['light', 'dark']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const rawText = await req.text();
    if (!rawText || rawText.length > 4096) {
      return jsonResponse({ error: 'Invalid payload size' }, 400);
    }

    const body = JSON.parse(rawText) as {
      session_id?: unknown;
      event_type?: unknown;
      path?: unknown;
      target_label?: unknown;
      duration_sec?: unknown;
      device_type?: unknown;
      theme_mode?: unknown;
      referrer_source?: unknown;
    };

    const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
    const eventType = typeof body.event_type === 'string' ? body.event_type.trim() : '';
    const path = typeof body.path === 'string' ? body.path.trim().slice(0, 240) : '';

    if (sessionId.length < 8 || sessionId.length > 100) {
      return jsonResponse({ error: 'Invalid session_id' }, 400);
    }
    if (!ALLOWED_EVENTS.has(eventType)) {
      return jsonResponse({ error: 'Invalid event_type' }, 400);
    }
    if (!path.startsWith('/') || path.startsWith('/admin')) {
      return jsonResponse({ ok: true, skipped: true });
    }

    const rawDuration =
      typeof body.duration_sec === 'number' && Number.isFinite(body.duration_sec)
        ? Math.round(body.duration_sec)
        : 0;
    const durationSec = Math.max(0, Math.min(1800, rawDuration));

    if (eventType === 'page_dwell' && durationSec < 2) {
      return jsonResponse({ ok: true, skipped: true });
    }

    const targetLabel =
      typeof body.target_label === 'string' && body.target_label.trim().length > 0
        ? body.target_label.trim().slice(0, 160)
        : null;

    const deviceType =
      typeof body.device_type === 'string' && ALLOWED_DEVICES.has(body.device_type)
        ? body.device_type
        : 'desktop';
    const themeMode =
      typeof body.theme_mode === 'string' && ALLOWED_THEMES.has(body.theme_mode)
        ? body.theme_mode
        : 'light';
    const referrerSource =
      typeof body.referrer_source === 'string' && body.referrer_source.trim().length > 0
        ? body.referrer_source.trim().slice(0, 80)
        : 'direct';

    const authHeader = req.headers.get('Authorization');
    const { userClient, adminClient } = getClients(authHeader);

    let userId: string | null = null;
    if (authHeader) {
      const { data } = await userClient.auth.getUser().catch(() => ({ data: { user: null } }));
      userId = data?.user?.id ?? null;
    }

    const { error } = await adminClient.from('analytics_events').insert({
      session_id: sessionId,
      user_id: userId,
      event_type: eventType,
      path,
      target_label: targetLabel,
      duration_sec: durationSec,
      device_type: deviceType,
      theme_mode: themeMode,
      referrer_source: referrerSource,
    });

    if (error) {
      return jsonResponse({ error: 'Insert failed' }, 500);
    }

    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ error: 'Invalid request' }, 400);
  }
});
