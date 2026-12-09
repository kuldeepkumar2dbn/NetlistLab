import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BannerSlideType, FEATURED_BANNERS } from '../../config/featured-banners';
import { Badge, Button } from '../ui';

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
            <article className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111113] dark:hover:border-zinc-700 lg:h-[215px] lg:flex-row lg:items-stretch">
              {/* Left Column (44% desktop, top on mobile): Crisp Visual */}
              <Link
                to={slide.ctaLink}
                tabIndex={isDuplicate ? -1 : undefined}
                className="group relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:aspect-auto lg:h-full lg:w-[44%]"
              >
                <img
                  src={slide.imageUrl}
                  alt={isDuplicate ? '' : slide.title}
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
                      className="font-mono text-[11px] text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      @{slide.authorUsername}
                    </Link>
                  </div>

                  <h2 className="line-clamp-1 text-lg font-bold leading-snug tracking-tight text-zinc-900 dark:text-zinc-50 md:text-xl">
                    <Link
                      to={slide.ctaLink}
                      tabIndex={isDuplicate ? -1 : undefined}
                      className="hover:text-primary"
                    >
                      {slide.title}
                    </Link>
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 md:text-sm">
                    {slide.summary}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 dark:border-zinc-800">
                  <div className="flex flex-wrap gap-1 overflow-hidden">
                    {slide.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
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
