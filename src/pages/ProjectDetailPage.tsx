import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Clock,
  Code2,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flag,
  GitFork,
  Share2,
  ShoppingCart,
  Star,
  Terminal,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { BlockDetailView, hasPopulatedBlocks } from '../components/engine/BlockDetailView';
import { BomTableCard } from '../components/engine/BomTableCard';
import { InteractiveEmbedViewer } from '../components/engine/InteractiveEmbedViewer';
import { ProjectVideoPlayer } from '../components/engine/ProjectVideoPlayer';
import { ProjectCard } from '../components/project/ProjectCard';
import { ProjectCommunitySection } from '../components/project/ProjectCommunitySection';
import { ProjectDetailTabs } from '../components/project/ProjectDetailTabs';
import { ProjectMediaGallery } from '../components/project/ProjectMediaGallery';
import { ProjectSectionNav } from '../components/project/ProjectSectionNav';
import {
  BookmarkListsModal,
  EmbedBadgeModal,
  ResumeBulletModal,
} from '../components/project/ProjectUtilityModals';
import { ReportModal } from '../components/project/ReportModal';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { CATEGORY_ENGINE_SCHEMAS } from '../config/project-engine';
import { useAuth } from '../features/auth/useAuth';
import { DynamicFieldValueDisplay } from '../features/engine/DynamicDetailRenderer';
import {
  getBookmarkedIds,
  getSavedBookmarkLists,
  toggleProjectBookmark,
} from '../features/portfolio/portfolioService';
import { getProjectBySlug, getRelatedProjects } from '../features/projects/projectService';
import { recordProjectView } from '../lib/banner-service';
import { isValidHttpUrl } from '../lib/validation';

