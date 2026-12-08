import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ExternalLink, FolderPlus, Layers, Pencil, UserCheck } from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Badge, BadgeVariant, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { useAuth } from '../features/auth/useAuth';
import {
  computeProfileCompletion,
  getBookmarkedIds,
  loadLocalPortfolio,
} from '../features/portfolio/portfolioService';
import { getRecommendedProjectsForSkills } from '../features/projects/projectService';
import { supabase } from '../lib/supabase';
import { ProjectStatus } from '../lib/types';

interface DashboardProject {
  id: string;
  slug: string;
  title: string;
  status: ProjectStatus;
  difficulty: string;
  updated_at: string;
}

const statusBadge: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Draft', variant: 'neutral' },
  pending_review: { label: 'Pending Review', variant: 'warning' },
  published: { label: 'Published', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  archived: { label: 'Archived', variant: 'neutral' },
};

export function DashboardPage() {
  const { user, profile, isLoading: authLoading, isConfigured } = useAuth();
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const storageKey = profile?.username ?? user?.id ?? 'guest';
  const portfolioBundle = loadLocalPortfolio(storageKey);
  const completionPct = computeProfileCompletion(portfolioBundle);

  useEffect(() => {
    getBookmarkedIds(user?.id).then(setBookmarkedIds);
  }, [user?.id]);

  useEffect(() => {
    if (!supabase || !user) return;
    setLoading(true);
    setLoadError(null);
    supabase
      .from('projects')
      .select('id, slug, title, status, difficulty, updated_at')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load your projects right now. Please try again.');
        } else {
          setProjects((data as DashboardProject[]) ?? []);
        }
        setLoading(false);
      });
  }, [user]);

  const savedProjects = SAMPLE_PROJECTS.filter((p) => bookmarkedIds.includes(p.id));
  const recommendedProjects = getRecommendedProjectsForSkills(
    portfolioBundle.skills.map((s) => s.skill_name),
    bookmarkedIds,
    3,
  );

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Welcome, {profile?.display_name ?? 'Builder'}
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Manage your portfolio, submitted builds, skills, and saved bookmarks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/dashboard/resume">
            <Button variant="outline">Resume Builder</Button>
          </Link>
          <Link to="/dashboard/portfolio">
            <Button variant="outline" leftIcon={<UserCheck className="h-4 w-4" />}>
              Customize Portfolio
            </Button>
          </Link>
          <Link to="/submit-project">
            <Button leftIcon={<FolderPlus className="h-4 w-4" />}>Submit New Project</Button>
          </Link>
        </div>
      </div>

      {/* Portfolio Completion Card */}
      <Card padding="md" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-foreground">Portfolio Completion</span>
            <span className="font-medium text-primary">{completionPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-btn-primary transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <p className="text-xs text-muted">
            Add your headline, bio, skills with project evidence, and education to strengthen your public portfolio.
          </p>
        </div>
        <Link to="/dashboard/portfolio" className="shrink-0">
          <Button variant="outline" size="sm">
            Edit Portfolio
          </Button>
        </Link>
      </Card>

      {/* My Projects */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">My Projects</h2>
        {!user ? (
          <EmptyState
            title="Sign in to manage your projects"
            description={
              isConfigured
                ? 'Log in to track review statuses, save drafts, and edit your published projects.'
                : 'Supabase authentication is not configured in .env yet. Log in once your backend is connected.'
            }
            action={
              <Link to="/login">
                <Button>Log in</Button>
              </Link>
            }
          />
        ) : (
          <>
            {loadError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
                {loadError}
              </div>
            )}
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : projects.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title="You haven't submitted any projects yet"
                description="Share an electronics build, website, AI tool, or software project with the community."
                action={
                  <Link to="/submit-project">
                    <Button>Submit Your First Project</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {projects.map((p) => {
                  const badge = statusBadge[p.status];
                  return (
                    <Card key={p.id} padding="md" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          <span className="text-xs capitalize text-muted">{p.difficulty}</span>
                        </div>
                        <h3 className="mt-2 text-lg font-semibold text-foreground">{p.title}</h3>
                        <p className="text-xs text-muted">
                          Updated {new Date(p.updated_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link to={`/projects/${p.slug}/edit`}>
                          <Button variant="outline" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                            Edit
                          </Button>
                        </Link>
                        {p.status === 'published' && (
                          <Link to={`/projects/${p.slug}`}>
                            <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                              View Live
                            </Button>
                          </Link>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Saved Bookmarks */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold text-foreground">
            Saved Bookmarks ({savedProjects.length})
          </h2>
        </div>
        {savedProjects.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title="No bookmarked projects yet"
            description="Bookmark projects while exploring to keep them handy here."
            action={
              <Link to="/projects">
                <Button variant="outline">Explore Projects</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>

      {/* Recommended Builds */}
      {recommendedProjects.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Recommended For You</h2>
            <p className="text-sm text-muted">
              Matched to your portfolio skills and popular community builds.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recommendedProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
