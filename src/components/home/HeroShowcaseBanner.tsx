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
      className="relative overflow-hidden rounded-2xl py-1"
      role="region"
      aria-roledescription="marquee"
      aria-label="Featured NetlistLab Showcase"
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => setTouchPaused(false)}
      onTouchCancel={() => setTouchPaused(false)}
    >
      {/* Subtle Left/Right Edge Fade Masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-background to-transparent sm:w-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-background to-transparent sm:w-16"
      />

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
            className="w-[88vw] shrink-0 pr-5 md:w-[760px] lg:w-[860px]"
          >
            <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111113] dark:hover:border-zinc-700 lg:flex-row lg:items-stretch">
              {/* Left Column (~55% desktop, top on mobile): 16:9 Visual */}
              <Link
                to={slide.ctaLink}
                tabIndex={isDuplicate ? -1 : undefined}
                className="group relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:w-[55%]"
              >
                <img
                  src={slide.imageUrl}
                  alt={isDuplicate ? '' : slide.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute left-3 top-3 rounded-md border border-zinc-700/80 bg-zinc-950/85 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-200 backdrop-blur-sm">
                  {slide.cornerLabel}
                </div>
              </Link>

              {/* Right Column (~45% desktop, bottom on mobile): Details */}
              <div className="flex w-full flex-col justify-between p-5 sm:p-6 lg:w-[45%]">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={badgeVariantByType[slide.type]}>{slide.badgeLabel}</Badge>
                    <Link
                      to={`/profile/${slide.authorUsername}`}
                      tabIndex={isDuplicate ? -1 : undefined}
                      className="font-mono text-xs text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                      @{slide.authorUsername}
                    </Link>
                  </div>

                  <h2 className="line-clamp-2 text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 md:text-xl">
                    <Link
                      to={slide.ctaLink}
                      tabIndex={isDuplicate ? -1 : undefined}
                      className="hover:text-primary"
                    >
                      {slide.title}
                    </Link>
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-sm">
                    {slide.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {slide.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-200 pt-3.5 dark:border-zinc-800">
                  <Link to={slide.ctaLink} tabIndex={isDuplicate ? -1 : undefined}>
                    <Button size="sm">{slide.ctaText}</Button>
                  </Link>
                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                    Hover to pause
                  </span>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>
    </div>
  );
}
