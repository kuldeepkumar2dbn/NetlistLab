import { useEffect, useState } from 'react';
import { Megaphone, Save } from 'lucide-react';
import { Button, Card, Input, Skeleton } from '../../components/ui';
import {
  fetchSiteBanners,
  updateSiteBannerAction,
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
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState<BannerSlot | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchSiteBanners()
      .then(setBanners)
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Banners & Featured Slots
        </h1>
        <p className="mt-1 text-xs text-muted">
          Configure platform notice bars, marquee headlines, and challenge CTAs.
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

              {/* Live Preview */}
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
        </div>
      )}
    </div>
  );
}
