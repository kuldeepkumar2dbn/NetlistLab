import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileLock2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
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
import {
  createSignedVerificationDocUrl,
  ENTITY_TYPE_LABELS,
  fetchOrganizationsForReview,
  reviewOpportunityApprovalAction,
  reviewOrganizationAction,
  type OrganizationRecord,
} from '../../lib/organization-service';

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
  const [activeSubTab, setActiveSubTab] = useState<'manage' | 'review'>('manage');
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [orgs, setOrgs] = useState<OrganizationRecord[]>([]);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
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

  async function refreshAll() {
    const [oppData, orgData] = await Promise.all([
      fetchAllOpportunitiesAdmin(),
      fetchOrganizationsForReview().catch(() => []),
    ]);
    setItems(oppData);
    setOrgs(orgData);
  }

  useEffect(() => {
    refreshAll()
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load opportunities.'))
      .finally(() => setLoading(false));
  }, []);

  const pendingOrgs = useMemo(
    () => orgs.filter((o) => o.verificationStatus === 'pending'),
    [orgs],
  );
  const pendingOrgIds = useMemo(() => new Set(pendingOrgs.map((o) => o.id)), [pendingOrgs]);
  const pendingStandaloneListings = useMemo(
    () =>
      items.filter(
        (i) =>
          i.approvalStatus === 'pending' &&
          (!i.organizationId || !pendingOrgIds.has(i.organizationId)),
      ),
    [items, pendingOrgIds],
  );
  const pendingBadgeCount = pendingOrgs.length + pendingStandaloneListings.length;

  async function handleReviewOrg(
    org: OrganizationRecord,
    decision: 'verified_company' | 'emerging_startup' | 'rejected',
  ) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await reviewOrganizationAction({
        organizationId: org.id,
        decision,
        adminNotes: rejectNotes[org.id]?.trim() || undefined,
      });
      await refreshAll();
      setStatusMsg(
        decision === 'rejected'
          ? `Rejected "${org.name}".`
          : `Approved "${org.name}" as ${
              decision === 'verified_company' ? 'Verified Company' : 'Emerging Startup'
            } and published pending listings.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to review organization.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewListing(item: OpportunityItem, decision: 'approved' | 'rejected') {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await reviewOpportunityApprovalAction({ opportunityId: item.id, decision });
      await refreshAll();
      setStatusMsg(
        decision === 'approved'
          ? `Approved and published "${item.title}".`
          : `Rejected "${item.title}".`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to review listing.');
    } finally {
      setBusy(false);
    }
  }

  async function handleViewPrivateDoc(path: string) {
    setErrorMsg(null);
    try {
      const signedUrl = await createSignedVerificationDocUrl(path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open verification document.');
    }
  }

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

      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'manage'}
          onClick={() => setActiveSubTab('manage')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeSubTab === 'manage'
              ? 'bg-[#0069FD] text-white shadow-sm'
              : 'border border-border bg-card text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          <span>Listings ({items.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'review'}
          onClick={() => setActiveSubTab('review')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
            activeSubTab === 'review'
              ? 'bg-[#0069FD] text-white shadow-sm'
              : 'border border-border bg-card text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Pending Orgs &amp; Listings</span>
          {pendingBadgeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1.5 font-mono text-[10px] font-bold text-white">
              {pendingBadgeCount}
            </span>
          )}
        </button>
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

      {activeSubTab === 'review' ? (
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">
                Pending Organizations ({pendingOrgs.length})
              </h2>
              <span className="text-xs text-muted">
                Verify domain match, links, or private docs before approving
              </span>
            </div>

            {loading ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : pendingOrgs.length === 0 ? (
              <p className="text-xs text-muted">No pending organization applications right now.</p>
            ) : (
              <div className="space-y-4">
                {pendingOrgs.map((org) => {
                  const orgPendingRoles = items.filter(
                    (i) => i.organizationId === org.id && i.approvalStatus === 'pending',
                  );
                  return (
                    <div
                      key={org.id}
                      className="space-y-3 rounded-xl border border-border bg-surface-subtle p-4"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-foreground">{org.name}</span>
                            <Badge variant="neutral">{ENTITY_TYPE_LABELS[org.entityType]}</Badge>
                            {org.isDomainMatched ? (
                              <Badge variant="primary" className="inline-flex items-center gap-1">
                                <BadgeCheck className="h-3 w-3" />
                                <span>Domain Verified</span>
                              </Badge>
                            ) : (
                              <Badge variant="warning">Generic Email</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted">
                            {org.location} &middot; {org.teamSize} members &middot; Contact:{' '}
                            {org.contactName} ({org.contactRole}) &middot; {org.workEmail}
                          </p>
                          <p className="text-xs text-foreground-secondary">{org.shortBio}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {org.websiteUrl && (
                          <a
                            href={org.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0069FD] hover:underline dark:text-[#60A5FA]"
                          >
                            <span>Website / GitHub</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {org.linkedinUrl && (
                          <a
                            href={org.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0069FD] hover:underline dark:text-[#60A5FA]"
                          >
                            <span>Company LinkedIn</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {org.contactLinkedinUrl && (
                          <a
                            href={org.contactLinkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0069FD] hover:underline dark:text-[#60A5FA]"
                          >
                            <span>Contact LinkedIn</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {org.registrationId && (
                          <Badge variant="neutral" className="font-mono text-[11px]">
                            ID: {org.registrationId}
                          </Badge>
                        )}
                        {org.verificationDocPath && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewPrivateDoc(org.verificationDocPath!)}
                            leftIcon={<FileLock2 className="h-3.5 w-3.5 text-[#0069FD]" />}
                          >
                            View Private Document
                          </Button>
                        )}
                      </div>

                      {orgPendingRoles.length > 0 && (
                        <div className="rounded-lg border border-border bg-card p-3 text-xs">
                          <p className="font-semibold text-foreground">
                            Drafted Role{orgPendingRoles.length > 1 ? 's' : ''} ({orgPendingRoles.length})
                          </p>
                          <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                            {orgPendingRoles.map((r) => (
                              <li key={r.id}>
                                <strong className="text-foreground">{r.title}</strong> ({r.opportunityType}{' '}
                                &middot; {r.locationMode}
                                {r.compensation ? ` · ${r.compensation}` : ''})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                        <Input
                          placeholder="Optional reason / admin note (used if rejecting)..."
                          value={rejectNotes[org.id] ?? ''}
                          onChange={(e) =>
                            setRejectNotes((prev) => ({ ...prev, [org.id]: e.target.value }))
                          }
                          className="sm:max-w-xs"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busy}
                            leftIcon={<BadgeCheck className="h-3.5 w-3.5" />}
                            onClick={() => handleReviewOrg(org, 'verified_company')}
                          >
                            Approve as Verified Company
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            leftIcon={<Sparkles className="h-3.5 w-3.5 text-emerald-600" />}
                            onClick={() => handleReviewOrg(org, 'emerging_startup')}
                          >
                            Approve as Emerging Startup
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busy}
                            leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            onClick={() => handleReviewOrg(org, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {pendingStandaloneListings.length > 0 && (
            <Card padding="lg" className="space-y-4">
              <h2 className="text-sm font-bold text-foreground">
                Pending Listings from Existing Orgs ({pendingStandaloneListings.length})
              </h2>
              <div className="space-y-3">
                {pendingStandaloneListings.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        <Badge variant="warning">Pending</Badge>
                        <Badge variant="neutral" className="capitalize">
                          {item.opportunityType}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {item.organization} &middot; {item.location} ({item.locationMode})
                        {item.compensation ? ` · ${item.compensation}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={busy}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => handleReviewListing(item, 'approved')}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        leftIcon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() => handleReviewListing(item, 'rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <>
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
        </>
      )}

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
