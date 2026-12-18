import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Film,
  Flag,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { DeleteDemoModal } from '../../components/admin/DeleteDemoModal';
import { ProjectVideoPlayer } from '../../components/engine/ProjectVideoPlayer';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton } from '../../components/ui';
import {
  bulkDeleteDemoContent,
  deleteAdminContent,
  toggleDemoFlagAction,
} from '../../lib/admin-delete-service';
import { scanForLeakedSecrets } from '../../lib/security';
import {
  fetchAdminProjects,
  moderateProjectAction,
  toggleFeaturedProjectAction,
  type AdminProjectItem,
  type ModerationStatus,
} from '../../lib/admin-service';

const STATUS_TABS: Array<{ id: ModerationStatus | 'all'; label: string }> = [
  { id: 'pending', label: 'Pending' },
  { id: 'flagged', label: 'Flagged' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

export function AdminModerationPage() {
  const [projects, setProjects] = useState<AdminProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<ModerationStatus | 'all'>('all');
  const [demoFilter, setDemoFilter] = useState<'all' | 'demo' | 'real'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [inspecting, setInspecting] = useState<AdminProjectItem | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminProjectItem | null>(null);
  const [deleteDemoOpen, setDeleteDemoOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminProjects()
      .then(setProjects)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.categoryName))).sort(),
    [projects],
  );

  const demoCount = useMemo(() => projects.filter((p) => p.isDemo).length, [projects]);
  const realCount = useMemo(() => projects.filter((p) => !p.isDemo).length, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusTab !== 'all' && p.moderationStatus !== statusTab) return false;
      if (demoFilter === 'demo' && !p.isDemo) return false;
      if (demoFilter === 'real' && p.isDemo) return false;
      if (categoryFilter !== 'all' && p.categoryName !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [projects, statusTab, demoFilter, categoryFilter, query]);

  async function handleModerate(projectId: string, status: ModerationStatus, note?: string) {
    if (status === 'rejected' && (!note || note.trim().length < 3)) {
      setFeedback('Please provide a moderation note before rejecting a project.');
      return;
    }
    setBusyId(projectId);
    setFeedback(null);
    try {
      await moderateProjectAction(projectId, status, note);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, moderationStatus: status, moderationNote: note } : p,
        ),
      );
      if (inspecting?.id === projectId) {
        setInspecting((prev) =>
          prev ? { ...prev, moderationStatus: status, moderationNote: note } : null,
        );
      }
      setRejectNote('');
      setFeedback(`Updated moderation status to "${status}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Moderation failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleFeatured(project: AdminProjectItem) {
    setBusyId(project.id);
    try {
      const next = !project.isFeatured;
      await toggleFeaturedProjectAction(project.id, next);
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, isFeatured: next } : p)),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleDemo(project: AdminProjectItem) {
    setBusyId(project.id);
    setFeedback(null);
    const nextDemo = !project.isDemo;
    try {
      await toggleDemoFlagAction('projects', project.id, nextDemo);
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, isDemo: nextDemo } : p)),
      );
      setFeedback(`Marked "${project.title}" as ${nextDemo ? 'Demo' : 'Real Submission'}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update demo status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleBulkDeleteDemo() {
    setBulkBusy(true);
    setFeedback(null);
    try {
      const deletedCount = await bulkDeleteDemoContent('projects');
      const refreshed = await fetchAdminProjects();
      setProjects(refreshed);
      setDeleteDemoOpen(false);
      setFeedback(`Deleted ${deletedCount} demo project${deletedCount === 1 ? '' : 's'}. Real submissions untouched.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to delete demo projects.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleDelete(project: AdminProjectItem) {
    setBusyId(project.id);
    setFeedback(null);
    try {
      await deleteAdminContent('project', project.id, project.title);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      if (inspecting?.id === project.id) setInspecting(null);
      setDeleteTarget(null);
      setFeedback(`Deleted "${project.title}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to delete project.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Project Moderation
          </h1>
          <p className="mt-1 text-xs text-muted">
            Inspect submissions, approve/reject builds, flag violations, and toggle featured slots.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...categories.map((c) => ({ value: c, label: c })),
            ]}
            className="h-9 w-44 text-xs"
          />
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, slug, author..."
              className="h-9 pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
          {feedback}
        </div>
      )}

      {/* Demo vs Real Segmented Filter + Bulk Delete */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-1 text-xs">
          {(
            [
              { id: 'all', label: `All (${projects.length})` },
              { id: 'demo', label: `Demo Only (${demoCount})` },
              { id: 'real', label: `Real Submissions (${realCount})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDemoFilter(opt.id)}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${
                demoFilter === opt.id
                  ? 'bg-[#0069FD] text-white shadow-sm'
                  : 'text-foreground-secondary hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {demoCount > 0 && (
          <Button
            size="sm"
            variant="danger"
            onClick={() => setDeleteDemoOpen(true)}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Delete All Demo ({demoCount})
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusTab(tab.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              statusTab === tab.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description="No projects match the current moderation filter."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((project) => (
            <Card key={project.id} padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      project.moderationStatus === 'approved'
                        ? 'success'
                        : project.moderationStatus === 'flagged' ||
                            project.moderationStatus === 'rejected'
                          ? 'warning'
                          : 'neutral'
                    }
                    className="capitalize"
                  >
                    {project.moderationStatus}
                  </Badge>
                  {project.isDemo && (
                    <Badge variant="primary" className="font-mono text-[10px]">
                      DEMO
                    </Badge>
                  )}
                  {project.isFeatured && (
                    <Badge variant="primary" className="gap-1">
                      <Star className="h-3 w-3 fill-current" />
                      Featured
                    </Badge>
                  )}
                  <span className="font-mono text-[11px] text-muted">
                    @{project.authorUsername} · {project.categoryName}
                  </span>
                </div>
                <p className="truncate text-sm font-bold text-foreground">{project.title}</p>
                <p className="line-clamp-1 text-xs text-foreground-secondary">{project.summary}</p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <a
                  href={`/projects/${project.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View live project"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setInspecting(project)}
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  Inspect
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === project.id}
                  onClick={() => handleToggleFeatured(project)}
                  leftIcon={<Star className={`h-3.5 w-3.5 ${project.isFeatured ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F43F5E] dark:text-[#F43F5E]' : ''}`} />}
                >
                  {project.isFeatured ? 'Unfeature' : 'Feature'}
                </Button>
                {project.moderationStatus === 'approved' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === project.id}
                    onClick={() => handleModerate(project.id, 'rejected', 'Unpublished by administrator')}
                  >
                    Hide
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busyId === project.id}
                    onClick={() => handleModerate(project.id, 'approved')}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    Approve
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === project.id}
                  onClick={() => handleToggleDemo(project)}
                  title={project.isDemo ? 'Reclassify as Real Submission' : 'Mark as Demo'}
                >
                  {project.isDemo ? 'Mark as Real' : 'Mark as Demo'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busyId === project.id}
                  onClick={() => setDeleteTarget(project)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Inspection Drawer */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setInspecting(null)}
        >
          <div
            className="h-full w-full max-w-lg overflow-y-auto border-l border-border bg-card p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Inspect Submission
                </p>
                <h2 className="mt-1 text-lg font-bold text-foreground">{inspecting.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <p className="leading-relaxed text-foreground-secondary">{inspecting.summary}</p>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3 font-mono">
                <div>
                  <span className="text-muted">Author:</span> @{inspecting.authorUsername}
                </div>
                <div>
                  <span className="text-muted">BOM Items:</span> {inspecting.bomCount}
                </div>
                <div>
                  <span className="text-muted">Status:</span> {inspecting.moderationStatus}
                </div>
                <div>
                  <span className="text-muted">Video:</span>{' '}
                  {inspecting.videoUrl ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500">
                      <Film className="h-3 w-3" /> Attached
                    </span>
                  ) : (
                    'None'
                  )}
                </div>
              </div>

              {inspecting.liveUrl && (
                <a
                  href={inspecting.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                >
                  Open Wokwi / Live Demo <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

              {inspecting.videoUrl && (
                <ProjectVideoPlayer
                  videoUrl={inspecting.videoUrl}
                  title={inspecting.title}
                />
              )}

              {(() => {
                const secretScan = scanForLeakedSecrets(`${inspecting.title}\n${inspecting.summary}`);
                if (!secretScan.hasSecrets) return null;
                return (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Security Scan Warning</p>
                      <p className="mt-0.5">
                        Detected potential secret pattern:{' '}
                        {secretScan.findings.map((f) => `${f.type} (${f.maskedMatch})`).join(', ')}
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2 border-t border-border pt-4">
                <label className="block font-medium text-foreground">
                  Moderation Note (required for Reject)
                </label>
                <textarea
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  rows={3}
                  placeholder="Reason for rejection or flag..."
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                />

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => handleModerate(inspecting.id, 'approved')}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleModerate(inspecting.id, 'flagged', rejectNote)}
                    leftIcon={<Flag className="h-3.5 w-3.5 text-amber-500" />}
                  >
                    Flag
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleModerate(inspecting.id, 'rejected', rejectNote)}
                    leftIcon={<XCircle className="h-3.5 w-3.5 text-red-500" />}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDeleteTarget(inspecting)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ''}
        entityLabel="project"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />

      <DeleteDemoModal
        open={deleteDemoOpen}
        demoCount={demoCount}
        entityLabel="projects"
        busy={bulkBusy}
        onCancel={() => setDeleteDemoOpen(false)}
        onConfirm={handleBulkDeleteDemo}
      />
    </div>
  );
}
