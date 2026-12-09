import { useRef, useState } from 'react';
import { ImagePlus, Link as LinkIcon, RefreshCw, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { Button, Input } from '../ui';
import { uploadProjectImage } from '../../lib/image-upload';

interface CoverImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  userId?: string;
  suggestedThumbnailUrl?: string | null;
  error?: string;
}

export function CoverImageUploader({
  value,
  onChange,
  userId,
  suggestedThumbnailUrl,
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
      const res = await uploadProjectImage(file, userId, setProgress);
      onChange(res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload image.');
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
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-medium text-foreground">Cover Image (Optional)</label>
        <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'upload'
                ? 'bg-card text-foreground shadow-sm dark:bg-zinc-800'
                : 'text-muted hover:text-foreground'
            }`}
          >
            <UploadCloud className="h-3 w-3" aria-hidden="true" />
            <span>Upload Image</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'url'
                ? 'bg-card text-foreground shadow-sm dark:bg-zinc-800'
                : 'text-muted hover:text-foreground'
            }`}
          >
            <LinkIcon className="h-3 w-3" aria-hidden="true" />
            <span>Paste URL</span>
          </button>
        </div>
      </div>

      {mode === 'url' ? (
        <div className="space-y-2">
          <Input
            name="coverImageUrl"
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://.../cover.png"
            error={error}
          />
          {suggestedThumbnailUrl && value !== suggestedThumbnailUrl && (
            <button
              type="button"
              onClick={() => onChange(suggestedThumbnailUrl)}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Use Detected Wokwi Thumbnail</span>
            </button>
          )}
        </div>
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
              : 'border-border bg-surface-subtle/50 dark:border-zinc-800 dark:bg-zinc-950/60'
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
              <img src={value} alt="Cover preview" className="h-full w-full object-cover" />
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-primary dark:border-zinc-800 dark:bg-zinc-900">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-foreground">
                {uploading ? `Compressing & uploading (${progress}%)...` : 'Drag & drop or click to upload cover image'}
              </p>
              <p className="text-[11px] text-muted">JPG, PNG, WebP · max 5 MB (auto-compressed)</p>
              {uploading && (
                <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </button>
          )}
        </div>
      )}

      {suggestedThumbnailUrl && mode === 'upload' && !value && (
        <button
          type="button"
          onClick={() => onChange(suggestedThumbnailUrl)}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>Use Detected Wokwi Thumbnail</span>
        </button>
      )}

      {(uploadError || error) && (
        <p className="text-xs text-red-600 dark:text-red-400">{uploadError || error}</p>
      )}
    </div>
  );
}
