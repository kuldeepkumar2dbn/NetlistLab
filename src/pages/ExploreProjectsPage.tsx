import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react';
import { ExploreBannerCarousel } from '../components/project/ExploreBannerCarousel';
import { ProjectCard } from '../components/project/ProjectCard';
import { Button, Card, EmptyState, Input, Select } from '../components/ui';
import { BUDGET_OPTIONS } from '../config/project-engine';
import {
  getCategories,
  getPublishedProjects,
  getTechnologies,
  ProjectSortOption,
} from '../features/projects/projectService';
import { DifficultyLevel } from '../lib/types';

export function ExploreProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [categorySlug, setCategorySlug] = useState(() => searchParams.get('category') ?? '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>(
    () => (searchParams.get('difficulty') as DifficultyLevel | '') ?? '',
  );
  const [technology, setTechnology] = useState(() => searchParams.get('tech') ?? '');
  const [institute, setInstitute] = useState(() => searchParams.get('institute') ?? '');
  const [budget, setBudget] = useState(() => searchParams.get('budget') ?? '');
  const [hasLiveDemo, setHasLiveDemo] = useState(() => searchParams.get('demo') === '1');
  const [isOpenSource, setIsOpenSource] = useState(() => searchParams.get('openSource') === '1');
  const [lookingForCollaborators, setLookingForCollaborators] = useState(
    () => searchParams.get('collaborators') === '1',
  );
  const [sort, setSort] = useState<ProjectSortOption>(
    () => (searchParams.get('sort') as ProjectSortOption) || 'trending',
  );
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
    setCategorySlug(searchParams.get('category') ?? '');
    setDifficulty((searchParams.get('difficulty') as DifficultyLevel | '') ?? '');
    setTechnology(searchParams.get('tech') ?? '');
    setInstitute(searchParams.get('institute') ?? '');
    setBudget(searchParams.get('budget') ?? '');
    setHasLiveDemo(searchParams.get('demo') === '1');
    setIsOpenSource(searchParams.get('openSource') === '1');
    setLookingForCollaborators(searchParams.get('collaborators') === '1');
    setSort((searchParams.get('sort') as ProjectSortOption) || 'trending');
    setPage(1);
  }, [searchParams]);

  const categories = getCategories();
  const technologies = getTechnologies();

  const result = useMemo(
    () =>
      getPublishedProjects({
        query,
        categorySlug,
        difficulty,
        technology,
        institute,
        budget,
        hasLiveDemo,
        isOpenSource,
        lookingForCollaborators,
        sort,
        page,
        pageSize: 6,
      }),
    [
      query,
      categorySlug,
      difficulty,
      technology,
      institute,
      budget,
      hasLiveDemo,
      isOpenSource,
      lookingForCollaborators,
      sort,
      page,
    ],
  );

  const hasActiveFilters = Boolean(
    query ||
      categorySlug ||
      difficulty ||
      technology ||
      institute ||
      budget ||
      hasLiveDemo ||
      isOpenSource ||
      lookingForCollaborators,
  );

  function resetFilters() {
    setQuery('');
    setCategorySlug('');
    setDifficulty('');
    setTechnology('');
    setInstitute('');
    setBudget('');
    setHasLiveDemo(false);
    setIsOpenSource(false);
    setLookingForCollaborators(false);
    setSort('trending');
    setPage(1);
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col justify-between gap-2 border-b border-border pb-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground md:text-2xl">
              Explore <span className="text-[#DC2626] dark:text-[#F43F5E]">NetlistLab</span>
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Search and filter published builds across hardware, software, web apps, robotics, and AI.
          </p>
        </div>
        <div className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 font-mono text-xs text-muted">
          Showing <span className="mx-1 font-semibold text-foreground">{result.items.length}</span> of{' '}
          <span className="ml-1 font-semibold text-foreground">{result.total}</span>
        </div>
      </div>

      <ExploreBannerCarousel />

      {/* Collapsible Sticky Multi-Facet Filter Bar */}
      <Card
        padding="md"
        className="mt-3 bg-card/95 backdrop-blur-md lg:sticky lg:top-20 lg:z-30"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFiltersExpanded((prev) => !prev)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary"
            aria-expanded={filtersExpanded}
          >
            <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Search & Multi-Facet Filters</span>
            {filtersExpanded ? (
              <ChevronUp className="h-4 w-4 text-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted">Sort by:</span>
            <Select
              aria-label="Sort projects"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as ProjectSortOption);
                setPage(1);
              }}
              options={[
                { value: 'trending', label: 'Trending' },
                { value: 'newest', label: 'Newest' },
                { value: 'most_replicated', label: 'Most Replicated' },
              ]}
              className="w-44"
            />
          </div>
        </div>

        {filtersExpanded && (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label="Search projects"
                    placeholder="Search title, stack, or creator..."
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9"
                  />
                </div>
              </div>

              <Select
                aria-label="Filter by category"
                value={categorySlug}
                onChange={(e) => {
                  setCategorySlug(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Categories' },
                  ...categories.map((c) => ({ value: c.slug, label: c.name })),
                ]}
              />

              <Select
                aria-label="Filter by difficulty"
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value as DifficultyLevel | '');
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Difficulties' },
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                ]}
              />

              <Select
                aria-label="Filter by budget"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Budgets' },
                  ...BUDGET_OPTIONS.map((b) => ({ value: b, label: b })),
                ]}
              />

              <Select
                aria-label="Filter by technology"
                value={technology}
                onChange={(e) => {
                  setTechnology(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Stacks / Boards' },
                  ...technologies.map((tech) => ({ value: tech, label: tech })),
                ]}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHasLiveDemo((prev) => !prev);
                    setPage(1);
                  }}
                  aria-pressed={hasLiveDemo}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    hasLiveDemo
                      ? 'border-[#0069FD] bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]'
                      : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Has Live Demo / Simulator
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpenSource((prev) => !prev);
                    setPage(1);
                  }}
                  aria-pressed={isOpenSource}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isOpenSource
                      ? 'border-[#0069FD] bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]'
                      : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Open Source
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLookingForCollaborators((prev) => !prev);
                    setPage(1);
                  }}
                  aria-pressed={lookingForCollaborators}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    lookingForCollaborators
                      ? 'border-[#DC2626]/40 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F43F5E]/40 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]'
                      : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Looking for Collaborators
                </button>
              </div>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  leftIcon={<X className="h-4 w-4" />}
                >
                  Clear filters
                </Button>
              )}
            </div>
          </>
        )}
      </Card>

      {/* Results Grid */}
      <div className="mt-8">
        {result.items.length === 0 ? (
          <EmptyState
            title="No matching projects found"
            description="Try adjusting your search query or clearing one of the active filters."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Reset all filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {result.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={result.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-foreground-secondary">
            Page {result.page} of {result.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={result.page >= result.totalPages}
            onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
