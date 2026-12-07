# Cleanup & Maintainability Plan (`CLEANUP_PLAN.md`)

**Objective:** Improve readability, remove duplication, fix silent error handling, and eliminate lint/bundle warnings while preserving 100% of existing functionality, the Universal Project Engine, and all security controls.

---

## Proposed Changes by Classification

| # | Proposed Change | Target Files | Classification | Impact / Risk |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Initialize local Git repository & create a clean baseline checkpoint commit before edits | `.git` | **Safe cleanup** | Zero code impact; enables safe diffing & rollback. |
| **2** | Extract shared `CategoryIcon` component to remove duplication | `src/components/project/CategoryIcon.tsx`, `HomePage.tsx`, `CategoriesPage.tsx` | **Safe cleanup / Code simplification** | Low risk; identical UI output. |
| **3** | Share `SECTION_TITLES` and `renderDynamicFieldValue` between `DynamicFormRenderer`, `DynamicDetailRenderer`, and `ProjectDetailPage` | `src/features/engine/fieldConfigs.ts`, `DynamicDetailRenderer.tsx`, `DynamicFormRenderer.tsx`, `ProjectDetailPage.tsx` | **Code simplification** | Medium — verify `ProjectDetailPage` and `/submit-project` preview render identically. |
| **4** | Split `AuthContext` instance/hook from `AuthProvider` to resolve ESLint `react-refresh/only-export-components` warning | `src/features/auth/AuthContext.tsx`, `src/features/auth/useAuth.ts` (and imports) | **Structural refactoring** | Low risk; eliminates the sole lint warning. |
| **5** | Add explicit error state & retry/alert UI to Supabase data fetches | `DashboardPage.tsx`, `ProfilePage.tsx`, `AdminOverviewPage.tsx`, `AdminProjectsPage.tsx`, `AdminUsersPage.tsx`, `AdminReportsPage.tsx` | **Code simplification / Reliability** | Low risk; prevents silent failures. |
| **6** | Add `useEffect` in `ProjectCommunitySection.tsx` to load existing comments & user rating when Supabase is configured | `src/components/project/ProjectCommunitySection.tsx` | **Code simplification / Bug fix** | Low risk; makes live Supabase comments load on mount. |
| **7** | Move `isValidHttpUrl` into `supabase/functions/_shared/security.ts` | `supabase/functions/_shared/security.ts`, `supabase/functions/submit-project/index.ts` | **Safe cleanup** | Zero frontend impact; cleaner Edge Function shared module. |
| **8** | Lazy-load `/admin/*` and `/submit-project` routes in `src/App.tsx` with `React.lazy` + `Suspense` | `src/App.tsx` | **Structural refactoring (Performance)** | Low risk; splits bundle below 500 kB warning threshold. |
| **9** | Create `CODE_STRUCTURE.md` (beginner-friendly architecture & maintenance guide) and `CLEANUP_REPORT.md` | `CODE_STRUCTURE.md`, `CLEANUP_REPORT.md` | **Documentation** | Zero runtime impact. |

---

## Items Explicitly Preserved (Not Removed or Weakened)
- All 16 Supabase tables, triggers (`trg_profiles_role_guard`), and RLS policies (`0001_initial_schema.sql`, `0002_rls_policies.sql`).
- All Edge Functions (`verify-upload`, `submit-project`, `admin-actions`) and magic-byte/rate-limit checks.
- Universal Project Engine (`project_types` + `project_type_fields` + `buildDynamicZodSchema` + `DynamicFormRenderer` + `DynamicDetailRenderer`).
- All `package.json` dependencies (all 6 runtime packages are verified necessary).

---

## Awaiting Approval
Please review [CODE_AUDIT.md](file:///c:/antigravity%20ide%20projects/project%20showcase/CODE_AUDIT.md) and this [CLEANUP_PLAN.md](file:///c:/antigravity%20ide%20projects/project%20showcase/CLEANUP_PLAN.md). Once you approve, I will execute the cleanup in small, verified batches and produce `CODE_STRUCTURE.md` and `CLEANUP_REPORT.md`.
