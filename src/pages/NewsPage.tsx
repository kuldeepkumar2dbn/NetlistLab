import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Clock, Copy, Newspaper, Search, X } from 'lucide-react';
import { NewsNoticeAdBanner } from '../components/news/NewsNoticeAdBanner';
import { Badge, Button, Card, EmptyState, Input } from '../components/ui';
import { SafeThumbnail } from '../components/ui/SafeThumbnail';
import {
  NEWS_ARTICLES,
  NEWS_CATEGORIES,
  NewsArticle,
  NewsCategory,
} from '../config/news-data';
import { fetchPublishedNews } from '../lib/community-admin-service';

const CATEGORY_BADGE_VARIANT: Record<NewsCategory, 'primary' | 'success' | 'warning' | 'neutral'> = {
  'Hardware & Chips': 'warning',
  'AI & Models': 'primary',
  'Robotics & IoT': 'success',
  'Web & DevTools': 'neutral',
};

export function NewsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const [category, setCategory] = useState<'All' | NewsCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [liveArticles, setLiveArticles] = useState<NewsArticle[]>([]);

  useEffect(() => {
    fetchPublishedNews()
      .then((rows) => {
        const mapped: NewsArticle[] = rows
          .filter((r) => !NEWS_ARTICLES.some((a) => a.slug === r.slug))
          .map((r) => ({
            id: r.id,
            slug: r.slug,
            title: r.title,
            category: (NEWS_CATEGORIES.includes(r.category as NewsCategory)
              ? r.category
              : 'Hardware & Chips') as NewsCategory,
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
  }, []);

  const allArticles = useMemo(() => [...liveArticles, ...NEWS_ARTICLES], [liveArticles]);

  const selectedArticle: NewsArticle | null = useMemo(() => {
    if (!slug) return null;
    return allArticles.find((item) => item.slug === slug) ?? null;
  }, [slug, allArticles]);

  useEffect(() => {
    if (!selectedArticle) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        navigate('/news');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedArticle, navigate]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allArticles.filter((article) => {
      if (category !== 'All' && article.category !== category) return false;
      if (q) {
        const hay = `${article.title} ${article.summary} ${article.sourceName} ${article.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, query, allArticles]);

  function handleCopyLink(articleSlug: string) {
    const url = `${window.location.origin}/news/${articleSlug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedSlug(articleSlug);
    window.setTimeout(() => setCopiedSlug((curr) => (curr === articleSlug ? null : curr)), 1500);
  }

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
                ? 'border-primary bg-primary/10 text-primary'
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
            <button
              key={article.id}
              type="button"
              onClick={() => navigate(`/news/${article.slug}`)}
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
            </button>
          ))}
        </div>
      )}

      {/* Interactive "Read in Brief" Modal / Drawer */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedArticle.title}
          onClick={() => navigate('/news')}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 px-6 py-4 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={CATEGORY_BADGE_VARIANT[selectedArticle.category]}>
                  {selectedArticle.category}
                </Badge>
                <span className="font-mono text-xs text-muted">
                  {selectedArticle.sourceName} · {selectedArticle.publishedAt} ·{' '}
                  {selectedArticle.readTime}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/news')}
                aria-label="Close brief reader"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-zinc-950">
                <SafeThumbnail
                  src={selectedArticle.coverImage}
                  alt={selectedArticle.title}
                  categoryHint={selectedArticle.category}
                  className="h-full w-full object-cover"
                />
              </div>

              <h2 className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                {selectedArticle.title}
              </h2>

              <div className="space-y-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  The Brief
                </p>
                <p className="max-w-2xl text-sm leading-relaxed text-foreground-secondary sm:text-base">
                  {selectedArticle.brief}
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl border border-border bg-surface-subtle/50 p-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Key Takeaways
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground-secondary">
                  {selectedArticle.keyTakeaways.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {selectedArticle.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/explore?tech=${encodeURIComponent(tag)}`}
                      className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-medium text-foreground-secondary transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(selectedArticle.slug)}
                    leftIcon={
                      copiedSlug === selectedArticle.slug ? (
                        <Check className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {copiedSlug === selectedArticle.slug ? 'Copied' : 'Copy Link'}
                  </Button>
                  <Button type="button" size="sm" onClick={() => navigate('/news')}>
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
