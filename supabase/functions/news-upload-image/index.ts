import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { detectMimeFromMagicBytes, getClients } from '../_shared/security.ts';

const NEWS_IMAGES_BUCKET = 'news-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

function isGifMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 6) return false;
  // GIF87a or GIF89a
  return (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  );
}

function getExtensionForMime(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Authentication required' }, 401);
    }

    const { userClient, adminClient } = getClients(authHeader);
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    // Verify caller is admin OR active subadmin with can_manage_news === true
    const { data: profile, error: profileErr } = await adminClient
      .from('profiles')
      .select('role, is_suspended, admin_permissions')
      .eq('id', user.id)
      .maybeSingle();

    if (profileErr || !profile || profile.is_suspended) {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    const perms =
      profile.admin_permissions && typeof profile.admin_permissions === 'object'
        ? (profile.admin_permissions as Record<string, unknown>)
        : {};
    const isAuthorized =
      profile.role === 'admin' ||
      (profile.role === 'subadmin' && perms.can_manage_news === true);

    if (!isAuthorized) {
      return jsonResponse({ error: 'Forbidden: News management permission required' }, 403);
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return jsonResponse({ error: 'Missing image file field' }, 400);
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return jsonResponse(
        { error: 'Only PNG, JPG, JPEG, WebP, and GIF images are allowed.' },
        400,
      );
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      return jsonResponse({ error: 'Image file must be 5 MB or smaller.' }, 400);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedMime = isGifMagicBytes(bytes) ? 'image/gif' : detectMimeFromMagicBytes(bytes);

    if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
      return jsonResponse({ error: 'Invalid or corrupted image file.' }, 400);
    }

    // Ensure news-images bucket exists (service role)
    const { data: existingBucket } = await adminClient.storage.getBucket(NEWS_IMAGES_BUCKET);
    if (!existingBucket) {
      await adminClient.storage.createBucket(NEWS_IMAGES_BUCKET, {
        public: true,
        fileSizeLimit: MAX_IMAGE_BYTES,
        allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
      });
    }

    const ext = getExtensionForMime(detectedMime);
    const storagePath = `inline/${crypto.randomUUID()}.${ext}`;

    const { error: uploadErr } = await adminClient.storage
      .from(NEWS_IMAGES_BUCKET)
      .upload(storagePath, bytes, {
        contentType: detectedMime,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadErr) {
      return jsonResponse({ error: uploadErr.message || 'Upload failed' }, 500);
    }

    const { data: pub } = adminClient.storage.from(NEWS_IMAGES_BUCKET).getPublicUrl(storagePath);
    if (!pub?.publicUrl) {
      return jsonResponse({ error: 'Failed to generate public image URL' }, 500);
    }

    return jsonResponse({ url: pub.publicUrl, path: storagePath });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to upload image' },
      500,
    );
  }
});
