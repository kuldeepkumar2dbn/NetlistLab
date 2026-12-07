import { Link } from 'react-router-dom';
import { Eye, Star, User } from 'lucide-react';
import { DifficultyLevel, PublicProject } from '../../lib/types';
import { Badge, BadgeVariant, Card } from '../ui';

interface ProjectCardProps {
  project: PublicProject;
}

const difficultyVariant: Record<DifficultyLevel, BadgeVariant> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'primary',
};

export function ProjectCard({ project }: ProjectCardProps) {
  const visibleTechs = project.technologies.slice(0, 3);
  const extraTechCount = Math.max(0, project.technologies.length - 3);

  return (
    <Card hoverable padding="none" className="flex flex-col overflow-hidden">
      <Link
        to={`/projects/${project.slug}`}
        className="group block aspect-video w-full overflow-hidden border-b border-slate-200 bg-slate-100"
      >
        {project.thumbnail_url ? (
          <img
            src={project.thumbnail_url}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 px-4 text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {project.project_type.name}
            </span>
            <span className="mt-1 line-clamp-1 text-sm font-medium text-slate-700">
              {project.category.name}
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{project.category.name}</Badge>
          <Badge variant={difficultyVariant[project.difficulty]} className="capitalize">
            {project.difficulty}
          </Badge>
        </div>

        <Link to={`/projects/${project.slug}`} className="mt-3 block group">
          <h3 className="line-clamp-2 text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
            {project.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {project.summary}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {visibleTechs.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
            >
              {tech}
            </span>
          ))}
          {extraTechCount > 0 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
              +{extraTechCount}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <Link
            to={`/profile/${project.author.username}`}
            className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600"
          >
            <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>{project.author.display_name}</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" title="Average rating">
              <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              {project.rating_avg.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1" title="Views">
              <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {project.view_count}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
