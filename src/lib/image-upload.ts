import { isSupabaseConfigured, supabase } from './supabase';
import { getAuthenticatedUserId } from './auth-session';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const PROJECT_MEDIA_BUCKET = 'project-media';

export function isValidImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'Only JPG, PNG, and WebP images are supported.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image size must be 5 MB or smaller.';
  }
  return null;
}

/**
 * Compresses/resizes large images on an offscreen <canvas> (max width 1600px, quality ~0.82)
 * so circuit diagrams and screenshots stay crisp without wasting bandwidth.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1600,
  quality = 0.82,
): Promise<{ blob: Blob; dataUrl: string; contentType: string }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode image file.'));
      el.src = bitmapUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const dataUrl = canvas.toDataURL(outputType, quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Image compression failed.'))),
        outputType,
        quality,
      );
    });

    return { blob, dataUrl, contentType: outputType };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
}

export interface UploadProjectImageResult {
  url: string;
  storageMode: 'supabase' | 'local-preview';
}

/**
 * Validates, compresses, and uploads an image to Supabase Storage (`project-media/{userId}/{timestamp}-{filename}`),
 * or falls back cleanly to a compressed local data-URL preview when Supabase Storage env vars are missing.
 */
export async function uploadProjectImage(
  file: File,
  _userId?: string,
  onProgress?: (pct: number) => void,
  options?: { maxWidth?: number; quality?: number },
): Promise<UploadProjectImageResult> {
  void _userId;
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(20);
  const { blob, dataUrl, contentType } = await compressImageFile(
    file,
    options?.maxWidth ?? 1600,
    options?.quality ?? 0.82,
  );
  onProgress?.(55);

  const authUserId = await getAuthenticatedUserId();
  if (isSupabaseConfigured && supabase && authUserId) {
    const ext = contentType === 'image/png' ? 'png' : 'webp';
    const baseName = sanitizeFileName(file.name.replace(/\.[^.]+$/, '')) || 'image';
    const objectPath = `${authUserId}/${Date.now()}-${baseName}.${ext}`;

    const { error } = await supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .upload(objectPath, blob, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }

    onProgress?.(90);
    const { data: publicData } = supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .getPublicUrl(objectPath);

    onProgress?.(100);
    return {
      url: publicData.publicUrl,
      storageMode: 'supabase',
    };
  }

  // Local fallback preview when Supabase Storage is not configured
  onProgress?.(100);
  return {
    url: dataUrl,
    storageMode: 'local-preview',
  };
}
