import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import { Badge, Card } from '../components/ui';
import { SAMPLE_ROADMAPS } from '../data/learningData';

export function RoadmapsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <Badge variant="primary">Structured Learning</Badge>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Engineering & Tech Learning Roadmaps
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-foreground-secondary">
          Follow step-by-step beginner, intermediate, and advanced stages with practical assignments
          and real reference builds.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SAMPLE_ROADMAPS.map((rm) => (
          <Link key={rm.id} to={`/roadmaps/${rm.slug}`} className="group block">
            <Card hoverable padding="md" className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <Badge variant="neutral">
                    <Layers className="mr-1 h-3 w-3" />
                    {rm.stages.length} stages
                  </Badge>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-foreground group-hover:text-primary">
                  {rm.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
                  {rm.description}
                </p>
              </div>

              <div className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">
                View Roadmap <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
