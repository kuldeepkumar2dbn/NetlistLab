import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { checkRateLimit, getClients } from '../_shared/security.ts';

function isValidHttpUrl(val: string): boolean {
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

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

    if (!title || title.trim().length < 3 || title.trim().length > 120) {
      return jsonResponse({ error: 'Title must be between 3 and 120 characters.' }, 400);
    }
    if (!summary || summary.trim().length < 20 || summary.trim().length > 300) {
      return jsonResponse({ error: 'Summary must be between 20 and 300 characters.' }, 400);
    }
    if (!description || description.trim().length < 20) {
      return jsonResponse({ error: 'Description must be at least 20 characters.' }, 400);
    }
    if (!['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      return jsonResponse({ error: 'Invalid difficulty level.' }, 400);
    }
    if (!['draft', 'pending_review'].includes(status)) {
      return jsonResponse({ error: 'Invalid initial status.' }, 400);
    }
    if (liveUrl && !isValidHttpUrl(liveUrl)) {
      return jsonResponse({ error: 'Invalid live URL scheme.' }, 400);
    }
    if (repoUrl && !isValidHttpUrl(repoUrl)) {
      return jsonResponse({ error: 'Invalid repository URL scheme.' }, 400);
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
      if (!isEmpty && f.field_type === 'url' && (typeof val !== 'string' || !isValidHttpUrl(val))) {
        return jsonResponse({ error: `${f.label} must be a valid http/https URL.` }, 400);
      }
    }

    const slug = slugify(title);
    const { data: project, error: insertError } = await adminClient
      .from('projects')
      .insert({
        slug,
        author_id: userId,
        category_id: categoryId,
        project_type_id: projectTypeId,
        title: title.trim(),
        summary: summary.trim(),
        description: description.trim(),
        difficulty,
        status,
        live_url: liveUrl?.trim() || null,
        repo_url: repoUrl?.trim() || null,
      })
      .select('id, slug, status')
      .single();

    if (insertError || !project) {
      return jsonResponse({ error: 'Failed to create project.' }, 500);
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
          title: s.title.trim().slice(0, 140),
          content: s.content.trim(),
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
