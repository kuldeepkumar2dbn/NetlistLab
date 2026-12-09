import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Badge, Card } from '../ui';
import type { ProjectMediaCategory, ProjectMediaItem } from '../../lib/types';

interface LegacyMediaItem {
  label: string;
  url: string;
  viewport: 'desktop' | 'mobile';
}

interface ProjectMediaGalleryProps {
  items: LegacyMediaItem[];
  gallery?: ProjectMediaItem[];
}

type FilterKey = 'all' | 'wiring' | 'screenshots';

const CATEGORY_LABELS: Record<ProjectMediaCategory, string> = {
  wiring_circuit: 'Wiring / Circuit',
  hardware_build: 'Hardware Build',
  screenshot: 'Screenshot',
  other: 'Other',
};

export function ProjectMediaGallery({ items, gallery = [] }: ProjectMediaGalleryProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const normalizedItems = useMemo<ProjectMediaItem[]>(() => {
    if (gallery.length > 0) return gallery;
    return items.map((item, idx) => ({
      id: `legacy-${idx}`,
      url: item.url,
      category: item.viewport === 'mobile' ? 'screenshot' : 'screenshot',
      caption: item.label,
    }));
  }, [gallery, items]);

  const hasWiring = normalizedItems.some(
    (m) => m.category === 'wiring_circuit' || m.category === 'hardware_build',
  );
  const hasScreenshots = normalizedItems.some(
    (m) => m.category === 'screenshot' || m.category === 'other',
  );
  const showFilterPills = hasWiring && hasScreenshots;

  const filteredItems = useMemo(() => {
    if (filter === 'wiring') {
      return normalizedItems.filter(
        (m) => m.category === 'wiring_circuit' || m.category === 'hardware_build',
      );
    }
    if (filter === 'screenshots') {
      return normalizedItems.filter(
        (m) => m.category === 'screenshot' || m.category === 'other',
      );
    }
    return normalizedItems;
  }, [normalizedItems, filter]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
        setZoomed(false);
      } else if (e.key === 'ArrowRight') {
        setZoomed(false);
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length,
        );
      } else if (e.key === 'ArrowLeft') {
        setZoomed(false);
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length,
        );
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIdx, filteredItems.length]);

  if (normalizedItems.length === 0) return null;

  const activeLightboxItem =
    lightboxIdx !== null ? filteredItems[lightboxIdx] ?? null : null;

  return (
    <>
      <Card padding="lg" className="space-y-4 dark:border-zinc-800 dark:bg-[#111113]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Images className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-foreground">
              Wiring, Circuits &amp; Screenshots
            </h2>
          </div>

          {showFilterPills && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'wiring', label: 'Wiring & Circuits' },
                  { key: 'screenshots', label: 'Screenshots' },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setFilter(pill.key);
                    setLightboxIdx(null);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    filter === pill.key
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground dark:border-zinc-800'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className={`grid gap-4 ${
            filteredItems.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {filteredItems.map((media, idx) => (
            <button
              key={media.id}
              type="button"
              onClick={() => {
                setZoomed(false);
                setLightboxIdx(idx);
              }}
              className="group relative overflow-hidden rounded-xl border border-border bg-surface-subtle text-left transition-all hover:border-primary/40 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={media.url}
                  alt={media.caption || CATEGORY_LABELS[media.category]}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  loading="lazy"
                />
                <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-md bg-black/65 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="absolute left-2.5 top-2.5">
                  <Badge variant="neutral" className="bg-zinc-950/80 text-zinc-100 backdrop-blur-sm">
                    {CATEGORY_LABELS[media.category]}
                  </Badge>
                </div>
              </div>
              {media.caption && (
                <p className="border-t border-border px-3 py-2 text-xs text-foreground-secondary dark:border-zinc-800">
                  {media.caption}
                </p>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Full-Resolution Lightbox Modal */}
      {activeLightboxItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Image lightbox viewer"
          onClick={() => {
            setLightboxIdx(null);
            setZoomed(false);
          }}
        >
          <div
            className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <Badge variant="primary">{CATEGORY_LABELS[activeLightboxItem.category]}</Badge>
              {activeLightboxItem.caption && (
                <span className="text-sm font-medium">{activeLightboxItem.caption}</span>
              )}
              <span className="font-mono text-xs text-zinc-400">
                {lightboxIdx + 1} / {filteredItems.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" />
                    <span>1×</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>2× Zoom</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxIdx(null);
                  setZoomed(false);
                }}
                aria-label="Close lightbox"
                className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-auto p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {filteredItems.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => {
                  setZoomed(false);
                  setLightboxIdx(
                    (lightboxIdx - 1 + filteredItems.length) % filteredItems.length,
                  );
                }}
                className="fixed left-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-zinc-700 bg-zinc-900/90 p-2.5 text-zinc-100 hover:bg-zinc-800"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={activeLightboxItem.url}
              alt={activeLightboxItem.caption || CATEGORY_LABELS[activeLightboxItem.category]}
              onClick={() => setZoomed((z) => !z)}
              className={`rounded-lg transition-transform duration-200 ${
                zoomed
                  ? 'max-w-none scale-150 cursor-zoom-out'
                  : 'max-h-[82vh] max-w-full cursor-zoom-in object-contain'
              }`}
            />

            {filteredItems.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => {
                  setZoomed(false);
                  setLightboxIdx((lightboxIdx + 1) % filteredItems.length);
                }}
                className="fixed right-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-zinc-700 bg-zinc-900/90 p-2.5 text-zinc-100 hover:bg-zinc-800"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
