import { useEffect, useState } from 'react';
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

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      const oauthError = searchParams.get('error');
      const code = searchParams.get('code');
      const safeNext = sanitizeNextPath(searchParams.get('next'));

      if (oauthError || !supabase) {
        if (active) {
          navigate('/login?error=auth_callback_failed', { replace: true });
        }
        return;
      }

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            // If detectSessionInUrl already exchanged the PKCE code, verify user before failing
            const { data: userCheck } = await supabase.auth.getUser();
            if (!userCheck.user) {
              if (active) navigate('/login?error=auth_callback_failed', { replace: true });
              return;
            }
          }
        } else {
          const { data: userCheck } = await supabase.auth.getUser();
          if (!userCheck.user) {
            if (active) navigate('/login?error=auth_callback_failed', { replace: true });
            return;
          }
        }

        if (active) {
          setStatusText('Loading your profile...');
        }
        await refreshProfile();
        if (active) {
          navigate(safeNext, { replace: true });
        }
      } catch {
        if (active) {
          navigate('/login?error=auth_callback_failed', { replace: true });
        }
      }
    }

    void handleCallback();
    return () => {
      active = false;
    };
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
