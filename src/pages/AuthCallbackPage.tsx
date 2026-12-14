import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Card } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { supabase } from '../lib/supabase';

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext) return '/';
  const trimmed = rawNext.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return '/';
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [statusText, setStatusText] = useState('Completing Google sign-in...');
  const hasRunRef = useRef(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    async function handleCallback() {
      const oauthError = searchParams.get('error');
      const code = searchParams.get('code');
      const safeNext = sanitizeNextPath(searchParams.get('next'));

      if (oauthError || !supabase) {
        navigate('/login?error=auth_callback_failed', { replace: true });
        return;
      }

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            const { data: userCheck } = await supabase.auth.getUser();
            if (!userCheck.user) {
              navigate('/login?error=auth_callback_failed', { replace: true });
              return;
            }
          }
        } else {
          const { data: userCheck } = await supabase.auth.getUser();
          if (!userCheck.user) {
            navigate('/login?error=auth_callback_failed', { replace: true });
            return;
          }
        }

        setStatusText('Loading your profile...');
        // Never hang indefinitely if profile sync is slow — 5s timeout fallback
        await Promise.race([
          refreshProfile().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 5000)),
        ]);

        navigate(safeNext, { replace: true });
      } catch {
        navigate('/login?error=auth_callback_failed', { replace: true });
      }
    }

    void handleCallback();
  }, [navigate, refreshProfile, searchParams]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4">
      <Card padding="lg" className="w-full text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">{statusText}</p>
        <p className="mt-1 text-xs text-muted">
          Verifying your session with NetlistLab...
        </p>
      </Card>
    </div>
  );
}
