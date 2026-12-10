import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NEWS_BANNERS, NewsBannerType } from '../../config/news-banners';
import { Button } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';

function getPillClass(type: NewsBannerType): string {
  if (type === 'notice' || type === 'event') {
    return 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400';
  }
  return 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400';
}

export function NewsNoticeAdBanner() {
  const slides = NEWS_BANNERS.filter((item) => item.active);
  const [touchPaused, setTouchPaused] = useState(false);

  if (slides.length === 0) return null;

  const marqueeSlides = [
    ...slides.map((item) => ({ item, isDuplicate: false })),
    ...slides.map((item) => ({ item, isDuplicate: true })),
  ];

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
        className={`flex w-max animate-netlist-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-full motion-reduce:overflow-x-auto ${
          touchPaused ? '[animation-play-state:paused]' : ''
        }`}
      >
        {marqueeSlides.map(({ item, isDuplicate }, index) => (
          <div
            key={`${item.id}-${isDuplicate ? 'dup' : 'orig'}-${index}`}
            aria-hidden={isDuplicate}
            className="w-[88vw] shrink-0 pr-4 md:w-[640px] lg:w-[700px]"
          >
            <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/40 lg:h-[160px] lg:flex-row lg:items-stretch">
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
                      <Button size="sm" variant="outline">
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
