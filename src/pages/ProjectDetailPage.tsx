import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  Eye,
  Flag,
  Star,
  User,
} from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { ProjectCommunitySection } from '../components/project/ProjectCommunitySection';
import { ProjectMediaGallery } from '../components/project/ProjectMediaGallery';
import { ReportModal } from '../components/project/ReportModal';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { getProjectBySlug, getRelatedProjects } from '../features/projects/projectService';
import { ProjectFieldSectionItem } from '../lib/types';
import { isValidHttpUrl } from '../lib/validation';

function renderFieldValue(item: ProjectFieldSectionItem) {
  if (item.field_type === 'boolean') {
    return (
      <Badge variant={item.value ? 'primary' : 'neutral'}>
        {item.value ? 'Yes' : 'No'}
      </Badge>
    );
  }

  if (item.field_type === 'list' && Array.isArray(item.value)) {
    return (
      <ul className="space-y-1.5 text-sm text-slate-700">
        {(item.value as string[]).map((entry, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <span>{entry}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (item.field_type === 'key_value_list' && Array.isArray(item.value)) {
    const rows = item.value as Array<{ key: string; value: string }>;
    return (
      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.map((row, idx) => (
              <tr key={idx}>
                <td className="px-4 py-2.5 font-medium text-slate-900">{row.key}</td>
                <td className="px-4 py-2.5 text-slate-600">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (item.field_key === 'input_output_examples' && typeof item.value === 'string') {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-line">
        {item.value}
      </div>
    );
  }

  return (
    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
      {String(item.value)}
    </p>
  );
}

export function ProjectDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [reportOpen, setReportOpen] = useState(false);
  const project = getProjectBySlug(slug);

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Project not found"
          description="This project may be unpublished, removed, or the URL may be incorrect."
          action={
            <Link to="/projects">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Explore Projects
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const related = getRelatedProjects(project, 3);
  const safeLiveUrl = project.live_url && isValidHttpUrl(project.live_url) ? project.live_url : null;
  const safeRepoUrl = project.repo_url && isValidHttpUrl(project.repo_url) ? project.repo_url : null;
  const liveDomain = safeLiveUrl ? new URL(safeLiveUrl).hostname : null;
  const galleryItems = project.thumbnail_url
    ? [{ label: 'Desktop Preview', url: project.thumbnail_url, viewport: 'desktop' as const }]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/projects" className="hover:text-slate-900">
          Explore Projects
        </Link>
        <span>/</span>
        <Link to={`/categories/${project.category.slug}`} className="hover:text-slate-900">
          {project.category.name}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-slate-900">{project.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          <Card padding="lg">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{project.project_type.name}</Badge>
              <Badge variant="neutral">{project.category.name}</Badge>
              <Badge variant="warning" className="capitalize">
                {project.difficulty}
              </Badge>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {project.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">{project.summary}</p>

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-sm text-slate-500">
              <Link
                to={`/profile/${project.author.username}`}
                className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-blue-600"
              >
                <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {project.author.display_name}
              </Link>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {new Date(project.published_at).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
                {project.rating_avg.toFixed(1)} ({project.rating_count})
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {project.view_count} views
              </span>
            </div>
          </Card>

          <Card padding="lg">
            <h2 className="text-xl font-semibold text-slate-900">Overview</h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-700">
              {project.description}
            </p>
          </Card>

          <ProjectMediaGallery items={galleryItems} />

          {/* Dynamic Project-Type Fields */}
          {project.type_fields.length > 0 && (
            <Card padding="lg" className="space-y-6">
              <h2 className="text-xl font-semibold text-slate-900">
                {project.project_type.name} Specifications
              </h2>
              {project.type_fields.map((field) => (
                <div key={field.field_key} className="space-y-2 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    {field.label}
                  </h3>
                  {renderFieldValue(field)}
                </div>
              ))}
            </Card>
          )}

          {/* Build Steps */}
          {project.steps.length > 0 && (
            <Card padding="lg">
              <h2 className="text-xl font-semibold text-slate-900">Implementation Steps</h2>
              <ol className="mt-4 space-y-4">
                {project.steps.map((step) => (
                  <li key={step.step_number} className="flex gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                      {step.step_number}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.content}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          <ProjectCommunitySection
            projectId={project.id}
            authorId={project.author.id}
            ratingAvg={project.rating_avg}
            ratingCount={project.rating_count}
          />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          {(safeLiveUrl || safeRepoUrl) && (
            <Card padding="md" className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Project Links
              </h2>
              {safeLiveUrl && (
                <div className="space-y-1.5">
                  <a
                    href={safeLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <Button
                      variant="primary"
                      className="w-full"
                      rightIcon={<ExternalLink className="h-4 w-4" />}
                    >
                      Open Live Website
                    </Button>
                  </a>
                  {liveDomain && (
                    <p className="text-center text-xs text-slate-500">
                      Destination: <span className="font-mono">{liveDomain}</span>
                    </p>
                  )}
                </div>
              )}
              {safeRepoUrl && (
                <a
                  href={safeRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button
                    variant="outline"
                    className="w-full"
                    leftIcon={<Code2 className="h-4 w-4" />}
                    rightIcon={<ExternalLink className="h-4 w-4" />}
                  >
                    View Source Repository
                  </Button>
                </a>
              )}
              <p className="text-xs text-slate-500">
                External links open in a new tab. Always verify third-party sites before entering credentials.
              </p>
            </Card>
          )}

          <Card padding="md">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Technologies Used
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {tech}
                </span>
              ))}
            </div>
          </Card>

          <Card padding="md">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Builder
            </h2>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">{project.author.display_name}</p>
                <p className="text-xs text-slate-500">@{project.author.username}</p>
              </div>
              <Link to={`/profile/${project.author.username}`}>
                <Button variant="outline" size="sm">
                  View Profile
                </Button>
              </Link>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Flag className="h-3.5 w-3.5" />}
              onClick={() => setReportOpen(true)}
            >
              Report project
            </Button>
          </div>
        </aside>
      </div>

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="project"
        targetId={project.id}
      />

      {/* Related Projects */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Related Projects
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
