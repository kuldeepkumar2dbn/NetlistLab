import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu, FolderKanban, Search, User, X } from 'lucide-react';
import { SAMPLE_PROJECTS } from '../../data/sampleCatalog';
import { trackEvent } from '../../lib/analytics';

interface CommandPaletteSearchProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPaletteSearch({ open, onClose }: CommandPaletteSearchProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const publishedProjects = useMemo(
    () => SAMPLE_PROJECTS.filter((p) => p.status === 'published'),
    [],
  );

  const uniqueStacks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of publishedProjects) {
      for (const tech of p.technologies) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [publishedProjects]);

  const uniqueCreators = useMemo(() => {
    const map = new Map<string, { username: string; display_name: string; projectCount: number }>();
    for (const p of publishedProjects) {
      const existing = map.get(p.author.username);
      if (existing) {
        existing.projectCount += 1;
      } else {
        map.set(p.author.username, {
          username: p.author.username,
          display_name: p.author.display_name,
          projectCount: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [publishedProjects]);

  const q = query.trim().toLowerCase();

  const matchedProjects = useMemo(() => {
    if (!q) return publishedProjects.slice(0, 4);
    return publishedProjects
      .filter((p) =>
        `${p.title} ${p.summary} ${p.category.name} ${p.technologies.join(' ')}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);
  }, [publishedProjects, q]);

  const matchedStacks = useMemo(() => {
    if (!q) return uniqueStacks.slice(0, 6);
    return uniqueStacks.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 6);
  }, [uniqueStacks, q]);

  const matchedCreators = useMemo(() => {
    if (!q) return uniqueCreators.slice(0, 3);
    return uniqueCreators
      .filter((c) => `${c.display_name} ${c.username}`.toLowerCase().includes(q))
      .slice(0, 4);
  }, [uniqueCreators, q]);

  useEffect(() => {
    if (!open || q.length < 2) return;
    const totalMatches = matchedProjects.length + matchedStacks.length + matchedCreators.length;
    const timer = window.setTimeout(() => {
      trackEvent('search_query', q, undefined, totalMatches === 0 ? 1 : 0);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [open, q, matchedProjects.length, matchedStacks.length, matchedCreators.length]);

  if (!open) return null;

  function goTo(path: string) {
    onClose();
    navigate(path);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Global project search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, ESP32, Next.js, Arduino, or creators..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-muted hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] divide-y divide-border overflow-y-auto">
          {/* Projects */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Projects
            </p>
            {matchedProjects.length === 0 ? (
              <p className="px-2 py-2 text-xs text-muted">No matching projects found.</p>
            ) : (
              <div className="space-y-1">
                {matchedProjects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => goTo(`/projects/${project.slug}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FolderKanban className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{project.title}</p>
                        <p className="truncate text-xs text-muted">
                          {project.category.name} · {project.technologies.slice(0, 3).join(', ')}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Components & Tech Stacks */}
          <div className="p-3">
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Components & Tech Stacks
            </p>
            {matchedStacks.length === 0 ? (
              <p className="px-2 py-1 text-xs text-muted">No matching components or stacks.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 px-2">
                {matchedStacks.map((stack) => (
                  <button
                    key={stack.name}
                    type="button"
                    onClick={() => goTo(`/explore?tech=${encodeURIComponent(stack.name)}`)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <Cpu className="h-3 w-3 text-muted" />
                    <span>{stack.name}</span>
                    <span className="text-[10px] text-muted">({stack.count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Creators */}
          <div className="p-3">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Creators
            </p>
            {matchedCreators.length === 0 ? (
              <p className="px-2 py-1 text-xs text-muted">No matching creators.</p>
            ) : (
              <div className="space-y-1">
                {matchedCreators.map((creator) => (
                  <button
                    key={creator.username}
                    type="button"
                    onClick={() => goTo(`/profile/${creator.username}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle"
                  >
                    <div className="flex items-center gap-2.5">
                      <User className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{creator.display_name}</p>
                        <p className="text-xs text-muted">
                          @{creator.username} · {creator.projectCount} published
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-subtle/60 px-4 py-2 text-[11px] text-muted">
          <span>Tip: Press Esc to close</span>
          <button
            type="button"
            onClick={() => goTo(q ? `/explore?q=${encodeURIComponent(query.trim())}` : '/explore')}
            className="font-medium text-primary hover:underline"
          >
            View all in Explore →
          </button>
        </div>
      </div>
    </div>
  );
}
