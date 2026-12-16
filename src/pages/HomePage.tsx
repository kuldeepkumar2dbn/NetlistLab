import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Layers, Megaphone, Plus, Trophy } from 'lucide-react';
import { HeroShowcaseBanner } from '../components/home/HeroShowcaseBanner';
import { CategoryIcon } from '../components/project/CategoryIcon';
import { ProjectCard } from '../components/project/ProjectCard';
import { Badge, Button, Card } from '../components/ui';
import { ACTIVE_BUILD_CHALLENGES, CURATED_COLLECTIONS } from '../config/discovery';
import { getCategories, getPublishedProjects } from '../features/projects/projectService';
import { fetchSiteBanners, type SiteBannerItem } from '../lib/admin-service';

export function HomePage() {
  const categories = getCategories();
  const { items: trendingProjects } = getPublishedProjects({ sort: 'trending', pageSize: 6 });
  const activeChallenges = ACTIVE_BUILD_CHALLENGES.filter((c) => c.isActive);
  const [noticeBanner, setNoticeBanner] = useState<SiteBannerItem | null>(null);

  useEffect(() => {
    fetchSiteBanners()
      .then((banners) => {
        const notice = banners.find((b) => b.slot === 'notice_bar' && b.isActive);
        setNoticeBanner(notice ?? null);
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      {noticeBanner && (
        <div className="border-b border-primary/25 bg-primary/10 px-4 py-2 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{noticeBanner.message}</span>
            </div>
            {noticeBanner.ctaLabel && noticeBanner.ctaUrl && (
              noticeBanner.ctaUrl.startsWith('/') ? (
                <Link
                  to={noticeBanner.ctaUrl}
                  className="shrink-0 font-semibold text-primary hover:underline"
                >
                  {noticeBanner.ctaLabel} →
                </Link>
              ) : (
                <a
                  href={noticeBanner.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-semibold text-primary hover:underline"
                >
                  {noticeBanner.ctaLabel} →
                </a>
              )
            )}
          </div>
        </div>
      )}
      {/* Compact Top Intro Strip + Split Showcase Banner Carousel with Ambient Hero Glow */}
      <section className="relative overflow-hidden">
        {/* Ambient corner glows (homepage hero only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#0069FD] opacity-[0.12] blur-3xl dark:opacity-[0.22]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#DC2626] opacity-[0.12] blur-3xl dark:bg-[#E11D48] dark:opacity-[0.22]"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="primary">NetlistLab</Badge>
              <p className="text-sm font-medium text-foreground">
                Where Hardware, Software &amp; AI Builders Showcase Real Work
              </p>
            </div>
            <div className="flex flex-shrink-0 items-center gap-3">
              <Link to="/submit">
                <Button variant="outline" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Submit Build
                </Button>
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#0069FD] hover:underline"
              >
                <span>Explore All</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <HeroShowcaseBanner />
        </div>
      </section>

      {/* Categories Highlight */}
      <section className="border-t border-border/80">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                Browse by <span className="text-[#DC2626] dark:text-[#F43F5E]">Discipline</span>
              </h2>
            </div>
            <p className="mt-1 text-sm text-foreground-secondary">
              One universal platform tailored to the documentation each engineering domain needs.
            </p>
          </div>
          <Link
            to="/categories"
            className="hidden text-sm font-semibold text-[#0069FD] hover:underline sm:inline-flex sm:items-center sm:gap-1"
          >
            All categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat, idx) => {
            const isCrimson = idx % 2 === 1;
            return (
              <Link key={cat.id} to={`/categories/${cat.slug}`} className="group block">
                <Card
                  hoverable
                  padding="sm"
                  className={`relative flex h-full flex-col justify-between overflow-hidden transition-all ${
                    isCrimson
                      ? 'hover:border-[#DC2626]/40 hover:shadow-[0_0_24px_rgba(220,38,38,0.10)] dark:hover:border-[#F43F5E]/40 dark:hover:shadow-[0_0_24px_rgba(244,63,94,0.16)]'
                      : 'hover:border-[#0069FD]/40 hover:shadow-[0_0_24px_rgba(0,105,253,0.10)] dark:hover:shadow-[0_0_24px_rgba(0,105,253,0.18)]'
                  }`}
                >
                  <div>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                        isCrimson
                          ? 'bg-[#DC2626]/10 text-[#DC2626] group-hover:bg-[#DC2626] group-hover:text-white dark:bg-[#F43F5E]/15 dark:text-[#F43F5E] dark:group-hover:bg-[#E11D48] dark:group-hover:text-white'
                          : 'bg-[#0069FD]/10 text-[#0069FD] group-hover:bg-[#0069FD] group-hover:text-white'
                      }`}
                    >
                      <CategoryIcon iconName={cat.icon_name} className="h-5 w-5" />
                    </div>
                    <h3
                      className={`mt-3 text-base font-semibold text-foreground transition-colors ${
                        isCrimson
                          ? 'group-hover:text-[#DC2626] dark:group-hover:text-[#F43F5E]'
                          : 'group-hover:text-[#0069FD]'
                      }`}
                    >
                      {cat.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {cat.description}
                    </p>
                  </div>
                  <div
                    className={`mt-3 h-0.5 w-8 rounded-full transition-all duration-300 group-hover:w-full ${
                      isCrimson ? 'bg-[#DC2626]/60 dark:bg-[#F43F5E]/70' : 'bg-[#0069FD]/60'
                    }`}
                  />
                </Card>
              </Link>
            );
          })}
        </div>
        </div>
      </section>

      {/* Active Build Challenges Banner */}
      {activeChallenges.length > 0 && (
        <section className="border-t border-border/80">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {activeChallenges.map((challenge) => (
            <div
              key={challenge.id}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
            >
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="h-3 w-3" aria-hidden="true" />
                        {challenge.deadlineLabel}
                      </span>
                    </Badge>
                    <Badge variant="neutral">{challenge.budgetLabel}</Badge>
                    <Badge variant="success">{challenge.rewardLabel}</Badge>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {challenge.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-foreground-secondary">
                    {challenge.subtitle}
                  </p>
                </div>
                <div className="flex flex-shrink-0 flex-wrap items-center gap-3">
                  <Link to={challenge.exploreQuery}>
                    <Button variant="outline" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View Entries
                    </Button>
                  </Link>
                  <Link to="/submit-project">
                    <Button size="md" leftIcon={<Plus className="h-4 w-4" />}>
                      Submit Entry
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
          </div>
        </section>
      )}

      {/* Featured & Trending Builds */}
      <section className="border-t border-border/80">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Featured & Trending</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Featured & Trending Builds
            </h2>
            <p className="mt-1 text-sm text-foreground-secondary">
              Top AI-assisted web apps, Arduino & ESP32 hardware nodes, and open-source engineering builds.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Explore all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {trendingProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
        </div>
      </section>

      {/* Curated Collections Strip */}
      <section className="border-t border-border/80">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Curated Collections</span>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              Curated Build Collections
            </h2>
          </div>
          <Link to="/explore" className="text-sm font-medium text-primary hover:underline">
            Browse filters
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CURATED_COLLECTIONS.map((collection) => (
            <Link key={collection.id} to={collection.exploreQuery} className="group block">
              <Card
                padding="md"
                className="flex h-full flex-col justify-between transition-all hover:border-primary/40 hover:shadow-md dark:hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">{collection.tag}</Badge>
                    <span className="text-[11px] font-medium text-muted">
                      {collection.projectCountLabel}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {collection.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-foreground-secondary">
                    {collection.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-primary">
                  <span>Open collection</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
        </div>
      </section>

      {/* Audience Strip */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card padding="md">
              <h3 className="text-base font-semibold text-foreground">For Students & Learners</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
                Document your practical builds step-by-step with schematics, code, and learning outcomes.
              </p>
            </Card>
            <Card padding="md">
              <h3 className="text-base font-semibold text-foreground">For Developers & Engineers</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
                Showcase live apps, AI tools, and hardware prototypes on a clean, credible public profile.
              </p>
            </Card>
            <Card padding="md">
              <h3 className="text-base font-semibold text-foreground">For Recruiters & Teams</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
                Filter real engineering work by stack, difficulty, and domain to discover proven builders.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
