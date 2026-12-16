import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, BellRing, CheckCheck, GitFork, MessageSquare, Star } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import {
  fetchNotifications,
  formatRelativeTime,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
  NotificationType,
} from '../../lib/notifications';

function renderTypeIcon(type: NotificationType) {
  switch (type) {
    case 'star':
      return <Star className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />;
    case 'comment':
      return <MessageSquare className="h-4 w-4 text-[#0069FD] dark:text-[#60A5FA]" aria-hidden="true" />;
    case 'replication':
      return <GitFork className="h-4 w-4 text-[#0069FD] dark:text-[#60A5FA]" aria-hidden="true" />;
    default:
      return <BellRing className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />;
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchNotifications(user?.id).then((data) => {
      if (active) setItems(data);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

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

  const unreadCount = useMemo(() => items.filter((i) => !i.isRead).length, [items]);
  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((i) => !i.isRead) : items),
    [items, filter],
  );

  async function handleSelectItem(item: NotificationItem) {
    if (!item.isRead) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      await markNotificationRead(item.id, user?.id);
    }
    setOpen(false);
    navigate(item.link);
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    await markAllNotificationsRead(user?.id);
  }

  return (
    <div ref={containerRef} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Notifications"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
          open
            ? 'border-border bg-surface-subtle text-foreground'
            : 'border-transparent text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
        }`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-bold leading-none text-white dark:bg-[#E11D48]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-xl sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Notifications
              </h2>
              <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-[#0069FD] text-white shadow-sm'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unread')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    filter === 'unread'
                      ? 'bg-[#0069FD] text-white shadow-sm'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  Unread
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          </div>

          {/* Items List */}
          <div className="max-h-[400px] divide-y divide-border overflow-y-auto">
            {visibleItems.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs text-muted">
                  {filter === 'unread'
                    ? 'No unread notifications right now.'
                    : 'Activity on your builds and replies will appear here.'}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle/70 ${
                    !item.isRead ? 'bg-surface-subtle/40' : ''
                  }`}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle">
                    {renderTypeIcon(item.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-foreground-secondary">
                      {item.message}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-muted">
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>

                  {!item.isRead && (
                    <span
                      aria-label="Unread"
                      className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#0069FD]"
                    />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
