import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export type AiFeatureType =
  | 'review_project'
  | 'assist_portfolio'
  | 'analyze_skills'
  | 'generate_ideas'
  | 'draft_docs';

export interface AiResponse {
  configured: boolean;
  disclaimer: string;
  suggestion: string;
  error: string | null;
}

const DEFAULT_DISCLAIMER =
  'AI suggestions are advisory only and never represent guaranteed technical verification.';

async function invokeAiFeature(
  feature: AiFeatureType,
  payload: Record<string, unknown>,
): Promise<AiResponse> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      configured: false,
      disclaimer: DEFAULT_DISCLAIMER,
      suggestion:
        'Optional AI assistance runs through the server-side Supabase Edge Function (ai-assist). Connect Supabase and set AI_API_KEY in Edge Function Secrets to enable live AI suggestions.',
      error: null,
    };
  }

  const { data, error } = await supabase.functions.invoke('ai-assist', {
    body: { feature, payload },
  });

  if (error || !data) {
    return {
      configured: false,
      disclaimer: DEFAULT_DISCLAIMER,
      suggestion: '',
      error: error?.message ?? 'Unable to reach AI assistant right now.',
    };
  }

  return {
    configured: Boolean(data.configured),
    disclaimer: (data.disclaimer as string) ?? DEFAULT_DISCLAIMER,
    suggestion: (data.suggestion as string) ?? '',
    error: null,
  };
}

export const aiService = {
  reviewProject: (project: { title: string; summary: string; description: string; fields?: unknown }) =>
    invokeAiFeature('review_project', project),

  assistPortfolio: (profile: { headline: string; bio: string; skillsCount: number }) =>
    invokeAiFeature('assist_portfolio', profile),

  analyzeSkills: (text: string) => invokeAiFeature('analyze_skills', { text }),

  generateIdeas: (prefs: { interests: string; difficulty: string }) =>
    invokeAiFeature('generate_ideas', prefs),

  draftDocs: (project: { title: string; summary: string; description: string }) =>
    invokeAiFeature('draft_docs', project),
};
