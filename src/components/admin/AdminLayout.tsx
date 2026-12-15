import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Flag,
  FolderKanban,
  GraduationCap,
  History,
  LayoutDashboard,
  Lock,
  Megaphone,
  Newspaper,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button, Card, Skeleton } from '../ui';
import { useAuth } from '../../features/auth/useAuth';

const adminNav = [
  { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true, subadminAllowed: false },
  { to: '/admin/moderation', label: 'Moderation', icon: <ShieldCheck className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/banners', label: 'Banners', icon: <Megaphone className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/news', label: 'News Manager', icon: <Newspaper className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/opportunities', label: 'Opportunities', icon: <Briefcase className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/mentors', label: 'Mentors', icon: <GraduationCap className="h-4 w-4" />, end: false, subadminAllowed: true },
  { to: '/admin/audit', label: 'Audit Logs', icon: <History className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/projects', label: 'Projects', icon: <FolderKanban className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/categories', label: 'Categories & Engine', icon: <Settings2 className="h-4 w-4" />, end: false, subadminAllowed: false },
  { to: '/admin/reports', label: 'Reports & Logs', icon: <Flag className="h-4 w-4" />, end: false, subadminAllowed: false },
];

export function AdminLayout() {
  const { user, profile, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';
  const isSubadmin = profile?.role === 'subadmin';

  if (!user || (!isAdmin && !isSubadmin)) {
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

  const visibleNav = isAdmin ? adminNav : adminNav.filter((item) => item.subadminAllowed);
  const subadminBlocked = isSubadmin && !location.pathname.startsWith('/admin/mentors');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <Card padding="sm">
            <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
              {isSubadmin ? 'NetlistLab Sub-Admin' : 'NetlistLab Admin'}
            </div>
            <nav aria-label="Admin navigation" className="mt-1 space-y-1">
              {visibleNav.map((item) => (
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
          {subadminBlocked ? (
            <Card padding="lg" className="text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-amber-500" />
              <h2 className="mt-3 text-lg font-bold text-foreground">Sub-Admin Access Scope</h2>
              <p className="mt-1 text-xs text-muted">
                Sub-admins have access to the Mentors review queue.
              </p>
              <div className="mt-4">
                <Link to="/admin/mentors">
                  <Button size="sm">Go to Mentors Manager</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
}
