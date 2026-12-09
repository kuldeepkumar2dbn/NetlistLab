import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Images, Trash2, UploadCloud } from 'lucide-react';
import { Badge, Button, Card, Input } from '../ui';
import { uploadProjectImage } from '../../lib/image-upload';
import type { ProjectMediaCategory, ProjectMediaItem } from '../../lib/types';

interface ProjectMediaUploaderProps {
  items: ProjectMediaItem[];
  onChange: (items: ProjectMediaItem[]) => void;
  userId?: string;
  maxItems?: number;
}

const MEDIA_CATEGORIES: Array<{ value: ProjectMediaCategory; label: string }> = [
  { value: 'wiring_circuit', label: 'Wiring / Circuit' },
  { value: 'hardware_build', label: 'Hardware Build' },
  { value: 'screenshot', label: 'Website / App Screenshot' },
  { value: 'other', label: 'Other' },
];

export function ProjectMediaUploader({
  items,
  onChange,
  userId,
  maxItems = 8,
}: ProjectMediaUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const remaining = maxItems - items.length;
    if (remaining <= 0) {
      setErrorMsg(`Maximum ${maxItems} gallery images allowed per project.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    setUploading(true);
    const uploaded: ProjectMediaItem[] = [];

    try {
      for (const file of selected) {
        const res = await uploadProjectImage(file, userId);
        uploaded.push({
          id: crypto.randomUUID(),
          url: res.url,
          category: 'wiring_circuit',
          caption: '',
        });
      }
      if (uploaded.length > 0) {
        onChange([...items, ...uploaded]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload image(s).');
    } finally {
      setUploading(false);
    }
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    onChange(next);
  }

  return (
    <Card padding="lg" className="space-y-4 dark:border-zinc-800 dark:bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Images className="h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Wiring Diagrams, Circuits &amp; Project Screenshots{' '}
              <span className="text-xs font-normal text-muted">(Optional)</span>
            </h3>
            <p className="text-xs text-muted">
              Upload up to {maxItems} crisp circuit diagrams, PCB photos, or app screenshots.
            </p>
          </div>
        </div>
        <Badge variant="neutral" className="font-mono text-[11px]">
          {items.length}/{maxItems}
        </Badge>
      </div>

      {/* Multi-file Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          dragActive
            ? 'border-primary bg-primary/5'
            : 'border-border bg-surface-subtle/50 dark:border-zinc-800 dark:bg-zinc-950/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={uploading || items.length >= maxItems}
          onClick={() => fileInputRef.current?.click()}
          className="mx-auto flex flex-col items-center gap-1.5 text-center"
        >
          <UploadCloud className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="text-xs font-medium text-foreground">
            {uploading
              ? 'Compressing & uploading images...'
              : items.length >= maxItems
                ? `Gallery limit reached (${maxItems}/${maxItems})`
                : 'Drag & drop or click to select multiple images'}
          </span>
          <span className="text-[11px] text-muted">JPG, PNG, WebP · max 5 MB each</span>
        </button>
      </div>

      {errorMsg && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}

      {/* Uploaded Media List */}
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface-subtle/40 p-3 dark:border-zinc-800 dark:bg-zinc-950/60 sm:flex-row sm:items-start"
            >
              <img
                src={item.url}
                alt={item.caption || `Project media ${idx + 1}`}
                className="h-24 w-full shrink-0 rounded-lg border border-border object-cover dark:border-zinc-800 sm:w-36"
              />

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {MEDIA_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => {
                        const next = [...items];
                        next[idx] = { ...item, category: cat.value };
                        onChange(next);
                      }}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        item.category === cat.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-foreground-secondary hover:text-foreground dark:border-zinc-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <Input
                  placeholder="Caption (e.g., ESP32-S3 to 4-Channel Relay Wiring)"
                  value={item.caption ?? ''}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, caption: e.target.value };
                    onChange(next);
                  }}
                />
              </div>

              <div className="flex items-center gap-1 sm:flex-col">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Move image up"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Move image down"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Remove image"
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