export function ProjectDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reportOpen, setReportOpen] = useState(false);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [savedLists, setSavedLists] = useState<string[]>([]);

  const project = getProjectBySlug(slug);
  const trackedViewIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!project) return;
    getBookmarkedIds(user?.id).then((ids) => {
      setBookmarked(ids.includes(project.id));
    });
    setSavedLists(getSavedBookmarkLists(project.id));
    if (trackedViewIdRef.current !== project.id) {
      trackedViewIdRef.current = project.id;
      recordProjectView(project.id).catch(() => {});
    }
  }, [project, user?.id]);

  async function handleToggleBookmark() {
    if (!project) return;
    const next = await toggleProjectBookmark(project.id, bookmarked, user?.id);
    setBookmarked(next);
    setBookmarkModalOpen(true);
  }

  function handleRemix() {
    if (!project) return;
    const params = new URLSearchParams({
      remixedFrom: project.slug,
      title: `Remix: ${project.title}`,
      categoryId: project.category.id,
      difficulty: project.difficulty,
    });
    navigate(`/submit?${params.toString()}`);
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Project not found"
          description="This project may be unpublished, removed, or the URL may be incorrect."
          action={
            <Link to="/projects">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Explore Projects
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const related = getRelatedProjects(project, 3);
  const safeLiveUrl = project.live_url && isValidHttpUrl(project.live_url) ? project.live_url : null;
  const safeRepoUrl = project.repo_url && isValidHttpUrl(project.repo_url) ? project.repo_url : null;
  const liveDomain = safeLiveUrl ? new URL(safeLiveUrl).hostname : null;
  const galleryItems = project.thumbnail_url
    ? [{ label: 'Desktop Preview', url: project.thumbnail_url, viewport: 'desktop' as const }]
    : [];

  const engineSchema = project.engine_schema_slug
    ? CATEGORY_ENGINE_SCHEMAS[project.engine_schema_slug]
    : undefined;
  const meta = project.universal_metadata;
  const buildLogs = Array.isArray(project.block_values?.build_timeline)
    ? (project.block_values.build_timeline as Array<{ version: string; date: string; notes: string }>)
    : [];

  const hasBlockEmbed = Boolean(
    (project.block_values?.live_preview_embed as { url?: string } | undefined)?.url ||
      (project.block_values?.simulator_embed as { url?: string } | undefined)?.url,
  );
  const topInteractiveUrl =
    meta?.interactiveEmbed?.originalUrl ?? (!hasBlockEmbed ? safeLiveUrl : null);

  const OVERVIEW_BLOCK_IDS = [
    'what_i_architected',
    'ai_stack_specs',
    'hardware_specs',
    'robotics_specs',
    'software_specs',
    'hardware_troubleshooting',
    'software_faq',
  ];
  const BOM_BLOCK_IDS = ['bom_table', 'sensors_actuators_table'];
  const SCHEMATICS_BLOCK_IDS = [
    'pinout_table',
    'simulator_embed',
    'live_preview_embed',
    'robotics_demo',
    'hardware_file_vault',
  ];
  const BUILD_STEPS_BLOCK_IDS = ['build_timeline', 'software_timeline'];
  const CODE_BLOCK_IDS = ['prompts_rules_vault'];

  const hasEngineBlocks = Boolean(engineSchema && project.block_values);
  const hasBomData =
    Boolean(meta?.bom && meta.bom.length > 0 && !project.block_values?.bom_table) ||
    (hasEngineBlocks && hasPopulatedBlocks(engineSchema!.blocks, project.block_values!, BOM_BLOCK_IDS));
  const hasSchematicsData =
    hasEngineBlocks && hasPopulatedBlocks(engineSchema!.blocks, project.block_values!, SCHEMATICS_BLOCK_IDS);
  const hasBuildStepsData =
    project.steps.length > 0 ||
    (hasEngineBlocks && hasPopulatedBlocks(engineSchema!.blocks, project.block_values!, BUILD_STEPS_BLOCK_IDS));
  const codeTypeFields = project.type_fields.filter((f) => f.field_type === 'code_snippet');
  const nonCodeTypeFields = project.type_fields.filter((f) => f.field_type !== 'code_snippet');
  const hasCodeData =
    Boolean(safeRepoUrl) ||
    codeTypeFields.length > 0 ||
    (hasEngineBlocks && hasPopulatedBlocks(engineSchema!.blocks, project.block_values!, CODE_BLOCK_IDS));
  const hasMediaData =
    Boolean(meta?.videoUrl) ||
    galleryItems.length > 0 ||
    Boolean(meta?.mediaGallery && meta.mediaGallery.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-muted">
        <Link to="/projects" className="hover:text-foreground">
          Explore Projects
        </Link>
        <span>/</span>
        <Link to={`/categories/${project.category.slug}`} className="hover:text-foreground">
          {project.category.name}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-foreground">{project.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{project.project_type.name}</Badge>
              <Badge variant="neutral">{project.category.name}</Badge>
              <Badge variant="warning" className="capitalize">
                {project.difficulty}
              </Badge>
              {meta?.estimatedBuildTime && (
                <Badge variant="neutral">
                  <Clock className="mr-1 h-3 w-3" /> {meta.estimatedBuildTime}
                </Badge>
              )}
              {meta?.estimatedBudget && <Badge variant="neutral">{meta.estimatedBudget}</Badge>}
              {meta?.isOpenSource && <Badge variant="success">Open Source</Badge>}
              {project.isCurated && (
                <Badge variant="primary" className="font-mono text-[11px]">
                  Curated Open Source
                </Badge>
              )}
              {meta?.feedbackFocus && <Badge variant="neutral">{meta.feedbackFocus}</Badge>}
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {project.title}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-foreground-secondary">
                {project.summary}
              </p>
            </div>

            {project.isCurated && (project.originalAuthor || project.sourceRepoUrl) && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-foreground-secondary">
                <span className="font-semibold text-foreground">Curated Open Source</span>
                {project.originalAuthor && (
                  <span>· Credited to {project.originalAuthor}</span>
                )}
                {project.sourceRepoUrl && isValidHttpUrl(project.sourceRepoUrl) && (
                  <a
                    href={project.sourceRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <span>View Original Source</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            {meta?.remixedFrom && (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs text-foreground-secondary">
                <GitFork className="h-3.5 w-3.5 text-primary" />
                <span>Remixed from:</span>
                {isValidHttpUrl(meta.remixedFrom) ? (
                  <a
                    href={meta.remixedFrom}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    Original Project
                  </a>
                ) : (
                  <Link
                    to={`/projects/${meta.remixedFrom}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {meta.remixedFrom}
                  </Link>
                )}
              </div>
            )}

            {meta?.lookingForCollaborators && (
              <div className="rounded-lg border border-border bg-surface-subtle p-3 text-sm">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <Users className="h-4 w-4 text-primary" />
                  <span>Looking for Collaborators</span>
                </div>
                {meta.openRolesNeeded && meta.openRolesNeeded.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {meta.openRolesNeeded.map((role) => (
                      <Badge key={role} variant="primary">{role}</Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                <Link
                  to={`/profile/${project.author.username}`}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                >
                  <User className="h-4 w-4 text-muted" aria-hidden="true" />
                  {project.author.display_name}
                </Link>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-muted" aria-hidden="true" />
                  {new Date(project.published_at).toLocaleDateString()}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
                  {project.rating_avg.toFixed(1)} ({project.rating_count})
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-4 w-4 text-muted" aria-hidden="true" />
                  {project.view_count} views
                </span>
              </div>

              {/* Utility Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={bookmarked || savedLists.length > 0 ? 'primary' : 'outline'}
                  size="sm"
                  leftIcon={<Bookmark className="h-3.5 w-3.5" />}
                  onClick={handleToggleBookmark}
                >
                  {savedLists.length > 0 ? `Saved (${savedLists.length})` : bookmarked ? 'Saved' : 'Save'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => setResumeModalOpen(true)}
                >
                  Resume Bullets
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Share2 className="h-3.5 w-3.5" />}
                  onClick={() => setEmbedModalOpen(true)}
                >
                  Share / Embed
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<GitFork className="h-3.5 w-3.5" />}
                  onClick={handleRemix}
                >
                  Remix
                </Button>
              </div>
            </div>
          </Card>

          <ProjectSectionNav />

          {/* 1. Overview */}
          <section id="overview" className="scroll-mt-32 space-y-6">
            {topInteractiveUrl && !hasBlockEmbed && (
              <InteractiveEmbedViewer
                url={topInteractiveUrl}
                title="Interactive Simulation / Live Preview"
              />
            )}

            <Card padding="lg">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
                <h2 className="text-xl font-semibold text-foreground">Overview</h2>
              </div>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground-secondary">
                {project.description}
              </p>
            </Card>

            {hasEngineBlocks ? (
              <BlockDetailView
                blocks={engineSchema!.blocks}
                values={project.block_values!}
                includeBlockIds={OVERVIEW_BLOCK_IDS}
              />
            ) : (
              nonCodeTypeFields.length > 0 && (
                <Card padding="lg" className="space-y-6">
                  <h2 className="text-xl font-semibold text-foreground">
                    {project.project_type.name} Specifications
                  </h2>
                  {nonCodeTypeFields.map((field) => (
                    <div
                      key={field.field_key}
                      className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0"
                    >
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
                        {field.label}
                      </h3>
                      <DynamicFieldValueDisplay
                        fieldType={field.field_type}
                        value={field.value}
                        fieldKey={field.field_key}
                      />
                    </div>
                  ))}
                </Card>
              )
            )}
          </section>

          {/* 2. Bill of Materials */}
          <section id="bom" className="scroll-mt-32 space-y-6">
            {hasBomData ? (
              <>
                {meta?.bom && meta.bom.length > 0 && !project.block_values?.bom_table && (
                  <BomTableCard items={meta.bom} />
                )}
                {hasEngineBlocks && (
                  <BlockDetailView
                    blocks={engineSchema!.blocks}
                    values={project.block_values!}
                    includeBlockIds={BOM_BLOCK_IDS}
                  />
                )}
              </>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<ShoppingCart className="h-6 w-6" />}
                  title="No Bill of Materials listed"
                  description="Parts, components, and cost estimates will appear here when added by the builder."
                />
              </Card>
            )}
          </section>

          {/* 3. Schematics */}
          <section id="schematics" className="scroll-mt-32 space-y-6">
            {hasSchematicsData ? (
              <BlockDetailView
                blocks={engineSchema!.blocks}
                values={project.block_values!}
                includeBlockIds={SCHEMATICS_BLOCK_IDS}
              />
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<Cpu className="h-6 w-6" />}
                  title="No schematics or pinouts attached"
                  description="Circuit diagrams, pinout tables, CAD files, and live simulators will appear here when provided."
                />
              </Card>
            )}
          </section>

          {/* 4. Build Steps */}
          <section id="build-steps" className="scroll-mt-32 space-y-6">
            {hasBuildStepsData ? (
              <>
                {project.steps.length > 0 && (
                  <Card padding="lg">
                    <div className="flex items-center gap-2.5">
                      <span className="h-5 w-1 rounded-full bg-[#DC2626] dark:bg-[#F43F5E]" aria-hidden="true" />
                      <h2 className="text-xl font-semibold text-foreground">Implementation Steps</h2>
                    </div>
                    <ol className="mt-4 space-y-4">
                      {project.steps.map((step) => (
                        <li key={step.step_number} className="flex gap-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0069FD]/10 text-xs font-bold text-[#0069FD] dark:bg-[#0069FD]/15 dark:text-[#60A5FA]">
                            {step.step_number}
                          </span>
                          <div>
                            <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                            <p className="mt-1 text-sm leading-relaxed text-foreground-secondary">
                              {step.content}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </Card>
                )}
                {hasEngineBlocks && (
                  <BlockDetailView
                    blocks={engineSchema!.blocks}
                    values={project.block_values!}
                    includeBlockIds={BUILD_STEPS_BLOCK_IDS}
                  />
                )}
              </>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<Zap className="h-6 w-6" />}
                  title="No build steps logged yet"
                  description="Step-by-step assembly instructions and build milestones will appear here."
                />
              </Card>
            )}
          </section>

          {/* 5. Code */}
          <section id="code" className="scroll-mt-32 space-y-6">
            {hasCodeData ? (
              <>
                {safeRepoUrl && (
                  <Card padding="lg" className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-xl font-semibold text-foreground">Source Code & Repository</h2>
                      <p className="text-sm text-foreground-secondary">
                        Inspect the firmware, scripts, or application source code for this build.
                      </p>
                    </div>
                    <a href={safeRepoUrl} target="_blank" rel="noopener noreferrer">
                      <Button
                        variant="outline"
                        leftIcon={<Code2 className="h-4 w-4" />}
                        rightIcon={<ExternalLink className="h-4 w-4" />}
                      >
                        View Source Repository
                      </Button>
                    </a>
                  </Card>
                )}
                {codeTypeFields.length > 0 && (
                  <Card padding="lg" className="space-y-6">
                    <h2 className="text-xl font-semibold text-foreground">Code Snippets</h2>
                    {codeTypeFields.map((field) => (
                      <div
                        key={field.field_key}
                        className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0"
                      >
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
                          {field.label}
                        </h3>
                        <DynamicFieldValueDisplay
                          fieldType={field.field_type}
                          value={field.value}
                          fieldKey={field.field_key}
                        />
                      </div>
                    ))}
                  </Card>
                )}
                {hasEngineBlocks && (
                  <BlockDetailView
                    blocks={engineSchema!.blocks}
                    values={project.block_values!}
                    includeBlockIds={CODE_BLOCK_IDS}
                  />
                )}
              </>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<Terminal className="h-6 w-6" />}
                  title="No code files or repository linked"
                  description="Source repositories, firmware snippets, and prompt vaults will appear here when added."
                />
              </Card>
            )}
          </section>

          {/* 6. Media */}
          <section id="media" className="scroll-mt-32 space-y-6">
            {hasMediaData ? (
              <>
                <ProjectVideoPlayer
                  videoType={meta?.videoType}
                  videoUrl={meta?.videoUrl}
                  videoCaption={meta?.videoCaption}
                  title={project.title}
                />
                <ProjectMediaGallery items={galleryItems} gallery={meta?.mediaGallery} />
              </>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<Film className="h-6 w-6" />}
                  title="No media or demo videos uploaded"
                  description="Project screenshots, build photos, and demo videos will appear here."
                />
              </Card>
            )}
          </section>

          {/* 7. Contributions */}
          <section id="contributions" className="scroll-mt-32 space-y-6">
            <ProjectCommunitySection
              projectId={project.id}
              authorId={project.author.id}
              ratingAvg={project.rating_avg}
              ratingCount={project.rating_count}
            />
            <ProjectDetailTabs
              projectId={project.id}
              authorId={project.author.id}
              buildLogs={buildLogs}
              contributionsOnly
            />
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          {(safeLiveUrl || safeRepoUrl) && (
            <Card padding="md" className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Project Links
              </h2>
              {safeLiveUrl && (
                <div className="space-y-1.5">
                  <a href={safeLiveUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <Button
                      variant="primary"
                      className="w-full"
                      rightIcon={<ExternalLink className="h-4 w-4" />}
                    >
                      Open Live Website
                    </Button>
                  </a>
                  {liveDomain && (
                    <p className="text-center text-xs text-muted">
                      Destination: <span className="font-mono">{liveDomain}</span>
                    </p>
                  )}
                </div>
              )}
              {safeRepoUrl && (
                <a href={safeRepoUrl} target="_blank" rel="noopener noreferrer" className="block">
                  <Button
                    variant="outline"
                    className="w-full"
                    leftIcon={<Code2 className="h-4 w-4" />}
                    rightIcon={<ExternalLink className="h-4 w-4" />}
                  >
                    View Source Repository
                  </Button>
                </a>
              )}
            </Card>
          )}

          <Card padding="md">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Technologies Used
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground-secondary"
                >
                  {tech}
                </span>
              ))}
            </div>
          </Card>

          <Card padding="md" className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Builder</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-foreground">{project.author.display_name}</p>
                <p className="text-xs text-muted">@{project.author.username}</p>
              </div>
              <Link to={`/profile/${project.author.username}`}>
                <Button variant="outline" size="sm">
                  View Profile
                </Button>
              </Link>
            </div>
            {meta?.coBuilders && meta.coBuilders.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase text-muted">Co-Builders</p>
                <ul className="mt-1.5 space-y-1 text-xs text-foreground-secondary">
                  {meta.coBuilders.map((cb, idx) => (
                    <li key={idx}>
                      <span className="font-medium text-foreground">{cb.name}</span> — {cb.role}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Flag className="h-3.5 w-3.5" />}
              onClick={() => setReportOpen(true)}
            >
              Report project
            </Button>
          </div>
        </aside>
      </div>

      {/* Modals */}
      <BookmarkListsModal
        isOpen={bookmarkModalOpen}
        onClose={() => setBookmarkModalOpen(false)}
        projectId={project.id}
        projectTitle={project.title}
        onChanged={setSavedLists}
      />
      <ResumeBulletModal
        isOpen={resumeModalOpen}
        onClose={() => setResumeModalOpen(false)}
        project={project}
      />
      <EmbedBadgeModal
        isOpen={embedModalOpen}
        onClose={() => setEmbedModalOpen(false)}
        project={project}
      />
      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="project"
        targetId={project.id}
      />

      {/* Related Projects */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-border pt-10">
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1 rounded-full bg-[#0069FD]" aria-hidden="true" />
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Related <span className="text-[#DC2626] dark:text-[#F43F5E]">Projects</span>
            </h2>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
