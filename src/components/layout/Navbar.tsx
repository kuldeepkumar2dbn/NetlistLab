import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { APP_LAUNCHER_ITEMS } from '../../config/navigation';
import { SITE_CONFIG } from '../../config/site';
import { useAuth } from '../../features/auth/useAuth';
import { hasAnyAdminAccess } from '../../lib/admin-access-service';
import { CommandPaletteSearch } from '../search/CommandPaletteSearch';
import { Button, Logo, ThemeSwitcher } from '../ui';
import { AppLauncher } from './AppLauncher';
import { NotificationBell } from './NotificationBell';

const categorySubLinks = [
  { to: '/categories', label: 'All Categories' },
  { to: '/categories/engineering', label: 'Engineering' },
  { to: '/categories/websites-apps', label: 'Websites & Apps' },
  { to: '/categories/ai-projects', label: 'AI Projects' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const catMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    function handleGlobalSearchShortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleGlobalSearchShortcut);
    return () => window.removeEventListener('keydown', handleGlobalSearchShortcut);
  }, []);

  useEffect(() => {
    if (!catMenuOpen && !profileMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (catMenuRef.current && !catMenuRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [catMenuOpen, profileMenuOpen]);

  async function handleSignOut() {
    await signOut();
    setProfileMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  }

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap flex-shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#0069FD] text-white shadow-sm'
        : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
    }`;

  const displayName = profile?.display_name ?? 'My Profile';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  return (
    <>
      <header className="sticky top-0 z-50 isolate w-full border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          {/* 1. NetlistLab Logo */}
          <Link to="/" className="flex flex-shrink-0 items-center" aria-label={`${SITE_CONFIG.name} Home`}>
            <Logo />
          </Link>

          {/* 2–5. Primary Navigation: Home, Explore, Category, News */}
          <nav aria-label="Main navigation" className="hidden flex-shrink-0 items-center gap-1 text-sm font-medium lg:flex">
            <NavLink to="/" end className={navItemClass}>
              Home
            </NavLink>
            <NavLink to="/explore" end className={navItemClass}>
              Explore
            </NavLink>
            <div ref={catMenuRef} className="relative flex-shrink-0">
              <button
                type="button"
                onClick={() => setCatMenuOpen((prev) => !prev)}
                aria-expanded={catMenuOpen}
                className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
              >
                <span>Category</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {catMenuOpen && (
                <div className="absolute left-0 z-50 mt-2 w-48 rounded-xl border border-border bg-card p-1 shadow-xl">
                  {categorySubLinks.map((sub) => (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      end={sub.to === '/categories'}
                      onClick={() => setCatMenuOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[#0069FD]/10 text-[#0069FD] dark:bg-[#0069FD]/15 dark:text-[#60A5FA]'
                            : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                        }`
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
            <NavLink to="/news" className={navItemClass}>
              News
            </NavLink>
          </nav>

          {/* 6–11. Right Controls: Search → 9-Dot Launcher → Profile → NetlistLab Store → Notification → Theme */}
          <div className="hidden flex-shrink-0 items-center gap-2 lg:flex">
            {/* 6. Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search projects, stacks, and creators"
              className="inline-flex h-9 flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-surface-subtle/70 px-2.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-[#0069FD]/50 hover:text-foreground"
            >
              <Search className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="rounded border border-[#0069FD]/30 bg-[#0069FD]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0069FD] dark:border-[#0069FD]/35 dark:bg-[#0069FD]/15 dark:text-[#60A5FA]">
                Ctrl K
              </kbd>
            </button>

            {/* 7. 9-Dot NetlistLab Apps Launcher */}
            <AppLauncher />

            {/* 8. Profile (Dropdown when signed in, Login/Sign Up when signed out) */}
            {user ? (
              <div ref={profileMenuRef} className="relative flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface-subtle/70 pl-1.5 pr-2.5 text-xs font-semibold text-foreground transition-colors hover:border-[#0069FD]/40 hover:bg-surface-subtle"
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={displayName}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0069FD] text-[10px] font-bold text-white">
                      {initials}
                    </span>
                  )}
                  <span className="hidden max-w-[96px] truncate xl:inline">{displayName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Profile menu"
                    className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 shadow-xl"
                  >
                    <div className="border-b border-border px-3 py-2">
                      <p className="truncate text-xs font-bold text-foreground">{displayName}</p>
                      {profile?.username && (
                        <p className="truncate font-mono text-[11px] text-muted">@{profile.username}</p>
                      )}
                    </div>

                    <div className="space-y-0.5 py-1">
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
                      >
                        <User className="h-3.5 w-3.5 text-[#0069FD]" aria-hidden="true" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        to="/submit"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg bg-[#DC2626]/10 px-3 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626]/15 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Submit Project</span>
                      </Link>
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        <span>Dashboard</span>
                      </Link>
                      {hasAnyAdminAccess(profile) && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0069FD] transition-colors hover:bg-[#0069FD]/10 dark:text-[#60A5FA]"
                        >
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Admin Portal</span>
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-border pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
                      >
                        <LogOut className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <Link to="/login" className="flex-shrink-0">
                  <Button variant="ghost" size="sm" className="whitespace-nowrap px-2.5">
                    Log in
                  </Button>
                </Link>
                <Link to="/register" className="flex-shrink-0">
                  <Button
                    variant="danger"
                    size="sm"
                    className="whitespace-nowrap border-transparent !bg-[#DC2626] text-white hover:!bg-[#BE123C] dark:!bg-[#E11D48] dark:hover:!bg-[#BE123C]"
                  >
                    Sign up
                  </Button>
                </Link>
              </div>
            )}

            {/* 9. NetlistLab Store */}
            <NavLink
              to="/store"
              className={({ isActive }) =>
                `inline-flex h-9 flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-[#0069FD] bg-[#0069FD] text-white shadow-sm'
                    : 'border-[#0069FD]/30 bg-[#0069FD]/10 text-[#0069FD] hover:border-[#0069FD]/60 hover:bg-[#0069FD]/15 dark:text-[#60A5FA]'
                }`
              }
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>NetlistLab Store</span>
            </NavLink>

            {/* 10. Notification Bell */}
            <NotificationBell />

            {/* 11. Theme Toggle */}
            <ThemeSwitcher />
          </div>

          {/* Mobile Controls (< 1024px) */}
          <div className="flex flex-shrink-0 items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="inline-flex items-center justify-center rounded-lg p-2 text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
            >
              <Search className="h-5 w-5" />
            </button>
            <ThemeSwitcher />
            <NotificationBell />
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg p-2 text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {[
                { to: '/', label: 'Home', end: true },
                { to: '/explore', label: 'Explore', end: true },
                { to: '/categories', label: 'Category', end: false },
                { to: '/news', label: 'News', end: false },
                { to: '/store', label: 'NetlistLab Store', end: true },
              ].map((item) => (
                <NavLink
                  key={item.to + item.label}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-[#0069FD] text-white'
                        : 'text-foreground-secondary hover:bg-surface-subtle'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 border-t border-border pt-4">
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                NetlistLab Apps
              </p>
              <div className="grid grid-cols-3 gap-2">
                {APP_LAUNCHER_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface-subtle/60 p-2.5 text-center text-xs font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span className="line-clamp-1">{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              {user ? (
                <>
                  <Link to="/profile" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      My Profile
                    </Button>
                  </Link>
                  <Link to="/submit" onClick={() => setMobileOpen(false)}>
                    <Button variant="danger" className="w-full" leftIcon={<Plus className="h-4 w-4" />}>
                      Submit Project
                    </Button>
                  </Link>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button variant="ghost" className="w-full">
                      Dashboard
                    </Button>
                  </Link>
                  {hasAnyAdminAccess(profile) && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full">
                        Admin Portal
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" className="w-full" onClick={handleSignOut}>
                    Log out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="ghost" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="danger" className="w-full">
                      Sign up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
      <CommandPaletteSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
