import { useRef, useState } from 'react';
import { ImagePlus, Link as LinkIcon, RefreshCw, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { Badge, Button, Input } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';
import { uploadProjectImage } from '../../lib/image-upload';

interface CoverImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  userId?: string;
  suggestedThumbnailUrl?: string | null;
  previewTitle?: string;
  previewCategory?: string;
  error?: string;
}

export function CoverImageUploader({
  value,
  onChange,
  userId,
  suggestedThumbnailUrl,
  previewTitle,
  previewCategory,
  error,
}: CoverImageUploaderProps) {
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    setProgress(10);
    try {
      const res = await uploadProjectImage(file, userId, setProgress, {
        maxWidth: 1280,
        quality: 0.85,
      });
      onChange(res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload thumbnail.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="text-sm font-semibold text-foreground">
            Project Thumbnail (16:9 Card Cover)
          </label>
          <p className="text-xs text-muted">
            Auto-resized to 1280×720 max (~0.85 quality) for crisp NetlistLab cards.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'upload'
                ? 'bg-surface-subtle text-foreground shadow-sm'
                : 'text-muted hover:text-foreground'
            }`}
          >
            <UploadCloud className="h-3 w-3" aria-hidden="true" />
            <span>Upload Custom Thumbnail</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'url'
                ? 'bg-surface-subtle text-foreground shadow-sm'
                : 'text-muted hover:text-foreground'
            }`}
          >
            <LinkIcon className="h-3 w-3" aria-hidden="true" />
            <span>Paste URL</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Uploader / URL Input */}
        <div className="space-y-2 lg:col-span-7">
          {mode === 'url' ? (
            <Input
              name="coverImageUrl"
              type="url"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://.../thumbnail.png"
              error={error}
            />
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
                dragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              {value ? (
                <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
                  <SafeThumbnail
                    src={value}
                    alt="Thumbnail preview"
                    categoryHint={previewCategory}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-gradient-to-t from-black/75 to-transparent p-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                      className="bg-zinc-900/90 text-white hover:bg-zinc-800"
                    >
                      Change
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onChange('')}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      className="bg-zinc-900/90 text-red-400 hover:bg-red-950"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex aspect-video w-full flex-col items-center justify-center gap-2 px-4 text-center"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-subtle text-primary">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium text-foreground">
                    {uploading
                      ? `Compressing & uploading (${progress}%)...`
                      : 'Drag & drop or click to upload 16:9 thumbnail'}
                  </p>
                  <p className="text-[11px] text-muted">PNG, JPG, WebP · max 5 MB</p>
                  {uploading && (
                    <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full bg-btn-primary transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </button>
              )}
            </div>
          )}

          {suggestedThumbnailUrl && value !== suggestedThumbnailUrl && (
            <button
              type="button"
              onClick={() => onChange(suggestedThumbnailUrl)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use Auto-Detected Wokwi Thumbnail</span>
            </button>
          )}
        </div>

        {/* Live Mini Card Preview */}
        <div className="space-y-1.5 lg:col-span-5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
            Live Card Preview
          </p>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="aspect-video w-full overflow-hidden border-b border-border bg-surface-subtle">
              <SafeThumbnail
                src={value || suggestedThumbnailUrl}
                alt={previewTitle || 'Card thumbnail preview'}
                categoryHint={previewCategory}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="space-y-1.5 p-3">
              <Badge variant="neutral" className="text-[10px]">
                {previewCategory || 'Engineering & Hardware'}
              </Badge>
              <p className="line-clamp-1 text-xs font-semibold text-foreground">
                {previewTitle?.trim() || 'Your Project Title Preview'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {(uploadError || error) && (
        <p className="text-xs text-red-600 dark:text-red-400">{uploadError || error}</p>
      )}
    </div>
  );
}
