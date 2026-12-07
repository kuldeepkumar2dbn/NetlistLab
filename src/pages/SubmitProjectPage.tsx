import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { Badge, Button, Card, Input, Select, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/AuthContext';
import { DynamicDetailRenderer } from '../features/engine/DynamicDetailRenderer';
import { DynamicFormRenderer } from '../features/engine/DynamicFormRenderer';
import {
  fetchFieldsForProjectType,
  fetchProjectTypes,
} from '../features/engine/fieldConfigs';
import {
  buildDynamicZodSchema,
  DynamicFieldValue,
  DynamicValuesMap,
  getDefaultValueForField,
} from '../features/engine/schemaBuilder';
import { getCategories } from '../features/projects/projectService';
import { supabase } from '../lib/supabase';
import { DifficultyLevel, ProjectType, ProjectTypeField } from '../lib/types';
import { optionalSafeHttpUrlSchema } from '../lib/validation';

const commonSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  summary: z.string().trim().min(20, 'Summary must be at least 20 characters.').max(300),
  description: z.string().trim().min(20, 'Description must be at least 20 characters.'),
  categoryId: z.string().min(1, 'Please select a category.'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  liveUrl: optionalSafeHttpUrlSchema,
  repoUrl: optionalSafeHttpUrlSchema,
});

