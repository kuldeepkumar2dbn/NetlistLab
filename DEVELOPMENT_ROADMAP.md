# Phased Development Roadmap (`DEVELOPMENT_ROADMAP.md`)

**Version:** 1.0 (Phase 0 Baseline)  
**Rule:** Each phase ends with verification tests, documentation updates, and a clean Git commit before advancing.

---

## Phase 0 — Planning and Documentation (Current Phase)
- **Deliverables:** `PRD.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `PROJECT_ENGINE.md`, `USER_ROLES.md`, `DEVELOPMENT_ROADMAP.md`, `DESIGN_SYSTEM.md`, `SECURITY_PLAN.md`, `SECURITY_TEST_PLAN.md`.
- **Exit Gate:** User review and explicit approval of architecture, assumptions, and open questions.

## Phase 1 — Frontend Foundation
- **Goals:** Initialize Vite + React + TypeScript (strict) + Tailwind CSS + Lucide icons + React Router.
- **Deliverables:**
  - `.env.example`, `.gitignore`, `vercel.json` (initial security headers).
  - Design system primitives (`Button`, `Input`, `Select`, `Card`, `Badge`, `Modal`, `Skeleton`, `EmptyState`).
  - App shell (`Navbar`, `Footer`, mobile drawer, route placeholders for all defined routes).
- **Exit Gate:** `npm run build` and `tsc --noEmit` pass cleanly; responsive layout verified.

## Phase 2 — Public Website (UI & Mock/Seeded Structure)
- **Goals:** Build public-facing discovery and detail layouts.
- **Deliverables:**
  - `/` Home page (hero, featured/latest sections, category cards).
  - `/projects` Explore page (search bar, category/type/difficulty/tech filters, sort, pagination).
  - `/categories` and `/categories/:slug`.
  - `/projects/:slug` Project detail layout (clean sections, safe external link UI).
- **Exit Gate:** Responsive verification across desktop/tablet/mobile; zero console errors.

## Phase 3 — Backend and Authentication
- **Goals:** Provision Supabase project, schema, auth, storage, and RLS.
- **Deliverables:**
  - SQL migrations for all tables, indexes, triggers (`prevent_role_self_escalation`), and RLS policies.
  - Seed script for initial `categories`, `technologies`, `project_types`, and `project_type_fields`.
  - Supabase Auth integration (`/login`, `/register`, email verification, password reset, `AuthContext`).
  - Storage buckets (`uploads-quarantine`, `project-media`) with Storage RLS.
  - Edge Function `verify-upload` (magic-byte check, size check, randomized UUID path).
- **Exit Gate:** RLS policies tested for `anon`, `user`, and `admin`; auth flows verified.

## Phase 4 — Universal Project Engine
- **Goals:** Implement configuration-driven submission, editing, and rendering.
- **Deliverables:**
  - Dynamic Zod schema generator from `project_type_fields`.
  - `DynamicFormRenderer` powering `/submit-project` and `/projects/:slug/edit`.
  - `DynamicDetailRenderer` powering `/projects/:slug` and admin review preview.
  - Edge Function `submit-project` (server-side validation, rate limit, atomic writes).
  - User `/dashboard` (drafts, pending, published, rejected with admin feedback).
- **Exit Gate:** Adding a new `project_type` via DB/seed renders a complete working form and detail page with zero code changes.

## Phase 5 — Admin Dashboard
- **Goals:** Build protected administrative and moderation workflows.
- **Deliverables:**
  - `/admin` Overview (real DB metrics, recent activity).
  - `/admin/projects` Moderation queue (approve, reject with feedback, unpublish).
  - `/admin/users` User & role management (suspend/unsuspend, role updates with safeguards).
  - `/admin/categories` Category, technology, and `project_types`/`project_type_fields` editor.
  - `/admin/reports` Reports queue + Audit Logs viewer.
  - Edge Functions for all admin actions with server-side role verification and `audit_logs` writes.
- **Exit Gate:** Non-admin users receive `403` on all admin endpoints; all admin actions create audit log entries.

## Phase 6 — Website and AI Project Showcase Enhancements
- **Goals:** Polish specialized showcase features within the universal engine.
- **Deliverables:**
  - Desktop/mobile screenshot gallery viewer on project detail pages.
  - Safe live URL presentation (HTTP/HTTPS validated, `noopener noreferrer`, external link warning badge, no iframes).
  - Rich AI project I/O example formatting and code snippet syntax highlighting.
  - Related projects recommendation query (matching category/technologies).

## Phase 7 — Community Features
- **Goals:** Enable authentic community interaction.
- **Deliverables:**
  - `/profile/:username` public profile page + profile editor in `/dashboard`.
  - Comments (create, edit, delete own; safe markdown/text rendering).
  - 1–5 star ratings with atomic average/count triggers.
  - Content reporting modal (`reports` table + rate limiting).

## Phase 8 — Security and Quality Assurance
- **Goals:** Execute full security and quality verification before launch.
- **Deliverables:**
  - Execute all test cases in `SECURITY_TEST_PLAN.md` (IDOR, privilege escalation, RLS, upload bypass, XSS, rate limits).
  - Run `npm audit`, TypeScript strict check, ESLint, and security header checks.
  - Fix all critical/high findings; document any remaining risks.

## Phase 9 — Deployment
- **Goals:** Production launch on Vercel + Supabase.
- **Deliverables:**
  - Separate Supabase production project and environment variables in Vercel.
  - Custom domain, HTTPS, production `vercel.json` CSP & security headers.
  - Supabase automated backups, error monitoring, and launch checklist sign-off.
