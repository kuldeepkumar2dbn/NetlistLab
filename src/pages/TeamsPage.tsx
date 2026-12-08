import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Select, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { getCategories } from '../features/projects/projectService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DifficultyLevel } from '../lib/types';

interface TeamRow {
  id: string;
  name: string;
  description: string;
  category_slug: string | null;
  needed_skills: string[];
  experience_level: DifficultyLevel;
  status: string;
}

export function TeamsPage() {
  const { user } = useAuth();
  const categories = getCategories();

  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug ?? 'engineering');
  const [skillsText, setSkillsText] = useState('');
  const [level, setLevel] = useState<DifficultyLevel>('intermediate');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('teams')
      .select('id, name, description, category_slug, needed_skills, experience_level, status')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setTeams(data as TeamRow[]);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams.filter((t) => {
      if (!q) return true;
      return `${t.name} ${t.description} ${t.needed_skills.join(' ')}`.toLowerCase().includes(q);
    });
  }, [teams, query]);

  async function handleCreateTeam() {
    setStatusMsg(null);
    if (name.trim().length < 2 || description.trim().length < 10) {
      setStatusMsg('Please provide a team name and description (at least 10 characters).');
      return;
    }

    const neededSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (isSupabaseConfigured && supabase && user) {
      const { data, error } = await supabase
        .from('teams')
        .insert({
          name: name.trim(),
          description: description.trim(),
          owner_id: user.id,
          category_slug: categorySlug,
          needed_skills: neededSkills,
          experience_level: level,
        })
        .select('id, name, description, category_slug, needed_skills, experience_level, status')
        .single();

      if (error || !data) {
        setStatusMsg('Unable to create team. Please check your permissions.');
        return;
      }
      setTeams((prev) => [data as TeamRow, ...prev]);
    } else {
      setTeams((prev) => [
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          description: description.trim(),
          category_slug: categorySlug,
          needed_skills: neededSkills,
          experience_level: level,
          status: 'recruiting',
        },
        ...prev,
      ]);
    }

    setName('');
    setDescription('');
    setSkillsText('');
    setCreateOpen(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Team Formation</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Find Collaborators & Teams
          </h1>
          <p className="mt-1.5 text-sm text-foreground-secondary">
            Team up with builders across electronics, robotics, web development, and AI.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
          Create Team
        </Button>
      </div>

      <Card padding="md" className="mt-6">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <Input
            aria-label="Search teams"
            placeholder="Search teams by skill or topic..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No active teams yet"
            description="Create the first collaboration team and list the skills you are looking for."
            action={
              <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Create a Team
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((team) => (
              <Card key={team.id} padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="success" className="capitalize">{team.status}</Badge>
                    <Badge variant="neutral" className="capitalize">{team.experience_level}</Badge>
                  </div>
                  <h2 className="text-lg font-semibold text-foreground">{team.name}</h2>
                  <p className="text-sm text-foreground-secondary">{team.description}</p>
                </div>

                {team.needed_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
                    {team.needed_skills.map((sk) => (
                      <Badge key={sk} variant="primary">{sk}</Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Collaboration Team"
        description="Describe your project goals and the skills you are looking for."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateTeam}>Create Team</Button>
          </>
        }
      >
        <div className="space-y-4">
          {statusMsg && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
              {statusMsg}
            </p>
          )}
          <Input label="Team Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Autonomous Rover Crew" />
          <Textarea label="Project Goal & Description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              options={categories.map((c) => ({ value: c.slug, label: c.name }))}
            />
            <Select
              label="Experience Level"
              value={level}
              onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
          </div>
          <Input
            label="Needed Skills (comma-separated)"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="ESP32, KiCad, React, PyTorch"
          />
        </div>
      </Modal>
    </div>
  );
}
