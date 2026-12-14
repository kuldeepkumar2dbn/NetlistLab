import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Megaphone, Save, Star, X } from 'lucide-react';
import { Button, Card, Input, Skeleton } from '../../components/ui';
import {
  fetchAdminProjects,
  fetchSiteBanners,
  reorderFeaturedProjectsAction,
  toggleFeaturedProjectAction,
  updateSiteBannerAction,
  type AdminProjectItem,
  type BannerSlot,
  type SiteBannerItem,
} from '../../lib/admin-service';

const SLOT_LABELS: Record<BannerSlot, string> = {
  notice_bar: 'Top Notice / Announcement Bar',
  trending_marquee: 'Trending Showcase Marquee',
  promo_banner: 'Promotional / Challenge Banner',
};

export function AdminBannersPage() {
  const [banners, setBanners] = useState<SiteBannerItem[]>([]);
  const [featuredProjects, setFeaturedProjects] = useState<AdminProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState<BannerSlot | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchSiteBanners(), fetchAdminProjects()])
      .then(([bannerData, projectData]) => {
        setBanners(bannerData);
        const featured = projectData
          .filter((p) => p.isFeatured)
          .sort((a, b) => a.featuredOrder - b.featuredOrder);
        setFeaturedProjects(featured);
      })
      .finally(() => setLoading(false));
  }, []);

  function updateLocalField(slot: BannerSlot, patch: Partial<SiteBannerItem>) {
    setBanners((prev) => prev.map((b) => (b.slot === slot ? { ...b, ...patch } : b)));
  }

  async function handleSave(banner: SiteBannerItem) {
    setSavingSlot(banner.slot);
    setStatusMsg(null);
    try {
      const updated = await updateSiteBannerAction(banner.slot, {
        isActive: banner.isActive,
        message: banner.message,
        ctaLabel: banner.ctaLabel,
        ctaUrl: banner.ctaUrl,
      });
      setBanners(updated);
      setStatusMsg(`Saved "${SLOT_LABELS[banner.slot]}".`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save banner.');
    } finally {
      setSavingSlot(null);
    }
  }

  async function handleMoveFeatured(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= featuredProjects.length) return;
    const next = [...featuredProjects];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIdx, 0, moved);
    setFeaturedProjects(next);
    await reorderFeaturedProjectsAction(next.map((p) => p.id));
    setStatusMsg('Updated featured projects order.');
  }

  async function handleUnfeature(projectId: string) {
    await toggleFeaturedProjectAction(projectId, false);
    setFeaturedProjects((prev) => prev.filter((p) => p.id !== projectId));
    setStatusMsg('Removed project from featured list.');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Banners & Featured Slots
        </h1>
        <p className="mt-1 text-xs text-muted">
          Configure platform notice bars, marquee headlines, and featured project ordering.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-5">
          {banners.map((banner) => (
            <Card key={banner.slot} padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">
                    {SLOT_LABELS[banner.slot]}
                  </h2>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={banner.isActive}
                    onChange={(e) =>
                      updateLocalField(banner.slot, { isActive: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  Active
                </label>
              </div>

              <Input
                label="Banner Message"
                value={banner.message}
                onChange={(e) => updateLocalField(banner.slot, { message: e.target.value })}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="CTA Label"
                  value={banner.ctaLabel ?? ''}
                  onChange={(e) => updateLocalField(banner.slot, { ctaLabel: e.target.value })}
                  placeholder="e.g. Submit Build"
                />
                <Input
                  label="CTA URL (/path or https://...)"
                  value={banner.ctaUrl ?? ''}
                  onChange={(e) => updateLocalField(banner.slot, { ctaUrl: e.target.value })}
                  placeholder="/submit"
                />
              </div>

              {banner.isActive && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">
                  <span className="font-medium text-foreground">{banner.message}</span>
                  {banner.ctaLabel && (
                    <span className="font-semibold text-primary">{banner.ctaLabel} →</span>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  size="sm"
                  isLoading={savingSlot === banner.slot}
                  onClick={() => handleSave(banner)}
                  leftIcon={<Save className="h-3.5 w-3.5" />}
                >
                  Save Banner
                </Button>
              </div>
            </Card>
          ))}

          {/* Featured / Trending Order Manager */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Star className="h-4 w-4 text-primary" />
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Trending / Featured Projects Order
                </h2>
                <p className="text-xs text-muted">
                  Reorder featured builds or remove items from the homepage spotlight.
                </p>
              </div>
            </div>

            {featuredProjects.length === 0 ? (
              <p className="text-xs text-muted">
                No featured projects selected. Mark builds as Featured from the Moderation Queue.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {featuredProjects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 font-mono text-muted">#{idx + 1}</span>
                      <span className="font-semibold text-foreground">{proj.title}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={idx === 0}
                        onClick={() => handleMoveFeatured(idx, -1)}
                        aria-label={`Move ${proj.title} up`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={idx === featuredProjects.length - 1}
                        onClick={() => handleMoveFeatured(idx, 1)}
                        aria-label={`Move ${proj.title} down`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUnfeature(proj.id)}
                        aria-label={`Unfeature ${proj.title}`}
                      >
                        <X className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
