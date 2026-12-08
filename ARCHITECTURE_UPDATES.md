# Architecture Updates (`ARCHITECTURE_UPDATES.md`)

**Principle:** Extend the existing 3-tier serverless architecture (Vercel React/TS SPA + Supabase Edge Functions + PostgreSQL/Storage with RLS) without introducing duplicate databases, auth providers, or hardcoded project engines.

---

## 1. Universal Project Engine Extensions
- **Project Case Studies:** Implemented by adding standardized `project_type_fields` (`problem_statement`, `objective`, `proposed_solution`, `results_testing`, `key_learnings`, `future_improvements`) and `display_section = 'case_study'` — reusing `buildDynamicZodSchema`, `DynamicFormRenderer`, `DynamicDetailRenderer`, and `submit-project` without category-specific upload systems.
- **Asset Upload UI:** Wire `DynamicFormRenderer` (`asset_image`, `asset_file`, `asset_video`) to the existing `uploads-quarantine` -> `verify-upload` Edge Function pipeline.
- **Project Editing (`/projects/:slug/edit`):** Reuse `SubmitProjectPage` in edit mode (hydrated from `projects` + `project_field_values` + `project_steps`), secured by `author_id = auth.uid()` RLS and server checks.

## 2. Portfolio, Skills & Privacy Architecture
- **Consent-First Recruiter Discovery:** Profiles default `open_to_opportunities = false`. Recruiters (`is_recruiter = true`, admin-approved) can query only public portfolio fields where `open_to_opportunities = true` and `is_suspended = false`. Private email addresses, draft projects, and `opportunity_applications` are never exposed to recruiters.
- **Skill Evidence Integrity:** `user_skills` separates `self_reported` from `evidence_linked` (linked to a `published` project) and `admin_reviewed`.

## 3. Isolated AI Service Layer (Phase 3)
- **Zero Frontend Secrets:** All AI provider calls happen inside a dedicated Supabase Edge Function (`supabase/functions/ai-assist/index.ts`).
- **Reusable Client Wrapper (`src/features/ai/aiService.ts`):** UI components call `aiService` methods (`reviewProject`, `assistPortfolio`, `analyzeSkills`, `generateIdeas`, `draftDocs`), never calling provider APIs directly.
- **Guardrails:**
  - Opt-in only; platform works 100% if AI keys are not configured.
  - Per-user rate limiting via `rate_limits` / `ai_usage_logs`.
  - Suggested skills from `analyzeSkills` require explicit user approval before insertion into `user_skills`.

## 4. Bundle & Performance Strategy
- Keep initial public bundle fast by lazy-loading new feature modules (`/roadmaps`, `/ideas`, `/teams`, `/mentors`, `/recruiter`, `/dashboard/resume`, `/admin/*`) via `React.lazy` + `Suspense` in `src/App.tsx`.
