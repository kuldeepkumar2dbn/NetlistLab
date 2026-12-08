# Code Structure & Maintenance Guide (`CODE_STRUCTURE.md`)

This guide explains how the **Universal Project Showcase Platform** is organized so you can read, debug, and extend it manually without relying on AI.

---

## 1. Main Folder Structure

```text
project showcase/
├── src/
│   ├── app/ / src/App.tsx        # Main router & lazy-loaded admin/submit routes
│   ├── components/
│   │   ├── ui/                   # Generic UI building blocks (Button, Input, Card, Modal, etc.)
│   │   ├── layout/               # AppLayout, Navbar, Footer
│   │   ├── project/              # ProjectCard, CategoryIcon, ProjectMediaGallery, Community, ReportModal
│   │   └── admin/                # AdminLayout (sidebar + role guard)
│   ├── data/
│   │   └── sampleCatalog.ts      # Seed/fallback catalog used when Supabase .env is not configured
│   ├── features/
│   │   ├── ai/                   # Reusable client AI wrapper (calls server-side ai-assist Edge Fn)
│   │   ├── auth/                 # AuthContext (provider) & useAuth (hook)
│   │   ├── engine/               # Universal Project Engine (fieldConfigs, schemaBuilder, renderers)
│   │   ├── portfolio/            # Portfolio builder, skills, education, experience, bookmarks, follows
│   │   ├── projects/             # projectService.ts (search, filter, sort, related & skill recommendations)
│   │   └── theme/                # ThemeContext & useTheme (Light, Dark, System)
│   ├── lib/
│   │   ├── supabase.ts           # Browser Supabase client (uses anon key only)
│   │   ├── types.ts              # Shared TypeScript interfaces
│   │   └── validation.ts         # Shared URL safety & Zod validators
│   ├── pages/                    # Public, authenticated, and /admin/* pages
│   └── styles/index.css          # Tailwind CSS entry & base focus styles
├── supabase/
│   ├── migrations/               # SQL schema (0001) and RLS policies (0002)
│   ├── seed.sql                  # Initial categories, technologies, and project_types
│   └── functions/                # Deno Edge Functions (_shared, verify-upload, submit-project, admin-actions)
├── tests/                        # Node.js unit tests (npm test)
├── .env.example                  # Template for public frontend env vars
└── vercel.json                   # SPA rewrite + HTTP security headers (CSP, HSTS, X-Frame-Options)
```

---

## 2. Frontend Architecture
- **UI Primitives (`src/components/ui/`):** Reusable, accessible components (`Button`, `Input`, `Textarea`, `Select`, `Card`, `Badge`, `Modal`, `Skeleton`, `EmptyState`). Always use these instead of duplicating form or button markup.
- **Routing (`src/App.tsx`):** Uses `react-router-dom`. Public pages load eagerly; `/submit-project` and `/admin/*` are lazy-loaded via `React.lazy` + `Suspense`.

## 3. Backend Architecture & Database Operations
- **Direct RLS Reads:** Public and owner-scoped reads use `supabase.from(...)` from `src/lib/supabase.ts`, protected by PostgreSQL Row Level Security (`0002_rls_policies.sql`).
- **Privileged / Validated Writes:** Project submission (`submit-project`), file verification (`verify-upload`), and admin moderation (`admin-actions`) run through **Supabase Edge Functions** (`supabase/functions/`), which verify JWTs, enforce rate limits, validate payloads, and log to `audit_logs`.

## 4. Authentication & Authorization
- **Provider & Hook:** `AuthProvider` (`src/features/auth/AuthContext.tsx`) manages Supabase Auth sessions and loads `profiles`; components read auth state via `useAuth()` (`src/features/auth/useAuth.ts`).
- **Security Enforcement:** UI checks (`AdminLayout.tsx`) only control navigation UX. Real authorization is enforced by PostgreSQL RLS (`is_admin()`, `is_not_suspended()`, `trg_profiles_role_guard`) and Edge Functions.

## 5. Universal Project Engine
- **How it works:**
  1. `project_types` and `project_type_fields` (in Postgres, with fallback in `src/features/engine/fieldConfigs.ts`) define the fields for each project type.
  2. `buildDynamicZodSchema` (`src/features/engine/schemaBuilder.ts`) builds client validation rules dynamically from those field definitions.
  3. `DynamicFormRenderer.tsx` renders the submission form sections.
  4. `DynamicDetailRenderer.tsx` (`DynamicDetailRenderer` & `DynamicFieldValueDisplay`) renders project specifications consistently on both `/projects/:slug` and `/submit-project` preview.

## 6. Environment Variables
- `.env` (gitignored, copied from `.env.example`):
  - `VITE_SUPABASE_URL` — Public Supabase project URL
  - `VITE_SUPABASE_ANON_KEY` — Public Supabase anon key
- **Never** add `SUPABASE_SERVICE_ROLE_KEY` to `.env` or any `VITE_*` variable; it belongs only in Supabase Edge Function Secrets.

## 7. Common Maintenance Tasks
- **Add a new UI component:** Create it in `src/components/ui/` (if generic) or `src/components/project/` (if domain-specific), and export from `src/components/ui/index.ts` if generic.
- **Modify an existing page:** Edit the corresponding file in `src/pages/`. Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` afterward.
- **Add a new project category or type:**
  - In a live database: insert into `public.categories`, `public.project_types`, and `public.project_type_fields` (via SQL migration or Admin Console).
  - For local fallback mode: update `SAMPLE_CATEGORIES` / `SAMPLE_PROJECT_TYPES` in `src/data/sampleCatalog.ts` and `FALLBACK_PROJECT_TYPE_FIELDS` in `src/features/engine/fieldConfigs.ts`.
- **Add a new API integration:** Follow [EXTERNAL_INTEGRATIONS.md](file:///c:/antigravity%20ide%20projects/project%20showcase/EXTERNAL_INTEGRATIONS.md) — keep secret keys strictly in Supabase Edge Functions and validate all inputs/URLs on the server.
