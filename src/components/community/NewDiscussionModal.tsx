import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Cpu,
  FolderGit2,
  ImagePlus,
  Loader2,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import { getPublishedProjects } from '../../features/projects/projectService';
import {
  COMMUNITY_ECOSYSTEMS,
  type CommunityEcosystem,
  type CommunityThread,
} from '../../data/community-threads';
import { createCommunityThread } from '../../lib/community';
import { parseEmbedUrl } from '../../lib/embed-parser';
import { uploadProjectImage } from '../../lib/image-upload';
import type { PublicProject } from '../../lib/types';

interface NewDiscussionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (thread: CommunityThread) => void;
}

export function NewDiscussionModal({ isOpen, onClose, onCreated }: NewDiscussionModalProps) {
  const { user, profile } = useAuth();

  const [ecosystem, setEcosystem] = useState<CommunityEcosystem>('ESP32 & IoT');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');

  // Collapsible optional attachment toggles
  const [showSimInput, setShowSimInput] = useState(false);
  const [showSchematicInput, setShowSchematicInput] = useState(false);
  const [showProjectInput, setShowProjectInput] = useState(false);

  const [simulationUrl, setSimulationUrl] = useState('');
  const [schematicImageUrl, setSchematicImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [availableProjects, setAvailableProjects] = useState<PublicProject[]>([]);
  const [linkedProjectSlug, setLinkedProjectSlug] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !showProjectInput || availableProjects.length > 0) return;
    try {
      const res = getPublishedProjects({});
      setAvailableProjects(res.items.slice(0, 30));
    } catch {
      // Ignore
    }
  }, [isOpen, showProjectInput, availableProjects.length]);

  if (!isOpen) return null;

  const parsedSim = simulationUrl.trim() ? parseEmbedUrl(simulationUrl.trim()) : null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadNotice(null);
    setUploadingImage(true);
    setUploadProgress(15);

    try {
      const result = await uploadProjectImage(file, user?.id, (pct) => setUploadProgress(pct));
      setSchematicImageUrl(result.url);
      if (result.storageMode === 'local-preview') {
        setUploadNotice('Using local preview (Supabase Storage not configured or signed out).');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload schematic image.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 8) {
      setError('Please enter a descriptive title (at least 8 characters).');
      return;
    }
    if (body.trim().length < 15) {
      setError('Please describe your question or circuit details (at least 15 characters).');
      return;
    }
    if (simulationUrl.trim() && !parsedSim) {
      setError('Simulation URL must be a valid https:// link (Wokwi, Tinkercad, CircuitVerse, or web URL).');
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      const linkedProject = availableProjects.find((p) => p.slug === linkedProjectSlug);

      const created = await createCommunityThread({
        ecosystem,
        title: title.trim(),
        body: body.trim(),
        tags: tags.length > 0 ? tags : [ecosystem],
        authorId: user?.id,
        authorName: profile?.display_name || user?.email?.split('@')[0] || 'Guest Builder',
        authorUsername: profile?.username || 'guest_builder',
        authorAvatarUrl: profile?.avatar_url ?? undefined,
        simulationUrl: parsedSim ? parsedSim.originalUrl : undefined,
        schematicImageUrl: schematicImageUrl || undefined,
        linkedProjectSlug: linkedProject?.slug,
        linkedProjectTitle: linkedProject?.title,
      });

      setTitle('');
      setBody('');
      setTagsRaw('');
      setSimulationUrl('');
      setSchematicImageUrl('');
      setLinkedProjectSlug('');
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish discussion.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="New Community Discussion"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-foreground">Start a Technical Discussion</h2>
            <p className="text-xs text-muted">
              Ask a hardware question, attach a Wokwi circuit, or share oscilloscope captures.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground-secondary">Ecosystem</label>
              <Select
                value={ecosystem}
                onChange={(e) => setEcosystem(e.target.value as CommunityEcosystem)}
                options={COMMUNITY_ECOSYSTEMS.map((eco) => ({ value: eco, label: eco }))}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-foreground-secondary">
                Tags <span className="text-muted">(comma separated)</span>
              </label>
              <Input
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="e.g. ESP32-S3, I2C, Relay, DMA"
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground-secondary">Thread Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ESP32-S3 brownout reset when switching 5V inductive relay"
              className="h-9 text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground-secondary">
                Details & Code Snippets
              </label>
              <span className="font-mono text-[10px] text-muted">
                Wrap code in ```cpp ... ```
              </span>
            </div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              placeholder="Describe your hardware setup, power rails, expected vs. actual behavior, and paste relevant firmware or schematic notes..."
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          {/* Collapsible Optional Attachments */}
          <div className="space-y-3 border-t border-border pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Optional Attachments
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowSimInput((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showSimInput || simulationUrl
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                Attach Live Simulation URL
              </button>

              <button
                type="button"
                onClick={() => setShowSchematicInput((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showSchematicInput || schematicImageUrl
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Upload Schematic / Scope Photo
              </button>

              <button
                type="button"
                onClick={() => setShowProjectInput((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showProjectInput || linkedProjectSlug
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-surface-subtle text-foreground-secondary hover:text-foreground'
                }`}
              >
                <FolderGit2 className="h-3.5 w-3.5" />
                Link a NetlistLab Project
              </button>
            </div>

            {showSimInput && (
              <div className="space-y-1.5 rounded-xl border border-border bg-surface p-3">
                <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Cpu className="h-3.5 w-3.5 text-primary" />
                  Wokwi, Tinkercad Circuits, or CircuitVerse URL
                </label>
                <Input
                  value={simulationUrl}
                  onChange={(e) => setSimulationUrl(e.target.value)}
                  placeholder="https://wokwi.com/projects/..."
                  className="h-9 font-mono text-xs"
                />
                {parsedSim && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {parsedSim.label} detected — visitors can run it inline.
                  </p>
                )}
              </div>
            )}

            {showSchematicInput && (
              <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground">
                    Schematic, PCB Layout, or Oscilloscope Photo
                  </label>
                  {schematicImageUrl && (
                    <button
                      type="button"
                      onClick={() => setSchematicImageUrl('')}
                      className="inline-flex items-center gap-1 text-[11px] text-red-500 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  )}
                </div>

                {!schematicImageUrl ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-surface-subtle/40 px-4 py-5 text-center transition-colors hover:border-primary/40">
                    {uploadingImage ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        <span className="text-xs text-muted">Uploading ({uploadProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-5 w-5 text-muted" />
                        <span className="text-xs font-medium text-foreground">
                          Click to upload PNG, JPG, or WebP (max 5 MB)
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleFileChange}
                      disabled={uploadingImage}
                    />
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <img
                      src={schematicImageUrl}
                      alt="Uploaded schematic preview"
                      className="max-h-48 w-full object-cover"
                    />
                  </div>
                )}
                {uploadNotice && <p className="text-[11px] text-muted">{uploadNotice}</p>}
              </div>
            )}

            {showProjectInput && (
              <div className="space-y-1.5 rounded-xl border border-border bg-surface p-3">
                <label className="text-xs font-medium text-foreground">
                  Link a Published NetlistLab Project
                </label>
                <Select
                  value={linkedProjectSlug}
                  onChange={(e) => setLinkedProjectSlug(e.target.value)}
                  placeholder="— None selected —"
                  options={availableProjects.map((p) => ({ value: p.slug, label: p.title }))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting || uploadingImage}>
              {submitting ? 'Publishing...' : 'Publish Discussion'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
