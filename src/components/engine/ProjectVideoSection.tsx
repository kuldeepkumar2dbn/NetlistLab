import { useState, type ChangeEvent, type DragEvent } from 'react';
import {
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button, Input } from '../ui';
import { parseVideoEmbedUrl, sanitizeTextInput } from '../../lib/security';
import { uploadProjectVideo } from '../../lib/video-upload';

interface ProjectVideoSectionProps {
  videoType: 'embed' | 'upload' | null;
  videoUrl: string;
  videoCaption: string;
  onChange: (next: {
    videoType: 'embed' | 'upload' | null;
    videoUrl: string;
    videoCaption: string;
  }) => void;
}

export function ProjectVideoSection({
  videoType,
  videoUrl,
  videoCaption,
  onChange,
}: ProjectVideoSectionProps) {
  const [activeTab, setActiveTab] = useState<'embed' | 'upload'>(
    videoType === 'upload' ? 'upload' : 'embed',
  );
  const [embedInput, setEmbedInput] = useState(() => (videoType === 'embed' ? videoUrl : ''));
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [sizeLabel, setSizeLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const parsedEmbed = embedInput.trim() ? parseVideoEmbedUrl(embedInput.trim()) : null;

  function handleEmbedInputChange(value: string) {
    setEmbedInput(value);
    setError(null);
    const trimmed = value.trim();
    if (!trimmed) {
      onChange({ videoType: null, videoUrl: '', videoCaption });
      return;
    }
    const parsed = parseVideoEmbedUrl(trimmed);
    if (parsed) {
      onChange({
        videoType: 'embed',
        videoUrl: parsed.embedUrl,
        videoCaption,
      });
    } else {
      onChange({ videoType: null, videoUrl: '', videoCaption });
    }
  }

  async function handleFileSelected(file: File) {
    setError(null);
    setNotice(null);
    setUploading(true);
    setUploadProgress(15);

    try {
      const result = await uploadProjectVideo(file, (pct) => setUploadProgress(pct));
      setSizeLabel(result.sizeLabel);
      if (result.storageMode === 'local-preview') {
        setNotice('Local preview mode active (uploads persist when signed in with Supabase Storage).');
      }
      onChange({
        videoType: 'upload',
        videoUrl: result.url,
        videoCaption,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload video clip.');
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFileSelected(file);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileSelected(file);
  }

  function handleRemoveVideo() {
    setEmbedInput('');
    setSizeLabel(null);
    setError(null);
    setNotice(null);
    onChange({ videoType: null, videoUrl: '', videoCaption: '' });
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Film className="h-4 w-4 text-primary" />
            Demo Video <span className="font-normal text-muted">(Optional)</span>
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Showcase a working hardware bench test, robot run, or live software walkthrough.
          </p>
        </div>

        {(videoUrl || embedInput) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRemoveVideo}
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-red-500" />}
          >
            Remove Video
          </Button>
        )}
      </div>

      {/* Two-Tab Toggle */}
      <div className="inline-flex rounded-xl border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setActiveTab('embed')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'embed'
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          Paste Video Link (Recommended)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'upload'
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground-secondary hover:text-foreground'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Video (MP4 / WebM ≤ 100 MB)
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
          {error}
        </div>
      )}

      {activeTab === 'embed' ? (
        <div className="space-y-3">
          <Input
            label="YouTube, YouTube Shorts, Loom, or Vimeo URL"
            value={embedInput}
            onChange={(e) => handleEmbedInputChange(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or https://www.loom.com/share/..."
            className="font-mono text-xs"
            error={
              embedInput.trim() && !parsedEmbed
                ? 'Please paste a valid YouTube, YouTube Shorts, Loom, or Vimeo HTTPS link.'
                : undefined
            }
          />

          {parsedEmbed && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {parsedEmbed.label} embed verified
              </p>
              <div className="overflow-hidden rounded-xl border border-border bg-black">
                <iframe
                  src={parsedEmbed.embedUrl}
                  title="Demo video preview"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allowFullScreen
                  loading="lazy"
                  className="aspect-video w-full"
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {videoType === 'upload' && videoUrl ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Video clip ready {sizeLabel ? `(${sizeLabel})` : ''}
                </span>
              </div>
              <video
                src={videoUrl}
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full rounded-xl border border-border bg-black"
              />
            </div>
          ) : (
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-7 text-center transition-colors hover:border-primary/50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-xs font-medium text-foreground">
                    Uploading clip ({uploadProgress}%)...
                  </p>
                  <div className="h-1.5 w-48 overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-subtle text-primary">
                    <Play className="h-4 w-4" />
                  </div>
                  <p className="text-xs font-semibold text-foreground">
                    Drag & drop MP4 or WebM clip, or click to browse
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    Max 100 MB • MP4 or WebM • No duration limit
                  </p>
                </>
              )}
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={handleFileChange}
                disabled={uploading}
              />
            </label>
          )}
          {notice && <p className="text-[11px] text-muted">{notice}</p>}
        </div>
      )}

      {/* Optional 1-line Caption */}
      <Input
        label="Video Caption (Optional)"
        value={videoCaption}
        onChange={(e) =>
          onChange({
            videoType,
            videoUrl,
            videoCaption: sanitizeTextInput(e.target.value, 160),
          })
        }
        placeholder="e.g. 30s bench test showing relay switching via voice command"
        className="text-xs"
      />
    </div>
  );
}
