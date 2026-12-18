import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Eye,
  Monitor,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Skeleton } from '../../components/ui';
import {
  fetchAdminDataMatrix,
  type AdminDataMatrixResponse,
} from '../../lib/analytics';

type TimeframeOption = 1 | 7 | 30;

const TIMEFRAMES: Array<{ days: TimeframeOption; label: string }> = [
  { days: 1, label: '24h' },
  { days: 7, label: '7 Days' },
  { days: 30, label: '30 Days' },
];

const FEATURE_LABELS: Record<string, string> = {
  bom_inspect: 'BOM Inspections',
  wokwi_sim_view: 'Wokwi / Live Sim Views',
  video_demo_play: 'Video Demo Plays',
  opportunity_click: 'Opportunity Apply Clicks',
  mentor_modal_open: 'Mentor Modal Opens',
  submit_started: 'Submit Funnel Started',
  submit_completed: 'Submit Funnel Completed',
};

function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins === 0) return `${rem}s`;
  return `${mins}m ${rem}s`;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function AdminDataMatrixPage() {
  const [daysBack, setDaysBack] = useState<TimeframeOption>(7);
  const [data, setData] = useState<AdminDataMatrixResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMatrix = useCallback(async (days: TimeframeOption) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminDataMatrix(days);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Data Matrix.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatrix(daysBack);
  }, [daysBack, loadMatrix]);

  const maxTotalDwell = useMemo(() => {
    if (!data?.page_matrix?.length) return 1;
    return Math.max(1, ...data.page_matrix.map((r) => r.total_dwell_sec));
  }, [data]);

  const maxDailyViews = useMemo(() => {
    if (!data?.daily_trend?.length) return 1;
    return Math.max(1, ...data.daily_trend.map((d) => d.views));
  }, [data]);

  const maxFeatureCount = useMemo(() => {
    if (!data?.feature_engagement?.length) return 1;
    return Math.max(1, ...data.feature_engagement.map((f) => f.count));
  }, [data]);

  const totalUsersAndGuests = useMemo(() => {
    if (!data) return 0;
    return data.summary.logged_in_users + data.summary.guest_sessions;
  }, [data]);

  const signedInPct = useMemo(() => {
    if (!data || totalUsersAndGuests === 0) return 0;
    return Math.round((data.summary.logged_in_users / totalUsersAndGuests) * 100);
  }, [data, totalUsersAndGuests]);

  return (
    <div className="space-y-6">
      {/* Header + Timeframe Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Data <span className="text-[#DC2626] dark:text-[#F43F5E]">Matrix</span>
            </h1>
            <Badge variant="primary" className="font-mono text-[10px]">
              Privacy-Safe
            </Badge>
          </div>
          <p className="mt-1 text-sm text-foreground-secondary">
            Aggregated student engagement, route dwell time, search demand, and submission funnel metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Analytics timeframe"
            className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
          >
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.days}
                type="button"
                role="tab"
                aria-selected={daysBack === tf.days}
                onClick={() => setDaysBack(tf.days)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  daysBack === tf.days
                    ? 'bg-[#0069FD] text-white shadow-sm'
                    : 'text-foreground-secondary hover:text-foreground'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadMatrix(daysBack)}
            leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-4 text-sm text-[#DC2626] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card padding="md" className="border-border hover:border-[#0069FD]/40">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Page Views</span>
              <Eye className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground">
              {(data?.summary.total_views ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-muted">Active visible visits (&ge;2s)</p>
          </Card>

          <Card padding="md" className="border-border hover:border-[#0069FD]/40">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Unique Visitors</span>
              <Users className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground">
              {(data?.summary.unique_sessions ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-muted">Anonymous browser sessions</p>
          </Card>

          <Card padding="md" className="border-border hover:border-[#0069FD]/40">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Avg. Time on Page</span>
              <Clock className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground">
              {formatDuration(data?.summary.avg_session_duration_sec ?? 0)}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              {data?.summary.total_time_spent_sec
                ? `Total: ${formatDuration(data.summary.total_time_spent_sec)}`
                : 'Capped at 30m per visit'}
            </p>
          </Card>

          <Card padding="md" className="border-border hover:border-[#DC2626]/40 dark:hover:border-[#F43F5E]/40">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Signed-In vs Guest</span>
              <Activity className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground">
              {data?.summary.logged_in_users ?? 0}{' '}
              <span className="text-sm font-normal text-muted">/ {data?.summary.guest_sessions ?? 0}</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">{signedInPct}% authenticated</p>
          </Card>

          <Card padding="md" className="border-border hover:border-[#DC2626]/40 dark:hover:border-[#F43F5E]/40">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Submit Funnel</span>
              <TrendingUp className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#DC2626] dark:text-[#F43F5E]">
              {data?.summary.submit_conversion_rate ?? 0}%
            </p>
            <p className="mt-1 text-[11px] text-muted">Started &rarr; Published</p>
          </Card>
        </div>
      )}

      {/* Daily Traffic Chart + Feature Usage Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card padding="lg" className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-foreground">
                Daily Traffic &amp; Sessions
              </h2>
            </div>
            <span className="font-mono text-[11px] text-muted">
              Last {daysBack === 1 ? '24h' : `${daysBack} days`}
            </span>
          </div>

          {!data?.daily_trend?.length ? (
            <p className="py-10 text-center text-sm text-muted">
              No daily traffic recorded yet for this timeframe.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex h-44 items-end gap-1.5 rounded-xl border border-border bg-surface-subtle/50 p-3">
                {data.daily_trend.map((point) => {
                  const barPct = Math.max(4, Math.round((point.views / maxDailyViews) * 100));
                  const sessionPct = Math.max(
                    2,
                    Math.round((point.unique_sessions / maxDailyViews) * 100),
                  );
                  return (
                    <div
                      key={point.day}
                      title={`${point.day}: ${point.views} views, ${point.unique_sessions} sessions`}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                    >
                      <div className="flex w-full max-w-[28px] items-end justify-center gap-0.5 h-full">
                        <div
                          className="w-1/2 rounded-t bg-[#0069FD] transition-all group-hover:bg-[#0055D4]"
                          style={{ height: `${barPct}%` }}
                        />
                        <div
                          className="w-1/2 rounded-t bg-[#DC2626]/80 transition-all dark:bg-[#F43F5E]/80"
                          style={{ height: `${sessionPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>{data.daily_trend[0]?.day}</span>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#0069FD]" />
                    Views
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626] dark:bg-[#F43F5E]" />
                    Unique Sessions
                  </span>
                </div>
                <span>{data.daily_trend[data.daily_trend.length - 1]?.day}</span>
              </div>
            </div>
          )}
        </Card>

        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">Feature Usage</h2>
          </div>

          {!data?.feature_engagement?.length ? (
            <p className="py-10 text-center text-sm text-muted">
              No feature interactions logged yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.feature_engagement.map((item, idx) => {
                const pct = Math.max(6, Math.round((item.count / maxFeatureCount) * 100));
                const isRed = idx % 2 === 1;
                return (
                  <div key={item.target_label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {FEATURE_LABELS[item.target_label] ?? item.target_label}
                      </span>
                      <span className="font-mono text-muted">{item.count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={`h-full rounded-full ${
                          isRed ? 'bg-[#DC2626] dark:bg-[#F43F5E]' : 'bg-[#0069FD]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Page Time & Attention Matrix Table */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">
              Page Time &amp; Attention Matrix
            </h2>
          </div>
          <span className="text-xs text-muted">Ordered by total attention time</span>
        </div>

        {!data?.page_matrix?.length ? (
          <p className="py-8 text-center text-sm text-muted">
            No page dwell events recorded yet. Student route visits (&ge;2s) will populate this table.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Route Path</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Unique Visitors</th>
                  <th className="px-4 py-3">Avg. Time Spent</th>
                  <th className="px-4 py-3">Attention Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {data.page_matrix.map((row) => {
                  const sharePct = Math.max(4, Math.round((row.total_dwell_sec / maxTotalDwell) * 100));
                  return (
                    <tr key={row.path} className="hover:bg-surface-subtle/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                        {row.path}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground-secondary">
                        {row.views.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground-secondary">
                        {row.unique_visitors.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[#0069FD] dark:text-[#60A5FA]">
                        {formatDuration(row.avg_dwell_sec)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-32 overflow-hidden rounded-full bg-surface-subtle sm:w-44">
                            <div
                              className="h-full rounded-full bg-[#0069FD]"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-muted">
                            {formatDuration(row.total_dwell_sec)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Active Authenticated Users — Time Spent */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">
              Active Users &mdash; Time Spent
            </h2>
          </div>
          <span className="text-xs text-muted">30s active heartbeat</span>
        </div>

        {!data?.active_users_time?.length ? (
          <p className="py-8 text-center text-sm text-muted">
            No signed-in user time recorded yet for this timeframe.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Sessions</th>
                  <th className="px-4 py-3">Time Spent</th>
                  <th className="px-4 py-3">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {data.active_users_time.map((user) => (
                  <tr key={user.user_id} className="hover:bg-surface-subtle/50">
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-foreground">
                        {user.display_name}
                      </div>
                      <div className="font-mono text-[11px] text-muted">@{user.handle}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground-secondary">
                      {user.views.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground-secondary">
                      {user.sessions.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0069FD] dark:text-[#60A5FA]">
                      {formatDuration(user.total_time_sec)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {formatRelativeTime(user.last_active_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Student Search Insights & Traffic Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[#0069FD]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-foreground">Student Search Insights</h2>
            </div>
            <Badge variant="danger" className="text-[10px]">
              Zero-Result Highlighted
            </Badge>
          </div>

          {!data?.top_searches?.length ? (
            <p className="py-8 text-center text-sm text-muted">
              No Ctrl+K search queries recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border">
              {data.top_searches.map((s) => (
                <div
                  key={s.query}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs font-medium ${
                        s.zero_results
                          ? 'text-[#DC2626] dark:text-[#F43F5E]'
                          : 'text-foreground'
                      }`}
                    >
                      &ldquo;{s.query}&rdquo;
                    </span>
                    {s.zero_results && (
                      <Badge variant="danger" className="text-[10px]">
                        0 results
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono text-xs text-muted">{s.count}x</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">
              Traffic Sources, Devices &amp; Themes
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Top Referrers
              </p>
              {!data?.device_and_theme.referrers?.length ? (
                <p className="text-xs text-muted">—</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {data.device_and_theme.referrers.map((r) => (
                    <li key={r.label} className="flex items-center justify-between">
                      <span className="truncate font-medium capitalize text-foreground">{r.label}</span>
                      <span className="font-mono text-muted">{r.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Devices
              </p>
              {!data?.device_and_theme.devices?.length ? (
                <p className="text-xs text-muted">—</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {data.device_and_theme.devices.map((d) => (
                    <li key={d.label} className="flex items-center justify-between">
                      <span className="font-medium capitalize text-foreground">{d.label}</span>
                      <span className="font-mono text-[#0069FD] dark:text-[#60A5FA]">{d.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Theme Mode
              </p>
              {!data?.device_and_theme.themes?.length ? (
                <p className="text-xs text-muted">—</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {data.device_and_theme.themes.map((t) => (
                    <li key={t.label} className="flex items-center justify-between">
                      <span className="font-medium capitalize text-foreground">{t.label}</span>
                      <span className="font-mono text-[#DC2626] dark:text-[#F43F5E]">{t.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
