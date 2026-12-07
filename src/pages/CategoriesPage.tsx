import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Cpu, Globe, Sparkles, Terminal } from 'lucide-react';
import { Badge, Card } from '../components/ui';
import { getCategories, getPublishedProjects } from '../features/projects/projectService';

const categoryIcons: Record<string, React.ReactNode> = {
  Cpu: <Cpu className="h-6 w-6" aria-hidden="true" />,
  Globe: <Globe className="h-6 w-6" aria-hidden="true" />,
  Sparkles: <Sparkles className="h-6 w-6" aria-hidden="true" />,
  Bot: <Bot className="h-6 w-6" aria-hidden="true" />,
  Terminal: <Terminal className="h-6 w-6" aria-hidden="true" />,
};

export function CategoriesPage() {
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Categories</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Explore engineering and software builds organized by discipline.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const { total } = getPublishedProjects({ categorySlug: cat.slug });
          return (
            <Link key={cat.id} to={`/categories/${cat.slug}`} className="group block">
              <Card hoverable padding="md" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      {categoryIcons[cat.icon_name ?? 'Cpu'] ?? <Cpu className="h-6 w-6" />}
                    </div>
                    <Badge variant="neutral">
                      {total} {total === 1 ? 'project' : 'projects'}
                    </Badge>
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-blue-600">
                    {cat.name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-blue-600">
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
