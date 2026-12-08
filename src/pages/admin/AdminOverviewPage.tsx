import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FolderKanban, Users, XCircle } from 'lucide-react';
import { Badge, Card, Skeleton } from '../../components/ui';
import { supabase } from '../../lib/supabase';

interface AdminMetrics {
  totalUsers: number;
  publishedProjects: number;
  pendingSubmissions: number;
  rejectedSubmissions: number;
}

interface AuditLogItem {
  id: string;
  action: string;
  target_type: string | null;
  created_at: string;
}

export function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'pending_review'),
      supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
      supabase
        .from('audit_logs')
        .select('id, action, target_type, created_at')
        .order('created_at', { ascending: false })
        .limit(8),
    ]).then(([usersRes, pubRes, pendRes, rejRes, logsRes]) => {
      if (usersRes.error || pubRes.error || pendRes.error || rejRes.error || logsRes.error) {
        setLoadError('Unable to load some admin metrics.');
      }
      setMetrics({
        totalUsers: usersRes.count ?? 0,
        publishedProjects: pubRes.count ?? 0,
        pendingSubmissions: pendRes.count ?? 0,
        rejectedSubmissions: rejRes.count ?? 0,
      });
      setRecentLogs((logsRes.data as AuditLogItem[]) ?? []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Overview</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Platform moderation metrics and recent administrative activity.
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-medium uppercase">Total Users</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{metrics?.totalUsers ?? 0}</p>
          </Card>

          <Card padding="md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-medium uppercase">Published Projects</span>
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {metrics?.publishedProjects ?? 0}
            </p>
          </Card>

          <Link to="/admin/projects" className="block">
            <Card hoverable padding="md">
              <div className="flex items-center justify-between text-muted">
                <span className="text-xs font-medium uppercase">Pending Review</span>
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {metrics?.pendingSubmissions ?? 0}
              </p>
            </Card>
          </Link>

          <Card padding="md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-medium uppercase">Rejected</span>
              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              {metrics?.rejectedSubmissions ?? 0}
            </p>
          </Card>
        </div>
      )}

      <Card padding="lg">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent Administrative Activity</h2>
          <FolderKanban className="h-4 w-4 text-muted" />
        </div>

        {recentLogs.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No administrative audit entries recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="neutral">{log.action}</Badge>
                  {log.target_type && <span className="text-foreground-secondary">{log.target_type}</span>}
                </div>
                <span className="text-xs text-muted">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
