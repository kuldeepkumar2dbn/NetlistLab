import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Clock, Lightbulb, Rocket, Search } from 'lucide-react';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { Badge, Button, Card, EmptyState, Input, Select } from '../components/ui';
import { aiService } from '../features/ai/aiService';
import { ProjectIdeaItem, SAMPLE_IDEAS } from '../data/learningData';
import { getCategories } from '../features/projects/projectService';
import { DifficultyLevel } from '../lib/types';

const SAVED_IDEAS_KEY = 'showcase_saved_ideas';

export function IdeasPage() {
  const navigate = useNavigate();
  const categories = getCategories();

  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>('');
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_IDEAS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLE_IDEAS.filter((idea) => {
      if (categorySlug && idea.category_slug !== categorySlug) return false;
      if (difficulty && idea.difficulty !== difficulty) return false;
      if (q) {
        const hay = `${idea.title} ${idea.required_skills.join(' ')} ${idea.suggested_implementation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, categorySlug, difficulty]);

  function toggleSave(id: string) {
    const next = savedIds.includes(id) ? savedIds.filter((x) => x !== id) : [...savedIds, id];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_IDEAS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function convertToProject(idea: ProjectIdeaItem) {
    const params = new URLSearchParams({
      title: idea.title,
      categoryId: idea.category_id,
      difficulty: idea.difficulty,
      summary: idea.expected_outcome,
      description: `${idea.suggested_implementation}\n\nLearning Objectives:\n- ${idea.learning_objectives.join('\n- ')}`,
    });
    navigate(`/submit-project?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <Badge variant="primary">Project Ideas Library</Badge>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Practical Project Ideas
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-foreground-secondary">
          Browse structured build ideas with required skills, components, and expected outcomes—then convert any idea into a project draft.
        </p>
      </div>

      <Card padding="md" className="mt-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              aria-label="Search ideas"
              placeholder="Search by title or skill..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by category"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.slug, label: c.name })),
            ]}
          />
          <Select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | '')}
            options={[
              { value: '', label: 'All Difficulties' },
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
            ]}
          />
        </div>
      </Card>

      <div className="mt-6">
        <AiAssistantPanel
          title="AI Project Idea Generator"
          description="Generate custom build ideas tailored to your current search query and difficulty filter."
          actionLabel="Generate Ideas"
          onRun={() =>
            aiService.generateIdeas({
              interests: query || categorySlug || 'electronics, web, AI',
              difficulty: difficulty || 'intermediate',
            })
          }
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {filtered.length === 0 ? (
          <div className="lg:col-span-2">
            <EmptyState
              icon={<Lightbulb className="h-6 w-6" />}
              title="No matching ideas found"
              description="Try adjusting your search or clearing filters."
            />
          </div>
        ) : (
          filtered.map((idea) => {
            const isSaved = savedIds.includes(idea.id);
            return (
              <Card key={idea.id} padding="lg" className="flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">{idea.category_slug}</Badge>
                      <Badge
                        variant={
                          idea.difficulty === 'beginner'
                            ? 'success'
                            : idea.difficulty === 'intermediate'
                              ? 'warning'
                              : 'primary'
                        }
                        className="capitalize"
                      >
                        {idea.difficulty}
                      </Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      ~{idea.estimated_hours} hrs
                    </span>
                  </div>

                  <h2 className="text-xl font-semibold text-foreground">{idea.title}</h2>
                  <p className="text-sm leading-relaxed text-foreground-secondary">
                    {idea.suggested_implementation}
                  </p>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Required Skills & Tools
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {idea.required_skills.map((s) => (
                        <Badge key={s} variant="primary">{s}</Badge>
                      ))}
                      {idea.required_tools.map((t) => (
                        <Badge key={t} variant="neutral">{t}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-surface-subtle p-3 text-xs text-foreground-secondary">
                    <span className="font-semibold text-foreground">Expected Outcome: </span>
                    {idea.expected_outcome}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <Button
                    variant={isSaved ? 'secondary' : 'outline'}
                    size="sm"
                    leftIcon={<Bookmark className="h-3.5 w-3.5" />}
                    onClick={() => toggleSave(idea.id)}
                  >
                    {isSaved ? 'Saved' : 'Save Idea'}
                  </Button>
                  <Button
                    size="sm"
                    leftIcon={<Rocket className="h-3.5 w-3.5" />}
                    onClick={() => convertToProject(idea)}
                  >
                    Convert to Project Draft
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
