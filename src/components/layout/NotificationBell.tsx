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
      return <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />;
    case 'comment':
      return <MessageSquare className="h-4 w-4 text-blue-500" aria-hidden="true" />;
    case 'replication':
      return <GitFork className="h-4 w-4 text-emerald-500" aria-hidden="true" />;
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
            ? 'border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50'
            : 'border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
        }`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 font-mono text-[10px] font-bold leading-none text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-[#111113] sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Notifications
              </h2>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unread')}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    filter === 'unread'
                      ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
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
          <div className="max-h-[400px] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
            {visibleItems.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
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
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${
                    !item.isRead ? 'bg-zinc-50/60 dark:bg-zinc-900/40' : ''
                  }`}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
                    {renderTypeIcon(item.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.message}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>

                  {!item.isRead && (
                    <span
                      aria-label="Unread"
                      className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600"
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
