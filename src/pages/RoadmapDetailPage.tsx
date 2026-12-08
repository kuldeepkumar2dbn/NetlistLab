import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Clock } from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { SAMPLE_ROADMAPS } from '../data/learningData';
import { useAuth } from '../features/auth/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type StageStatus = 'not_started' | 'in_progress' | 'completed';
const PROGRESS_KEY = 'showcase_roadmap_progress';

export function RoadmapDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const roadmap = SAMPLE_ROADMAPS.find((r) => r.slug === slug);

  const [progress, setProgress] = useState<Record<string, StageStatus>>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, StageStatus>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user || !roadmap) return;
    supabase
      .from('user_roadmap_progress')
      .select('stage_id, status')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (!data) return;
        const next: Record<string, StageStatus> = {};
        for (const row of data) {
          next[row.stage_id as string] = row.status as StageStatus;
        }
        setProgress((prev) => ({ ...prev, ...next }));
      });
  }, [user, roadmap]);

  if (!roadmap) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Roadmap not found"
          description="The requested learning roadmap does not exist."
          action={
            <Link to="/roadmaps">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                All Roadmaps
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  async function updateStageStatus(stageId: string, nextStatus: StageStatus) {
    const updated = { ...progress, [stageId]: nextStatus };
    setProgress(updated);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    if (isSupabaseConfigured && supabase && user) {
      await supabase
        .from('user_roadmap_progress')
        .upsert({ user_id: user.id, stage_id: stageId, status: nextStatus });
    }
  }

  const completedCount = roadmap.stages.filter((s) => progress[s.id] === 'completed').length;
  const pct = Math.round((completedCount / roadmap.stages.length) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/roadmaps"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All Roadmaps
      </Link>

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="primary">Learning Roadmap</Badge>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              {roadmap.title}
            </h1>
            <p className="mt-2 text-base text-foreground-secondary">{roadmap.description}</p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-primary">{pct}%</span>
            <p className="text-xs text-muted">
              {completedCount} of {roadmap.stages.length} stages completed
            </p>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div className="h-full rounded-full bg-btn-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <div className="space-y-6">
        {roadmap.stages.map((stage) => {
          const st = progress[stage.id] ?? 'not_started';
          return (
            <Card key={stage.id} padding="lg" className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <Badge variant="neutral">Stage {stage.stage_order}</Badge>
                  <Badge variant={stage.level === 'beginner' ? 'success' : stage.level === 'intermediate' ? 'warning' : 'primary'} className="capitalize">
                    {stage.level}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={st === 'in_progress' ? 'primary' : 'outline'}
                    leftIcon={<Clock className="h-3.5 w-3.5" />}
                    onClick={() => updateStageStatus(stage.id, 'in_progress')}
                  >
                    In Progress
                  </Button>
                  <Button
                    size="sm"
                    variant={st === 'completed' ? 'primary' : 'outline'}
                    leftIcon={st === 'completed' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                    onClick={() => updateStageStatus(stage.id, st === 'completed' ? 'not_started' : 'completed')}
                  >
                    {st === 'completed' ? 'Completed' : 'Mark Complete'}
                  </Button>
                </div>
              </div>

              <h2 className="text-xl font-semibold text-foreground">{stage.title}</h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Learning Objectives
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-foreground-secondary">
                    {stage.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Key Topics
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stage.topics.map((topic) => (
                      <Badge key={topic} variant="neutral">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface-subtle p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Practical Assignment
                </h3>
                <p className="mt-1 text-sm text-foreground">{stage.practical_assignment}</p>
              </div>

              {stage.recommended_project_slugs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                  <span className="text-muted">Recommended Reference Builds:</span>
                  {stage.recommended_project_slugs.map((pSlug) => (
                    <Link key={pSlug} to={`/projects/${pSlug}`} className="font-medium text-primary hover:underline">
                      {pSlug}
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
