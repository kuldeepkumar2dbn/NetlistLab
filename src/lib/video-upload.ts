import { getAuthenticatedUserId } from './auth-session';
import {
  ALLOWED_VIDEO_MIME_TYPES,
  generateSafeVideoStoragePath,
  MAX_VIDEO_SIZE_BYTES,
  validateVideoFileSecurity,
} from './security';
import { isSupabaseConfigured, supabase } from './supabase';

export { ALLOWED_VIDEO_MIME_TYPES, MAX_VIDEO_SIZE_BYTES };
export const PROJECT_VIDEOS_BUCKET = 'project-videos';

export function formatFileSizeMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface UploadProjectVideoResult {
  url: string;
  storageMode: 'supabase' | 'local-preview';
  sizeLabel: string;
}

/**
 * Hardened video upload pipeline:
 * 1. Runs `validateVideoFileSecurity(file)` (100 MB limit, MP4/WebM MIME, 64 KB head+tail
 *    threat/polyglot scan, binary magic bytes, and browser video frame decoding)
 * 2. Generates a UUID storage path via `generateSafeVideoStoragePath(authUserId, format)`
 * 3. Uploads directly to Supabase Storage with explicit `contentType`
 */
export async function uploadProjectVideo(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<UploadProjectVideoResult> {
  onProgress?.(15);

  const scanResult = await validateVideoFileSecurity(file);
  if (!scanResult.valid || !scanResult.format || !scanResult.mimeType) {
    throw new Error(scanResult.error ?? 'Video failed security validation.');
  }

  const sizeLabel = formatFileSizeMb(file.size);
  onProgress?.(55);

  const authUserId = await getAuthenticatedUserId();
  if (isSupabaseConfigured && supabase && authUserId) {
    const objectPath = generateSafeVideoStoragePath(authUserId, scanResult.format);

    const { error } = await supabase.storage
      .from(PROJECT_VIDEOS_BUCKET)
      .upload(objectPath, file, {
        contentType: scanResult.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Video upload failed: ${error.message}`);
    }

    onProgress?.(90);
    const { data: publicData } = supabase.storage
      .from(PROJECT_VIDEOS_BUCKET)
      .getPublicUrl(objectPath);

    onProgress?.(100);
    return {
      url: publicData.publicUrl,
      storageMode: 'supabase',
      sizeLabel,
    };
  }

  onProgress?.(100);
  return {
    url: URL.createObjectURL(file),
    storageMode: 'local-preview',
    sizeLabel,
  };
}
