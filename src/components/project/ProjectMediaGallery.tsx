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
        <h2 className="text-xl font-semibold text-slate-900">Screenshots & Previews</h2>
        <div className="flex flex-wrap gap-2">
          {items.map((item, idx) => (
            <button
              key={item.label + idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedIdx === idx
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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

      <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-100 p-4">
        <img
          src={active.url}
          alt={active.label}
          className={
            active.viewport === 'mobile'
              ? 'max-h-[480px] w-auto rounded-xl border border-slate-300 shadow-sm'
              : 'max-h-[480px] w-full rounded-lg object-contain'
          }
          loading="lazy"
        />
      </div>
    </Card>
  );
}
