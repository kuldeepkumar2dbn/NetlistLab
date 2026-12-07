import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Cpu, Globe, Plus, Sparkles, Terminal } from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Badge, Button, Card } from '../components/ui';
import { getCategories, getPublishedProjects } from '../features/projects/projectService';

const categoryIcons: Record<string, React.ReactNode> = {
  Cpu: <Cpu className="h-5 w-5" aria-hidden="true" />,
  Globe: <Globe className="h-5 w-5" aria-hidden="true" />,
  Sparkles: <Sparkles className="h-5 w-5" aria-hidden="true" />,
  Bot: <Bot className="h-5 w-5" aria-hidden="true" />,
  Terminal: <Terminal className="h-5 w-5" aria-hidden="true" />,
};

export function HomePage() {
  const categories = getCategories();
  const { items: latestProjects } = getPublishedProjects({ sort: 'newest', pageSize: 3 });

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="primary">Universal Project Engine</Badge>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Every Build Deserves a Showcase.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Publish, document, and discover real-world electronics, embedded systems, robotics,
              software, websites, and AI projects—built for students, engineers, and recruiters.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/projects">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore Projects
                </Button>
              </Link>
              <Link to="/submit-project">
                <Button variant="outline" size="lg" leftIcon={<Plus className="h-4 w-4" />}>
                  Submit Your Build
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Highlight */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Browse by Discipline
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              One universal platform tailored to the documentation each engineering domain needs.
            </p>
          </div>
          <Link
            to="/categories"
            className="hidden text-sm font-medium text-blue-600 hover:text-blue-700 sm:inline-flex sm:items-center sm:gap-1"
          >
            All categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link key={cat.id} to={`/categories/${cat.slug}`} className="group block">
              <Card hoverable padding="sm" className="h-full">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  {categoryIcons[cat.icon_name ?? 'Cpu'] ?? <Cpu className="h-5 w-5" />}
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900 group-hover:text-blue-600">
                  {cat.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {cat.description}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Projects */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Recent Builds
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Reference projects from the sample catalog (live database integration arrives in Phase 3).
            </p>
          </div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Explore all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {latestProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      {/* Audience Strip */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card padding="md">
              <h3 className="text-base font-semibold text-slate-900">For Students & Learners</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Document your practical builds step-by-step with schematics, code, and learning outcomes.
              </p>
            </Card>
            <Card padding="md">
              <h3 className="text-base font-semibold text-slate-900">For Developers & Engineers</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Showcase live apps, AI tools, and hardware prototypes on a clean, credible public profile.
              </p>
            </Card>
            <Card padding="md">
              <h3 className="text-base font-semibold text-slate-900">For Recruiters & Teams</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Filter real engineering work by stack, difficulty, and domain to discover proven builders.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
