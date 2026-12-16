import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Eye,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { BlockDetailView } from '../components/engine/BlockDetailView';
import { BlockFormFields } from '../components/engine/BlockFormFields';
import { CoverImageUploader } from '../components/engine/CoverImageUploader';
import { InteractiveEmbedViewer } from '../components/engine/InteractiveEmbedViewer';
import { OptionalBomBuilder } from '../components/engine/OptionalBomBuilder';
import { ProjectMediaUploader } from '../components/engine/ProjectMediaUploader';
import { ProjectVideoSection } from '../components/engine/ProjectVideoSection';
import { Badge, Button, Card, Input, Select, Textarea } from '../components/ui';
import {
  BUDGET_OPTIONS,
  BudgetTier,
  calculateProjectQualityScore,
  CATEGORY_ENGINE_SCHEMAS,
  FEEDBACK_FOCUS_OPTIONS,
  FeedbackFocus,
  getDefaultValueForBlock,
} from '../config/project-engine';
import { aiService } from '../features/ai/aiService';
import { useAuth } from '../features/auth/useAuth';
import {
  sanitizeBomRows,
  universalMetadataSchema,
  validateEngineBlocks,
} from '../features/engine/schemaBuilder';
import { getCategories } from '../features/projects/projectService';
import { parseEmbedUrl } from '../lib/embed-parser';
import { trackEvent } from '../lib/analytics';
import { isValidImageSrc } from '../lib/image-upload';
import {
  extractUrlsFromText,
  sanitizeTextInput,
  scanForLeakedSecrets,
  scanProjectUrls,
  type ProjectUrlEntry,
} from '../lib/security';
import { supabase } from '../lib/supabase';
import { BomItem, DifficultyLevel, ProjectMediaItem } from '../lib/types';
import { isValidHttpUrl, optionalSafeHttpUrlSchema } from '../lib/validation';

const commonSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  summary: z.string().trim().min(20, 'Summary must be at least 20 characters.').max(300),
  description: z.string().trim().min(20, 'Description must be at least 20 characters.'),
  categoryId: z.string().min(1, 'Please select a category.'),
  coverImageUrl: z
    .string()
    .trim()
    .refine((val) => val === '' || isValidImageSrc(val), {
      message: 'Cover image must be a valid URL or uploaded image.',
    }),
  liveUrl: optionalSafeHttpUrlSchema,
  repoUrl: optionalSafeHttpUrlSchema,
});

const engineCategories = Object.values(CATEGORY_ENGINE_SCHEMAS);

