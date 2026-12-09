import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CategoryIcon } from '../components/project/CategoryIcon';
import { Badge, Card } from '../components/ui';
import { getCategories, getPublishedProjects } from '../features/projects/projectService';

export function CategoriesPage() {
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col justify-between gap-2 border-b border-border pb-3 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground md:text-2xl">
              Categories
            </h1>
            <Badge variant="neutral" className="font-mono text-[10px]">
              {categories.length} Disciplines
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Explore engineering and software builds organized by discipline.
          </p>
        </div>
        <Link
          to="/explore"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground-secondary transition-colors hover:border-primary/40 hover:text-foreground dark:border-zinc-800 dark:bg-zinc-950"
        >
          <span>Explore All</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const { total } = getPublishedProjects({ categorySlug: cat.slug });
          return (
            <Link key={cat.id} to={`/categories/${cat.slug}`} className="group block">
              <Card hoverable padding="md" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-colors group-hover:bg-btn-primary group-hover:text-white dark:bg-blue-950/60 dark:text-blue-300">
                      <CategoryIcon iconName={cat.icon_name} className="h-6 w-6" />
                    </div>
                    <Badge variant="neutral">
                      {total} {total === 1 ? 'project' : 'projects'}
                    </Badge>
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-foreground group-hover:text-primary">
                    {cat.name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground-secondary">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Browse {cat.name} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
