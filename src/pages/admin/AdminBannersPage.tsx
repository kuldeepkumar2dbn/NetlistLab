import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  ExternalLink,
  ImagePlus,
  Newspaper,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { Badge, Button, Card, Input, Select, Skeleton } from '../../components/ui';
import {
  matchesNewsCategory,
  NEWS_ARTICLES,
  NEWS_CATEGORIES,
  NEWS_UPDATED_EVENT,
} from '../../config/news-data';
import { deleteAdminContent } from '../../lib/admin-delete-service';
import { fetchAdminProjects, type AdminProjectItem } from '../../lib/admin-service';
import {
  deletePlacementBannerAction,
  fetchPlacementBanners,
  isValidUuid,
  reorderPlacementBannersAction,
  savePlacementBannerAction,
  uploadBannerImage,
  type BannerPlacement,
  type PlacementBannerItem,
} from '../../lib/banner-service';
import { fetchPublishedNews, type NewsItem } from '../../lib/community-admin-service';

export function AdminBannersPage() {
  const [activeTab, setActiveTab] = useState<BannerPlacement>('explore');
  const [banners, setBanners] = useState<PlacementBannerItem[]>([]);
  const [approvedProjects, setApprovedProjects] = useState<AdminProjectItem[]>([]);
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PlacementBannerItem | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Manual project / news picker state
  const [projectSearch, setProjectSearch] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState('');

  // Custom Ad form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adLinkUrl, setAdLinkUrl] = useState('');
  const [adCtaLabel, setAdCtaLabel] = useState('');
  const [adImageUrl, setAdImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const refreshLiveNews = useCallback(async (category?: string) => {
    try {
      const rows = await fetchPublishedNews(
        category && category !== 'All' ? { category } : undefined,
      );
      setLiveNews(rows);
    } catch {
      // Keep previous list on transient error
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchPlacementBanners(), fetchAdminProjects(), fetchPublishedNews()])
      .then(([bannerData, projectData, newsData]) => {
        setBanners(bannerData);
        setApprovedProjects(projectData.filter((p) => p.moderationStatus === 'approved'));
        setLiveNews(newsData);
      })
      .finally(() => setLoading(false));
  }, []);

  // Always fetch fresh news from public.news when opening News tab or changing category
  useEffect(() => {
    if (activeTab === 'news') {
      void refreshLiveNews(newsCategoryFilter);
    }
  }, [activeTab, newsCategoryFilter, refreshLiveNews]);

  // Listen for live news updates created/toggled/deleted in News Manager
  useEffect(() => {
    const handleNewsUpdated = () => {
      void refreshLiveNews(newsCategoryFilter);
    };
    window.addEventListener(NEWS_UPDATED_EVENT, handleNewsUpdated);
    return () => window.removeEventListener(NEWS_UPDATED_EVENT, handleNewsUpdated);
  }, [newsCategoryFilter, refreshLiveNews]);

  const tabBanners = useMemo(
    () =>
      banners
        .filter((b) => b.placement === activeTab)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [banners, activeTab],
  );

  const autoBanner = useMemo(
    () =>
      tabBanners.find(
        (b) =>
          b.bannerType === (activeTab === 'explore' ? 'auto_trending' : 'auto_latest_news'),
      ),
    [tabBanners, activeTab],
  );

  const curatedBanners = useMemo(
    () =>
      tabBanners.filter(
        (b) => b.bannerType === 'manual_project' || b.bannerType === 'custom_ad',
      ),
    [tabBanners],
  );

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return approvedProjects;
    return approvedProjects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q),
    );
  }, [approvedProjects, projectSearch]);

  // Merge fresh DB news (newest first) with static fallback briefs, deduplicated by slug
  const mergedNewsArticles = useMemo(() => {
    const seen = new Set<string>();
    const merged: Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      category: string;
      coverImage?: string;
      createdAt: string;
    }> = [];

    const sortedLive = [...liveNews].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    for (const item of sortedLive) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      merged.push({
        id: item.id,
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        category: item.category,
        coverImage: item.imageUrl,
        createdAt: item.createdAt,
      });
    }

    const sortedStatic = [...NEWS_ARTICLES].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    );
    for (const article of sortedStatic) {
      if (seen.has(article.slug)) continue;
      seen.add(article.slug);
      merged.push({
        id: article.id,
        slug: article.slug,
        title: article.title,
        summary: article.summary,
        category: article.category,
        coverImage: article.coverImage,
        createdAt: article.publishedAt,
      });
    }

    return merged;
  }, [liveNews]);

  const pickerOptions = useMemo(() => {
    if (activeTab === 'explore') {
      return filteredProjects.map((p) => ({
        value: `project:${p.id}`,
        label: `${p.title} (@${p.authorUsername})`,
      }));
    }
    const q = projectSearch.trim().toLowerCase();
    const newsOpts = mergedNewsArticles
      .filter((a) => matchesNewsCategory(a.category, newsCategoryFilter))
      .filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q),
      )
      .map((a) => ({
        value: `news:${a.slug}`,
        label: `[News · ${a.category}] ${a.title}`,
      }));
    const projOpts = filteredProjects.map((p) => ({
      value: `project:${p.id}`,
      label: `[Project] ${p.title}`,
    }));
    return [...newsOpts, ...projOpts];
  }, [activeTab, filteredProjects, mergedNewsArticles, newsCategoryFilter, projectSearch]);

  function resetAdForm() {
    setEditingId(null);
    setAdTitle('');
    setAdSubtitle('');
    setAdLinkUrl('');
    setAdCtaLabel('');
    setAdImageUrl('');
  }

  function mergeTabBanners(placement: BannerPlacement, updatedForPlacement: PlacementBannerItem[]) {
    setBanners((prev) => [
      ...prev.filter((b) => b.placement !== placement),
      ...updatedForPlacement,
    ]);
  }

  async function handleToggleAutoFeed(enabled: boolean) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const bannerType = activeTab === 'explore' ? 'auto_trending' : 'auto_latest_news';
      const updated = await savePlacementBannerAction({
        id: autoBanner?.id && isValidUuid(autoBanner.id) ? autoBanner.id : undefined,
        placement: activeTab,
        bannerType,
        title:
          autoBanner?.title ??
          (activeTab === 'explore'
            ? 'Trending in Last 24 Hours'
            : 'Latest Engineering & Tech News'),
        subtitle:
          autoBanner?.subtitle ??
          (activeTab === 'explore'
            ? 'Auto-curated top viewed builds'
            : 'Auto-curated newly added briefs'),
        isActive: enabled,
        sortOrder: 0,
      });
      mergeTabBanners(activeTab, updated);
      setStatusMsg(
        enabled
          ? `Enabled automatic ${activeTab === 'explore' ? '24h trending projects' : 'latest news'} feed.`
          : `Paused automatic ${activeTab === 'explore' ? '24h trending projects' : 'latest news'} feed.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update auto-feed mode.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddManualItem() {
    if (!selectedTargetId) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      let updated: PlacementBannerItem[];
      if (selectedTargetId.startsWith('news:')) {
        const slug = selectedTargetId.replace('news:', '');
        const article = mergedNewsArticles.find((a) => a.slug === slug);
        if (!article) throw new Error('Selected news article not found.');
        updated = await savePlacementBannerAction({
          placement: activeTab,
          bannerType: 'manual_project',
          projectId: null,
          title: article.title,
          subtitle: article.summary,
          imageUrl: article.coverImage,
          linkUrl: `/news/${article.slug}`,
          ctaLabel: 'Read Brief',
          isActive: true,
          sortOrder: tabBanners.length,
        });
      } else {
        const projId = selectedTargetId.replace('project:', '');
        const proj = approvedProjects.find((p) => p.id === projId);
        if (!proj) throw new Error('Selected project not found.');
        updated = await savePlacementBannerAction({
          placement: activeTab,
          bannerType: 'manual_project',
          projectId: proj.id,
          title: proj.title,
          subtitle: proj.summary,
          linkUrl: `/projects/${proj.slug}`,
          ctaLabel: 'View Project',
          isActive: true,
          sortOrder: tabBanners.length,
        });
      }
      mergeTabBanners(activeTab, updated);
      setSelectedTargetId('');
      setStatusMsg('Added featured item to banner.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add featured item.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const publicUrl = await uploadBannerImage(file);
      setAdImageUrl(publicUrl);
      setStatusMsg('Banner image uploaded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function handleSaveCustomAd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const existing = editingId ? tabBanners.find((b) => b.id === editingId) : undefined;
      const updated = await savePlacementBannerAction({
        id: editingId ?? undefined,
        placement: activeTab,
        bannerType: existing?.bannerType ?? 'custom_ad',
        projectId: existing?.projectId ?? null,
        title: adTitle,
        subtitle: adSubtitle,
        imageUrl: adImageUrl || undefined,
        linkUrl: adLinkUrl || undefined,
        ctaLabel: adCtaLabel || 'Learn More',
        isActive: existing ? existing.isActive : true,
        sortOrder: existing ? existing.sortOrder : tabBanners.length,
      });
      mergeTabBanners(activeTab, updated);
      setStatusMsg(editingId ? 'Updated banner slide.' : 'Added custom ad slide.');
      resetAdForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save banner slide.');
    } finally {
      setBusy(false);
    }
  }

  function startEditSlide(item: PlacementBannerItem) {
    setEditingId(item.id);
    setAdTitle(item.title);
    setAdSubtitle(item.subtitle ?? '');
    setAdLinkUrl(item.linkUrl ?? '');
    setAdCtaLabel(item.ctaLabel ?? '');
    setAdImageUrl(item.imageUrl ?? '');
  }

  async function handleToggleSlideActive(item: PlacementBannerItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const updated = await savePlacementBannerAction({
        ...item,
        isActive: !item.isActive,
      });
      mergeTabBanners(activeTab, updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to toggle banner status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSlide(item: PlacementBannerItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteAdminContent('banner', item.id, item.title);
      const updated = await deletePlacementBannerAction(item.id, activeTab).catch(() =>
        curatedBanners.filter((b) => b.id !== item.id),
      );
      mergeTabBanners(activeTab, updated);
      if (editingId === item.id) resetAdForm();
      setDeleteTarget(null);
      setStatusMsg(`Deleted "${item.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete banner slide.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMoveSlide(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= curatedBanners.length) return;
    const next = [...curatedBanners];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIdx, 0, moved);

    const orderedIds = [
      ...(autoBanner ? [autoBanner.id] : []),
      ...next.map((b) => b.id),
    ];
    setBusy(true);
    try {
      const updated = await reorderPlacementBannersAction(activeTab, orderedIds);
      mergeTabBanners(activeTab, updated);
      setStatusMsg('Updated banner slide order.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reorder slides.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Banner Manager
        </h1>
        <p className="mt-1 text-xs text-muted">
          Configure the Explore Page Banner and News Banner with automatic feeds, manual picks, and custom ads.
        </p>
      </div>

      {/* Placement Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'explore'}
          onClick={() => {
            setActiveTab('explore');
            resetAdForm();
            setSelectedTargetId('');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'explore'
              ? 'bg-btn-primary text-white shadow-sm'
              : 'border border-border bg-card text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>Explore Page Banner</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'news'}
          onClick={() => {
            setActiveTab('news');
            resetAdForm();
            setSelectedTargetId('');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'news'
              ? 'bg-btn-primary text-white shadow-sm'
              : 'border border-border bg-card text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Newspaper className="h-4 w-4" />
          <span>News Banner</span>
        </button>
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

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Automatic Feed Mode Toggle */}
          <Card padding="lg" className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">
                  {activeTab === 'explore'
                    ? 'Auto-Show Trending Projects (Highest Views in 24 Hours)'
                    : 'Auto-Show Newly Added News'}
                </h2>
                <Badge variant={autoBanner?.isActive ? 'success' : 'neutral'}>
                  {autoBanner?.isActive ? 'Auto-Feed On' : 'Manual Only'}
                </Badge>
              </div>
              <p className="text-xs text-muted">
                {activeTab === 'explore'
                  ? 'Automatically pulls the top viewed approved projects from the last 24 hours alongside your curated picks and ads.'
                  : 'Automatically displays the newest Engineering & Tech News briefs alongside your pinned items and custom ads.'}
              </p>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-foreground">
              <input
                type="checkbox"
                checked={Boolean(autoBanner?.isActive)}
                disabled={busy}
                onChange={(e) => handleToggleAutoFeed(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary"
              />
              <span>Enable Auto-Feed</span>
            </label>
          </Card>

          {/* 2. Manual Project / News Picker */}
          <Card padding="lg" className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                {activeTab === 'explore'
                  ? 'Select Project to Feature on Explore Banner'
                  : 'Select Project or News Item to Feature'}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Search and pin any approved build{activeTab === 'news' ? ' or news brief' : ''} directly into the banner carousel.
              </p>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${activeTab === 'news' ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
              <Input
                placeholder="Filter by title or author..."
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
              />
              {activeTab === 'news' && (
                <Select
                  aria-label="Filter news by category"
                  value={newsCategoryFilter}
                  onChange={(e) => {
                    setNewsCategoryFilter(e.target.value);
                    setSelectedTargetId('');
                  }}
                  options={NEWS_CATEGORIES.map((cat) => ({
                    value: cat,
                    label: cat === 'All' ? 'All Categories' : cat,
                  }))}
                />
              )}
              <Select
                aria-label="Select item to feature"
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
                options={[
                  {
                    value: '',
                    label:
                      activeTab === 'explore'
                        ? '-- Choose an approved project --'
                        : '-- Choose a news brief or project --',
                  },
                  ...pickerOptions,
                ]}
              />
              <Button
                type="button"
                variant="primary"
                disabled={!selectedTargetId || busy}
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleAddManualItem}
              >
                Add to Banner
              </Button>
            </div>
          </Card>

          {/* 3. Add / Edit Custom Ad Form */}
          <Card padding="lg">
            <form onSubmit={handleSaveCustomAd} className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-bold text-foreground">
                  {editingId ? 'Edit Banner Slide' : 'Add Custom Ad'}
                </h2>
                {editingId && (
                  <Button type="button" variant="ghost" size="sm" onClick={resetAdForm} leftIcon={<X className="h-3.5 w-3.5" />}>
                    Cancel Edit
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Ad Title"
                  required
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  placeholder="e.g. Sponsor PCB Fabrication Promo"
                />
                <Input
                  label="Subtitle / Tag"
                  value={adSubtitle}
                  onChange={(e) => setAdSubtitle(e.target.value)}
                  placeholder="e.g. Sponsored · 20% off 4-layer boards"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Destination Link URL (/path or https://...)"
                  value={adLinkUrl}
                  onChange={(e) => setAdLinkUrl(e.target.value)}
                  placeholder="https://example.com/offer or /submit"
                />
                <Input
                  label="CTA Button Label"
                  value={adCtaLabel}
                  onChange={(e) => setAdCtaLabel(e.target.value)}
                  placeholder="Learn More"
                />
              </div>

              {/* Banner Image Upload + Preview */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-foreground">
                  Banner Image Upload (PNG, JPG, WebP · max 5 MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50">
                    <ImagePlus className="h-4 w-4 text-primary" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Banner Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={handleUploadImage}
                    />
                  </label>
                  {adImageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAdImageUrl('')}
                      leftIcon={<X className="h-3.5 w-3.5" />}
                    >
                      Remove Image
                    </Button>
                  )}
                </div>

                {adImageUrl && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-border bg-surface-subtle">
                    <img
                      src={adImageUrl}
                      alt="Banner preview"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  isLoading={busy}
                  leftIcon={<Save className="h-3.5 w-3.5" />}
                >
                  {editingId ? 'Save Changes' : 'Add Custom Ad'}
                </Button>
              </div>
            </form>
          </Card>

          {/* 4. Curated Banner Slides List */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">
                Curated Slides ({curatedBanners.length})
              </h2>
              <span className="text-xs text-muted">
                Reorder, toggle active state, edit, or remove slides.
              </span>
            </div>

            {curatedBanners.length === 0 ? (
              <p className="text-xs text-muted">
                No custom ads or manually pinned items yet. Use the forms above to add one.
              </p>
            ) : (
              <div className="space-y-3">
                {curatedBanners.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-12 w-20 shrink-0 rounded-lg border border-border object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {item.title}
                          </span>
                          <Badge variant={item.bannerType === 'custom_ad' ? 'warning' : 'primary'}>
                            {item.bannerType === 'custom_ad' ? 'Custom Ad' : 'Curated Pick'}
                          </Badge>
                          <Badge variant={item.isActive ? 'success' : 'neutral'}>
                            {item.isActive ? 'Active' : 'Paused'}
                          </Badge>
                        </div>
                        {item.subtitle && (
                          <p className="truncate text-xs text-muted">{item.subtitle}</p>
                        )}
                        {item.linkUrl && (
                          <p className="inline-flex items-center gap-1 truncate font-mono text-[11px] text-primary">
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span>{item.linkUrl}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={idx === 0 || busy}
                        onClick={() => handleMoveSlide(idx, -1)}
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={idx === curatedBanners.length - 1 || busy}
                        onClick={() => handleMoveSlide(idx, 1)}
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleToggleSlideActive(item)}
                      >
                        {item.isActive ? 'Pause' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEditSlide(item)}
                        aria-label="Edit slide"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Delete slide"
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
        </div>
      )}

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ''}
        entityLabel="banner slide"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDeleteSlide(deleteTarget)}
      />
    </div>
  );
}
