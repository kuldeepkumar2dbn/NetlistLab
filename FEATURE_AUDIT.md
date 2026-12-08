# Existing Application & Feature Audit (`FEATURE_AUDIT.md`)

**Date:** 2026-12-08  
**Baseline:** React 18 + TypeScript + Vite + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage, Edge Functions) + Vercel.

---

## 1. Current State Summary

| Area | Status | Details |
| :--- | :--- | :--- |
| **UI & Theme System** | **Implemented** | Centralized Light, Dark (`#09090b` / `#18181b` neutral charcoal), and System theme tokens in `src/styles/index.css` + `ThemeProvider` + `public/theme-init.js` + compact `ThemeSwitcher`. |
| **Public Discovery (`/`, `/projects`, `/categories`, `/categories/:slug`)** | **Implemented (Sample Catalog)** | Search, category/type/difficulty/tech filters, sorting (`newest`, `popular`, `rating`), pagination, and `ProjectCard` with neutral placeholder. Uses `sampleCatalog.ts` until connected to a live Supabase `.env`. |
| **Universal Project Engine (`src/features/engine/`)** | **Implemented** | `fieldConfigs.ts`, `schemaBuilder.ts` (dynamic Zod), `DynamicFormRenderer.tsx`, `DynamicDetailRenderer.tsx`, and `submit-project` Edge Function backed by `project_types` and `project_type_fields`. |
| **Authentication & Roles (`src/features/auth/`, `0001`/`0002` SQL)** | **Implemented** | Supabase Auth (`LoginPage`, `RegisterPage`), `profiles` table (`user`, `admin`), `is_admin()`, `is_not_suspended()`, and `trg_profiles_role_guard` preventing role self-escalation. |
| **Admin Dashboard (`/admin/*`)** | **Implemented** | Overview metrics, project moderation queue, user suspension/role management, category/engine schema viewer, reports queue, and `admin-actions` Edge Function with `audit_logs`. |
| **File Upload Pipeline (`verify-upload`)** | **Implemented (Backend)** | `uploads-quarantine` -> magic-byte inspection -> `project-media` promotion. Frontend asset uploaders in `DynamicFormRenderer` still need UI wiring. |
| **Project Editing (`/projects/:slug/edit`)** | **Missing (Placeholder)** | Route exists in `App.tsx` pointing to `PlaceholderPage`. |
| **Community (`ProjectCommunitySection`, `ReportModal`)** | **Partially Implemented** | Comments, 1–5 star ratings, and reports exist for projects; lacks threaded replies, likes, Q&A, knowledge posts, and creator following. |
| **Public Profiles (`/profile/:username`)** | **Partially Implemented** | Shows display name, username, bio, skills array, website/GitHub links, and published projects. Lacks portfolio customization, education/experience, certificates, LinkedIn, and resume download. |
| **User Dashboard (`/dashboard`)** | **Partially Implemented** | Lists user's own projects and statuses. Lacks profile completion meter, saved bookmarks, skills overview, learning progress, team invites, mentorship requests, applications, and notifications. |

---

## 2. Missing Target Features (By Pillar)

### Pillar 1 — Projects & Learning
- **Project Case Study System:** Structured case study fields (`problem_statement`, `objective`, `proposed_solution`, `results_testing`, `future_improvements`) configured in `project_type_fields` + asset upload UI in `DynamicFormRenderer`.
- **Bookmarking & Creator Following:** `project_bookmarks` and `user_follows` tables + UI actions.
- **Learning Roadmaps:** Admin-managed roadmaps (`roadmaps`, `roadmap_stages`, `roadmap_progress`) with beginner/intermediate/advanced stages and recommended projects.
- **Project Ideas Library:** Searchable `project_ideas` catalog with "Save Idea" and "Convert Idea to Project Draft" workflow.
- **Team Formation & Collaboration:** `teams`, `team_members`, `team_invitations`, and `project_teams` to display collaborators and manage collaboration status.

### Pillar 2 — Skills & Portfolios
- **Personal Portfolio Builder:** Portfolio settings (headline, featured projects, section visibility toggles, contact/collaboration preferences), `profile_education`, `profile_experience`, `profile_certificates`, LinkedIn URL, and resume PDF attachment/export.
- **Skill-Based Profiles:** Structured `skills` & `user_skills` (proficiency levels, project evidence links `user_skill_evidence`, clear distinction between `self_reported` and `evidence_linked` / `admin_reviewed`).
- **Achievements & Verified Certificates:** `achievements` & `certificates` with unique verification slugs (`/verify/:code`) and non-misleading platform scope.

### Pillar 3 — AI & Career Opportunities
- **AI Service Layer (Server-Side Edge Functions):** `ai-assistant` Edge Function powering AI Project Reviewer, AI Portfolio Assistant, AI Skill Analyzer (user-approved suggestions only), AI Idea Generator, and AI Documentation Assistant — with strict rate limits and zero frontend API keys.
- **Career & Opportunity Ecosystem:** Resume Builder (PDF export), `opportunities` (internships, entry-level jobs, hackathons, competitions), `opportunity_applications`, and consent-gated `Recruiter Dashboard` (`/recruiter`).

---

## 3. Technical Debt & Security Observations
1. **Uncommitted Working Tree:** Theme updates from the previous task are currently modified in the working tree (`git status -s`) and should be committed cleanly before starting new feature branches.
2. **Sample Catalog Fallback vs. Live Supabase Queries:** `HomePage`, `ExploreProjectsPage`, `CategoriesPage`, and `ProjectDetailPage` still read synchronously from `sampleCatalog.ts` instead of querying Supabase first when `isSupabaseConfigured === true`. Bridging `projectService.ts` to query Supabase (with `sampleCatalog` only when unconfigured) is essential before adding bookmarks, follows, and case studies.
3. **Role Expansion Guard:** Adding `recruiter` or `mentor` capabilities later must preserve `trg_profiles_role_guard` so users can never self-assign `admin` or `recruiter` privileges.
4. **Chunk Size:** Main JS bundle is ~610 kB; keep new feature modules (`Roadmaps`, `Ideas`, `Recruiter`, `ResumeBuilder`, `AI`) lazy-loaded via `React.lazy` in `App.tsx`.
