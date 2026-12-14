import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Flag,
  FolderKanban,
  History,
  LayoutDashboard,
  Lock,
  Megaphone,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button, Card, Skeleton } from '../ui';
import { useAuth } from '../../features/auth/useAuth';

const adminNav = [
  { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/admin/moderation', label: 'Moderation', icon: <ShieldCheck className="h-4 w-4" />, end: false },
  { to: '/admin/banners', label: 'Banners', icon: <Megaphone className="h-4 w-4" />, end: false },
  { to: '/admin/audit', label: 'Audit Logs', icon: <History className="h-4 w-4" />, end: false },
  { to: '/admin/projects', label: 'Projects', icon: <FolderKanban className="h-4 w-4" />, end: false },
  { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" />, end: false },
  { to: '/admin/categories', label: 'Categories & Engine', icon: <Settings2 className="h-4 w-4" />, end: false },
  { to: '/admin/reports', label: 'Reports & Logs', icon: <Flag className="h-4 w-4" />, end: false },
];

export function AdminLayout() {
  const { user, profile, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!user || profile?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-foreground">Administrator Access Required</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            This area is restricted to server-verified platform administrators. All administrative
            actions are enforced by PostgreSQL RLS and Edge Functions.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
            {!user && (
              <Link to="/login">
                <Button leftIcon={<Lock className="h-4 w-4" />}>Log in</Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <Card padding="sm">
            <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
              NetlistLab Admin
            </div>
            <nav aria-label="Admin navigation" className="mt-1 space-y-1">
              {adminNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </Card>
        </aside>

        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
