import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  checkRateLimit,
  extractUrlsFromText,
  getClients,
  sanitizeTextInput,
  scanProjectUrls,
  type ProjectUrlEntry,
} from '../_shared/security.ts';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${base || 'project'}-${suffix}`;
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
    const { userClient, adminClient } = getClients(authHeader);

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const userId = authData.user.id;

    // Verify user is not suspended
    const { data: profile } = await adminClient
      .from('profiles')
      .select('id, is_suspended')
      .eq('id', userId)
      .maybeSingle();

    if (!profile || profile.is_suspended) {
      return jsonResponse({ error: 'Account is suspended or incomplete' }, 403);
    }

    const allowed = await checkRateLimit(adminClient, `submit-project:${userId}`, 5, 3600);
    if (!allowed) {
      return jsonResponse({ error: 'Submission rate limit exceeded. Try again later.' }, 429);
    }

    const body = await req.json();
    const {
      title,
      summary,
      description,
      categoryId,
      projectTypeId,
      difficulty,
      liveUrl,
      repoUrl,
      status,
      fieldValues = {},
      steps = [],
    } = body as {
      title: string;
      summary: string;
      description: string;
      categoryId: string;
      projectTypeId: string;
      difficulty: 'beginner' | 'intermediate' | 'advanced';
      liveUrl?: string;
      repoUrl?: string;
      status: 'draft' | 'pending_review';
      fieldValues: Record<string, unknown>;
      steps: Array<{ step_number: number; title: string; content: string }>;
    };

    const cleanTitle = sanitizeTextInput(title, 120);
    const cleanSummary = sanitizeTextInput(summary, 300);
    const cleanDescription = sanitizeTextInput(description, 20000);

    const fieldErrors: Record<string, string> = {};
    if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 120) {
      fieldErrors.title = 'Title must be between 3 and 120 characters.';
    }
    if (!categoryId || !categoryId.trim()) {
      fieldErrors.categoryId = 'Please select a category.';
    }
    if (!cleanSummary || cleanSummary.length < 20 || cleanSummary.length > 300) {
      fieldErrors.summary = 'Summary must be between 20 and 300 characters.';
    }
    if (!cleanDescription || cleanDescription.length < 20) {
      fieldErrors.description = 'Description must be at least 20 characters.';
    }
    if (!['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      fieldErrors.difficulty = 'Invalid difficulty level.';
    }
    if (!['draft', 'pending_review'].includes(status)) {
      fieldErrors.status = 'Invalid initial status.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      const firstError = Object.values(fieldErrors)[0] ?? 'Missing or invalid required fields.';
      return jsonResponse({ error: firstError, fieldErrors }, 400);
    }

    // Fetch active project_type_fields from DB for server-side validation
    const { data: typeFields, error: fieldsError } = await adminClient
      .from('project_type_fields')
      .select('id, field_key, label, field_type, is_required, validation_rules')
      .eq('project_type_id', projectTypeId)
      .eq('is_active', true);

    if (fieldsError || !typeFields) {
      return jsonResponse({ error: 'Invalid project type.' }, 400);
    }

    for (const f of typeFields) {
      const val = fieldValues[f.field_key];
      const isEmpty =
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);

      if (f.is_required && isEmpty) {
        return jsonResponse({ error: `${f.label} is required.` }, 400);
      }
    }

    // Collect all URLs across payload, metadata, BOM, and freeform text
    const urlsToScan: ProjectUrlEntry[] = [];
    if (repoUrl?.trim()) {
      urlsToScan.push({ label: 'Repository URL', url: repoUrl.trim(), type: 'repo' });
    }
    if (liveUrl?.trim()) {
      urlsToScan.push({ label: 'Live / Demo URL', url: liveUrl.trim(), type: 'general' });
    }

    const meta = fieldValues.universal_metadata as Record<string, unknown> | undefined;
    if (meta && typeof meta.videoUrl === 'string' && meta.videoUrl.trim()) {
      const vidType = meta.videoType === 'embed' ? 'video' : 'general';
      urlsToScan.push({ label: 'Demo Video URL', url: meta.videoUrl.trim(), type: vidType });
    }

    for (const simKey of ['simulator_embed', 'live_preview_embed']) {
      const embedObj = fieldValues[simKey] as { url?: string } | undefined;
      if (embedObj?.url?.trim()) {
        urlsToScan.push({
          label: simKey === 'simulator_embed' ? 'Simulator URL' : 'Live Preview Embed URL',
          url: embedObj.url.trim(),
          type: simKey === 'simulator_embed' ? 'simulation' : 'general',
        });
      }
    }

    const bomList = Array.isArray(fieldValues.bom_table)
      ? (fieldValues.bom_table as Array<Record<string, unknown>>)
      : [];
    bomList.forEach((row, idx) => {
      for (const key of ['link', 'url', 'buyUrl', 'datasheetUrl']) {
        const val = row[key];
        if (typeof val === 'string' && val.trim()) {
          urlsToScan.push({ label: `BOM Item #${idx + 1} link`, url: val.trim(), type: 'general' });
        }
      }
      for (const textKey of ['name', 'specs', 'notes']) {
        if (typeof row[textKey] === 'string') {
          for (const extracted of extractUrlsFromText(row[textKey] as string)) {
            urlsToScan.push({ label: `BOM Item #${idx + 1} text URL`, url: extracted, type: 'general' });
          }
        }
      }
    });

    for (const f of typeFields) {
      const val = fieldValues[f.field_key];
      if (f.field_type === 'url' && typeof val === 'string' && val.trim()) {
        urlsToScan.push({ label: f.label, url: val.trim(), type: 'general' });
      }
    }

    for (const extracted of extractUrlsFromText(cleanDescription)) {
      urlsToScan.push({ label: 'Description URL', url: extracted, type: 'general' });
    }

    if (Array.isArray(steps)) {
      steps.forEach((s, idx) => {
        if (typeof s.content === 'string') {
          for (const extracted of extractUrlsFromText(s.content)) {
            urlsToScan.push({ label: `Build Step #${idx + 1} URL`, url: extracted, type: 'general' });
          }
        }
      });
    }

    const scanResult = await scanProjectUrls(urlsToScan);
    if (!scanResult.safe || scanResult.blockedReason) {
      return jsonResponse(
        { error: scanResult.blockedReason ?? 'Submission blocked by security link scanner.' },
        400,
      );
    }

    const isDraft = status === 'draft';
    const finalStatus = isDraft
      ? 'draft'
      : scanResult.requiresManualReview
        ? 'pending_review'
        : 'published';
    const finalModerationStatus = isDraft
      ? 'pending'
      : scanResult.requiresManualReview
        ? 'pending'
        : 'approved';
    const publishedAt = !isDraft && !scanResult.requiresManualReview ? new Date().toISOString() : null;

    const slug = slugify(cleanTitle);
    const { data: project, error: insertError } = await adminClient
      .from('projects')
      .insert({
        slug,
        author_id: userId,
        category_id: categoryId,
        project_type_id: projectTypeId,
        title: cleanTitle,
        summary: cleanSummary,
        description: cleanDescription,
        difficulty,
        status: finalStatus,
        moderation_status: finalModerationStatus,
        published_at: publishedAt,
        live_url: liveUrl?.trim() || null,
        repo_url: repoUrl?.trim() || null,
      })
      .select('id, slug, status, moderation_status')
      .single();

    if (insertError || !project) {
      return jsonResponse({ error: 'Failed to create project.' }, 500);
    }

    if (!isDraft) {
      await adminClient.from('admin_audit_logs').insert({
        admin_id: null,
        action: scanResult.requiresManualReview
          ? 'auto_flagged_submission'
          : 'auto_approved_submission',
        target_type: 'project',
        target_id: project.id,
        details: {
          author_id: userId,
          urls_scanned: urlsToScan.length,
          requires_manual_review: scanResult.requiresManualReview,
          status: finalStatus,
          moderation_status: finalModerationStatus,
        },
      });
    }

    // Insert dynamic field values
    const pfvRows = typeFields
      .filter((f) => fieldValues[f.field_key] !== undefined && fieldValues[f.field_key] !== '')
      .map((f) => {
        const raw = fieldValues[f.field_key];
        return {
          project_id: project.id,
          field_id: f.id,
          value_text:
            typeof raw === 'string' && !['list', 'multi_select', 'key_value_list'].includes(f.field_type)
              ? raw
              : null,
          value_number: f.field_type === 'number' && typeof raw === 'number' ? raw : null,
          value_boolean: f.field_type === 'boolean' && typeof raw === 'boolean' ? raw : null,
          value_json: ['list', 'multi_select', 'key_value_list'].includes(f.field_type) ? raw : null,
        };
      });

    if (pfvRows.length > 0) {
      await adminClient.from('project_field_values').insert(pfvRows);
    }

    // Insert ordered steps
    if (Array.isArray(steps) && steps.length > 0) {
      const stepRows = steps
        .filter((s) => s.title?.trim() && s.content?.trim())
        .map((s, idx) => ({
          project_id: project.id,
          step_number: idx + 1,
          title: sanitizeTextInput(s.title, 140),
          content: sanitizeTextInput(s.content, 8000),
        }));
      if (stepRows.length > 0) {
        await adminClient.from('project_steps').insert(stepRows);
      }
    }

    return jsonResponse({ project }, 201);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
