import { useEffect, useState } from 'react';
import { Briefcase, ExternalLink, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { Badge, Button, Card, Input, Select, Skeleton, Textarea } from '../../components/ui';
import { deleteAdminContent } from '../../lib/admin-delete-service';
import {
  fetchAllOpportunitiesAdmin,
  saveOpportunityAction,
  toggleOpportunityActiveAction,
  type LocationMode,
  type OpportunityItem,
  type OpportunityType,
} from '../../lib/community-admin-service';

const TYPE_OPTIONS = [
  { value: 'job', label: 'Job' },
  { value: 'internship', label: 'Internship' },
  { value: 'freelancing', label: 'Freelancing' },
];

const MODE_OPTIONS = [
  { value: 'remote', label: 'Remote' },
  { value: 'onsite', label: 'Onsite' },
  { value: 'hybrid', label: 'Hybrid' },
];

export function AdminOpportunitiesPage() {
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OpportunityItem | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [opportunityType, setOpportunityType] = useState<OpportunityType>('internship');
  const [organization, setOrganization] = useState('');
  const [locationMode, setLocationMode] = useState<LocationMode>('remote');
  const [location, setLocation] = useState('Remote');
  const [compensation, setCompensation] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applyUrl, setApplyUrl] = useState('');

  useEffect(() => {
    fetchAllOpportunitiesAdmin()
      .then(setItems)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load opportunities.'))
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setOpportunityType('internship');
    setOrganization('');
    setLocationMode('remote');
    setLocation('Remote');
    setCompensation('');
    setSkillsText('');
    setDescription('');
    setDeadline('');
    setApplyUrl('');
  }

  function startEdit(item: OpportunityItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setOpportunityType(
      item.opportunityType === 'job' || item.opportunityType === 'freelancing'
        ? item.opportunityType
        : 'internship',
    );
    setOrganization(item.organization);
    setLocationMode(item.locationMode);
    setLocation(item.location);
    setCompensation(item.compensation ?? '');
    setSkillsText(item.skills.join(', '));
    setDescription(item.description);
    setDeadline(item.deadline ?? '');
    setApplyUrl(item.applyUrl ?? '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await saveOpportunityAction({
        id: editingId ?? undefined,
        title,
        opportunityType,
        organization,
        locationMode,
        location,
        compensation: compensation || undefined,
        skills,
        description,
        deadline: deadline || undefined,
        applyUrl: applyUrl || undefined,
        isActive: true,
      });
      setItems(updated);
      setStatusMsg(editingId ? 'Opportunity updated.' : 'Opportunity posted.');
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(item: OpportunityItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const updated = await toggleOpportunityActiveAction(item.id, !item.isActive);
      setItems(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: OpportunityItem) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteAdminContent('opportunity', item.id, item.title);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (editingId === item.id) resetForm();
      setDeleteTarget(null);
      setStatusMsg(`Deleted "${item.title}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete opportunity.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Opportunities Manager
        </h1>
        <p className="mt-1 text-xs text-muted">
          Post and manage Job, Internship, and Freelancing listings for NetlistLab builders.
        </p>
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

      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">
                {editingId ? 'Edit Opportunity' : 'Post New Opportunity'}
              </h2>
            </div>
            {editingId && (
              <Button type="button" variant="ghost" size="sm" onClick={resetForm} leftIcon={<X className="h-3.5 w-3.5" />}>
                Cancel Edit
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Role / Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Embedded Firmware Intern"
            />
            <Select
              label="Type"
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value as OpportunityType)}
              options={TYPE_OPTIONS}
            />
            <Input
              label="Organization"
              required
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g. Acme Robotics"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Location Mode"
              value={locationMode}
              onChange={(e) => setLocationMode(e.target.value as LocationMode)}
              options={MODE_OPTIONS}
            />
            <Input
              label="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bengaluru / Remote"
            />
            <Input
              label="Stipend / Compensation"
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              placeholder="e.g. ₹25,000/mo or $45/hr"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Skills (comma-separated)"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="STM32, C++, KiCad, FreeRTOS"
            />
            <Input
              label="Deadline (optional)"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <Input
            label="Apply URL (https://...)"
            value={applyUrl}
            onChange={(e) => setApplyUrl(e.target.value)}
            placeholder="https://company.com/careers/apply"
          />

          <Textarea
            label="Description"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Role responsibilities, deliverables, and requirements..."
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              isLoading={busy}
              leftIcon={editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            >
              {editingId ? 'Save Changes' : 'Post Opportunity'}
            </Button>
          </div>
        </form>
      </Card>

      <Card padding="lg" className="space-y-4">
        <h2 className="text-sm font-bold text-foreground">All Opportunities ({items.length})</h2>
        {loading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : items.length === 0 ? (
          <p className="text-xs text-muted">No opportunities posted yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">{item.title}</span>
                    <Badge variant="primary" className="capitalize">
                      {item.opportunityType}
                    </Badge>
                    <Badge variant={item.isActive ? 'success' : 'neutral'}>
                      {item.isActive ? 'Active' : 'Closed'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted">
                    {item.organization} · {item.location} ({item.locationMode})
                    {item.compensation ? ` · ${item.compensation}` : ''}
                  </p>
                  {item.applyUrl && (
                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                    >
                      <span>{item.applyUrl}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => handleToggleActive(item)}>
                    {item.isActive ? 'Close' : 'Reopen'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => startEdit(item)} aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Delete"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ''}
        entityLabel="opportunity"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
    </div>
  );
}
