import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Modal, Skeleton, Textarea } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { ProjectStatus } from '../../lib/types';

interface ModerationProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  created_at: string;
}

export function AdminProjectsPage() {
  const [projects, setProjects] = useState<ModerationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>('pending_review');
  const [rejectTarget, setRejectTarget] = useState<ModerationProject | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadProjects = useCallback(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    supabase
      .from('projects')
      .select('id, slug, title, summary, status, created_at')
      .eq('status', statusFilter)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load moderation queue right now.');
        } else {
          setProjects((data as ModerationProject[]) ?? []);
        }
        setLoading(false);
      });
  }, [statusFilter]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  async function moderate(
    projectId: string,
    decision: 'approved' | 'rejected' | 'unpublished',
    notes: string,
  ) {
    if (!supabase) return;
    setBusyId(projectId);
    await supabase.functions.invoke('admin-actions', {
      body: { action: 'moderate_project', projectId, decision, feedback: notes },
    });
    setBusyId(null);
    setRejectTarget(null);
    setFeedback('');
    loadProjects();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Project Moderation</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Review submitted projects and provide feedback to contributors.
          </p>
        </div>

        <div className="flex gap-2">
          {(['pending_review', 'published', 'rejected'] as ProjectStatus[]).map((st) => (
            <Button
              key={st}
              variant={statusFilter === st ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(st)}
              className="capitalize"
            >
              {st.replace('_', ' ')}
            </Button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          {loadError}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : projects.length === 0 ? (
        <EmptyState
          title={`No ${statusFilter.replace('_', ' ')} projects`}
          description="There are currently no projects in this moderation queue."
        />
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <Card key={p.id} padding="md" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="warning">{p.status.replace('_', ' ')}</Badge>
                  <span className="text-xs text-muted">
                    {new Date(p.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-foreground">{p.title}</h2>
                <p className="line-clamp-2 text-sm text-foreground-secondary">{p.summary}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {p.status !== 'published' && (
                  <Button
                    size="sm"
                    isLoading={busyId === p.id}
                    leftIcon={<Check className="h-4 w-4" />}
                    onClick={() => moderate(p.id, 'approved', 'Approved for public showcase.')}
                  >
                    Approve
                  </Button>
                )}
                {p.status !== 'rejected' && (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<X className="h-4 w-4" />}
                    onClick={() => setRejectTarget(p)}
                  >
                    {p.status === 'published' ? 'Unpublish' : 'Reject'}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget?.status === 'published' ? 'Unpublish Project' : 'Reject Project'}
        description={`Provide clear feedback for "${rejectTarget?.title ?? ''}".`}
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={feedback.trim().length < 5}
              isLoading={busyId === rejectTarget?.id}
              onClick={() =>
                rejectTarget &&
                moderate(
                  rejectTarget.id,
                  rejectTarget.status === 'published' ? 'unpublished' : 'rejected',
                  feedback,
                )
              }
            >
              Confirm
            </Button>
          </>
        }
      >
        <Textarea
          label="Moderation Feedback"
          required
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Explain what needs to be fixed or why it was rejected (min 5 chars)..."
        />
      </Modal>
    </div>
  );
}
