import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, Skeleton } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import { hasAnyAdminAccess } from '../../lib/admin-access-service';
import { supabase } from '../../lib/supabase';

interface RequireAuthProps {
  children: ReactNode;
  requireAdmin?: boolean;
  allowSubadmin?: boolean;
}

export function RequireAuth({
  children,
  requireAdmin = false,
  allowSubadmin = false,
}: RequireAuthProps) {
  const { user, profile, isLoading, isConfigured } = useAuth();
  const location = useLocation();
  const [verified, setVerified] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    if (!isConfigured || !supabase) {
      setVerified(false);
      return;
    }

    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        setVerified(!error && Boolean(data.user));
      })
      .catch(() => {
        if (active) setVerified(false);
      });

    return () => {
      active = false;
    };
  }, [isConfigured, user?.id]);

  if (isLoading || verified === null) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!verified || !user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  const hasAdminAccess =
    profile?.role === 'admin' || (allowSubadmin && hasAnyAdminAccess(profile));

  if (requireAdmin && !hasAdminAccess) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card padding="lg" className="text-center">
          <ShieldAlert className="mx-auto h-9 w-9 text-red-500" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-foreground">Admin Access Required</h1>
          <p className="mt-1 text-xs text-muted">
            Your account does not have administrator permissions for this section.
          </p>
          <div className="mt-5">
            <Link to="/">
              <Button variant="outline" size="sm">
                Return Home
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
