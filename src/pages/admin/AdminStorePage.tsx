import React, { useEffect, useMemo, useState } from 'react';
import {
  ImagePlus,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui';
import {
  deleteStoreItemAction,
  fetchAllStoreItemsAdmin,
  saveStoreItemAction,
  slugifyStoreTitle,
  STORE_CATEGORIES,
  toggleStoreItemListedAction,
  uploadStoreImage,
  type StoreItem,
  type StoreStockStatus,
} from '../../lib/store-service';

type StoreFilterTab = 'all' | 'listed' | 'delisted' | 'out_of_stock';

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

export function AdminStorePage() {
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filterTab, setFilterTab] = useState<StoreFilterTab>('all');
  const [query, setQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoreItem | null>(null);

  // Add / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [category, setCategory] = useState<string>(STORE_CATEGORIES[0]);
  const [priceInr, setPriceInr] = useState('499');
  const [compareAtPriceInr, setCompareAtPriceInr] = useState('');
  const [stockStatus, setStockStatus] = useState<StoreStockStatus>('in_stock');
  const [stockQty, setStockQty] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [contentDetails, setContentDetails] = useState('');
  const [kitPartInput, setKitPartInput] = useState('');
  const [kitContents, setKitContents] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isListed, setIsListed] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    fetchAllStoreItemsAdmin()
      .then(setItems)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load store items.'))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(
    () => ({
      all: items.length,
      listed: items.filter((i) => i.isListed).length,
      delisted: items.filter((i) => !i.isListed).length,
      out_of_stock: items.filter((i) => i.stockStatus === 'out_of_stock').length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filterTab === 'listed' && !item.isListed) return false;
      if (filterTab === 'delisted' && item.isListed) return false;
      if (filterTab === 'out_of_stock' && item.stockStatus !== 'out_of_stock') return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, filterTab, query]);

  function openNewModal() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSlugEditedManually(false);
    setCategory(STORE_CATEGORIES[0]);
    setPriceInr('499');
    setCompareAtPriceInr('');
    setStockStatus('in_stock');
    setStockQty('');
    setShortDescription('');
    setContentDetails('');
    setKitPartInput('');
    setKitContents([]);
    setImages([]);
    setImageUrlInput('');
    setIsListed(true);
    setIsFeatured(false);
    setErrorMsg(null);
    setFormOpen(true);
  }

  function openEditModal(item: StoreItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setSlugEditedManually(true);
    setCategory(item.category);
    setPriceInr(String(item.priceInr));
    setCompareAtPriceInr(item.compareAtPriceInr ? String(item.compareAtPriceInr) : '');
    setStockStatus(item.stockStatus);
    setStockQty(item.stockQty !== null && item.stockQty !== undefined ? String(item.stockQty) : '');
    setShortDescription(item.shortDescription);
    setContentDetails(item.contentDetails);
    setKitPartInput('');
    setKitContents(item.kitContents);
    setImages(item.images);
    setImageUrlInput('');
    setIsListed(item.isListed);
    setIsFeatured(item.isFeatured);
    setErrorMsg(null);
    setFormOpen(true);
  }

  function handleAddKitPart() {
    const trimmed = kitPartInput.trim();
    if (!trimmed) return;
    setKitContents((prev) => [...prev, trimmed]);
    setKitPartInput('');
  }

  async function handleImageFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadStoreImage(file);
        uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload store image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await saveStoreItemAction({
        id: editingId ?? undefined,
        title,
        slug: slug || undefined,
        category,
        priceInr: Number.parseInt(priceInr, 10) || 0,
        compareAtPriceInr: compareAtPriceInr.trim()
          ? Number.parseInt(compareAtPriceInr, 10)
          : null,
        stockStatus,
        stockQty: stockQty.trim() ? Number.parseInt(stockQty, 10) : null,
        shortDescription,
        contentDetails,
        kitContents,
        images,
        isListed,
        isFeatured,
      });
      setItems(updated);
      setFormOpen(false);
      setStatusMsg(editingId ? `Updated "${title}".` : `Added "${title}" to NetlistLab Store.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save store item.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleListed(item: StoreItem) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await toggleStoreItemListedAction(item.id, !item.isListed);
      setItems(updated);
      setStatusMsg(
        !item.isListed
          ? `"${item.title}" is now Listed on /store.`
          : `"${item.title}" has been Delisted from /store.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update listing status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: StoreItem) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await deleteStoreItemAction(item);
      setItems(updated);
      setDeleteTarget(null);
      setStatusMsg(`Deleted "${item.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete store item.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Store <span className="text-[#DC2626] dark:text-[#F43F5E]">Manager</span>
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted">
            Add, edit, upload images for, and list/delist NetlistLab Store components and curated kits.
          </p>
        </div>

        <Button
          variant="danger"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openNewModal}
        >
          Add Store Item
        </Button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#0069FD]/30 bg-[#0069FD]/10 px-3.5 py-2 text-xs font-medium text-[#0069FD] dark:text-[#60A5FA]">
          {statusMsg}
        </div>
      )}
      {errorMsg && !formOpen && (
        <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2 text-xs font-medium text-[#DC2626] dark:text-[#F43F5E]">
          {errorMsg}
        </div>
      )}

      {/* Segmented Filter Pills + Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap rounded-lg border border-border bg-surface-subtle p-1 text-xs">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'listed', label: `Listed (${counts.listed})` },
              { id: 'delisted', label: `Delisted (${counts.delisted})` },
              { id: 'out_of_stock', label: `Out of Stock (${counts.out_of_stock})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${
                filterTab === tab.id
                  ? 'bg-[#0069FD] text-white shadow-sm'
                  : 'text-foreground-secondary hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search component or kit..."
            className="h-9 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Items List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="No store items yet"
            description="Click 'Add Store Item' above to list electronics kits, microcontrollers, or sensors. While zero items are listed, /store shows Coming Soon."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card
              key={item.id}
              padding="md"
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
                  {item.images[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package className="h-6 w-6 text-muted" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{item.category}</Badge>
                    <Badge variant={STOCK_BADGE_VARIANT[item.stockStatus]}>
                      {STOCK_LABELS[item.stockStatus]}
                    </Badge>
                    {item.isFeatured && (
                      <Badge variant="danger" className="gap-1">
                        <Star className="h-3 w-3 fill-current" />
                        Featured
                      </Badge>
                    )}
                    <Badge variant={item.isListed ? 'success' : 'neutral'}>
                      {item.isListed ? 'Listed' : 'Delisted'}
                    </Badge>
                  </div>

                  <p className="truncate text-sm font-bold text-foreground">{item.title}</p>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-[#0069FD] dark:text-[#60A5FA]">
                      ₹{item.priceInr.toLocaleString()}
                    </span>
                    {item.compareAtPriceInr && (
                      <span className="text-muted line-through">
                        ₹{item.compareAtPriceInr.toLocaleString()}
                      </span>
                    )}
                    {item.stockQty !== null && item.stockQty !== undefined && (
                      <span className="text-muted">· Qty: {item.stockQty}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {/* One-click Listed / Delisted toggle switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.isListed}
                  disabled={busy}
                  onClick={() => handleToggleListed(item)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    item.isListed
                      ? 'border-[#0069FD]/40 bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]'
                      : 'border-border bg-surface-subtle text-muted hover:text-foreground'
                  }`}
                >
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      item.isListed ? 'bg-[#0069FD]' : 'bg-muted'
                    }`}
                  />
                  <span>{item.isListed ? 'Listed' : 'Delisted'}</span>
                </button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(item)}
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>

                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => setDeleteTarget(item)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => !busy && setFormOpen(false)}
        size="lg"
        title={editingId ? 'Edit Store Item' : 'Add Store Item'}
        description="Configure component details, upload product photos, and control store visibility."
        footer={
          <>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="store-item-form" variant="danger" isLoading={busy}>
              {editingId ? 'Save Changes' : 'Create Item'}
            </Button>
          </>
        }
      >
        <form id="store-item-form" onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <p className="rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 p-3 text-xs text-[#DC2626] dark:text-[#F43F5E]">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Title"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugEditedManually) {
                  setSlug(slugifyStoreTitle(e.target.value));
                }
              }}
              placeholder="ESP32-S3 SuperMini Starter Kit"
            />
            <Input
              label="URL Slug"
              value={slug}
              onChange={(e) => {
                setSlugEditedManually(true);
                setSlug(slugifyStoreTitle(e.target.value));
              }}
              placeholder="esp32-s3-supermini-starter-kit"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={STORE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Input
              label="Price (₹ INR)"
              type="number"
              min={0}
              required
              value={priceInr}
              onChange={(e) => setPriceInr(e.target.value)}
            />
            <Input
              label="Compare-at MRP (₹ Optional)"
              type="number"
              min={0}
              value={compareAtPriceInr}
              onChange={(e) => setCompareAtPriceInr(e.target.value)}
              placeholder="e.g. 699"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Stock Status"
              value={stockStatus}
              onChange={(e) => setStockStatus(e.target.value as StoreStockStatus)}
              options={[
                { value: 'in_stock', label: 'In Stock' },
                { value: 'low_stock', label: 'Low Stock' },
                { value: 'out_of_stock', label: 'Out of Stock' },
              ]}
            />
            <Input
              label="Stock Quantity (Optional)"
              type="number"
              min={0}
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="e.g. 25"
            />
          </div>

          {/* Multi-Image Uploader */}
          <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                Product Images (First image = Cover · Max 5 MB each)
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-[#0069FD]/50">
                <ImagePlus className="h-3.5 w-3.5 text-[#0069FD]" />
                <span>{uploadingImage ? 'Uploading...' : 'Upload Photos'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  disabled={uploadingImage}
                  onChange={handleImageFiles}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <Input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste https://... image URL"
              />
              <Button type="button" size="sm" variant="outline" onClick={handleAddImageUrl}>
                Add
              </Button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1 sm:grid-cols-5">
                {images.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-card"
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute left-1 top-1 rounded bg-[#0069FD] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-90 hover:bg-[#DC2626]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Input
            label="Short Description (1–2 lines for cards)"
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Dual-core Wi-Fi/BLE devkit bundled with OLED, breadboard & jumper wires."
          />

          {/* Kit Contents Chip List */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-foreground-secondary">
              Kit Contents / Included Parts
            </label>
            <div className="flex gap-2">
              <Input
                value={kitPartInput}
                onChange={(e) => setKitPartInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKitPart();
                  }
                }}
                placeholder="e.g. 1x ESP32-S3 DevKit"
              />
              <Button type="button" size="sm" variant="outline" onClick={handleAddKitPart}>
                Add Part
              </Button>
            </div>
            {kitContents.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {kitContents.map((part, idx) => (
                  <span
                    key={`${part}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0069FD]/30 bg-[#0069FD]/10 px-2.5 py-0.5 text-xs font-medium text-[#0069FD] dark:text-[#60A5FA]"
                  >
                    <span>{part}</span>
                    <button
                      type="button"
                      onClick={() => setKitContents((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${part}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <Textarea
            label="Full Content Details & Specifications"
            rows={4}
            value={contentDetails}
            onChange={(e) => setContentDetails(e.target.value)}
            placeholder="Detailed electrical specs, pinouts, compatibility notes, and build guide links..."
          />

          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-surface-subtle/50 px-4 py-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={isListed}
                onChange={(e) => setIsListed(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#0069FD]"
              />
              <span>Listed on Store (/store)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#DC2626]"
              />
              <span>Featured Item</span>
            </label>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ''}
        entityLabel="store item"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
    </div>
  );
}
