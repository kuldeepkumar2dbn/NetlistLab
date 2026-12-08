import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Search, ShieldAlert, UserCheck } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface CandidateProfile {
  id: string;
  username: string;
  display_name: string;
  headline: string | null;
  skills: string[];
  collaboration_status: string;
}

export function RecruiterDashboardPage() {
  const { user, profile, isLoading } = useAuth();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [skillQuery, setSkillQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);

  const isAuthorized = profile?.role === 'admin';

  useEffect(() => {
    if (!isAuthorized || !isSupabaseConfigured || !supabase) return;
    setLoadingList(true);
    // Strict consent gate: only profiles with open_to_opportunities = true and is_suspended = false
    supabase
      .from('profiles')
      .select('id, username, display_name, headline, skills, collaboration_status')
      .eq('open_to_opportunities', true)
      .eq('is_suspended', false)
      .limit(50)
      .then(({ data }) => {
        setCandidates((data as CandidateProfile[]) ?? []);
        setLoadingList(false);
      });
  }, [isAuthorized]);

  const filtered = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) =>
      `${c.display_name} ${c.headline ?? ''} ${c.skills.join(' ')}`.toLowerCase().includes(q),
    );
  }, [candidates, skillQuery]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-foreground">Authorized Recruiter Access Required</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            Only verified recruiters or administrators can access candidate discovery. Private user
            data is never exposed.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
            {!user && (
              <Link to="/login">
                <Button leftIcon={<Lock className="h-4 w-4" />}>Log in</Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <Badge variant="primary">Recruiter Dashboard</Badge>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Discover Opted-In Talent
        </h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Showing only builders who explicitly enabled &quot;Open to Opportunities&quot; in their portfolio privacy settings.
        </p>
      </div>

      <Card padding="md">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <Input
            aria-label="Filter candidates by skill"
            placeholder="Filter by skill (e.g., ESP32, React, PyTorch)..."
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      {loadingList ? (
        <Skeleton className="h-48 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-6 w-6" />}
          title="No matching opted-in portfolios"
          description="No public portfolios currently match your filter with opportunity consent enabled."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} padding="md" className="flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{c.display_name}</h2>
                <p className="text-xs text-muted">@{c.username}</p>
                {c.headline && <p className="mt-2 text-sm text-foreground-secondary">{c.headline}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.skills.map((s) => (
                    <Badge key={s} variant="neutral">{s}</Badge>
                  ))}
                </div>
              </div>
              <Link to={`/profile/${c.username}`}>
                <Button variant="outline" size="sm" className="w-full">
                  View Public Portfolio
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
