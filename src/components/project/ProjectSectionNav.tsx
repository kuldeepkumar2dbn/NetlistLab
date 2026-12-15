import { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  Film,
  GitBranch,
  Layers,
  ShoppingCart,
  Terminal,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface ProjectSectionItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const PROJECT_SECTIONS: ProjectSectionItem[] = [
  { id: 'overview', label: 'OVERVIEW', icon: Layers },
  { id: 'bom', label: 'BILL OF MATERIALS', icon: ShoppingCart },
  { id: 'schematics', label: 'SCHEMATICS', icon: Cpu },
  { id: 'build-steps', label: 'BUILD STEPS', icon: Zap },
  { id: 'code', label: 'CODE', icon: Terminal },
  { id: 'media', label: 'MEDIA', icon: Film },
  { id: 'contributions', label: 'CONTRIBUTIONS', icon: GitBranch },
];

export function ProjectSectionNav() {
  const [activeId, setActiveId] = useState<string>(PROJECT_SECTIONS[0]?.id ?? 'overview');
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const clickLockUntilRef = useRef<number>(0);

  // Keep the active pill centered inside the horizontal scroll bar on mobile
  useEffect(() => {
    const activeBtn = buttonRefs.current[activeId];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeId]);

  // Scroll-spy using IntersectionObserver
  useEffect(() => {
    const sectionIds = PROJECT_SECTIONS.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const visibleSet = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < clickLockUntilRef.current) return;

        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleSet.add(entry.target.id);
          } else {
            visibleSet.delete(entry.target.id);
          }
        }

        if (visibleSet.size > 0) {
          const topVisible = sectionIds.find((id) => visibleSet.has(id));
          if (topVisible) {
            setActiveId(topVisible);
          }
        }
      },
      {
        rootMargin: '-140px 0px -55% 0px',
        threshold: [0, 0.1, 0.25],
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  function handleJump(id: string) {
    setActiveId(id);
    clickLockUntilRef.current = Date.now() + 750;
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div className="sticky top-16 z-30 py-2">
      <nav
        aria-label="Project sections"
        className="rounded-full border border-border bg-white/90 p-1.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#09090b]/85 dark:shadow-lg dark:shadow-black/30"
      >
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          {PROJECT_SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeId === section.id;

            return (
              <button
                key={section.id}
                ref={(el) => {
                  buttonRefs.current[section.id] = el;
                }}
                type="button"
                onClick={() => handleJump(section.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm dark:bg-[#f3f1ec] dark:text-[#09090b]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{section.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
