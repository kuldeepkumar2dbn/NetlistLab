import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { Card, EmptyState, Skeleton } from '../../components/ui';
import { fetchAdminAuditLogs, type AdminAuditLogItem } from '../../lib/admin-service';

export function AdminAuditPage() {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminAuditLogs()
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Admin Audit Log
        </h1>
        <p className="mt-1 text-xs text-muted">
          Chronological record of moderation, featured slot, and banner configuration changes.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit entries yet"
          description="Moderation and banner updates will appear here automatically."
          icon={<History className="h-6 w-6 text-muted" />}
        />
      ) : (
        <Card padding="none" className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Admin ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-surface-subtle/40">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-muted">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-foreground">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 font-mono text-foreground-secondary">
                    {log.targetType}: {log.targetId}
                  </td>
                  <td className="px-4 py-3 font-mono text-muted">{log.adminId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
