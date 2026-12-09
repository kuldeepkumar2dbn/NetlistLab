import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { NEWS_ARTICLES, NewsArticle } from '../../config/news-data';
import { Badge } from '../ui';

interface NewsSpotlightBannerProps {
  onSelectArticle?: (article: NewsArticle) => void;
}

export function NewsSpotlightBanner({ onSelectArticle }: NewsSpotlightBannerProps) {
  const navigate = useNavigate();
  const [touchPaused, setTouchPaused] = useState(false);

  const featured = NEWS_ARTICLES.filter((item) => item.featuredBanner);
  const slides = featured.length > 0 ? featured : NEWS_ARTICLES.slice(0, 4);

  if (slides.length === 0) return null;

  const marqueeSlides = [
    ...slides.map((article) => ({ article, isDuplicate: false })),
    ...slides.map((article) => ({ article, isDuplicate: true })),
  ];

  function handleOpen(article: NewsArticle) {
    if (onSelectArticle) {
      onSelectArticle(article);
    } else {
      navigate(`/news/${article.slug}`);
    }
  }

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      role="region"
      aria-roledescription="marquee"
      aria-label="Featured Engineering News Briefs"
      onTouchStart={() => setTouchPaused(true)}
      onTouchEnd={() => setTouchPaused(false)}
      onTouchCancel={() => setTouchPaused(false)}
    >
      <div
        className={`flex w-max animate-netlist-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-full motion-reduce:overflow-x-auto ${
          touchPaused ? '[animation-play-state:paused]' : ''
        }`}
      >
        {marqueeSlides.map(({ article, isDuplicate }, index) => (
          <div
            key={`${article.id}-${isDuplicate ? 'dup' : 'orig'}-${index}`}
            aria-hidden={isDuplicate}
            className="w-[88vw] shrink-0 pr-4 md:w-[640px] lg:w-[700px]"
          >
            <button
              type="button"
              tabIndex={isDuplicate ? -1 : undefined}
              onClick={() => handleOpen(article)}
              className="group flex w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-left shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111113] dark:hover:border-zinc-700 lg:h-[160px] lg:flex-row lg:items-stretch"
            >
              {/* Left Visual (34% on desktop) */}
              <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-zinc-950 lg:aspect-auto lg:h-full lg:w-[34%]">
                <img
                  src={article.coverImage}
                  alt={isDuplicate ? '' : article.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute left-2.5 top-2.5">
                  <Badge variant="neutral" className="bg-zinc-950/85 text-[10px] text-zinc-100 backdrop-blur-sm">
                    {article.category}
                  </Badge>
                </div>
              </div>

              {/* Right Content (66% on desktop) */}
              <div className="flex w-full flex-col justify-between p-3.5 md:p-4 lg:w-[66%]">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant={article.bannerLabel === 'Breaking' ? 'warning' : 'primary'}
                      className="text-[10px]"
                    >
                      {article.bannerLabel ?? 'Featured Brief'}
                    </Badge>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {article.readTime}
                      </span>
                    </div>
                  </div>

                  <h2 className="line-clamp-2 text-base font-bold leading-snug tracking-tight text-zinc-900 transition-colors group-hover:text-primary dark:text-zinc-50 md:text-lg">
                    {article.title}
                  </h2>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-zinc-200 pt-2 dark:border-zinc-800">
                  <div className="flex flex-wrap gap-1 overflow-hidden">
                    {article.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                    <span>Read Brief</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
