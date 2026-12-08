import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { checkRateLimit, getClients } from '../_shared/security.ts';

type AiFeature =
  | 'review_project'
  | 'assist_portfolio'
  | 'analyze_skills'
  | 'generate_ideas'
  | 'draft_docs';

const VALID_FEATURES: AiFeature[] = [
  'review_project',
  'assist_portfolio',
  'analyze_skills',
  'generate_ideas',
  'draft_docs',
];

function buildPrompt(feature: AiFeature, payload: Record<string, unknown>): string {
  const safeJson = JSON.stringify(payload).slice(0, 6000);
  switch (feature) {
    case 'review_project':
      return `Review this engineering project documentation for missing sections, technical clarity, and presentation quality. Never claim technical verification. Return concise bullet points.\n\nProject:\n${safeJson}`;
    case 'assist_portfolio':
      return `Improve this student/engineer portfolio introduction and structure for clarity and professionalism. Keep it authentic and concise.\n\nProfile:\n${safeJson}`;
    case 'analyze_skills':
      return `Extract up to 8 relevant technical or professional skills from this project text. Return a JSON array of skill strings only.\n\nText:\n${safeJson}`;
    case 'generate_ideas':
      return `Suggest 3 practical project ideas based on these interests, skills, and difficulty. Include title, required skills, and expected outcome.\n\nInput:\n${safeJson}`;
    case 'draft_docs':
      return `Draft a clean, accurate README / technical documentation outline for this project.\n\nProject:\n${safeJson}`;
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
    const { userClient, adminClient } = getClients(authHeader);

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const userId = authData.user.id;
    const { data: profile } = await adminClient
      .from('profiles')
      .select('id, is_suspended')
      .eq('id', userId)
      .maybeSingle();

    if (!profile || profile.is_suspended) {
      return jsonResponse({ error: 'Account is suspended' }, 403);
    }

    // Strict rate limit: max 20 AI requests per hour per user
    const allowed = await checkRateLimit(adminClient, `ai-assist:${userId}`, 20, 3600);
    if (!allowed) {
      return jsonResponse({ error: 'AI usage limit reached. Please try again later.' }, 429);
    }

    const body = await req.json();
    const { feature, payload = {} } = body as {
      feature: AiFeature;
      payload: Record<string, unknown>;
    };

    if (!feature || !VALID_FEATURES.includes(feature)) {
      return jsonResponse({ error: 'Invalid AI feature requested' }, 400);
    }

    const aiApiKey = Deno.env.get('AI_API_KEY');
    const aiEndpoint = Deno.env.get('AI_API_ENDPOINT');
    const aiModel = Deno.env.get('AI_MODEL') || 'gemini-2.5-flash';

    await adminClient.from('ai_usage_logs').insert({ user_id: userId, feature });

    if (!aiApiKey || !aiEndpoint) {
      return jsonResponse(
        {
          configured: false,
          disclaimer: 'AI suggestions are advisory only and not technical verification.',
          suggestion:
            'Server-side AI provider secrets (AI_API_KEY / AI_API_ENDPOINT) are not configured yet. Configure them in Supabase Edge Function Secrets to enable live AI generation.',
        },
        200,
      );
    }

    const prompt = buildPrompt(feature, payload);
    const response = await fetch(aiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiApiKey}`,
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      return jsonResponse({ error: 'AI provider request failed' }, 502);
    }

    const result = await response.json();
    const content =
      result?.choices?.[0]?.message?.content ??
      result?.candidates?.[0]?.content?.parts?.[0]?.text ??
      'No suggestion returned.';

    return jsonResponse({
      configured: true,
      disclaimer: 'AI-generated suggestions are advisory only and do not constitute technical verification.',
      suggestion: content,
    });
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
