import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Button, EmptyState } from '../components/ui';
import { getCategoryBySlug, getPublishedProjects } from '../features/projects/projectService';

export function CategoryDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const category = getCategoryBySlug(slug);

  if (!category) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Category not found"
          description="The category you requested does not exist or is no longer active."
          action={
            <Link to="/categories">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                All Categories
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { items } = getPublishedProjects({ categorySlug: category.slug, pageSize: 12 });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All Categories
      </Link>

      <div className="mt-4 border-b border-border pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">{category.name}</h1>
        {category.description && (
          <p className="mt-2 max-w-3xl text-base text-foreground-secondary">{category.description}</p>
        )}
      </div>

      <div className="mt-8">
        {items.length === 0 ? (
          <EmptyState
            title="No published projects in this category yet"
            description="Be the first builder to submit a project in this category."
            action={
              <Link to="/submit-project">
                <Button>Submit a Project</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
