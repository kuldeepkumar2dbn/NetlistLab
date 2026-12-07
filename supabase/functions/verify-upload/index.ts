import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { checkRateLimit, detectMimeFromMagicBytes, getClients } from '../_shared/security.ts';

const MAX_SIZES: Record<string, number> = {
  'image/png': 5 * 1024 * 1024,
  'image/jpeg': 5 * 1024 * 1024,
  'image/webp': 5 * 1024 * 1024,
  'application/pdf': 10 * 1024 * 1024,
  'video/mp4': 50 * 1024 * 1024,
};

const EXT_FOR_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const { userClient, adminClient } = getClients(authHeader);

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const userId = authData.user.id;
    const allowed = await checkRateLimit(adminClient, `verify-upload:${userId}`, 20, 3600);
    if (!allowed) {
      return jsonResponse({ error: 'Rate limit exceeded. Try again later.' }, 429);
    }

    const body = await req.json();
    const { quarantinePath, projectId, assetKind, originalFilename } = body as {
      quarantinePath: string;
      projectId: string;
      assetKind: 'thumbnail' | 'image' | 'diagram' | 'document' | 'video';
      originalFilename: string;
    };

    if (!quarantinePath || !projectId || !assetKind || !originalFilename) {
      return jsonResponse({ error: 'Missing required fields' }, 400);
    }

    // Ensure user owns the quarantine path prefix
    if (!quarantinePath.startsWith(`${userId}/`)) {
      return jsonResponse({ error: 'Forbidden quarantine path' }, 403);
    }

    // Verify project ownership
    const { data: project } = await adminClient
      .from('projects')
      .select('id, author_id')
      .eq('id', projectId)
      .maybeSingle();

    if (!project || project.author_id !== userId) {
      return jsonResponse({ error: 'Project not found or forbidden' }, 403);
    }

    // Download from quarantine and inspect magic bytes
    const { data: fileBlob, error: downloadError } = await adminClient.storage
      .from('uploads-quarantine')
      .download(quarantinePath);

    if (downloadError || !fileBlob) {
      return jsonResponse({ error: 'Quarantined file not found' }, 404);
    }

    const headerBytes = new Uint8Array(await fileBlob.slice(0, 32).arrayBuffer());
    const detectedMime = detectMimeFromMagicBytes(headerBytes);

    if (!detectedMime || !MAX_SIZES[detectedMime]) {
      await adminClient.storage.from('uploads-quarantine').remove([quarantinePath]);
      return jsonResponse({ error: 'Unsupported or disguised file format' }, 415);
    }

    if (fileBlob.size > MAX_SIZES[detectedMime]) {
      await adminClient.storage.from('uploads-quarantine').remove([quarantinePath]);
      return jsonResponse({ error: 'File exceeds maximum allowed size' }, 413);
    }

    const ext = EXT_FOR_MIME[detectedMime];
    const cleanPath = `${projectId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await adminClient.storage
      .from('project-media')
      .upload(cleanPath, fileBlob, {
        contentType: detectedMime,
        upsert: false,
      });

    await adminClient.storage.from('uploads-quarantine').remove([quarantinePath]);

    if (uploadError) {
      return jsonResponse({ error: 'Failed to store verified asset' }, 500);
    }

    const safeDisplayName = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);

    const { data: asset, error: insertError } = await adminClient
      .from('project_assets')
      .insert({
        project_id: projectId,
        uploader_id: userId,
        asset_kind: assetKind,
        storage_bucket: 'project-media',
        storage_path: cleanPath,
        original_filename: safeDisplayName,
        mime_type: detectedMime,
        byte_size: fileBlob.size,
        is_verified: true,
      })
      .select()
      .single();

    if (insertError) {
      return jsonResponse({ error: 'Failed to record asset metadata' }, 500);
    }

    return jsonResponse({ asset }, 201);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
