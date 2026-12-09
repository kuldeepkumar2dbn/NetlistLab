import {
  SAMPLE_CATEGORIES,
  SAMPLE_PROJECTS,
  SAMPLE_PROJECT_TYPES,
  SAMPLE_TECHNOLOGIES,
} from '../../data/sampleCatalog';
import { Category, DifficultyLevel, ProjectType, PublicProject } from '../../lib/types';

export type ProjectSortOption =
  | 'trending'
  | 'newest'
  | 'most_replicated'
  | 'popular'
  | 'rating';

export interface ProjectFilterParams {
  query?: string;
  categorySlug?: string;
  projectTypeSlug?: string;
  difficulty?: DifficultyLevel | '';
  technology?: string;
  institute?: string;
  budget?: string;
  hasLiveDemo?: boolean;
  isOpenSource?: boolean;
  lookingForCollaborators?: boolean;
  sort?: ProjectSortOption;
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

export function hasProjectLiveDemoOrSimulator(project: PublicProject): boolean {
  if (project.live_url) return true;
  const bv = project.block_values;
  if (!bv) return false;
  for (const key of ['live_preview_embed', 'simulator_embed']) {
    const entry = bv[key] as { url?: unknown } | undefined;
    if (entry && typeof entry.url === 'string' && entry.url.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export function getProjectReplicationCount(project: PublicProject): number {
  return project.universal_metadata?.replicationCount ?? Math.max(0, project.rating_count);
}

export function getPublishedProjects(params: ProjectFilterParams = {}): PaginatedProjects {
  const {
    query = '',
    categorySlug = '',
    projectTypeSlug = '',
    difficulty = '',
    technology = '',
    institute = '',
    budget = '',
    hasLiveDemo = false,
    isOpenSource = false,
    lookingForCollaborators = false,
    sort = 'trending',
    page = 1,
    pageSize = 6,
  } = params;

  const q = query.trim().toLowerCase();
  const inst = institute.trim().toLowerCase();

  const filtered = SAMPLE_PROJECTS.filter((project) => {
    if (project.status !== 'published') return false;
    if (categorySlug && project.category.slug !== categorySlug) return false;
    if (projectTypeSlug && project.project_type.slug !== projectTypeSlug) return false;
    if (difficulty && project.difficulty !== difficulty) return false;
    if (technology && !project.technologies.includes(technology)) return false;
    if (inst && (project.author.institute ?? '').toLowerCase() !== inst) return false;
    if (budget && project.universal_metadata?.estimatedBudget !== budget) return false;
    if (hasLiveDemo && !hasProjectLiveDemoOrSimulator(project)) return false;
    if (isOpenSource && !project.universal_metadata?.isOpenSource) return false;
    if (lookingForCollaborators && !project.universal_metadata?.lookingForCollaborators) return false;
    if (q) {
      const haystack = `${project.title} ${project.summary} ${project.description} ${project.technologies.join(' ')} ${project.author.display_name} ${project.author.username}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'most_replicated') {
      return getProjectReplicationCount(b) - getProjectReplicationCount(a);
    }
    if (sort === 'popular') return b.view_count - a.view_count;
    if (sort === 'rating') return b.rating_avg - a.rating_avg;
    if (sort === 'trending') {
      const scoreA = a.view_count + a.rating_count * 15 + getProjectReplicationCount(a) * 20;
      const scoreB = b.view_count + b.rating_count * 15 + getProjectReplicationCount(b) * 20;
      return scoreB - scoreA;
    }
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

export function getRecommendedProjectsForSkills(
  userSkills: string[],
  excludeIds: string[] = [],
  limit = 3,
): PublicProject[] {
  const normalized = userSkills.map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (normalized.length === 0) {
    return getPublishedProjects({ sort: 'popular', pageSize: limit }).items;
  }

  return SAMPLE_PROJECTS.filter((p) => p.status === 'published' && !excludeIds.includes(p.id))
    .map((candidate) => {
      const score = candidate.technologies.filter((t) =>
        normalized.some((sk) => t.toLowerCase().includes(sk) || sk.includes(t.toLowerCase())),
      ).length;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || b.candidate.rating_avg - a.candidate.rating_avg)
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
