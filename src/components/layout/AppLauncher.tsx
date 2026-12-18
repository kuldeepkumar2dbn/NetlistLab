import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grip, Shield } from 'lucide-react';
import { APP_LAUNCHER_ITEMS, type AppLauncherItem } from '../../config/navigation';
import { useAuth } from '../../features/auth/useAuth';
import { hasAnyAdminAccess } from '../../lib/admin-access-service';

export function AppLauncher() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const location = useLocation();
  const { profile } = useAuth();

  const items: AppLauncherItem[] =
    hasAnyAdminAccess(profile)
      ? [
          ...APP_LAUNCHER_ITEMS,
          {
            title: 'Admin Portal',
            href: '/admin',
            icon: Shield,
            subtitle: 'Moderation & Banners',
          },
        ]
      : APP_LAUNCHER_ITEMS;

  function cancelScheduledClose() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function handleMouseEnter() {
    cancelScheduledClose();
    setOpen(true);
  }

  function handleMouseLeave() {
    cancelScheduledClose();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 150);
  }

  useEffect(() => {
    setOpen(false);
    cancelScheduledClose();
  }, [location.pathname]);

  useEffect(() => {
    return () => cancelScheduledClose();
  }, []);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative flex-shrink-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => {
          cancelScheduledClose();
          setOpen((prev) => !prev);
        }}
        title="NetlistLab Apps"
        aria-label="NetlistLab Apps"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex items-center justify-center rounded-full border p-2 transition-colors ${
          open
            ? 'border-[#0069FD]/40 bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]'
            : 'border-transparent text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
        }`}
      >
        <Grip className="h-6 w-6" aria-hidden="true" />
      </button>

      <div
        role="dialog"
        aria-label="NetlistLab Apps"
        aria-hidden={!open}
        className={`absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-border bg-card shadow-xl transition-all duration-200 ease-out ${
          open
            ? 'pointer-events-auto scale-100 opacity-100'
            : 'pointer-events-none scale-95 opacity-0'
        }`}
      >
        <div className="border-b border-border px-4 py-2.5">
          <p className="text-xs font-semibold tracking-tight text-foreground">
            NetlistLab Apps
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.href ||
              (item.href !== '/' && location.pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                to={item.href}
                title={item.subtitle || item.title}
                tabIndex={open ? undefined : -1}
                onClick={() => setOpen(false)}
                className={`group relative flex flex-col items-center justify-center gap-1.5 rounded-xl p-2.5 text-center transition-colors ${
                  isActive
                    ? 'bg-[#0069FD]/10 text-[#0069FD] ring-1 ring-[#0069FD]/40 dark:bg-[#0069FD]/15 dark:text-[#60A5FA]'
                    : 'text-foreground-secondary hover:bg-surface-subtle/70 hover:text-foreground'
                }`}
              >
                {item.badge && (
                  <span className="absolute right-1.5 top-1.5 rounded bg-surface-subtle px-1 py-0.5 text-[9px] font-medium text-muted">
                    {item.badge}
                  </span>
                )}
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-subtle text-foreground-secondary transition-colors group-hover:bg-[#0069FD]/10 group-hover:text-[#0069FD] dark:group-hover:text-[#60A5FA]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="line-clamp-1 text-xs font-medium">{item.title}</span>
                {item.subtitle && (
                  <span className="line-clamp-2 text-[9px] leading-tight text-muted">
                    {item.subtitle}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
