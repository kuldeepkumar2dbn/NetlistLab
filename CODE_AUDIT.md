# Code Quality & Maintainability Audit (`CODE_AUDIT.md`)

**Baseline Verification Before Audit:**
- `git status`: Not initialized as a Git repository yet.
- `npm.cmd test`: 5 / 5 passed (`tests/security-validation.test.ts`).
- `npm.cmd run typecheck`: Passed (0 errors).
- `npm.cmd run lint`: Passed (0 errors, 1 warning in `src/features/auth/AuthContext.tsx`).
- `npm.cmd run build`: Passed (`dist/assets/index-sAnxz1cB.js` = `635.96 kB`, Vite chunk-size warning).

---

## Audit Findings

### 1. Duplicate `categoryIcons` Mapping
- **Location:** `src/pages/HomePage.tsx` (lines 7–13) and `src/pages/CategoriesPage.tsx` (lines 6–12)
- **Problem:** Both pages define an identical icon lookup object mapping `Cpu`, `Globe`, `Sparkles`, `Bot`, and `Terminal` to Lucide icons.
- **Why problematic:** Adding a new category icon requires updating two files manually.
- **Recommended improvement:** Extract a single `CategoryIcon` component in `src/components/project/CategoryIcon.tsx`.
- **Safe?** Yes. **Affects other features?** No.

### 2. Duplicate Dynamic Field Value Rendering
- **Location:** `src/pages/ProjectDetailPage.tsx` (`renderFieldValue`, lines 23–76) and `src/features/engine/DynamicDetailRenderer.tsx` (`renderValue`, lines 20–78)
- **Problem:** Both files implement the same rendering branches for `boolean`, `list`, `key_value_list`, `input_output_examples`, and fallback text.
- **Why problematic:** Violates the Universal Project Engine's single-renderer principle; any formatting or security improvement must be applied twice.
- **Recommended improvement:** Export a shared `renderDynamicFieldValue` helper (or reuse `DynamicDetailRenderer`) from `src/features/engine/DynamicDetailRenderer.tsx`.
- **Safe?** Yes. **Affects other features?** Touches `ProjectDetailPage.tsx` and `SubmitProjectPage.tsx` preview; both must be tested after unification.

### 3. Duplicate `SECTION_TITLES` Constant
- **Location:** `src/features/engine/DynamicFormRenderer.tsx` and `src/features/engine/DynamicDetailRenderer.tsx`
- **Problem:** Both files define the exact same `SECTION_TITLES` record (`overview`, `technical`, `media`, `outcomes`, `details`).
- **Why problematic:** Section title changes can drift between the submission form and detail view.
- **Recommended improvement:** Export `SECTION_TITLES` from `src/features/engine/fieldConfigs.ts` (or a shared engine constant) and import in both renderers.
- **Safe?** Yes. **Affects other features?** No.

### 4. ESLint Fast-Refresh Warning in `AuthContext.tsx`
- **Location:** `src/features/auth/AuthContext.tsx` (line 173)
- **Problem:** Exporting both `AuthProvider` (React component) and `useAuth` (hook) from the same file triggers `react-refresh/only-export-components`.
- **Why problematic:** Breaks Vite HMR state preservation during local development.
- **Recommended improvement:** Keep `AuthContext` + `useAuth` in `src/features/auth/useAuth.ts` (or `authContext.ts`) and export only `AuthProvider` from `AuthContext.tsx`.
- **Safe?** Yes. **Affects other features?** Requires updating `useAuth` import paths or re-exporting cleanly.

### 5. Missing Error Handling on Supabase Reads
- **Location:** `src/pages/DashboardPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/admin/AdminOverviewPage.tsx`, `src/pages/admin/AdminProjectsPage.tsx`, `src/pages/admin/AdminUsersPage.tsx`, `src/pages/admin/AdminReportsPage.tsx`
- **Problem:** `.then(({ data }) => ...)` ignores the `error` object returned by Supabase queries.
- **Why problematic:** Network/RLS errors fail silently, showing an empty state instead of an actionable error message.
- **Recommended improvement:** Capture `error` state in each page and display a clean inline error alert with a retry button.
- **Safe?** Yes. **Affects other features?** Improves reliability on all authenticated/admin pages.

### 6. Missing Initial Fetch in `ProjectCommunitySection.tsx`
- **Location:** `src/components/project/ProjectCommunitySection.tsx` (lines 24–37)
- **Problem:** `comments` and `userRating` initialize empty and are only updated when the user posts a new comment or rating; existing comments from the DB are not loaded on mount.
- **Why problematic:** When connected to live Supabase, existing comments on a project would not appear after page reload.
- **Recommended improvement:** Add a `useEffect` that fetches visible `comments` (and current user's `ratings` row) when `isConfigured && supabase` is true, with loading/error handling.
- **Safe?** Yes. **Affects other features?** Completes live Supabase wiring for `ProjectDetailPage`.

### 7. Duplicate `isValidHttpUrl` in Edge Functions
- **Location:** `supabase/functions/submit-project/index.ts` (lines 4–11)
- **Problem:** Defines a local `isValidHttpUrl` instead of placing it in `supabase/functions/_shared/security.ts`.
- **Why problematic:** Any future URL validation hardening in Edge Functions would have to be duplicated.
- **Recommended improvement:** Move `isValidHttpUrl` into `supabase/functions/_shared/security.ts` and import it.
- **Safe?** Yes. **Affects other features?** No.

### 8. Oversized Single Frontend Bundle (`635.96 kB`)
- **Location:** `src/App.tsx` (eager imports for all admin and submission pages)
- **Problem:** Every visitor downloads all `/admin/*` and `/submit-project` code on initial landing.
- **Why problematic:** Triggers Vite's >500 kB chunk warning and slows first paint on mobile.
- **Recommended improvement:** Use `React.lazy` + `Suspense` for `/admin/*` and `/submit-project` routes.
- **Safe?** Yes. **Affects other features?** Minor loading fallback during route transition.

### 9. Incomplete `/projects/:slug/edit` Route
- **Location:** `src/App.tsx` (line 33)
- **Problem:** Currently renders `PlaceholderPage` instead of an owner project editor.
- **Why problematic:** Registered users cannot edit existing drafts/projects from the UI yet.
- **Recommended improvement:** Keep clearly marked as incomplete or wire `SubmitProjectPage` in edit mode in a dedicated follow-up task (do not invent unapproved features during cleanup).

### 10. Dependencies Review (`package.json`)
- **Dependencies:** `react`, `react-dom`, `react-router-dom`, `lucide-react`, `zod`, `@supabase/supabase-js`.
- **Audit result:** Every single dependency is actively used and essential. **Zero unnecessary dependencies found.**
