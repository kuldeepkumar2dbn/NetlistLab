import { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle, Shield } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { useAuth } from '../../features/auth/useAuth';
import { supabase } from '../../lib/supabase';
import { UserRole } from '../../lib/types';

interface AdminUserRow {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  is_suspended: boolean;
  created_at: string;
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    supabase
      .from('profiles')
      .select('id, username, display_name, role, is_suspended, created_at')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load users right now.');
        } else {
          setUsers((data as AdminUserRow[]) ?? []);
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function manageUser(
    targetUserId: string,
    operation: 'suspend' | 'unsuspend' | 'set_role',
    role?: UserRole,
  ) {
    if (!supabase) return;
    setBusyId(targetUserId);
    await supabase.functions.invoke('admin-actions', {
      body: { action: 'manage_user', targetUserId, operation, role },
    });
    setBusyId(null);
    loadUsers();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Manage platform roles and account suspension status. Self-modification is blocked on the server.
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          {loadError}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="No user profiles are available." />
      ) : (
        <Card padding="none" className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase text-muted">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{u.display_name}</p>
                      <p className="text-xs text-muted">@{u.username}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === 'admin' ? 'primary' : 'neutral'}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.is_suspended ? 'danger' : 'success'}>
                        {u.is_suspended ? 'Suspended' : 'Active'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isSelf ? (
                        <span className="text-xs text-muted">Current Admin</span>
                      ) : (
                        <div className="inline-flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={busyId === u.id}
                            leftIcon={<Shield className="h-3.5 w-3.5" />}
                            onClick={() =>
                              manageUser(u.id, 'set_role', u.role === 'admin' ? 'user' : 'admin')
                            }
                          >
                            {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                          </Button>
                          <Button
                            variant={u.is_suspended ? 'outline' : 'danger'}
                            size="sm"
                            isLoading={busyId === u.id}
                            leftIcon={
                              u.is_suspended ? (
                                <CheckCircle className="h-3.5 w-3.5" />
                              ) : (
                                <Ban className="h-3.5 w-3.5" />
                              )
                            }
                            onClick={() =>
                              manageUser(u.id, u.is_suspended ? 'unsuspend' : 'suspend')
                            }
                          >
                            {u.is_suspended ? 'Unsuspend' : 'Suspend'}
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
