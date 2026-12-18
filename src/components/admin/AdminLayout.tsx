import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Flag,
  FolderKanban,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  Megaphone,
  Newspaper,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Button, Card, Skeleton } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import {
  hasAnyAdminAccess,
  hasProfileAdminPermission,
  type AdminPermissionKey,
} from '../../lib/admin-access-service';

interface AdminNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end: boolean;
  permissionKey?: AdminPermissionKey;
  fullAdminOnly?: boolean;
}

const adminNav: AdminNavItem[] = [
  { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true, fullAdminOnly: true },
  { to: '/admin/data-matrix', label: 'Data Matrix', icon: <BarChart3 className="h-4 w-4" />, end: false, permissionKey: 'can_view_analytics' },
  { to: '/admin/moderation', label: 'Moderation', icon: <ShieldCheck className="h-4 w-4" />, end: false, permissionKey: 'can_moderate_projects' },
  { to: '/admin/banners', label: 'Banners', icon: <Megaphone className="h-4 w-4" />, end: false, permissionKey: 'can_manage_banners' },
  { to: '/admin/news', label: 'News Manager', icon: <Newspaper className="h-4 w-4" />, end: false, permissionKey: 'can_manage_news' },
  { to: '/admin/opportunities', label: 'Opportunities', icon: <Briefcase className="h-4 w-4" />, end: false, permissionKey: 'can_manage_opportunities' },
  { to: '/admin/mentors', label: 'Mentors', icon: <GraduationCap className="h-4 w-4" />, end: false, permissionKey: 'can_approve_mentors' },
  { to: '/admin/store', label: 'Store Manager', icon: <ShoppingBag className="h-4 w-4" />, end: false, permissionKey: 'can_manage_store' },
  { to: '/admin/access', label: 'Admin Access', icon: <KeyRound className="h-4 w-4" />, end: false, fullAdminOnly: true },
  { to: '/admin/audit', label: 'Audit Logs', icon: <History className="h-4 w-4" />, end: false, fullAdminOnly: true },
  { to: '/admin/projects', label: 'Projects', icon: <FolderKanban className="h-4 w-4" />, end: false, fullAdminOnly: true },
  { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" />, end: false, fullAdminOnly: true },
  { to: '/admin/categories', label: 'Categories & Engine', icon: <Settings2 className="h-4 w-4" />, end: false, fullAdminOnly: true },
  { to: '/admin/reports', label: 'Reports & Logs', icon: <Flag className="h-4 w-4" />, end: false, fullAdminOnly: true },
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
  const isSubadmin = !isAdmin && hasAnyAdminAccess(profile);

  if (!user || (!isAdmin && !isSubadmin)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DC2626]/10 text-[#DC2626] dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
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

  const visibleNav = isAdmin
    ? adminNav
    : adminNav.filter(
        (item) => !item.fullAdminOnly && item.permissionKey && hasProfileAdminPermission(profile, item.permissionKey),
      );

  const currentNavMatch = adminNav.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );
  const subadminBlocked =
    isSubadmin &&
    (!currentNavMatch ||
      currentNavMatch.fullAdminOnly ||
      (currentNavMatch.permissionKey ? !hasProfileAdminPermission(profile, currentNavMatch.permissionKey) : true));

  const firstAllowedRoute = visibleNav[0]?.to ?? '/';

  if (isSubadmin && location.pathname === '/admin' && visibleNav.length > 0) {
    return <Navigate to={firstAllowedRoute} replace />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:h-[calc(100vh-4rem)] lg:overflow-hidden lg:px-8">
      <div className="flex flex-col gap-6 lg:h-full lg:flex-row lg:overflow-hidden">
        <aside className="admin-scrollbar w-full shrink-0 pb-4 lg:h-full lg:w-60 lg:overflow-y-auto">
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
                        ? 'bg-[#0069FD] text-white shadow-sm'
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

        <div className="admin-scrollbar min-w-0 flex-1 lg:h-full lg:overflow-y-auto lg:pb-6 lg:pr-2">
          {subadminBlocked ? (
            <Card padding="lg" className="text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-[#DC2626] dark:text-[#F43F5E]" />
              <h2 className="mt-3 text-lg font-bold text-foreground">Sub-Admin Access Scope</h2>
              <p className="mt-1 text-xs text-muted">
                You only have access to the admin sections granted to your account.
              </p>
              <div className="mt-4">
                <Link to={firstAllowedRoute}>
                  <Button size="sm">{visibleNav[0] ? `Go to ${visibleNav[0].label}` : 'Back to Home'}</Button>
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
