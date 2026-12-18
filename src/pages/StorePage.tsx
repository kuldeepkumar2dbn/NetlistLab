import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Package,
  Search,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Skeleton } from '../components/ui';
import {
  fetchListedStoreItems,
  type StoreItem,
  type StoreStockStatus,
} from '../lib/store-service';

const STOCK_LABELS: Record<StoreStockStatus, string> = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};

const STOCK_BADGE_VARIANT: Record<StoreStockStatus, 'success' | 'warning' | 'danger'> = {
  in_stock: 'success',
  low_stock: 'warning',
  out_of_stock: 'danger',
};

export function StorePage() {
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<StoreItem | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    fetchListedStoreItems()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.category)))],
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, category, query]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  // Zero listed items -> Coming Soon page
  if (items.length === 0) {
    return (
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#0069FD] opacity-[0.10] blur-3xl dark:opacity-[0.20]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#DC2626] opacity-[0.10] blur-3xl dark:bg-[#E11D48] dark:opacity-[0.20]"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#0069FD]/30 bg-[#0069FD]/10 text-[#0069FD] shadow-sm dark:text-[#60A5FA]">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#DC2626]/35 bg-[#DC2626]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#DC2626] dark:border-[#F43F5E]/40 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
            <span>Coming Soon</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Netlist<span className="text-[#DC2626] dark:text-[#F43F5E]">Lab</span> Store
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-foreground-secondary sm:text-lg">
            Curated electronics kits, ESP32 bundles, sensors, and ready-to-build project packs—sourced
            directly for engineering students.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/explore">
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Explore Projects
              </Button>
            </Link>
            <Link to="/">
              <Button
                variant="outline"
                size="lg"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Back to Home
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
            <Card padding="md" className="border-[#0069FD]/25">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                <Cpu className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
                <span>Verified BOM Bundles</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground-secondary">
                One-click component packs matched directly to popular NetlistLab hardware builds.
              </p>
            </Card>

            <Card padding="md" className="border-[#DC2626]/25 dark:border-[#F43F5E]/30">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                <Package className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
                <span>Student-First Pricing</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground-secondary">
                Pre-tested microcontroller kits, sensor arrays, and lab-ready starter packs.
              </p>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Live Catalog Grid when at least one listed item exists
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Netlist<span className="text-[#DC2626] dark:text-[#F43F5E]">Lab</span> Store
            </h1>
          </div>
          <p className="mt-1 text-sm text-foreground-secondary">
            Curated electronics kits, microcontrollers, sensors, and lab-ready project packs.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <Input
            aria-label="Search store items"
            placeholder="Search kits, sensors, MCUs..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? 'border-[#0069FD] bg-[#0069FD] text-white shadow-sm'
                : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <Card
            key={item.id}
            hoverable
            padding="none"
            className="flex flex-col overflow-hidden transition-colors hover:border-[#0069FD]/50"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedItem(item);
                setActiveImageIdx(0);
              }}
              className="group aspect-video w-full overflow-hidden border-b border-border bg-surface-subtle text-left"
            >
              {item.images[0] ? (
                <img
                  src={item.images[0]}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Package className="h-10 w-10 text-muted" aria-hidden="true" />
                </div>
              )}
            </button>

            <div className="flex flex-1 flex-col p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="primary">{item.category}</Badge>
                <Badge variant={STOCK_BADGE_VARIANT[item.stockStatus]}>
                  {STOCK_LABELS[item.stockStatus]}
                </Badge>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedItem(item);
                  setActiveImageIdx(0);
                }}
                className="mt-3 text-left"
              >
                <h2 className="line-clamp-1 text-lg font-bold text-foreground hover:text-[#0069FD]">
                  {item.title}
                </h2>
              </button>

              <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-foreground-secondary sm:text-sm">
                {item.shortDescription}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div className="flex items-baseline gap-2 font-mono">
                  <span className="text-lg font-bold text-foreground">
                    ₹{item.priceInr.toLocaleString()}
                  </span>
                  {item.compareAtPriceInr && (
                    <span className="text-xs text-muted line-through">
                      ₹{item.compareAtPriceInr.toLocaleString()}
                    </span>
                  )}
                </div>

                <Button
                  size="sm"
                  variant={item.isFeatured ? 'danger' : 'primary'}
                  onClick={() => {
                    setSelectedItem(item);
                    setActiveImageIdx(0);
                  }}
                >
                  View Details
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Item Detail Modal */}
      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        size="lg"
        title={selectedItem?.title ?? ''}
        description={selectedItem?.category}
        footer={
          <Button variant="outline" onClick={() => setSelectedItem(null)}>
            Close
          </Button>
        }
      >
        {selectedItem && (
          <div className="space-y-5">
            {selectedItem.images.length > 0 && (
              <div className="space-y-2">
                <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
                  <img
                    src={selectedItem.images[activeImageIdx] ?? selectedItem.images[0]}
                    alt={selectedItem.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                {selectedItem.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedItem.images.map((img, idx) => (
                      <button
                        key={`${img}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                          activeImageIdx === idx
                            ? 'border-[#0069FD]'
                            : 'border-border opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/60 p-3.5">
              <div className="flex items-baseline gap-2.5 font-mono">
                <span className="text-2xl font-bold text-foreground">
                  ₹{selectedItem.priceInr.toLocaleString()}
                </span>
                {selectedItem.compareAtPriceInr && (
                  <span className="text-sm text-muted line-through">
                    ₹{selectedItem.compareAtPriceInr.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {selectedItem.isFeatured && (
                  <Badge variant="danger" className="gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    Featured
                  </Badge>
                )}
                <Badge variant={STOCK_BADGE_VARIANT[selectedItem.stockStatus]}>
                  {STOCK_LABELS[selectedItem.stockStatus]}
                </Badge>
              </div>
            </div>

            {selectedItem.kitContents.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Kit Contents / Included Parts
                </h3>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {selectedItem.kitContents.map((part, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0069FD]" aria-hidden="true" />
                      <span>{part}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedItem.contentDetails && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Specifications &amp; Details
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">
                  {selectedItem.contentDetails}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
