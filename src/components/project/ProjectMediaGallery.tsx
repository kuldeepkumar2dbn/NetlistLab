import { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { Card } from '../ui';

interface MediaItem {
  label: string;
  url: string;
  viewport: 'desktop' | 'mobile';
}

interface ProjectMediaGalleryProps {
  items: MediaItem[];
}

export function ProjectMediaGallery({ items }: ProjectMediaGalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (items.length === 0) return null;

  const active = items[selectedIdx] ?? items[0]!;

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">Screenshots & Previews</h2>
        <div className="flex flex-wrap gap-2">
          {items.map((item, idx) => (
            <button
              key={item.label + idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedIdx === idx
                  ? 'border-primary bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle'
              }`}
            >
              {item.viewport === 'mobile' ? (
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center rounded-xl border border-border bg-surface-subtle p-4">
        <img
          src={active.url}
          alt={active.label}
          className={
            active.viewport === 'mobile'
              ? 'max-h-[480px] w-auto rounded-xl border border-border shadow-sm'
              : 'max-h-[480px] w-full rounded-lg object-contain'
          }
          loading="lazy"
        />
      </div>
    </Card>
  );
}
