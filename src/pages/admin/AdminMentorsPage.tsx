import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, GraduationCap, Trash2, XCircle } from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { deleteAdminContent } from '../../lib/admin-delete-service';
import {
  fetchAllMentorApplications,
  reviewMentorApplicationAction,
  type MentorApplicationItem,
  type MentorStatus,
} from '../../lib/community-admin-service';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function MentorAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="h-11 w-11 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-primary/10 text-xs font-bold text-primary">
      {getInitials(name)}
    </div>
  );
}

export function AdminMentorsPage() {
  const [items, setItems] = useState<MentorApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<MentorStatus | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MentorApplicationItem | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAllMentorApplications()
      .then(setItems)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load mentor queue.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (tab === 'all' ? items : items.filter((m) => m.status === tab)),
    [items, tab],
  );

  const approvedMentors = useMemo(
    () => items.filter((m) => m.status === 'approved'),
    [items],
  );

  async function handleReview(id: string, status: 'approved' | 'rejected') {
    setBusyId(id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await reviewMentorApplicationAction(id, status);
      setItems(updated);
      setStatusMsg(
        status === 'approved'
          ? 'Mentor approved and published to /mentors.'
          : 'Mentor application rejected.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteMentor(app: MentorApplicationItem) {
    setBusyId(app.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await deleteAdminContent('mentor', app.id, app.fullName);
      setItems((prev) => prev.filter((item) => item.id !== app.id));
      setDeleteTarget(null);
      setStatusMsg(`Deleted mentor "${app.fullName}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete mentor.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Mentors Manager</h1>
        <p className="mt-1 text-xs text-muted">
          Review mentor applications (accessible to Admins &amp; Sub-Admins) and manage approved mentors.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['pending', 'approved', 'rejected', 'all'] as const).map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? 'primary' : 'outline'}
            onClick={() => setTab(t)}
            className="capitalize"
          >
            {t} ({t === 'all' ? items.length : items.filter((i) => i.status === t).length})
          </Button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-44 w-full rounded-xl" />
      ) : filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="No mentor applications in this queue"
            description="New applications submitted from /mentors will appear here for review."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => (
            <Card key={app.id} padding="lg" className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <MentorAvatar name={app.fullName} avatarUrl={app.avatarUrl} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-foreground">{app.fullName}</h2>
                      <Badge variant="primary">{app.domain}</Badge>
                      <Badge
                        variant={
                          app.status === 'approved'
                            ? 'success'
                            : app.status === 'rejected'
                              ? 'warning'
                              : 'neutral'
                        }
                        className="capitalize"
                      >
                        {app.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-foreground-secondary">{app.headline}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {app.status !== 'approved' && (
                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={busyId === app.id}
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => handleReview(app.id, 'approved')}
                    >
                      Approve Mentor
                    </Button>
                  )}
                  {app.status !== 'rejected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === app.id}
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      onClick={() => handleReview(app.id, 'rejected')}
                    >
                      Reject
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyId === app.id}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setDeleteTarget(app)}
                  >
                    Delete
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-foreground">Qualifications:</span>{' '}
                  <span className="text-foreground-secondary">{app.qualifications}</span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">Experience:</span>{' '}
                  <span className="text-foreground-secondary">
                    {app.experienceYears} years — {app.experienceDetails || 'N/A'}
                  </span>
                </div>
              </div>

              {app.bio && <p className="text-xs leading-relaxed text-muted">{app.bio}</p>}

              {app.featuredProjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {app.featuredProjects.map((proj, idx) => (
                    <Badge key={idx} variant="neutral">
                      {proj}
                    </Badge>
                  ))}
                </div>
              )}

              {(app.portfolioUrl || app.linkedinUrl) && (
                <div className="flex flex-wrap gap-4 text-xs">
                  {app.portfolioUrl && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <span>Portfolio</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {app.linkedinUrl && (
                    <a
                      href={app.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <span>LinkedIn</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {approvedMentors.length > 0 && (
        <Card padding="lg" className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">
            Approved Mentors Directory ({approvedMentors.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {approvedMentors.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle p-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <MentorAvatar name={m.fullName} avatarUrl={m.avatarUrl} />
                  <div>
                    <p className="font-semibold text-foreground">{m.fullName}</p>
                    <p className="text-muted">
                      {m.domain} · {m.experienceYears} yrs
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="success">Live</Badge>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyId === m.id}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setDeleteTarget(m)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.fullName ?? ''}
        entityLabel="mentor"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDeleteMentor(deleteTarget)}
      />
    </div>
  );
}
