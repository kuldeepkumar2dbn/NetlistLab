import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { supabase } from '../../lib/supabase';

interface ReportRow {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
}

export function AdminReportsPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReports = useCallback(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    supabase
      .from('reports')
      .select('id, target_type, target_id, reason, details, status, created_at')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load reports right now.');
        } else {
          setReports((data as ReportRow[]) ?? []);
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function resolveReport(reportId: string, status: 'resolved' | 'dismissed') {
    if (!supabase) return;
    setBusyId(reportId);
    await supabase.functions.invoke('admin-actions', {
      body: { action: 'resolve_report', reportId, status },
    });
    setBusyId(null);
    loadReports();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports & Content Moderation</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Review community-submitted content reports. Every resolution is recorded in audit logs.
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          {loadError}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports in queue"
          description="There are currently no open or historical content reports."
        />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <Card key={r.id} padding="md" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={r.status === 'open' ? 'danger' : 'neutral'}>{r.status}</Badge>
                  <Badge variant="warning">{r.reason}</Badge>
                  <span className="text-xs text-muted">
                    {r.target_type} • {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                {r.details && <p className="text-sm text-foreground-secondary">{r.details}</p>}
              </div>

              {r.status === 'open' && (
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    isLoading={busyId === r.id}
                    leftIcon={<Check className="h-4 w-4" />}
                    onClick={() => resolveReport(r.id, 'resolved')}
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={busyId === r.id}
                    leftIcon={<X className="h-4 w-4" />}
                    onClick={() => resolveReport(r.id, 'dismissed')}
                  >
                    Dismiss
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