export function SubmitProjectPage() {
  const { user, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const dbCategories = getCategories();
  const [selectedSchemaSlug, setSelectedSchemaSlug] = useState<string>(
    engineCategories[0]?.slug ?? 'ai-websites-apps',
  );
  const activeSchema = CATEGORY_ENGINE_SCHEMAS[selectedSchemaSlug] ?? engineCategories[0]!;

  // Core project fields
  const [title, setTitle] = useState(() => searchParams.get('title') ?? '');
  const [summary, setSummary] = useState(() => searchParams.get('summary') ?? '');
  const [description, setDescription] = useState(() => searchParams.get('description') ?? '');
  const [categoryId, setCategoryId] = useState(
    () => searchParams.get('categoryId') ?? dbCategories[0]?.id ?? '',
  );
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');

  // Universal metadata fields
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(() => {
    const d = searchParams.get('difficulty');
    return d === 'beginner' || d === 'intermediate' || d === 'advanced' ? d : 'intermediate';
  });
  const [estimatedBuildTime, setEstimatedBuildTime] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState<BudgetTier>('Free');
  const [isOpenSource, setIsOpenSource] = useState(true);
  const [lookingForCollaborators, setLookingForCollaborators] = useState(false);
  const [roleInput, setRoleInput] = useState('');
  const [openRolesNeeded, setOpenRolesNeeded] = useState<string[]>([]);
  const [feedbackFocus, setFeedbackFocus] = useState<FeedbackFocus>('General Feedback');
  const [coBuilders, setCoBuilders] = useState<Array<{ name: string; role: string }>>([]);
  const [remixedFrom, setRemixedFrom] = useState(() => searchParams.get('remixedFrom') ?? '');

  // Dynamic category blocks & steps
  const [blockValues, setBlockValues] = useState<Record<string, unknown>>({});
  const [bomRows, setBomRows] = useState<BomItem[]>([]);
  const [mediaGallery, setMediaGallery] = useState<ProjectMediaItem[]>([]);
  const [videoType, setVideoType] = useState<'embed' | 'upload' | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [steps, setSteps] = useState<Array<{ title: string; content: string }>>([
    { title: '', content: '' },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [embedPreviewOpen, setEmbedPreviewOpen] = useState(false);

  const detectedEmbed = useMemo(() => parseEmbedUrl(liveUrl), [liveUrl]);

  // Track submit funnel start once on mount
  useEffect(() => {
    trackEvent('funnel_step', 'submit_started', '/submit');
  }, []);

  // Initialize default block values whenever selected engine category changes
  useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const block of activeSchema.blocks) {
      defaults[block.id] = getDefaultValueForBlock(block);
    }
    setBlockValues(defaults);
    setErrors({});
  }, [activeSchema]);

  function handleBlockChange(blockId: string, value: unknown) {
    setBlockValues((prev) => ({ ...prev, [blockId]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[blockId];
      return next;
    });
  }

  function addOpenRole() {
    const trimmed = roleInput.trim();
    if (!trimmed || openRolesNeeded.includes(trimmed)) return;
    setOpenRolesNeeded((prev) => [...prev, trimmed]);
    setRoleInput('');
  }

  // Live Quality Score calculation
  const qualityScore = useMemo(() => {
    const hasEmbedUrl = activeSchema.blocks.some((b) => {
      if (b.type !== 'embed_viewer') return false;
      const val = blockValues[b.id] as { url?: string } | undefined;
      return Boolean(val?.url && isValidHttpUrl(val.url));
    });

    const hasSpecsOrBom = activeSchema.blocks.some((b) => {
      if (b.type !== 'key_value_specs' && b.type !== 'structured_table') return false;
      const val = blockValues[b.id];
      if (!Array.isArray(val)) return false;
      return val.some((row) =>
        Object.values(row as Record<string, string>).some((v) => String(v).trim().length > 0),
      );
    });

    const hasDocsOrAccordion =
      description.trim().length >= 40 ||
      activeSchema.blocks.some((b) => {
        if (b.type !== 'markdown_field' && b.type !== 'accordion_list') return false;
        const val = blockValues[b.id];
        if (typeof val === 'string') return val.trim().length >= 20;
        if (Array.isArray(val)) return val.length > 0;
        return false;
      });

    return calculateProjectQualityScore({
      hasCoverImage: Boolean(coverImageUrl.trim() && isValidHttpUrl(coverImageUrl)),
      hasLiveDemoOrVideo: Boolean((liveUrl.trim() && isValidHttpUrl(liveUrl)) || hasEmbedUrl),
      hasBomOrTechStack: hasSpecsOrBom,
      hasDocsOrTroubleshooting: hasDocsOrAccordion,
      hasSourceLink: Boolean(repoUrl.trim() && isValidHttpUrl(repoUrl)),
    });
  }, [activeSchema, blockValues, coverImageUrl, liveUrl, repoUrl, description]);

  async function handleSubmit(status: 'draft' | 'pending_review') {
    setSubmitError(null);
    setSubmitSuccess(null);

    const commonParsed = commonSchema.safeParse({
      title,
      summary,
      description,
      categoryId,
      coverImageUrl,
      liveUrl,
      repoUrl,
    });

    const metaParsed = universalMetadataSchema.safeParse({
      difficulty,
      estimatedBuildTime,
      estimatedBudget,
      isOpenSource,
      lookingForCollaborators,
      openRolesNeeded,
      feedbackFocus,
      coBuilders: coBuilders.filter((c) => c.name.trim() || c.role.trim()),
      remixedFrom,
    });

    const blockErrors = validateEngineBlocks(activeSchema.blocks, blockValues);
    const nextErrors: Record<string, string> = { ...blockErrors };

    if (!commonParsed.success) {
      for (const issue of commonParsed.error.issues) {
        const key = String(issue.path[0] ?? 'common');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (!metaParsed.success) {
      for (const issue of metaParsed.error.issues) {
        const key = String(issue.path[0] ?? 'metadata');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('Please fix the highlighted validation errors before continuing.');
      return;
    }

    // Secret / Leak Guard across text fields
    const textToScan = [
      title,
      summary,
      description,
      videoCaption,
      JSON.stringify(blockValues),
      JSON.stringify(bomRows),
      JSON.stringify(steps),
    ].join('\n');
    const secretScan = scanForLeakedSecrets(textToScan);
    if (secretScan.hasSecrets) {
      const summaryList = secretScan.findings
        .map((f) => `${f.type} (${f.maskedMatch})`)
        .join(', ');
      setSubmitError(
        `Security Guard: Detected potential secret(s) in your submission — ${summaryList}. Remove sensitive keys before publishing.`,
      );
      return;
    }

    // Pre-flight URL & XSS security scan
    const cleanTitle = sanitizeTextInput(commonParsed.data!.title, 120);
    const cleanSummary = sanitizeTextInput(commonParsed.data!.summary, 300);
    const cleanDescription = sanitizeTextInput(commonParsed.data!.description, 20000);

    const urlsToScan: ProjectUrlEntry[] = [];
    if (commonParsed.data!.repoUrl?.trim()) {
      urlsToScan.push({ label: 'Repository URL', url: commonParsed.data!.repoUrl.trim(), type: 'repo' });
    }
    if (commonParsed.data!.liveUrl?.trim()) {
      urlsToScan.push({ label: 'Live / Demo URL', url: commonParsed.data!.liveUrl.trim(), type: 'general' });
    }
    if (videoUrl.trim()) {
      urlsToScan.push({
        label: 'Demo Video URL',
        url: videoUrl.trim(),
        type: videoType === 'embed' ? 'video' : 'general',
      });
    }
    for (const simKey of ['simulator_embed', 'live_preview_embed']) {
      const embedObj = blockValues[simKey] as { url?: string } | undefined;
      if (embedObj?.url?.trim()) {
        urlsToScan.push({
          label: simKey === 'simulator_embed' ? 'Simulator URL' : 'Live Preview Embed URL',
          url: embedObj.url.trim(),
          type: simKey === 'simulator_embed' ? 'simulation' : 'general',
        });
      }
    }
    for (const extracted of extractUrlsFromText(cleanDescription)) {
      urlsToScan.push({ label: 'Description URL', url: extracted, type: 'general' });
    }
    const cleanBomRows = sanitizeBomRows(bomRows);
    cleanBomRows.forEach((row, idx) => {
      if (row.link?.trim()) {
        urlsToScan.push({ label: `BOM Item #${idx + 1} link`, url: row.link.trim(), type: 'general' });
      }
    });

    const preflightUrlScan = await scanProjectUrls(urlsToScan);
    if (!preflightUrlScan.safe || preflightUrlScan.blockedReason) {
      setSubmitError(preflightUrlScan.blockedReason ?? 'Submission blocked by link security scanner.');
      return;
    }

    if (!isConfigured || !supabase) {
      setSubmitError(
        `Validation passed (Quality Score: ${qualityScore.total}%)! Connect your Supabase project in .env to persist submissions.`,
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
        title: cleanTitle,
        summary: cleanSummary,
        description: cleanDescription,
        categoryId: commonParsed.data!.categoryId,
        projectTypeId: selectedSchemaSlug,
        difficulty: metaParsed.data!.difficulty,
        liveUrl: commonParsed.data!.liveUrl,
        repoUrl: commonParsed.data!.repoUrl,
        status,
        fieldValues: {
          ...blockValues,
          bom_table: cleanBomRows,
          universal_metadata: {
            ...metaParsed.data,
            interactiveEmbed: detectedEmbed ?? undefined,
            bom: cleanBomRows,
            mediaGallery,
            videoType: videoUrl ? videoType : null,
            videoUrl: videoUrl || null,
            videoCaption: videoUrl && videoCaption.trim() ? sanitizeTextInput(videoCaption, 300) : null,
          },
          cover_image_url: commonParsed.data!.coverImageUrl,
        },
        steps: steps
          .filter((s) => s.title.trim() && s.content.trim())
          .map((s, idx) => ({
            step_number: idx + 1,
            title: sanitizeTextInput(s.title, 140),
            content: sanitizeTextInput(s.content, 8000),
          })),
      },
    });

    setIsSubmitting(false);

    if (error || !data?.project) {
      let serverMsg = data?.error as string | undefined;
      if (!serverMsg && error && typeof (error as { context?: Response }).context?.json === 'function') {
        try {
          const errJson = (await (error as { context: Response }).context.json()) as {
            error?: string;
            fieldErrors?: Record<string, string>;
          };
          serverMsg = errJson.error;
          if (errJson.fieldErrors) {
            setErrors((prev) => ({ ...prev, ...errJson.fieldErrors }));
          }
        } catch {
          // Ignore JSON parse failure
        }
      }
      setSubmitError(serverMsg ?? error?.message ?? 'Failed to submit project. Please try again.');
      return;
    }

    const isAutoApproved = data.project.moderation_status === 'approved';

    if (status === 'draft') {
      setSubmitSuccess('Draft saved! Redirecting to your dashboard...');
      setTimeout(() => navigate('/dashboard'), 1200);
    } else if (isAutoApproved && data.project.slug) {
      trackEvent('funnel_step', 'submit_completed', '/submit');
      setSubmitSuccess('Security scan passed! Your project is live — redirecting...');
      setTimeout(() => navigate(`/projects/${data.project.slug}`), 1000);
    } else {
      trackEvent('funnel_step', 'submit_completed', '/submit');
      setSubmitSuccess('Project submitted for manual security review! Redirecting to your dashboard...');
      setTimeout(() => navigate('/dashboard'), 1200);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">NetlistLab · Universal Project Engine</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Submit a Project to NetlistLab
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Choose a category schema to dynamically load its specifications, BOM tables, embeds, and documentation blocks.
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
        <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          <span>
            You are previewing the Universal Project Engine. Log in to save drafts or submit for review.
          </span>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Log in
            </Button>
          </Link>
        </div>
      )}

      {submitError && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitSuccess}</span>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Editor or Preview */}
        <div className="lg:col-span-2">
          {previewMode ? (
            <div className="space-y-6">
              <Card padding="lg" className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">{activeSchema.name}</Badge>
                  <Badge variant="warning" className="capitalize">{difficulty}</Badge>
                  <Badge variant="neutral">{estimatedBudget}</Badge>
                  {isOpenSource && <Badge variant="success">Open Source</Badge>}
                  <Badge variant="neutral">{feedbackFocus}</Badge>
                </div>
                <h2 className="text-2xl font-bold text-foreground">
                  {title || 'Untitled Project'}
                </h2>
                <p className="text-base text-foreground-secondary">
                  {summary || 'No summary provided yet.'}
                </p>
                <p className="whitespace-pre-line border-t border-border pt-4 text-sm text-foreground-secondary">
                  {description || 'No description provided yet.'}
                </p>
              </Card>

              <BlockDetailView blocks={activeSchema.blocks} values={blockValues} />
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit('pending_review');
              }}
              className="space-y-6"
              noValidate
            >
              {/* Category Schema & Core Info */}
              <Card padding="lg" className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-foreground">Core Information</h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Engine Category Schema"
                    name="engineSchema"
                    required
                    value={selectedSchemaSlug}
                    onChange={(e) => setSelectedSchemaSlug(e.target.value)}
                    options={engineCategories.map((c) => ({ value: c.slug, label: c.name }))}
                    helperText={activeSchema.description}
                  />
                  <Select
                    label="Discovery Category"
                    name="categoryId"
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    options={dbCategories.map((c) => ({ value: c.id, label: c.name }))}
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
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you built, why you built it, and how it works..."
                  error={errors.description}
                />

                <CoverImageUploader
                  value={coverImageUrl}
                  onChange={setCoverImageUrl}
                  userId={user?.id}
                  suggestedThumbnailUrl={detectedEmbed?.thumbnailUrl}
                  previewTitle={title}
                  previewCategory={dbCategories.find((c) => c.id === categoryId)?.name}
                  error={errors.coverImageUrl}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Input
                      label="Simulator or Live Demo URL (Optional)"
                      name="liveUrl"
                      type="url"
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="https://wokwi.com/projects/... or https://your-demo.vercel.app"
                      helperText="Paste a public Wokwi, Tinkercad Circuits, CircuitVerse, or live website link."
                      error={errors.liveUrl}
                    />
                    {detectedEmbed && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <Badge variant={detectedEmbed.isEmbeddable ? 'success' : 'neutral'}>
                            <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                            {detectedEmbed.label} Detected
                          </Badge>
                          <button
                            type="button"
                            onClick={() => setEmbedPreviewOpen((prev) => !prev)}
                            className="font-medium text-primary hover:underline"
                          >
                            {embedPreviewOpen ? 'Hide Preview' : 'Preview Embed'}
                          </button>
                        </div>
                        {(detectedEmbed.provider === 'wokwi' ||
                          detectedEmbed.provider === 'tinkercad') && (
                          <p className="text-[11px] text-muted">
                            Make sure your Wokwi/Tinkercad project is set to Public so visitors can run it.
                          </p>
                        )}
                        {embedPreviewOpen && (
                          <InteractiveEmbedViewer
                            url={liveUrl}
                            title="Live Embed Preview"
                            defaultRunning
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <Input
                    label="Source Repository URL"
                    name="repoUrl"
                    type="url"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/user/repo"
                    error={errors.repoUrl}
                  />
                </div>
              </Card>

              {/* Universal Metadata */}
              <Card padding="lg" className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-[#DC2626] dark:bg-[#F43F5E]" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-foreground">Universal Metadata &amp; Collaboration</h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                  <Input
                    label="Estimated Build Time"
                    value={estimatedBuildTime}
                    onChange={(e) => setEstimatedBuildTime(e.target.value)}
                    placeholder="e.g., 12 hours / 2 weekends"
                  />
                  <Select
                    label="Estimated Budget"
                    value={estimatedBudget}
                    onChange={(e) => setEstimatedBudget(e.target.value as BudgetTier)}
                    options={BUDGET_OPTIONS.map((b) => ({ value: b, label: b }))}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Feedback Focus"
                    value={feedbackFocus}
                    onChange={(e) => setFeedbackFocus(e.target.value as FeedbackFocus)}
                    options={FEEDBACK_FOCUS_OPTIONS.map((f) => ({ value: f, label: f }))}
                  />
                  <Input
                    label="Remixed From (Optional)"
                    value={remixedFrom}
                    onChange={(e) => setRemixedFrom(e.target.value)}
                    placeholder="Project slug or https://... URL"
                    error={errors.remixedFrom}
                  />
                </div>

                <div className="flex flex-wrap gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={isOpenSource}
                      onChange={(e) => setIsOpenSource(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-btn-primary"
                    />
                    Open Source Project
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={lookingForCollaborators}
                      onChange={(e) => setLookingForCollaborators(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-btn-primary"
                    />
                    Looking for Collaborators
                  </label>
                </div>

                {lookingForCollaborators && (
                  <div className="space-y-2 rounded-lg border border-border bg-surface-subtle p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Open Roles Needed
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={roleInput}
                        onChange={(e) => setRoleInput(e.target.value)}
                        placeholder="e.g., React Dev, PCB Layout"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addOpenRole();
                          }
                        }}
                      />
                      <Button variant="outline" size="sm" onClick={addOpenRole}>
                        Add Role
                      </Button>
                    </div>
                    {openRolesNeeded.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {openRolesNeeded.map((role) => (
                          <Badge key={role} variant="primary" className="gap-1">
                            {role}
                            <button
                              type="button"
                              onClick={() =>
                                setOpenRolesNeeded((prev) => prev.filter((r) => r !== role))
                              }
                              aria-label={`Remove ${role}`}
                              className="ml-1 hover:text-red-500"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Co-Builders / Team Credits */}
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground-secondary">
                      Co-Builders / Team Credits
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setCoBuilders((prev) => [...prev, { name: '', role: '' }])}
                    >
                      Add Teammate
                    </Button>
                  </div>
                  {coBuilders.map((cb, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <Input
                          placeholder="Name or @username"
                          value={cb.name}
                          onChange={(e) => {
                            const next = [...coBuilders];
                            next[idx] = { ...cb, name: e.target.value };
                            setCoBuilders(next);
                          }}
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <Input
                          placeholder="Role (e.g., Firmware, UI Design)"
                          value={cb.role}
                          onChange={(e) => {
                            const next = [...coBuilders];
                            next[idx] = { ...cb, role: e.target.value };
                            setCoBuilders(next);
                          }}
                        />
                      </div>
                      <div className="flex items-center sm:col-span-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setCoBuilders((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-muted" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Dynamic Category Blocks */}
              <BlockFormFields
                blocks={activeSchema.blocks.filter((b) => b.id !== 'bom_table')}
                values={blockValues}
                errors={errors}
                onChange={handleBlockChange}
              />

              {/* Optional Collapsible BOM Builder */}
              <OptionalBomBuilder
                rows={bomRows}
                onChange={(nextRows) => {
                  setBomRows(nextRows);
                  handleBlockChange('bom_table', sanitizeBomRows(nextRows));
                }}
                autoExpand={
                  selectedSchemaSlug === 'arduino-rpi-mcu' ||
                  selectedSchemaSlug === 'robotics' ||
                  categoryId === 'cat-eng' ||
                  categoryId === 'cat-robotics'
                }
                error={errors.bom_table}
              />

              {/* Categorized Media Gallery Uploader */}
              <ProjectMediaUploader
                items={mediaGallery}
                onChange={setMediaGallery}
                userId={user?.id}
              />

              {/* Optional Demo Video */}
              <ProjectVideoSection
                videoType={videoType}
                videoUrl={videoUrl}
                videoCaption={videoCaption}
                onChange={({ videoType: nextType, videoUrl: nextUrl, videoCaption: nextCaption }) => {
                  setVideoType(nextType);
                  setVideoUrl(nextUrl);
                  setVideoCaption(nextCaption);
                }}
              />

              {/* Build Steps */}
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      Build / Implementation Steps
                    </h2>
                    <p className="text-xs text-muted">
                      Optional step-by-step instructions for readers.
                    </p>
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
                  <div key={idx} className="space-y-3 rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Step {idx + 1}
                      </span>
                      {steps.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-muted" />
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

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <AiAssistantPanel
                  title="AI Project Reviewer"
                  description="Check for missing documentation sections or clarity improvements before submitting."
                  actionLabel="Review Draft"
                  onRun={() =>
                    aiService.reviewProject({
                      title,
                      summary,
                      description,
                      fields: blockValues,
                    })
                  }
                />
                <AiAssistantPanel
                  title="AI Documentation Assistant"
                  description="Generate a structured README / technical explanation outline from your draft."
                  actionLabel="Draft Docs"
                  onRun={() => aiService.draftDocs({ title, summary, description })}
                />
              </div>

              <div className="flex flex-col items-end justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
                <p className="text-xs text-muted">
                  By publishing, you confirm your project and media (up to 100 MB) follow
                  NetlistLab&apos;s{' '}
                  <Link to="/terms" className="font-medium text-primary hover:underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="font-medium text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <Button
                    variant="outline"
                    isLoading={isSubmitting}
                    onClick={() => handleSubmit('draft')}
                  >
                    Save as Draft
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    isLoading={isSubmitting}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Submit for Review
                  </Button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Sticky Live Quality Score Sidebar */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 space-y-4">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Project Quality Score</h2>
                <span className="text-xl font-bold text-primary">{qualityScore.total}%</span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-[#0069FD] transition-all duration-300"
                  style={{ width: `${qualityScore.total}%` }}
                />
              </div>

              <p className="text-xs text-muted">
                Complete all 5 engineering documentation pillars for maximum visibility and recruiter trust.
              </p>

              <ul className="space-y-2.5 border-t border-border pt-3 text-sm">
                {qualityScore.items.map((item) => (
                  <li key={item.label} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      {item.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-muted" />
                      )}
                      <span
                        className={
                          item.completed ? 'font-medium text-foreground' : 'text-foreground-secondary'
                        }
                      >
                        {item.label}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-muted">+{item.points}%</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </aside>
      </div>
    </div>
  );
}
