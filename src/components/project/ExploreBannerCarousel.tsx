import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Flame } from 'lucide-react';
import { SAMPLE_PROJECTS } from '../../data/sampleCatalog';
import {
  fetchPlacementBanners,
  fetchTrendingProjects24h,
  type PlacementBannerItem,
  type TrendingProject24hItem,
} from '../../lib/banner-service';
import { Badge, Button } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';

interface ExploreSlide {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  badgeVariant: 'primary' | 'success' | 'warning' | 'neutral';
  imageUrl?: string | null;
  linkUrl: string;
  ctaLabel: string;
  isExternal: boolean;
  metaLabel?: string;
}

export function ExploreBannerCarousel() {
  const [slides, setSlides] = useState<ExploreSlide[]>([]);
  const [touchPaused, setTouchPaused] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      const placementItems: PlacementBannerItem[] = await fetchPlacementBanners('explore');
      const activeItems = placementItems.filter((item) => item.isActive);
      const autoTrendingEnabled = activeItems.some((item) => item.bannerType === 'auto_trending');

      let trendingProjects: TrendingProject24hItem[] = [];
      if (autoTrendingEnabled) {
        trendingProjects = await fetchTrendingProjects24h(6);
      }

      const resolvedSlides: ExploreSlide[] = [];

      for (const item of activeItems) {
        if (item.bannerType === 'auto_trending') continue;

        if (item.bannerType === 'manual_project') {
          const matched = item.projectId
            ? SAMPLE_PROJECTS.find((p) => p.id === item.projectId)
            : undefined;
          const linkUrl = item.linkUrl || (matched ? `/projects/${matched.slug}` : '/explore');
          resolvedSlides.push({
            id: item.id,
            title: item.title || matched?.title || 'Featured Build',
            subtitle: item.subtitle || matched?.summary || '',
            badgeLabel: 'Featured Pick',
            badgeVariant: 'primary',
            imageUrl: item.imageUrl || matched?.thumbnail_url,
            linkUrl,
            ctaLabel: item.ctaLabel || 'View Project',
            isExternal: linkUrl.startsWith('http'),
            metaLabel: matched ? `@${matched.author.username}` : undefined,
          });
        } else if (item.bannerType === 'custom_ad') {
          const linkUrl = item.linkUrl || '/explore';
          resolvedSlides.push({
            id: item.id,
            title: item.title,
            subtitle: item.subtitle || '',
            badgeLabel: 'Sponsored',
            badgeVariant: 'warning',
            imageUrl: item.imageUrl,
            linkUrl,
            ctaLabel: item.ctaLabel || 'Learn More',
            isExternal: linkUrl.startsWith('http'),
          });
        }
      }

      if (autoTrendingEnabled) {
        const alreadyIncludedSlugs = new Set(
          resolvedSlides.map((s) => s.linkUrl.replace('/projects/', '')),
        );
        for (const tp of trendingProjects) {
          if (alreadyIncludedSlugs.has(tp.slug)) continue;
          const localMatch = SAMPLE_PROJECTS.find((p) => p.id === tp.id || p.slug === tp.slug);
          resolvedSlides.push({
            id: `trending-${tp.id}`,
            title: tp.title,
            subtitle: tp.summary,
            badgeLabel: 'Trending 24h',
            badgeVariant: 'success',
            imageUrl: tp.thumbnailUrl ?? localMatch?.thumbnail_url,
            linkUrl: `/projects/${tp.slug}`,
            ctaLabel: 'Open Build',
            isExternal: false,
            metaLabel: `${tp.views24hCount} views`,
          });
        }
      }

      if (active) {
        setSlides(resolvedSlides);
      }
    }

    load().catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (slides.length === 0) return null;

  const marqueeSlides =
    slides.length > 1
      ? [
          ...slides.map((slide) => ({ slide, isDuplicate: false })),
          ...slides.map((slide) => ({ slide, isDuplicate: true })),
        ]
      : slides.map((slide) => ({ slide, isDuplicate: false }));

  return (
    <div
      className="mb-4 overflow-hidden rounded-2xl"
      role="region"
      aria-roledescription="marquee"
      aria-label="Explore Featured & Trending Builds"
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
        {marqueeSlides.map(({ slide, isDuplicate }, index) => (
          <div
            key={`${slide.id}-${isDuplicate ? 'dup' : 'orig'}-${index}`}
            aria-hidden={isDuplicate}
            className={`${
              slides.length > 1 ? 'w-[88vw] shrink-0 pr-4 md:w-[620px] lg:w-[680px]' : 'w-full'
            }`}
          >
            <article className="flex flex-col overflow-hidden rounded-2xl border border-[#0069FD]/35 bg-card shadow-sm transition-colors hover:border-[#0069FD]/65 lg:h-[172px] lg:flex-row lg:items-stretch">
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:aspect-auto lg:h-full lg:w-[36%]">
                <SafeThumbnail
                  src={slide.imageUrl}
                  alt={isDuplicate ? '' : slide.title}
                  categoryHint="engineering"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex w-full flex-col justify-between p-4 lg:w-[64%]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={slide.badgeVariant} className="inline-flex items-center gap-1">
                      {slide.badgeVariant === 'success' && (
                        <Flame className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{slide.badgeLabel}</span>
                    </Badge>
                    {slide.metaLabel && (
                      <span className="font-mono text-[11px] text-muted">{slide.metaLabel}</span>
                    )}
                  </div>

                  <h2 className="line-clamp-1 text-base font-bold leading-snug text-foreground">
                    {slide.title}
                  </h2>

                  {slide.subtitle && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-foreground-secondary">
                      {slide.subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-end border-t border-border pt-2">
                  {slide.isExternal ? (
                    <a
                      href={slide.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      tabIndex={isDuplicate ? -1 : undefined}
                    >
                      <Button
                        size="sm"
                        variant="outline"
                        rightIcon={<ExternalLink className="h-3 w-3" />}
                      >
                        {slide.ctaLabel}
                      </Button>
                    </a>
                  ) : (
                    <Link to={slide.linkUrl} tabIndex={isDuplicate ? -1 : undefined}>
                      <Button size="sm" variant="danger">
                        {slide.ctaLabel}
                      </Button>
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
