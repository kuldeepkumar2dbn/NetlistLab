import { Link } from 'react-router-dom';
import { Eye, Film, Star, User, Users } from 'lucide-react';
import { DifficultyLevel, PublicProject } from '../../lib/types';
import { Badge, BadgeVariant, Card } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';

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
    <Card hoverable padding="none" className="flex flex-col overflow-hidden transition-colors hover:border-[#0069FD]/45">
      <Link
        to={`/projects/${project.slug}`}
        className="group block aspect-video w-full overflow-hidden border-b border-border bg-surface-subtle"
      >
        <SafeThumbnail
          src={project.thumbnail_url}
          alt={project.title}
          categoryHint={project.category.slug}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{project.category.name}</Badge>
          <Badge variant={difficultyVariant[project.difficulty]} className="capitalize">
            {project.difficulty}
          </Badge>
          {project.universal_metadata?.estimatedBudget && (
            <Badge variant="neutral">{project.universal_metadata.estimatedBudget}</Badge>
          )}
          {project.isCurated && (
            <Badge variant="primary" className="font-mono text-[10px]">
              Curated Open Source
            </Badge>
          )}
          {project.universal_metadata?.videoUrl && (
            <Badge variant="neutral" className="gap-1 font-mono text-[10px]">
              <Film className="h-3 w-3 text-primary" aria-hidden="true" />
              Video Demo
            </Badge>
          )}
        </div>

        {project.universal_metadata?.lookingForCollaborators && (
          <div className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#0069FD]/30 bg-[#0069FD]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#0069FD] dark:text-[#60A5FA]">
            <Users className="h-3 w-3" aria-hidden="true" />
            <span>Looking for Collaborators</span>
          </div>
        )}

        <Link to={`/projects/${project.slug}`} className="mt-3 block group">
          <h3 className="line-clamp-2 text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
            {project.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-foreground-secondary">
          {project.summary}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {visibleTechs.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs font-medium text-foreground-secondary"
            >
              {tech}
            </span>
          ))}
          {extraTechCount > 0 && (
            <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs font-medium text-muted">
              +{extraTechCount}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
          <Link
            to={`/profile/${project.author.username}`}
            className="flex items-center gap-1.5 font-medium text-foreground-secondary hover:text-primary"
          >
            <User className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            <span>{project.author.display_name}</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" title="Average rating">
              <Star className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
              {project.rating_avg.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1" title="Views">
              <Eye className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              {project.view_count}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
