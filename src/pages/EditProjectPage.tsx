import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Save } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton, Textarea } from '../components/ui';
import { OptionalBomBuilder } from '../components/engine/OptionalBomBuilder';
import { useAuth } from '../features/auth/useAuth';
import { DynamicFormRenderer } from '../features/engine/DynamicFormRenderer';
import { fetchFieldsForProjectType } from '../features/engine/fieldConfigs';
import {
  buildDynamicZodSchema,
  DynamicFieldValue,
  DynamicValuesMap,
  getDefaultValueForField,
  sanitizeBomRows,
} from '../features/engine/schemaBuilder';
import { getCategories, getProjectTypes } from '../features/projects/projectService';
import { supabase } from '../lib/supabase';
import { BomItem, DifficultyLevel, ProjectTypeField } from '../lib/types';

interface EditableProjectRow {
  id: string;
  slug: string;
  author_id: string;
  category_id: string;
  project_type_id: string;
  title: string;
  summary: string;
  description: string;
  difficulty: DifficultyLevel;
  live_url: string | null;
  repo_url: string | null;
}

export function EditProjectPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { user, isLoading: authLoading, isConfigured } = useAuth();
  const navigate = useNavigate();

  const categories = getCategories();
  const projectTypes = getProjectTypes();

  const [project, setProject] = useState<EditableProjectRow | null>(null);
  const [fields, setFields] = useState<ProjectTypeField[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [liveUrl, setLiveUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [dynamicValues, setDynamicValues] = useState<DynamicValuesMap>({});
  const [bomRows, setBomRows] = useState<BomItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isConfigured || !supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    supabase
      .from('projects')
      .select('id, slug, author_id, category_id, project_type_id, title, summary, description, difficulty, live_url, repo_url')
      .eq('slug', slug)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error || !data) {
          setProject(null);
          setLoading(false);
          return;
        }
        const row = data as EditableProjectRow;
        setProject(row);
        setTitle(row.title);
        setSummary(row.summary);
        setDescription(row.description);
        setCategoryId(row.category_id);
        setDifficulty(row.difficulty);
        setLiveUrl(row.live_url ?? '');
        setRepoUrl(row.repo_url ?? '');

        const pt = projectTypes.find((t) => t.id === row.project_type_id) ?? projectTypes[0];
        if (pt) {
          const loadedFields = await fetchFieldsForProjectType(pt);
          setFields(loadedFields);
          const defaults: DynamicValuesMap = {};
          for (const f of loadedFields) {
            defaults[f.field_key] = getDefaultValueForField(f);
          }

          const { data: pfvData } = await supabase!
            .from('project_field_values')
            .select('field_id, value_text, value_number, value_boolean, value_json')
            .eq('project_id', row.id);

          if (pfvData) {
            for (const pfv of pfvData) {
              const matched = loadedFields.find((f) => f.id === pfv.field_id);
              if (!matched) continue;
              const val =
                pfv.value_json ?? pfv.value_boolean ?? pfv.value_number ?? pfv.value_text ?? '';
              defaults[matched.field_key] = val as DynamicFieldValue;
              if (matched.field_key === 'bom_table' && Array.isArray(val)) {
                setBomRows(val as BomItem[]);
              }
            }
          }
          try {
            const localBom = localStorage.getItem(`netlistlab_bom_${row.id}`);
            if (localBom) {
              const parsedBom = JSON.parse(localBom) as BomItem[];
              if (Array.isArray(parsedBom) && parsedBom.length > 0) {
                setBomRows(parsedBom);
              }
            }
          } catch {
            // Ignore storage errors
          }
          setDynamicValues(defaults);
        }
        setLoading(false);
      });
  }, [slug, user, isConfigured, projectTypes]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Sign in to edit projects"
          description="Only authenticated project authors can edit their own projects."
          action={
            <Link to="/login">
              <Button>Log in</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (!project || project.author_id !== user.id) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Project not found or access denied"
          description="You can only edit projects that you authored."
          action={
            <Link to="/dashboard">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Dashboard
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !project) return;
    setStatusError(null);
    setStatusSuccess(null);

    const dynamicSchema = buildDynamicZodSchema(fields);
    const parsed = dynamicSchema.safeParse(dynamicValues);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'dynamic');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setStatusError('Please fix the highlighted validation errors.');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('projects')
      .update({
        title: title.trim(),
        summary: summary.trim(),
        description: description.trim(),
        category_id: categoryId,
        difficulty,
        live_url: liveUrl.trim() || null,
        repo_url: repoUrl.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', project.id)
      .eq('author_id', user!.id);

    const cleanedBom = sanitizeBomRows(bomRows);
    try {
      localStorage.setItem(`netlistlab_bom_${project.id}`, JSON.stringify(cleanedBom));
    } catch {
      // Ignore storage errors
    }

    const bomField = fields.find((f) => f.field_key === 'bom_table');
    if (bomField) {
      await supabase
        .from('project_field_values')
        .upsert(
          {
            project_id: project.id,
            field_id: bomField.id,
            value_json: cleanedBom,
          },
          { onConflict: 'project_id,field_id' },
        );
    }

    setSaving(false);

    if (error) {
      setStatusError('Unable to save changes. Please verify your permissions and input.');
      return;
    }

    setStatusSuccess('Project updated! Redirecting to dashboard...');
    setTimeout(() => navigate('/dashboard'), 1000);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Dashboard
      </Link>

      <div className="mt-4 border-b border-border pb-6">
        <Badge variant="primary">Universal Project Engine</Badge>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Edit Project</h1>
      </div>

      {statusError && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusError}</span>
        </div>
      )}

      {statusSuccess && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusSuccess}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="mt-8 space-y-6">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Core Information</h2>
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea label="Summary" required rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
          <Textarea label="Description" required rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Live URL" type="url" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} />
            <Input label="Repository URL" type="url" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} />
          </div>
        </Card>

        <DynamicFormRenderer
          fields={fields}
          values={dynamicValues}
          errors={errors}
          onChange={(k, v) => setDynamicValues((prev) => ({ ...prev, [k]: v }))}
        />

        <OptionalBomBuilder rows={bomRows} onChange={setBomRows} />

        <div className="flex justify-end">
          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
