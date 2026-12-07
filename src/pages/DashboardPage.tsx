import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FolderPlus, Layers } from 'lucide-react';
import { Badge, BadgeVariant, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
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
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Sign in to view your dashboard"
          description={
            isConfigured
              ? 'Log in to manage your drafts, track review statuses, and edit your published projects.'
              : 'Supabase authentication is not configured in .env yet. Log in once your backend is connected.'
          }
          action={
            <Link to="/login">
              <Button>Log in</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Welcome, {profile?.display_name ?? 'Builder'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your submitted builds, drafts, and moderation statuses.
          </p>
        </div>
        <Link to="/submit-project">
          <Button leftIcon={<FolderPlus className="h-4 w-4" />}>Submit New Project</Button>
        </Link>
      </div>

      <div className="mt-8">
        {loadError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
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
                      <span className="text-xs capitalize text-slate-500">{p.difficulty}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-slate-900">{p.title}</h2>
                    <p className="text-xs text-slate-500">
                      Updated {new Date(p.updated_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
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
      </div>
    </div>
  );
}
