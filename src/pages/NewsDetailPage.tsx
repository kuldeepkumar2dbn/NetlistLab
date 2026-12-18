import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Newspaper,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { SafeThumbnail } from '../components/ui/SafeThumbnail';
import {
  NEWS_ARTICLES,
  NEWS_CATEGORIES,
  type NewsArticle,
  type NewsCategory,
} from '../config/news-data';
import { fetchPublishedNews } from '../lib/community-admin-service';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isValidHttpUrl } from '../lib/validation';

const CATEGORY_BADGE_VARIANT: Record<string, 'primary' | 'danger' | 'neutral'> = {
  'Hardware & Chips': 'danger',
  'AI & Hardware': 'primary',
  'AI & Models': 'primary',
  'Robotics & IoT': 'danger',
  'Web & DevTools': 'primary',
};

function mapNewsRowToArticle(row: {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
  sourceName: string;
  sourceUrl?: string;
}): NewsArticle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: (NEWS_CATEGORIES.includes(row.category as NewsCategory)
      ? row.category
      : 'Hardware & Chips') as NewsCategory,
    summary: row.summary,
    brief: row.content || row.summary,
    keyTakeaways: row.content
      ? row.content
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
    coverImage: row.imageUrl || '/images/news-placeholder.jpg',
    publishedAt: row.createdAt,
    readTime: '3 min read',
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    tags: [row.category],
  };
}

export function NewsDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [liveArticles, setLiveArticles] = useState<NewsArticle[]>([]);
  const [relatedDbArticles, setRelatedDbArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchPublishedNews()
      .then((rows) => {
        const mapped = rows
          .filter((r) => !NEWS_ARTICLES.some((a) => a.slug === r.slug))
          .map(mapNewsRowToArticle);
        setLiveArticles(mapped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const allArticles = useMemo(() => [...liveArticles, ...NEWS_ARTICLES], [liveArticles]);

  const article = useMemo(
    () => allArticles.find((a) => a.slug === slug) ?? null,
    [allArticles, slug],
  );

  // Fetch up to 6 same-category articles from public.news excluding current article
  useEffect(() => {
    if (!article) {
      setRelatedDbArticles([]);
      return;
    }

    let active = true;
    if (isSupabaseConfigured && supabase) {
      supabase
        .from('news')
        .select('id, title, slug, summary, content, category, source_name, source_url, image_url, created_at')
        .eq('is_published', true)
        .eq('category', article.category)
        .neq('id', article.id)
        .order('created_at', { ascending: false })
        .limit(6)
        .then(({ data }) => {
          if (!active || !data) return;
          const mapped = data.map((row) =>
            mapNewsRowToArticle({
              id: String(row.id),
              slug: String(row.slug),
              title: String(row.title),
              category: String(row.category ?? article.category),
              summary: String(row.summary ?? ''),
              content: String(row.content ?? ''),
              imageUrl: row.image_url ? String(row.image_url) : undefined,
              createdAt: String(row.created_at),
              sourceName: String(row.source_name ?? 'NetlistLab'),
              sourceUrl: row.source_url ? String(row.source_url) : undefined,
            }),
          );
          setRelatedDbArticles(mapped);
        });
    }

    return () => {
      active = false;
    };
  }, [article]);

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const seen = new Set<string>([article.slug, article.id]);
    const combined: NewsArticle[] = [];

    for (const item of [...relatedDbArticles, ...allArticles]) {
      if (item.category !== article.category) continue;
      if (seen.has(item.slug) || seen.has(item.id)) continue;
      seen.add(item.slug);
      seen.add(item.id);
      combined.push(item);
      if (combined.length >= 6) break;
    }
    return combined;
  }, [article, relatedDbArticles, allArticles]);

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  if (loading && !article) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-6 w-32" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="aspect-video w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          icon={<Newspaper className="h-6 w-6" />}
          title="News article not found"
          description="This brief may have been removed or the URL may be incorrect."
          action={
            <Link to="/news">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to News
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const safeSourceUrl =
    article.sourceUrl && isValidHttpUrl(article.sourceUrl) ? article.sourceUrl : null;
  const formattedDate = article.publishedAt.includes('T')
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : article.publishedAt;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/news"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to News</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left / Main Article Column */}
        <article className="space-y-6 lg:col-span-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={CATEGORY_BADGE_VARIANT[article.category] ?? 'primary'}>
                {article.category}
              </Badge>
              <span className="font-mono text-xs text-muted">{formattedDate}</span>
              <span className="text-muted" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {article.readTime}
              </span>
              {article.sourceName && (
                <>
                  <span className="text-muted" aria-hidden="true">·</span>
                  <Badge variant="neutral" className="font-mono text-[11px]">
                    Source: {article.sourceName}
                  </Badge>
                </>
              )}
            </div>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
              {article.title}
            </h1>

            {article.summary && (
              <p className="text-base leading-relaxed text-foreground-secondary sm:text-lg">
                {article.summary}
              </p>
            )}
          </div>

          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-border bg-zinc-950 shadow-sm">
            <SafeThumbnail
              src={article.coverImage}
              alt={article.title}
              categoryHint={article.category}
              className="h-full w-full object-cover"
            />
          </div>

          <Card padding="lg" className="space-y-6">
            <div className="max-w-3xl space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0069FD] dark:text-[#60A5FA]">
                Full Brief
              </p>
              <div className="whitespace-pre-line text-base leading-relaxed text-foreground-secondary">
                {article.brief}
              </div>
            </div>

            {article.keyTakeaways.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-[#0069FD]/25 bg-[#0069FD]/5 p-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Key Takeaways
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground-secondary">
                  {article.keyTakeaways.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
              <div className="flex flex-wrap gap-1.5">
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/explore?tech=${encodeURIComponent(tag)}`}
                    className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 font-mono text-xs font-medium text-foreground-secondary transition-colors hover:border-[#0069FD]/40 hover:text-[#0069FD] dark:hover:text-[#60A5FA]"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  leftIcon={
                    copied ? (
                      <Check className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {copied ? 'Link Copied' : 'Copy Link'}
                </Button>

                {safeSourceUrl && (
                  <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer">
                    <Button
                      variant="danger"
                      size="sm"
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      Read Original Source
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </Card>
        </article>

        {/* Right Sidebar: Related News */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <span className="h-5 w-1 rounded-full bg-[#DC2626] dark:bg-[#F43F5E]" aria-hidden="true" />
              <h2 className="text-sm font-bold tracking-tight text-foreground">
                More in {article.category}
              </h2>
            </div>

            {relatedArticles.length === 0 ? (
              <div className="space-y-3 py-4 text-center">
                <p className="text-xs text-muted">
                  No other articles in {article.category} yet.
                </p>
                <Link to="/news" className="inline-block">
                  <Button variant="outline" size="sm">
                    Browse All News
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {relatedArticles.map((rel) => {
                  const relDate = rel.publishedAt.includes('T')
                    ? new Date(rel.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })
                    : rel.publishedAt;

                  return (
                    <Link
                      key={rel.id}
                      to={`/news/${rel.slug}`}
                      className="group flex items-start gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-[#0069FD]/35 hover:bg-surface-subtle/60"
                    >
                      <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-zinc-950">
                        <SafeThumbnail
                          src={rel.coverImage}
                          alt={rel.title}
                          categoryHint={rel.category}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-foreground transition-colors group-hover:text-[#0069FD] dark:group-hover:text-[#60A5FA]">
                          {rel.title}
                        </h3>
                        <p className="font-mono text-[11px] text-muted">{relDate}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
