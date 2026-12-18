import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, ImagePlus, Newspaper, Plus, Trash2 } from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { DeleteDemoModal } from '../../components/admin/DeleteDemoModal';
import { Badge, Button, Card, Input, Select, Skeleton, Textarea } from '../../components/ui';
import {
  bulkDeleteDemoContent,
  deleteAdminContent,
  toggleDemoFlagAction,
} from '../../lib/admin-delete-service';
import { uploadBannerImage } from '../../lib/banner-service';
import {
  createNewsAction,
  fetchAllNewsAdmin,
  toggleNewsPublishedAction,
  type NewsItem,
} from '../../lib/community-admin-service';

const NEWS_CATEGORY_OPTIONS = [
  { value: 'Hardware & Chips', label: 'Hardware & Chips' },
  { value: 'AI & Hardware', label: 'AI & Hardware' },
  { value: 'AI & Models', label: 'AI & Models' },
  { value: 'Robotics & IoT', label: 'Robotics & IoT' },
  { value: 'Web & DevTools', label: 'Web & DevTools' },
  { value: 'Engineering', label: 'Engineering' },
];

export function AdminNewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [demoFilter, setDemoFilter] = useState<'all' | 'demo' | 'real'>('all');
  const [deleteTarget, setDeleteTarget] = useState<NewsItem | null>(null);
  const [deleteDemoOpen, setDeleteDemoOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Hardware & Chips');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [markAsDemo, setMarkAsDemo] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const demoCount = useMemo(() => items.filter((i) => i.isDemo).length, [items]);
  const realCount = useMemo(() => items.filter((i) => !i.isDemo).length, [items]);
  const visibleItems = useMemo(() => {
    if (demoFilter === 'demo') return items.filter((i) => i.isDemo);
    if (demoFilter === 'real') return items.filter((i) => !i.isDemo);
    return items;
  }, [items, demoFilter]);

  useEffect(() => {
    fetchAllNewsAdmin()
      .then(setItems)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load news.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleUploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const url = await uploadBannerImage(file);
      setImageUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await createNewsAction({
        title,
        category,
        summary,
        content,
        imageUrl: imageUrl || undefined,
        sourceName: sourceName || 'NetlistLab',
        sourceUrl: sourceUrl || undefined,
        isPublished: true,
        isDemo: markAsDemo,
      });
      setItems(updated);
      setTitle('');
      setSummary('');
      setContent('');
      setImageUrl('');
      setSourceName('');
      setSourceUrl('');
      setMarkAsDemo(false);
      setStatusMsg('News article published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish news.');
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish(item: NewsItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const updated = await toggleNewsPublishedAction(item.id, !item.isPublished);
      setItems(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update publish state.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleDemo(item: NewsItem) {
    setBusy(true);
    setErrorMsg(null);
    const nextDemo = !item.isDemo;
    try {
      await toggleDemoFlagAction('news', item.id, nextDemo);
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, isDemo: nextDemo } : x)),
      );
      setStatusMsg(`Marked "${item.title}" as ${nextDemo ? 'Demo' : 'Real'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update demo status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleBulkDeleteDemo() {
    setBulkBusy(true);
    setErrorMsg(null);
    try {
      const deletedCount = await bulkDeleteDemoContent('news');
      const refreshed = await fetchAllNewsAdmin();
      setItems(refreshed);
      setDeleteDemoOpen(false);
      setStatusMsg(`Deleted ${deletedCount} demo news article${deletedCount === 1 ? '' : 's'}. Real articles untouched.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete demo news.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleDelete(item: NewsItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteAdminContent('news', item.id, item.title);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setDeleteTarget(null);
      setStatusMsg(`Deleted "${item.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete news.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">News Manager</h1>
        <p className="mt-1 text-xs text-muted">
          Publish engineering &amp; tech news briefs with source attribution. Only admins can upload or delete news.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      <Card padding="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Newspaper className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">Publish News Article</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Headline / Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Espressif Announces ESP32-P4 Dual-Core RISC-V MCU"
            />
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={NEWS_CATEGORY_OPTIONS}
            />
          </div>

          <Input
            label="Summary"
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise 1-2 sentence brief..."
          />

          <Textarea
            label="Full Content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Detailed engineering summary and takeaways..."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Source Name"
              required
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="e.g. Hackaday, Espressif Blog, IEEE Spectrum"
            />
            <Input
              label="Source URL (https://...)"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Cover Image URL (optional)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload below"
              />
              <div className="flex items-end">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground hover:border-primary/50">
                  <ImagePlus className="h-4 w-4 text-primary" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Cover Image'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={handleUploadCover}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground-secondary">
              <input
                type="checkbox"
                checked={markAsDemo}
                onChange={(e) => setMarkAsDemo(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[#0069FD]"
              />
              <span>Mark as Demo content (unchecked = Real)</span>
            </label>
            <Button type="submit" size="sm" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Publish News
            </Button>
          </div>
        </form>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-foreground">Published &amp; Draft News ({items.length})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-1 text-xs">
              {(
                [
                  { id: 'all', label: `All (${items.length})` },
                  { id: 'demo', label: `Demo Only (${demoCount})` },
                  { id: 'real', label: `Real Submissions (${realCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDemoFilter(opt.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    demoFilter === opt.id
                      ? 'bg-[#0069FD] text-white shadow-sm'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {demoCount > 0 && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleteDemoOpen(true)}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Delete All Demo ({demoCount})
              </Button>
            )}
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : visibleItems.length === 0 ? (
          <p className="text-xs text-muted">No news articles match this filter.</p>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">{item.title}</span>
                    {item.isDemo && (
                      <Badge variant="primary" className="font-mono text-[10px]">
                        DEMO
                      </Badge>
                    )}
                    <Badge variant="neutral">{item.category}</Badge>
                    <Badge variant={item.isPublished ? 'success' : 'warning'}>
                      {item.isPublished ? 'Published' : 'Unpublished'}
                    </Badge>
                  </div>
                  <p className="line-clamp-1 text-xs text-muted">{item.summary}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span>Source: {item.sourceName}</span>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <span>Open source</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => handleToggleDemo(item)}
                  >
                    {item.isDemo ? 'Mark as Real' : 'Mark as Demo'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => handleTogglePublish(item)}
                  >
                    {item.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Delete news"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ''}
        entityLabel="news article"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />

      <DeleteDemoModal
        open={deleteDemoOpen}
        demoCount={demoCount}
        entityLabel="news articles"
        busy={bulkBusy}
        onCancel={() => setDeleteDemoOpen(false)}
        onConfirm={handleBulkDeleteDemo}
      />
    </div>
  );
}
