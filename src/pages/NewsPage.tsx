import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Newspaper, Search } from 'lucide-react';
import { NewsNoticeAdBanner } from '../components/news/NewsNoticeAdBanner';
import { Badge, Button, Card, EmptyState, Input } from '../components/ui';
import { SafeThumbnail } from '../components/ui/SafeThumbnail';
import {
  matchesNewsCategory,
  NEWS_ARTICLES,
  NEWS_CATEGORIES,
  NEWS_UPDATED_EVENT,
  normalizeNewsCategory,
  NewsArticle,
  NewsCategory,
} from '../config/news-data';
import { fetchPublishedNews } from '../lib/community-admin-service';

const CATEGORY_BADGE_VARIANT: Record<NewsCategory, 'primary' | 'danger' | 'neutral'> = {
  'Hardware & Chips': 'danger',
  'AI & Hardware': 'primary',
  'AI & Models': 'primary',
  'Robotics & IoT': 'danger',
  'Web & DevTools': 'primary',
  'Engineering': 'neutral',
};

export function NewsPage() {
  const [category, setCategory] = useState<'All' | NewsCategory>('All');
  const [query, setQuery] = useState('');
  const [liveArticles, setLiveArticles] = useState<NewsArticle[]>([]);

  useEffect(() => {
    const loadNews = () => {
      fetchPublishedNews()
        .then((rows) => {
          const mapped: NewsArticle[] = rows
            .filter((r) => !NEWS_ARTICLES.some((a) => a.slug === r.slug))
            .map((r) => ({
              id: r.id,
              slug: r.slug,
              title: r.title,
              category: normalizeNewsCategory(r.category),
              summary: r.summary,
              brief: r.content || r.summary,
              keyTakeaways: r.content
                ? r.content
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 4)
                : [],
              coverImage: r.imageUrl || '/images/news-placeholder.jpg',
              publishedAt: r.createdAt,
              readTime: '3 min read',
              sourceName: r.sourceName,
              sourceUrl: r.sourceUrl,
              tags: [r.category],
            }));
          setLiveArticles(mapped);
        })
        .catch(() => {});
    };

    loadNews();
    window.addEventListener(NEWS_UPDATED_EVENT, loadNews);
    return () => window.removeEventListener(NEWS_UPDATED_EVENT, loadNews);
  }, []);

  const allArticles = useMemo(() => [...liveArticles, ...NEWS_ARTICLES], [liveArticles]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allArticles.filter((article) => {
      if (!matchesNewsCategory(article.category, category)) return false;
      if (q) {
        const hay = `${article.title} ${article.summary} ${article.sourceName} ${article.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, query, allArticles]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      {/* Compact Single-Row Header */}
      <div className="mb-3 flex flex-col justify-between gap-2 border-b border-border pb-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground md:text-2xl">
              Engineering &amp; Tech News
            </h1>
            <Badge variant="primary" className="inline-flex items-center gap-1 text-[10px]">
              <Newspaper className="h-3 w-3" aria-hidden="true" />
              <span>Briefs</span>
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Curated hardware, AI, robotics, and developer updates in brief.
          </p>
        </div>
        <div className="w-full sm:w-64 md:w-72">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search engineering news"
              placeholder="Search briefs, chips, or tags..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Compact 3/4-Height Notice & Ad Banner */}
      <NewsNoticeAdBanner />

      {/* Category Filter Pills */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? 'border-[#0069FD] bg-[#0069FD] text-white shadow-sm'
                : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* News Feed Grid */}
      {filteredArticles.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No matching news briefs"
            description="Try clearing your search query or switching categories."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCategory('All');
                  setQuery('');
                }}
              >
                Reset filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((article) => (
            <Link
              key={article.id}
              to={`/news/${article.slug}`}
              className="group block text-left"
            >
              <Card
                padding="none"
                className="flex h-full flex-col overflow-hidden transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-950">
                  <SafeThumbnail
                    src={article.coverImage}
                    alt={article.title}
                    categoryHint={article.category}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={CATEGORY_BADGE_VARIANT[article.category]}>
                      {article.category}
                    </Badge>
                    <div className="flex items-center gap-2 font-mono text-[11px] text-muted">
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {article.readTime}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-3 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {article.title}
                  </h2>

                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-foreground-secondary sm:text-sm">
                    {article.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                    {article.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-foreground-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
