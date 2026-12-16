import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { Button, Card, Input } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';

const registerSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,30}$/, 'Username must be 3–30 lowercase letters, numbers, - or _.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters.')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
});

export function RegisterPage() {
  const { signUp, isConfigured } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsed = registerSchema.safeParse({ displayName, username, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your registration details.');
      return;
    }

    setIsSubmitting(true);
    const res = await signUp(parsed.data);
    setIsSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSuccessMsg(
      res.needsEmailVerification
        ? 'Account created! Please check your email and verify your address before logging in.'
        : 'Account created! You can now log in and start publishing projects.',
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <Card padding="lg">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DC2626]/10 text-[#DC2626] dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Join NetlistLab</h1>
            <p className="text-xs text-muted">Join hardware, software & AI builders sharing real work.</p>
          </div>
        </div>

        {!isConfigured && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            Supabase environment variables are not configured in <code>.env</code> yet. Copy{' '}
            <code>.env.example</code> to <code>.env</code> and add your project keys to enable registration.
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <Input
            label="Display Name"
            name="displayName"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Aarav Mehta"
          />

          <Input
            label="Username"
            name="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            placeholder="aarav-embedded"
            helperText="3–30 lowercase letters, numbers, hyphens, or underscores."
          />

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

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 10 characters"
            helperText="At least 10 chars with uppercase, lowercase, and a number."
          />

          <Button type="submit" variant="danger" className="w-full" isLoading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-foreground-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  );
}
