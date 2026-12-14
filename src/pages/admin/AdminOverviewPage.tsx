import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Megaphone,
  Star,
} from 'lucide-react';
import { Badge, Button, Card, Skeleton } from '../../components/ui';
import {
  fetchAdminProjects,
  fetchSiteBanners,
  type AdminProjectItem,
} from '../../lib/admin-service';

interface OverviewStats {
  pending: number;
  flagged: number;
  approved: number;
  featured: number;
  activeBanners: number;
}

export function AdminOverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentPending, setRecentPending] = useState<AdminProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAdminProjects(), fetchSiteBanners()])
      .then(([projects, banners]) => {
        const pendingList = projects.filter((p) => p.moderationStatus === 'pending');
        setStats({
          pending: pendingList.length,
          flagged: projects.filter((p) => p.moderationStatus === 'flagged').length,
          approved: projects.filter((p) => p.moderationStatus === 'approved').length,
          featured: projects.filter((p) => p.isFeatured).length,
          activeBanners: banners.filter((b) => b.isActive).length,
        });
        setRecentPending(pendingList.slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Overview</h1>
        <p className="mt-1 text-xs text-muted">
          Moderation queue health, featured slots, and active site banners.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Link to="/admin/moderation" className="block">
            <Card hoverable padding="md">
              <div className="flex items-center justify-between text-muted">
                <span className="text-[11px] font-semibold uppercase">Pending</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground">
                {stats?.pending ?? 0}
              </p>
            </Card>
          </Link>

          <Link to="/admin/moderation" className="block">
            <Card hoverable padding="md">
              <div className="flex items-center justify-between text-muted">
                <span className="text-[11px] font-semibold uppercase">Flagged</span>
                <Flag className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground">
                {stats?.flagged ?? 0}
              </p>
            </Card>
          </Link>

          <Card padding="md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[11px] font-semibold uppercase">Approved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground">
              {stats?.approved ?? 0}
            </p>
          </Card>

          <Link to="/admin/banners" className="block">
            <Card hoverable padding="md">
              <div className="flex items-center justify-between text-muted">
                <span className="text-[11px] font-semibold uppercase">Featured</span>
                <Star className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground">
                {stats?.featured ?? 0}
              </p>
            </Card>
          </Link>

          <Link to="/admin/banners" className="block">
            <Card hoverable padding="md">
              <div className="flex items-center justify-between text-muted">
                <span className="text-[11px] font-semibold uppercase">Active Banners</span>
                <Megaphone className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-foreground">
                {stats?.activeBanners ?? 0}
              </p>
            </Card>
          </Link>
        </div>
      )}

      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">Recent Pending Queue</h2>
            <p className="text-xs text-muted">
              Latest submissions awaiting moderator review.
            </p>
          </div>
          <Link to="/admin/moderation">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Open Queue
            </Button>
          </Link>
        </div>

        {recentPending.length === 0 ? (
          <p className="text-xs text-muted">
            All caught up — zero pending submissions right now.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {recentPending.map((project) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{project.title}</p>
                  <p className="font-mono text-[11px] text-muted">
                    @{project.authorUsername} · {project.categoryName}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="neutral">Pending</Badge>
                  <Link to="/admin/moderation">
                    <Button size="sm" variant="outline">
                      Review
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
