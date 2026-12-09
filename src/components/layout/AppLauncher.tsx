import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grip } from 'lucide-react';
import { APP_LAUNCHER_ITEMS } from '../../config/navigation';

export function AppLauncher() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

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

  return (
    <div ref={containerRef} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="NetlistLab Apps"
        aria-label="NetlistLab Apps"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
          open
            ? 'border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50'
            : 'border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
        }`}
      >
        <Grip className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="NetlistLab Apps"
          className="absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-[#111113]"
        >
          <div className="border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800/80">
            <p className="text-xs font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              NetlistLab Apps
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 p-3">
            {APP_LAUNCHER_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.href ||
                (item.href !== '/' && location.pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className={`group relative flex flex-col items-center justify-center gap-1.5 rounded-xl p-2.5 text-center transition-colors ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 ring-1 ring-zinc-300 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-700'
                      : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900/70 dark:hover:text-zinc-50'
                  }`}
                >
                  {item.badge && (
                    <span className="absolute right-1.5 top-1.5 rounded bg-zinc-200 px-1 py-0.5 text-[9px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      {item.badge}
                    </span>
                  )}
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 transition-colors group-hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:group-hover:bg-zinc-800">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="line-clamp-1 text-xs font-medium">{item.title}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