export function SubmitProjectPage() {
  const { user, isConfigured } = useAuth();
  const navigate = useNavigate();

  const categories = getCategories();
  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [selectedType, setSelectedType] = useState<ProjectType | null>(null);
  const [typeFields, setTypeFields] = useState<ProjectTypeField[]>([]);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [liveUrl, setLiveUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');

  const [dynamicValues, setDynamicValues] = useState<DynamicValuesMap>({});
  const [steps, setSteps] = useState<Array<{ title: string; content: string }>>([
    { title: '', content: '' },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    fetchProjectTypes().then((types) => {
      setProjectTypes(types);
      if (types[0]) {
        setSelectedType(types[0]);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedType) return;
    fetchFieldsForProjectType(selectedType).then((fields) => {
      setTypeFields(fields);
      const defaults: DynamicValuesMap = {};
      for (const f of fields) {
        defaults[f.field_key] = getDefaultValueForField(f);
      }
      setDynamicValues(defaults);
      setErrors({});
    });
  }, [selectedType]);

  const dynamicSchema = useMemo(() => buildDynamicZodSchema(typeFields), [typeFields]);

  function handleDynamicChange(fieldKey: string, value: DynamicFieldValue) {
    setDynamicValues((prev) => ({ ...prev, [fieldKey]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }

  async function handleSubmit(status: 'draft' | 'pending_review') {
    setSubmitError(null);
    setSubmitSuccess(null);

    const commonParsed = commonSchema.safeParse({
      title,
      summary,
      description,
      categoryId,
      difficulty,
      liveUrl,
      repoUrl,
    });

    const dynamicParsed = dynamicSchema.safeParse(dynamicValues);
    const nextErrors: Record<string, string> = {};

    if (!commonParsed.success) {
      for (const issue of commonParsed.error.issues) {
        const key = String(issue.path[0] ?? 'common');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (!dynamicParsed.success) {
      for (const issue of dynamicParsed.error.issues) {
        const key = String(issue.path[0] ?? 'dynamic');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('Please fix the highlighted validation errors before continuing.');
      return;
    }

    if (!isConfigured || !supabase) {
      setSubmitError(
        'Validation passed! Connect your Supabase project in .env to persist submissions to the database.',
      );
      return;
    }

    if (!user) {
      setSubmitError('You must be logged in to submit a project.');
      return;
    }

    setIsSubmitting(true);
    const { data, error } = await supabase.functions.invoke('submit-project', {
      body: {
        title: commonParsed.data!.title,
        summary: commonParsed.data!.summary,
        description: commonParsed.data!.description,
        categoryId: commonParsed.data!.categoryId,
        projectTypeId: selectedType?.id,
        difficulty: commonParsed.data!.difficulty,
        liveUrl: commonParsed.data!.liveUrl,
        repoUrl: commonParsed.data!.repoUrl,
        status,
        fieldValues: dynamicParsed.data,
        steps: steps
          .filter((s) => s.title.trim() && s.content.trim())
          .map((s, idx) => ({
            step_number: idx + 1,
            title: s.title.trim(),
            content: s.content.trim(),
          })),
      },
    });

    setIsSubmitting(false);

    if (error || !data?.project) {
      setSubmitError(error?.message ?? 'Failed to submit project. Please try again.');
      return;
    }

    setSubmitSuccess(
      status === 'draft'
        ? 'Draft saved! Redirecting to your dashboard...'
        : 'Project submitted for admin review! Redirecting to your dashboard...',
    );
    setTimeout(() => navigate('/dashboard'), 1200);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Universal Project Engine</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Submit a Project
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select your project type and the form will adapt automatically to its required specifications.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPreviewMode((p) => !p)}
          leftIcon={previewMode ? <Pencil className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        >
          {previewMode ? 'Back to Editor' : 'Preview Details'}
        </Button>
      </div>

      {!user && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span>
            You are previewing the Universal Project Form. Log in to save drafts or submit for review.
          </span>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Log in
            </Button>
          </Link>
        </div>
      )}

      {submitError && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {previewMode ? (
        <div className="mt-8 space-y-6">
          <Card padding="lg">
            <div className="flex flex-wrap gap-2">
              <Badge variant="primary">{selectedType?.name ?? 'Project'}</Badge>
              <Badge variant="warning" className="capitalize">{difficulty}</Badge>
            </div>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">
              {title || 'Untitled Project'}
            </h2>
            <p className="mt-2 text-base text-slate-600">{summary || 'No summary provided yet.'}</p>
            <p className="mt-4 whitespace-pre-line border-t border-slate-100 pt-4 text-sm text-slate-700">
              {description || 'No description provided yet.'}
            </p>
          </Card>

          <DynamicDetailRenderer fields={typeFields} values={dynamicValues} />
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit('pending_review');
          }}
          className="mt-8 space-y-6"
          noValidate
        >
          {/* Step 1: Project Type & Core Metadata */}
          <Card padding="lg" className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Core Information</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Project Type"
                name="projectType"
                required
                value={selectedType?.id ?? ''}
                onChange={(e) => {
                  const found = projectTypes.find((t) => t.id === e.target.value) ?? null;
                  setSelectedType(found);
                }}
                options={projectTypes.map((t) => ({ value: t.id, label: t.name }))}
                helperText={selectedType?.description ?? undefined}
              />

              <Select
                label="Category"
                name="categoryId"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                error={errors.categoryId}
              />
            </div>

            <Input
              label="Project Title"
              name="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., ESP32 Solar Weather Station"
              error={errors.title}
            />

            <Textarea
              label="Short Summary"
              name="summary"
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="A concise 1–2 sentence overview shown on project cards (20–300 chars)."
              error={errors.summary}
            />

            <Textarea
              label="Detailed Description"
              name="description"
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you built, why you built it, and how it works..."
              error={errors.description}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Difficulty Level"
                name="difficulty"
                required
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                options={[
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                ]}
              />
              <Input
                label="Live URL (Optional)"
                name="liveUrl"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://your-demo.com"
                error={errors.liveUrl}
              />
              <Input
                label="Source Repository (Optional)"
                name="repoUrl"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/user/repo"
                error={errors.repoUrl}
              />
            </div>
          </Card>

          {/* Step 2: Configurable Type-Specific Fields */}
          <DynamicFormRenderer
            fields={typeFields}
            values={dynamicValues}
            errors={errors}
            onChange={handleDynamicChange}
          />

          {/* Step 3: Implementation Steps */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Build / Implementation Steps</h2>
                <p className="text-xs text-slate-500">Optional step-by-step instructions for readers.</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setSteps((prev) => [...prev, { title: '', content: '' }])}
              >
                Add Step
              </Button>
            </div>

            {steps.map((step, idx) => (
              <div key={idx} className="space-y-3 rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Step {idx + 1}
                  </span>
                  {steps.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-slate-500" />
                    </Button>
                  )}
                </div>
                <Input
                  placeholder="Step title"
                  value={step.title}
                  onChange={(e) => {
                    const next = [...steps];
                    next[idx] = { ...step, title: e.target.value };
                    setSteps(next);
                  }}
                />
                <Textarea
                  rows={3}
                  placeholder="Step instructions..."
                  value={step.content}
                  onChange={(e) => {
                    const next = [...steps];
                    next[idx] = { ...step, content: e.target.value };
                    setSteps(next);
                  }}
                />
              </div>
            ))}
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              variant="outline"
              isLoading={isSubmitting}
              onClick={() => handleSubmit('draft')}
            >
              Save as Draft
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Submit for Review
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
