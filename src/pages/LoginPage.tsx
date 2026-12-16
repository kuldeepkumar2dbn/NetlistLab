import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { Button, Card, Input } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export function LoginPage() {
  const { signIn, signInWithGoogle, requestPasswordReset, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawNext = searchParams.get('next');
  const safeNext =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';
  const callbackError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(() =>
    callbackError === 'auth_callback_failed'
      ? 'Google sign-in could not be completed. Please try again.'
      : callbackError
        ? 'Authentication failed. Please try again.'
        : null,
  );
  const [info, setInfo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  async function handleGoogleLogin() {
    setError(null);
    setInfo(null);
    setIsGoogleLoading(true);
    const res = await signInWithGoogle(safeNext);
    if (res.error) {
      setIsGoogleLoading(false);
      setError(res.error);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (resetMode) {
      const emailCheck = z.string().trim().email().safeParse(email);
      if (!emailCheck.success) {
        setError('Please enter a valid email address.');
        return;
      }
      setIsSubmitting(true);
      await requestPasswordReset(emailCheck.data);
      setIsSubmitting(false);
      setInfo('If an account exists for that email, a password reset link has been sent.');
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials.');
      return;
    }

    setIsSubmitting(true);
    const res = await signIn(parsed.data.email, parsed.data.password);
    setIsSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    navigate(safeNext);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <Card padding="lg">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0069FD]/10 text-[#0069FD] dark:bg-[#0069FD]/15 dark:text-[#60A5FA]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {resetMode ? 'Reset Password' : 'Log in to NetlistLab'}
            </h1>
            <p className="text-xs text-muted">Where Hardware, Software & AI Builders Showcase Real Work.</p>
          </div>
        </div>

        {!isConfigured && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            Supabase environment variables are not configured in <code>.env</code> yet. Copy{' '}
            <code>.env.example</code> to <code>.env</code> and add your project keys to enable live login.
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {!resetMode && (
          <div className="mt-5 space-y-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{isGoogleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
            </button>

            <p className="text-center text-[11px] leading-relaxed text-muted">
              By signing in, you agree to NetlistLab&apos;s{' '}
              <Link to="/terms" className="font-medium text-primary hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-medium text-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted">
                Or continue with email
              </span>
              <div className="flex-grow border-t border-border" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          {!resetMode && (
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
            />
          )}

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setResetMode((prev) => !prev);
                setError(null);
                setInfo(null);
              }}
              className="text-xs font-medium text-primary hover:underline"
            >
              {resetMode ? 'Back to login' : 'Forgot password?'}
            </button>
          </div>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            {resetMode ? 'Send reset link' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-foreground-secondary">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </Card>
    </div>
  );
}
