import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getClients } from '../_shared/security.ts';

function extractClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip') || req.headers.get('cf-connecting-ip');
  if (realIp && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return 'unknown';
}

interface LockoutResult {
  locked: boolean;
  retry_after_sec: number;
  attempts_remaining: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = (await req.json()) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !email.includes('@') || !password) {
      return jsonResponse({ error: 'Valid email and password are required.' }, 400);
    }

    const ip = extractClientIp(req);
    const { adminClient } = getClients(null);

    // 1. Pre-check lockout before calling Supabase Auth
    const { data: preCheck } = await adminClient.rpc('check_login_lockout', {
      p_email: email,
      p_ip: ip,
    });
    const pre = (preCheck as LockoutResult | null) ?? {
      locked: false,
      retry_after_sec: 0,
      attempts_remaining: 5,
    };

    if (pre.locked) {
      return jsonResponse(
        {
          error: 'Too many failed login attempts. Please wait for the cooldown timer.',
          locked: true,
          retryAfterSec: pre.retry_after_sec,
          attemptsRemaining: 0,
        },
        429,
      );
    }

    // 2. Attempt password authentication via anon Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !signInData.session) {
      const { data: recData } = await adminClient.rpc('record_failed_login', {
        p_email: email,
        p_ip: ip,
      });
      const rec = (recData as LockoutResult | null) ?? {
        locked: false,
        retry_after_sec: 0,
        attempts_remaining: 4,
      };

      return jsonResponse(
        {
          error: rec.locked
            ? 'Too many failed login attempts. Please wait for the cooldown timer.'
            : 'Invalid email or password.',
          locked: rec.locked,
          retryAfterSec: rec.retry_after_sec,
          attemptsRemaining: rec.attempts_remaining,
        },
        rec.locked ? 429 : 401,
      );
    }

    // 3. Clear combo attempts on success
    await adminClient.rpc('clear_login_attempts', {
      p_email: email,
      p_ip: ip,
    });

    return jsonResponse({
      ok: true,
      session: signInData.session,
      user: signInData.user,
    });
  } catch {
    return jsonResponse({ error: 'Unable to process login request.' }, 500);
  }
});
