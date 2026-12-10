import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BannerSlideType, FEATURED_BANNERS } from '../../config/featured-banners';
import { Badge, Button } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';

const badgeVariantByType: Record<BannerSlideType, 'primary' | 'success' | 'warning' | 'neutral'> = {
  trending: 'primary',
  website: 'success',
  hardware: 'neutral',
  sponsored: 'warning',
};

export function HeroShowcaseBanner() {
  const slides = FEATURED_BANNERS.filter((item) => item.active);
  const [touchPaused, setTouchPaused] = useState(false);

  if (slides.length === 0) return null;

  // Duplicate slides once for a seamless -50% infinite loop with zero blank gap
  const marqueeSlides = [
    ...slides.map((slide) => ({ slide, isDuplicate: false })),
    ...slides.map((slide) => ({ slide, isDuplicate: true })),
  ];

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      role="region"
      aria-roledescription="marquee"
      aria-label="Featured NetlistLab Showcase"
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => setTouchPaused(false)}
      onTouchCancel={() => setTouchPaused(false)}
    >
      {/* Continuous Right-to-Left Marquee Track */}
      <div
        className={`flex w-max animate-netlist-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-full motion-reduce:overflow-x-auto ${
          touchPaused ? '[animation-play-state:paused]' : ''
        }`}
      >
        {marqueeSlides.map(({ slide, isDuplicate }, index) => (
          <div
            key={`${slide.id}-${isDuplicate ? 'dup' : 'orig'}-${index}`}
            aria-hidden={isDuplicate}
            className="w-[88vw] shrink-0 pr-4 md:w-[640px] lg:w-[700px]"
          >
            <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/40 lg:h-[215px] lg:flex-row lg:items-stretch">
              {/* Left Column (44% desktop, top on mobile): Crisp Visual */}
              <Link
                to={slide.ctaLink}
                tabIndex={isDuplicate ? -1 : undefined}
                className="group relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:aspect-auto lg:h-full lg:w-[44%]"
              >
                <SafeThumbnail
                  src={slide.imageUrl}
                  alt={isDuplicate ? '' : slide.title}
                  categoryHint={slide.type}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute left-2.5 top-2.5 rounded-md border border-zinc-700/80 bg-zinc-950/85 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
                  {slide.cornerLabel}
                </div>
              </Link>

              {/* Right Column (56% desktop, bottom on mobile): Compact Details */}
              <div className="flex w-full flex-col justify-between p-4 md:p-5 lg:w-[56%]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badgeVariantByType[slide.type]}>{slide.badgeLabel}</Badge>
                    <Link
                      to={`/profile/${slide.authorUsername}`}
                      tabIndex={isDuplicate ? -1 : undefined}
                      className="font-mono text-[11px] text-muted transition-colors hover:text-foreground"
                    >
                      @{slide.authorUsername}
                    </Link>
                  </div>

                  <h2 className="line-clamp-1 text-lg font-bold leading-snug tracking-tight text-foreground md:text-xl">
                    <Link
                      to={slide.ctaLink}
                      tabIndex={isDuplicate ? -1 : undefined}
                      className="hover:text-primary"
                    >
                      {slide.title}
                    </Link>
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed text-foreground-secondary md:text-sm">
                    {slide.summary}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
                  <div className="flex flex-wrap gap-1 overflow-hidden">
                    {slide.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Link
                    to={slide.ctaLink}
                    tabIndex={isDuplicate ? -1 : undefined}
                    className="shrink-0"
                  >
                    <Button size="sm">{slide.ctaText}</Button>
                  </Link>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>
    </div>
  );
}
