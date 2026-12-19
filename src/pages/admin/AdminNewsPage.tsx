import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  ExternalLink,
  Eye,
  Heading2,
  ImagePlus,
  Link2,
  List,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { DeleteDemoModal } from '../../components/admin/DeleteDemoModal';
import { NewsArticleBody } from '../../components/news/NewsArticleBody';
import { Badge, Button, Card, Input, Select, Skeleton } from '../../components/ui';
import { NEWS_CATEGORIES } from '../../config/news-data';
import {
  bulkDeleteDemoContent,
  deleteAdminContent,
  toggleDemoFlagAction,
} from '../../lib/admin-delete-service';
import { uploadBannerImage, uploadInlineNewsImage } from '../../lib/banner-service';
import {
  createNewsAction,
  fetchAllNewsAdmin,
  toggleNewsPublishedAction,
  type NewsItem,
} from '../../lib/community-admin-service';
import { sanitizeExternalUrl } from '../../lib/security';

const NEWS_CATEGORY_OPTIONS = NEWS_CATEGORIES.filter((c) => c !== 'All').map((c) => ({
  value: c,
  label: c,
}));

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

  // Rich inline editor state
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [editorMode, setEditorMode] = useState<'write' | 'preview'>('write');
  const [uploadingInlineImage, setUploadingInlineImage] = useState(false);
  const [showInlineUrlBox, setShowInlineUrlBox] = useState(false);
  const [inlineImgUrlInput, setInlineImgUrlInput] = useState('');
  const [inlineImgCaptionInput, setInlineImgCaptionInput] = useState('');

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

  function insertAtCursor(snippet: string, selectStartOffset?: number, selectEndOffset?: number) {
    setEditorMode('write');
    const el = bodyTextareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);

    window.requestAnimationFrame(() => {
      const target = bodyTextareaRef.current;
      if (!target) return;
      target.focus();
      const nextStart = start + (selectStartOffset ?? snippet.length);
      const nextEnd = start + (selectEndOffset ?? snippet.length);
      target.setSelectionRange(nextStart, nextEnd);
    });
  }

  function wrapSelection(prefix: string, suffix: string, placeholder: string) {
    setEditorMode('write');
    const el = bodyTextareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const snippet = `${prefix}${selected}${suffix}`;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);

    window.requestAnimationFrame(() => {
      const target = bodyTextareaRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  async function handleInsertInlineImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInlineImage(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const publicUrl = await uploadInlineNewsImage(file);
      const captionInput = window.prompt('Optional image caption (leave blank for none):', '');
      const cleanCaption = (captionInput ?? '').replace(/[\]\r\n]/g, '').trim();
      const markdown = `\n\n![${cleanCaption}](${publicUrl})\n\n`;
      insertAtCursor(markdown);
      setStatusMsg('Inline image inserted into article body.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Inline image upload failed.');
    } finally {
      setUploadingInlineImage(false);
      e.target.value = '';
    }
  }

  function handleInsertInlineImageUrl() {
    setErrorMsg(null);
    const trimmedUrl = inlineImgUrlInput.trim();
    const safeUrl = sanitizeExternalUrl(trimmedUrl);
    if (!safeUrl) {
      setErrorMsg('Please enter a valid https:// image URL.');
      return;
    }
    const cleanCaption = inlineImgCaptionInput.replace(/[\]\r\n]/g, '').trim();
    insertAtCursor(`\n\n![${cleanCaption}](${safeUrl})\n\n`);
    setInlineImgUrlInput('');
    setInlineImgCaptionInput('');
    setShowInlineUrlBox(false);
    setStatusMsg('Inline image URL inserted into article body.');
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

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="news-article-body"
                className="block text-xs font-semibold text-foreground"
              >
                Full Content
              </label>
              <div
                role="tablist"
                aria-label="Article editor mode"
                className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'write'}
                  onClick={() => setEditorMode('write')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    editorMode === 'write'
                      ? 'bg-[#0069FD] text-white shadow-sm'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  <Pencil className="h-3 w-3" />
                  <span>Write</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'preview'}
                  onClick={() => setEditorMode('preview')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    editorMode === 'preview'
                      ? 'bg-[#0069FD] text-white shadow-sm'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  <span>Preview</span>
                </button>
              </div>
            </div>

            {/* Compact Formatting & Inline Image Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-t-xl border border-b-0 border-border bg-surface-subtle px-2.5 py-2">
              <label
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0069FD]/35 bg-[#0069FD]/10 px-2.5 py-1 text-xs font-semibold text-[#0069FD] transition-colors hover:bg-[#0069FD]/20 dark:text-[#60A5FA]"
                title="Upload and insert image at cursor (PNG, JPG, WebP, GIF · max 5 MB)"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{uploadingInlineImage ? 'Uploading...' : 'Insert Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  disabled={uploadingInlineImage}
                  onChange={handleInsertInlineImageFile}
                />
              </label>

              <button
                type="button"
                onClick={() => setShowInlineUrlBox((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-medium text-foreground-secondary transition-colors hover:border-[#0069FD]/40 hover:text-foreground"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Insert Image URL</span>
              </button>

              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                onClick={() => wrapSelection('**', '**', 'bold text')}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-foreground-secondary transition-colors hover:bg-card hover:text-foreground"
                title="Bold"
                aria-label="Bold"
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n## Subheading\n\n', 5, 15)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-foreground-secondary transition-colors hover:bg-card hover:text-foreground"
                title="Subheading"
                aria-label="Subheading"
              >
                <Heading2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n- Bullet point', 3, 15)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-foreground-secondary transition-colors hover:bg-card hover:text-foreground"
                title="Bullet List"
                aria-label="Bullet List"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('[', '](https://example.com)', 'link text')}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-foreground-secondary transition-colors hover:bg-card hover:text-foreground"
                title="Insert Link"
                aria-label="Insert Link"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>

            {showInlineUrlBox && (
              <div className="flex flex-col gap-2 border-x border-border bg-surface-subtle/60 p-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="External Image URL (https://...)"
                    value={inlineImgUrlInput}
                    onChange={(e) => setInlineImgUrlInput(e.target.value)}
                    placeholder="https://images.example.com/diagram.png"
                  />
                </div>
                <div className="sm:w-56">
                  <Input
                    label="Caption (Optional)"
                    value={inlineImgCaptionInput}
                    onChange={(e) => setInlineImgCaptionInput(e.target.value)}
                    placeholder="e.g. Block diagram"
                  />
                </div>
                <Button type="button" size="sm" variant="primary" onClick={handleInsertInlineImageUrl}>
                  Insert
                </Button>
              </div>
            )}

            {editorMode === 'write' ? (
              <textarea
                id="news-article-body"
                ref={bodyTextareaRef}
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write paragraphs separated by blank lines. Click 'Insert Image' to place diagrams or screenshots directly between paragraphs..."
                className="w-full rounded-b-xl border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted focus:border-[#0069FD] focus:outline-none focus:ring-2 focus:ring-[#0069FD]/20"
              />
            ) : (
              <div className="min-h-[200px] rounded-b-xl border border-border bg-card p-5">
                {content.trim() ? (
                  <NewsArticleBody content={content} />
                ) : (
                  <p className="text-xs text-muted">
                    Nothing to preview yet. Switch to Write mode and add paragraphs or inline images.
                  </p>
                )}
              </div>
            )}
          </div>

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
