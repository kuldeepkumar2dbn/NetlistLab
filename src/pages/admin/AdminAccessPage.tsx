import { useEffect, useState } from 'react';
import { KeyRound, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '../../components/ui';
import { useAuth } from '../../features/auth/useAuth';
import {
  ADMIN_PERMISSION_OPTIONS,
  fetchAdminAccessGrants,
  grantAdminAccessAction,
  PRIMARY_ADMIN_EMAIL,
  revokeAdminAccessAction,
  updateAdminGrantPermissionsAction,
  type AdminAccessGrantItem,
  type AdminPermissionKey,
} from '../../lib/admin-access-service';
import type { AdminPermissions } from '../../lib/types';

export function AdminAccessPage() {
  const { profile } = useAuth();
  const [grants, setGrants] = useState<AdminAccessGrantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState<AdminPermissions>({
    can_moderate_projects: false,
    can_manage_banners: false,
    can_manage_news: false,
    can_manage_opportunities: false,
    can_approve_mentors: true,
  });

  useEffect(() => {
    if (profile?.role !== 'admin') {
      setLoading(false);
      return;
    }
    fetchAdminAccessGrants()
      .then(setGrants)
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load access grants.'))
      .finally(() => setLoading(false));
  }, [profile?.role]);

  if (profile?.role !== 'admin') {
    return (
      <Card padding="lg" className="text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-500" />
        <h1 className="mt-3 text-lg font-bold text-foreground">Full Administrator Access Required</h1>
        <p className="mt-1 text-xs text-muted">
          Only the primary platform administrator can grant or revoke Sub-Admin permissions.
        </p>
      </Card>
    );
  }

  function toggleNewPermission(key: AdminPermissionKey) {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleGrantAccess(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await grantAdminAccessAction({ email, permissions });
      setGrants(updated);
      setEmail('');
      setStatusMsg('Sub-Admin access granted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to grant access.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleExistingPerm(item: AdminAccessGrantItem, key: AdminPermissionKey) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const nextPerms: AdminPermissions = {
        ...item.permissions,
        [key]: !item.permissions[key],
      };
      const updated = await updateAdminGrantPermissionsAction(item.id, nextPerms);
      setGrants(updated);
      setStatusMsg(`Updated permissions for ${item.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update permissions.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(item: AdminAccessGrantItem) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await revokeAdminAccessAction(item.id);
      setGrants(updated);
      setStatusMsg(`Revoked admin access for ${item.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to revoke access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Admin Access &amp; Permissions
        </h1>
        <p className="mt-1 text-xs text-muted">
          Grant restricted Sub-Admin access by Email ID. Permissions apply immediately to existing accounts or automatically upon first login.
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

      {/* Grant Admin Access Form */}
      <Card padding="lg">
        <form onSubmit={handleGrantAccess} className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <KeyRound className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">Grant Admin Access</h2>
          </div>

          <Input
            label="Team Member Email ID"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@example.com"
          />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">Allowed Admin Sections</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ADMIN_PERMISSION_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface-subtle p-3 text-xs transition-colors hover:border-primary/40"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[opt.key])}
                    onChange={() => toggleNewPermission(opt.key)}
                    className="mt-0.5 h-4 w-4 rounded border-border text-primary"
                  />
                  <div>
                    <p className="font-semibold text-foreground">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{opt.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Grant Access
            </Button>
          </div>
        </form>
      </Card>

      {/* Primary Admin + Sub-Admin Access List */}
      <Card padding="lg" className="space-y-4">
        <h2 className="text-sm font-bold text-foreground">
          Team &amp; Sub-Admin Access List ({grants.filter((g) => g.email !== PRIMARY_ADMIN_EMAIL).length + 1})
        </h2>

        {/* Protected Primary Admin Row */}
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{PRIMARY_ADMIN_EMAIL}</p>
                <p className="text-[11px] text-muted">
                  Locked super-admin account — cannot be demoted, restricted, or revoked
                </p>
              </div>
            </div>
            <Badge variant="primary">Primary Owner (Permanent Admin)</Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            {ADMIN_PERMISSION_OPTIONS.map((opt) => (
              <span
                key={opt.key}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-foreground opacity-85"
              >
                <input
                  type="checkbox"
                  checked
                  disabled
                  readOnly
                  className="h-3.5 w-3.5 rounded border-border text-primary"
                />
                <span>{opt.label}</span>
              </span>
            ))}
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : grants.filter((g) => g.email !== PRIMARY_ADMIN_EMAIL).length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-6 w-6" />}
            title="No Sub-Admin grants configured yet"
            description="Enter a teammate's Email ID above to grant restricted access to specific admin sections."
          />
        ) : (
          <div className="space-y-3">
            {grants
              .filter((g) => g.email !== PRIMARY_ADMIN_EMAIL)
              .map((item) => (
              <div
                key={item.id}
                className="space-y-3 rounded-xl border border-border bg-surface-subtle p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{item.email}</span>
                    <Badge variant={item.userId ? 'success' : 'warning'}>
                      {item.userId ? 'Active' : 'Pending First Login'}
                    </Badge>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => handleRevoke(item)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    className="text-red-500 hover:text-red-600"
                  >
                    Revoke Access
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ADMIN_PERMISSION_OPTIONS.map((opt) => {
                    const enabled = Boolean(item.permissions[opt.key]);
                    return (
                      <label
                        key={opt.key}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                          enabled
                            ? 'border-primary/40 bg-primary/10 text-foreground'
                            : 'border-border bg-card text-muted'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={enabled}
                          disabled={busy}
                          onChange={() => handleToggleExistingPerm(item, opt.key)}
                          className="h-3.5 w-3.5 rounded border-border text-primary"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
