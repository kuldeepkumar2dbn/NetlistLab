import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { Button, Card, Input } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export function LoginPage() {
  const { signIn, requestPasswordReset, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetMode, setResetMode] = useState(false);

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

    navigate('/dashboard');
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <Card padding="lg">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
