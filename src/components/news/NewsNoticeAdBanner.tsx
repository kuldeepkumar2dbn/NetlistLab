import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { NEWS_BANNERS, NewsBannerType } from '../../config/news-banners';
import { NEWS_ARTICLES, NEWS_UPDATED_EVENT } from '../../config/news-data';
import { SAMPLE_PROJECTS } from '../../data/sampleCatalog';
import { fetchPlacementBanners, type PlacementBannerItem } from '../../lib/banner-service';
import { fetchPublishedNews } from '../../lib/community-admin-service';
import { Button } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';

interface ResolvedNewsBannerSlide {
  id: string;
  type: NewsBannerType;
  badgeLabel: string;
  metaLabel?: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  ctaLink: string;
  ctaText: string;
  isExternal: boolean;
}

function getPillClass(type: NewsBannerType): string {
  if (type === 'notice' || type === 'event') {
    return 'border-[#0069FD]/30 bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]';
  }
  return 'border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]';
}

export function NewsNoticeAdBanner() {
  const [slides, setSlides] = useState<ResolvedNewsBannerSlide[]>(() =>
    NEWS_BANNERS.filter((item) => item.active).map((b) => ({
      id: b.id,
      type: b.type,
      badgeLabel: b.badgeLabel,
      metaLabel: b.metaLabel,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.imageUrl,
      ctaLink: b.ctaLink,
      ctaText: b.ctaText,
      isExternal: Boolean(b.isExternal),
    })),
  );
  const [touchPaused, setTouchPaused] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      const placementItems: PlacementBannerItem[] = await fetchPlacementBanners('news');
      if (!placementItems || placementItems.length === 0) return;

      const activeItems = placementItems.filter((item) => item.isActive);
      const autoLatestEnabled = activeItems.some((item) => item.bannerType === 'auto_latest_news');
      const resolved: ResolvedNewsBannerSlide[] = [];

      for (const item of activeItems) {
        if (item.bannerType === 'auto_latest_news') continue;

        if (item.bannerType === 'manual_project') {
          const matchedProj = item.projectId
            ? SAMPLE_PROJECTS.find((p) => p.id === item.projectId)
            : undefined;
          const linkUrl = item.linkUrl || (matchedProj ? `/projects/${matchedProj.slug}` : '/news');
          resolved.push({
            id: item.id,
            type: 'notice',
            badgeLabel: 'Featured',
            metaLabel: matchedProj ? `@${matchedProj.author.username}` : undefined,
            title: item.title || matchedProj?.title || 'Featured Update',
            subtitle: item.subtitle || matchedProj?.summary || '',
            imageUrl: item.imageUrl || matchedProj?.thumbnail_url || undefined,
            ctaLink: linkUrl,
            ctaText: item.ctaLabel || 'Read Brief',
            isExternal: linkUrl.startsWith('http'),
          });
        } else if (item.bannerType === 'custom_ad') {
          const linkUrl = item.linkUrl || '/news';
          resolved.push({
            id: item.id,
            type: 'ad',
            badgeLabel: 'Sponsored',
            title: item.title,
            subtitle: item.subtitle || '',
            imageUrl: item.imageUrl,
            ctaLink: linkUrl,
            ctaText: item.ctaLabel || 'Learn More',
            isExternal: linkUrl.startsWith('http'),
          });
        }
      }

      if (autoLatestEnabled) {
        const seenLinks = new Set(resolved.map((r) => r.ctaLink));
        const liveNews = await fetchPublishedNews().catch(() => []);
        for (const item of liveNews.slice(0, 4)) {
          const link = `/news/${item.slug}`;
          if (seenLinks.has(link)) continue;
          seenLinks.add(link);
          resolved.push({
            id: `live-news-${item.id}`,
            type: 'notice',
            badgeLabel: 'Latest News',
            metaLabel: item.sourceName,
            title: item.title,
            subtitle: item.summary,
            imageUrl: item.imageUrl,
            ctaLink: link,
            ctaText: 'Read Brief',
            isExternal: false,
          });
        }
        const newestArticles = [...NEWS_ARTICLES]
          .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
          .slice(0, 4);

        for (const article of newestArticles) {
          const link = `/news/${article.slug}`;
          if (seenLinks.has(link)) continue;
          resolved.push({
            id: `latest-${article.id}`,
            type: 'notice',
            badgeLabel: article.bannerLabel ?? 'Latest News',
            metaLabel: article.category,
            title: article.title,
            subtitle: article.summary,
            imageUrl: article.coverImage,
            ctaLink: link,
            ctaText: 'Read Brief',
            isExternal: false,
          });
        }
      }

      if (active) {
        setSlides(resolved);
      }
    }

    load().catch(() => {});
    const onNewsUpdated = () => {
      load().catch(() => {});
    };
    window.addEventListener(NEWS_UPDATED_EVENT, onNewsUpdated);
    return () => {
      active = false;
      window.removeEventListener(NEWS_UPDATED_EVENT, onNewsUpdated);
    };
  }, []);

  if (slides.length === 0) return null;

  const marqueeSlides =
    slides.length > 1
      ? [
          ...slides.map((item) => ({ item, isDuplicate: false })),
          ...slides.map((item) => ({ item, isDuplicate: true })),
        ]
      : slides.map((item) => ({ item, isDuplicate: false }));

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      role="region"
      aria-roledescription="marquee"
      aria-label="NetlistLab Notices and Partner Spotlights"
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => setTouchPaused(false)}
      onTouchCancel={() => setTouchPaused(false)}
    >
      <div
        className={`flex w-max ${
          slides.length > 1 ? 'animate-netlist-marquee' : 'w-full'
        } hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-full motion-reduce:overflow-x-auto ${
          touchPaused ? '[animation-play-state:paused]' : ''
        }`}
      >
        {marqueeSlides.map(({ item, isDuplicate }, index) => (
          <div
            key={`${item.id}-${isDuplicate ? 'dup' : 'orig'}-${index}`}
            aria-hidden={isDuplicate}
            className={`${
              slides.length > 1 ? 'w-[88vw] shrink-0 pr-4 md:w-[640px] lg:w-[700px]' : 'w-full'
            }`}
          >
            <article className="flex flex-col overflow-hidden rounded-2xl border border-[#0069FD]/30 bg-card shadow-sm transition-colors hover:border-[#0069FD]/60 lg:h-[160px] lg:flex-row lg:items-stretch">
              {/* Left Visual (32% desktop) */}
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:aspect-auto lg:h-full lg:w-[32%]">
                <SafeThumbnail
                  src={item.imageUrl}
                  alt={isDuplicate ? '' : item.title}
                  categoryHint="news"
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Right Content (68% desktop) */}
              <div className="flex w-full flex-col justify-between p-3.5 md:p-4 lg:w-[68%]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${getPillClass(
                        item.type,
                      )}`}
                    >
                      {item.badgeLabel}
                    </span>
                    {item.metaLabel && (
                      <span className="font-mono text-[11px] text-muted">
                        {item.metaLabel}
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-1 text-base font-bold leading-snug text-foreground">
                    {item.title}
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed text-foreground-secondary">
                    {item.subtitle}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-end border-t border-border pt-2">
                  {item.isExternal ? (
                    <a
                      href={item.ctaLink}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      tabIndex={isDuplicate ? -1 : undefined}
                    >
                      <Button
                        size="sm"
                        variant="outline"
                        rightIcon={<ExternalLink className="h-3 w-3" />}
                      >
                        {item.ctaText}
                      </Button>
                    </a>
                  ) : (
                    <Link to={item.ctaLink} tabIndex={isDuplicate ? -1 : undefined}>
                      <Button size="sm">{item.ctaText}</Button>
                    </Link>
                  )}
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>
    </div>
  );
}
