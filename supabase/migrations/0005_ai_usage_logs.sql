-- 0005_ai_usage_logs.sql
-- Phase 3: Server-side AI usage tracking and rate limiting
-- Strictly additive & non-destructive migration.

CREATE TABLE public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature text NOT NULL CHECK (feature IN (
    'review_project',
    'assist_portfolio',
    'analyze_skills',
    'generate_ideas',
    'draft_docs'
  )),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_usage_user_time ON public.ai_usage_logs(user_id, created_at DESC);

-- Enable RLS with no public policies (written/read strictly via service_role in Edge Functions)
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_usage_admin_select" ON public.ai_usage_logs
  FOR SELECT USING (public.is_admin());
