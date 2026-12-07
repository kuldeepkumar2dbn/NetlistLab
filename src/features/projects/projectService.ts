import {
  SAMPLE_CATEGORIES,
  SAMPLE_PROJECTS,
  SAMPLE_PROJECT_TYPES,
  SAMPLE_TECHNOLOGIES,
} from '../../data/sampleCatalog';
import { Category, DifficultyLevel, ProjectType, PublicProject } from '../../lib/types';

export interface ProjectFilterParams {
  query?: string;
  categorySlug?: string;
  projectTypeSlug?: string;
  difficulty?: DifficultyLevel | '';
  technology?: string;
  sort?: 'newest' | 'popular' | 'rating';
  page?: number;
  pageSize?: number;
}

export interface PaginatedProjects {
  items: PublicProject[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function getPublishedProjects(params: ProjectFilterParams = {}): PaginatedProjects {
  const {
    query = '',
    categorySlug = '',
    projectTypeSlug = '',
    difficulty = '',
    technology = '',
    sort = 'newest',
    page = 1,
    pageSize = 6,
  } = params;

  const q = query.trim().toLowerCase();

  const filtered = SAMPLE_PROJECTS.filter((project) => {
    if (project.status !== 'published') return false;
    if (categorySlug && project.category.slug !== categorySlug) return false;
    if (projectTypeSlug && project.project_type.slug !== projectTypeSlug) return false;
    if (difficulty && project.difficulty !== difficulty) return false;
    if (technology && !project.technologies.includes(technology)) return false;
    if (q) {
      const haystack = `${project.title} ${project.summary} ${project.description} ${project.technologies.join(' ')}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'popular') return b.view_count - a.view_count;
    if (sort === 'rating') return b.rating_avg - a.rating_avg;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export function getProjectBySlug(slug: string): PublicProject | undefined {
  return SAMPLE_PROJECTS.find((p) => p.slug === slug && p.status === 'published');
}

export function getRelatedProjects(project: PublicProject, limit = 3): PublicProject[] {
  return SAMPLE_PROJECTS.filter((p) => p.status === 'published' && p.id !== project.id)
    .map((candidate) => {
      const sameCategory = candidate.category.id === project.category.id ? 2 : 0;
      const sharedTechs = candidate.technologies.filter((t) =>
        project.technologies.includes(t),
      ).length;
      return { candidate, score: sameCategory + sharedTechs };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export function getCategories(): Category[] {
  return SAMPLE_CATEGORIES;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return SAMPLE_CATEGORIES.find((c) => c.slug === slug);
}

export function getProjectTypes(): ProjectType[] {
  return SAMPLE_PROJECT_TYPES;
}

export function getTechnologies(): string[] {
  return SAMPLE_TECHNOLOGIES;
}
