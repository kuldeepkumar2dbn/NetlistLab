import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Button, Card, EmptyState, Input, Select } from '../components/ui';
import {
  getCategories,
  getProjectTypes,
  getPublishedProjects,
  getTechnologies,
} from '../features/projects/projectService';
import { DifficultyLevel } from '../lib/types';

export function ExploreProjectsPage() {
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [projectTypeSlug, setProjectTypeSlug] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>('');
  const [technology, setTechnology] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular' | 'rating'>('newest');
  const [page, setPage] = useState(1);

  const categories = getCategories();
  const projectTypes = getProjectTypes();
  const technologies = getTechnologies();

  const result = useMemo(
    () =>
      getPublishedProjects({
        query,
        categorySlug,
        projectTypeSlug,
        difficulty,
        technology,
        sort,
        page,
        pageSize: 6,
      }),
    [query, categorySlug, projectTypeSlug, difficulty, technology, sort, page],
  );

  const hasActiveFilters = Boolean(
    query || categorySlug || projectTypeSlug || difficulty || technology,
  );

  function resetFilters() {
    setQuery('');
    setCategorySlug('');
    setProjectTypeSlug('');
    setDifficulty('');
    setTechnology('');
    setSort('newest');
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Explore Projects</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search and filter published builds across hardware, software, web apps, robotics, and AI.
          </p>
        </div>
        <div className="text-sm text-slate-500">
          Showing <span className="font-semibold text-slate-900">{result.items.length}</span> of{' '}
          <span className="font-semibold text-slate-900">{result.total}</span> projects
        </div>
      </div>

      {/* Filter Bar */}
      <Card padding="md" className="mt-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <SlidersHorizontal className="h-4 w-4 text-blue-600" aria-hidden="true" />
          <span>Search & Filters</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <Input
                aria-label="Search projects"
                placeholder="Search title, summary, or stack..."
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
            aria-label="Filter by project type"
            value={projectTypeSlug}
            onChange={(e) => {
              setProjectTypeSlug(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Project Types' },
              ...projectTypes.map((t) => ({ value: t.slug, label: t.name })),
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
            aria-label="Filter by technology"
            value={technology}
            onChange={(e) => {
              setTechnology(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Technologies' },
              ...technologies.map((tech) => ({ value: tech, label: tech })),
            ]}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Sort by:</span>
            <Select
              aria-label="Sort projects"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'popular' | 'rating')}
              options={[
                { value: 'newest', label: 'Newest' },
                { value: 'popular', label: 'Most Popular' },
                { value: 'rating', label: 'Highest Rated' },
              ]}
              className="w-40"
            />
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
          <span className="text-sm text-slate-600">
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
