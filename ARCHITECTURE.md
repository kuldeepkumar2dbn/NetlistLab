# Technical Architecture — Universal Project Showcase Platform

**Version:** 1.0 (Phase 0 Baseline)

---

## 1. Architectural Overview

The platform follows a **3-tier serverless web architecture** with strict separation between the client SPA, server-side edge logic, and PostgreSQL data/storage layers:

1. **Client Layer (React + TypeScript + Vite + Tailwind CSS on Vercel):**
   - Renders the public showcase, dynamic project forms, user dashboard, and admin UI.
   - Communicates with Supabase Auth, PostgREST (for RLS-protected reads), and Supabase Edge Functions (for privileged writes, file verification, and admin actions).
   - Contains **zero** secrets or service-role keys.
2. **Serverless Edge Layer (Supabase Edge Functions / Deno):**
   - Enforces server-side validation (Zod), rate limiting, CAPTCHA verification, magic-byte file inspection, role verification, and audit logging.
   - Holds `SUPABASE_SERVICE_ROLE_KEY` securely in server environment variables for controlled operations.
3. **Data & Storage Layer (Supabase PostgreSQL + Supabase Storage):**
   - Enforces Row Level Security (RLS) on every table and storage bucket.
   - Stores normalized relational data, universal project-type configurations, and private/public project assets.

---

## 2. System Context Diagram

```mermaid
flowchart TD
    User["Visitor / Registered User / Admin"] -->|HTTPS| Vercel["Vercel CDN & SPA (React + TS)"]
    Vercel -->|Auth & RLS Reads| SupaAuth["Supabase Auth & PostgREST"]
    Vercel -->|Validated Writes & Admin Ops| EdgeFn["Supabase Edge Functions (Deno)"]
    EdgeFn -->|Service Role / Parameterized SQL| Postgres["Supabase PostgreSQL (RLS Enabled)"]
    SupaAuth -->|JWT + RLS| Postgres
    Vercel -->|Signed Upload| Storage["Supabase Storage (Quarantine & Media Buckets)"]
    EdgeFn -->|Verify Magic Bytes & Move| Storage
```

---

## 3. Key Technical Decisions

### Decision 1: Hybrid Relational + EAV-Typed Universal Engine
- **Choice:** Store common project attributes as typed columns on `projects`, and project-type-specific attributes in `project_field_values` backed by `project_type_fields` definitions.
- **Why:** Pure JSONB blobs make SQL filtering, referential integrity, and per-field validation harder. Separate tables per project type violate the Universal Project Engine requirement. The hybrid approach gives strong typing, foreign keys to `project_assets`, and zero schema migrations when adding new project types.

### Decision 2: Edge Functions for High-Risk Mutations
- **Choice:** Route project submission, file upload verification, report submission, and all admin moderation/role changes through Supabase Edge Functions rather than direct client-to-table writes.
- **Why:** Direct PostgREST writes cannot inspect file magic bytes, enforce sliding-window rate limits, verify Turnstile CAPTCHA tokens, or guarantee atomic audit log creation.

### Decision 3: Quarantine-then-Promote File Upload Pipeline
- **Choice:** Clients upload to a private `uploads-quarantine` bucket via short-lived signed URLs. An Edge Function inspects file headers (magic bytes), size, and ownership, assigns a UUID filename, and promotes the file to `project-media` (still RLS-gated until the project is `published`).
- **Why:** Prevents unapproved media from leaking publicly, blocks disguised executables, and avoids routing large binary payloads through Edge Function memory limits where possible.

### Decision 4: Light-First, Minimal Dependency Frontend
- **Choice:** React 18+, TypeScript (strict mode), Vite, Tailwind CSS, `lucide-react`, `react-router-dom`, `zod`, `react-markdown` (without raw HTML).
- **Why:** Minimizes bundle size, avoids unnecessary third-party attack surface, and keeps the UI clean, fast, and maintainable.

---

## 4. Folder Structure (Planned for Phase 1)

```text
project-showcase/
├── .env.example
├── .gitignore
├── vercel.json                  # Security headers & SPA rewrite rules
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── src/
│   ├── app/                     # App router, providers, layout shells
│   ├── components/
│   │   ├── ui/                  # Reusable primitives (Button, Input, Card, Badge, Modal)
│   │   ├── layout/              # Navbar, Footer, Sidebar, ProtectedRoute
│   │   ├── project/             # ProjectCard, DynamicFormRenderer, DynamicDetailRenderer
│   │   └── admin/               # Admin tables, moderation modals, config editors
│   ├── features/
│   │   ├── auth/                # Login, Register, AuthContext, MFA/session helpers
│   │   ├── projects/            # Explore, Detail, Submit, Edit hooks & API calls
│   │   ├── categories/          # Category browsing
│   │   ├── profile/             # Public profile & user dashboard
│   │   ├── community/           # Comments, ratings, reports
│   │   └── admin/               # Admin dashboard, moderation, user/type config, logs
│   ├── lib/
│   │   ├── supabase.ts          # Anon Supabase client
│   │   ├── validation.ts        # Shared Zod schemas & URL/file validators
│   │   └── types.ts             # TypeScript domain types
│   └── styles/                  # Tailwind base & design tokens
└── supabase/
    ├── migrations/              # Versioned SQL migrations & RLS policies
    ├── seed.sql                 # Initial categories, technologies, project types & fields
    └── functions/               # Edge Functions (submit-project, verify-upload, admin-actions, etc.)
```

---

## 5. Architectural Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **EAV Query Performance** | Filtering on many dynamic fields could slow down `/projects` | Keep core filterable fields (`category`, `project_type`, `difficulty`, `technologies`) in indexed relational tables; index `project_field_values(field_id, value_text)`. |
| **Unapproved Media Exposure** | Public bucket URLs could expose pending/rejected project files | Enforce Storage RLS or signed URLs for non-published projects; only serve public URLs for `published` project assets. |
| **Edge Function Cold Starts / Limits** | Large file uploads through Edge Functions could hit memory/timeout limits | Use direct signed URL upload to private bucket + lightweight range/header magic-byte check in Edge Function. |
| **Schema Drift in Configurable Fields** | Editing or deleting a `project_type_field` could break existing projects | Soft-deactivate fields (`is_active = false`) instead of hard-deleting fields that have existing `project_field_values`. |
| **Client-Side Role Spoofing** | Users tampering with React state or localStorage to open `/admin` | UI route guards are UX-only; every admin query and Edge Function independently verifies `profiles.role = 'admin'` on the server. |

---

## 6. External Dependencies

- **Vercel:** Frontend hosting, preview deployments, HTTPS, security headers (`vercel.json`).
- **Supabase:** PostgreSQL database, GoTrue Auth, S3-compatible Storage, Deno Edge Functions.
- **GitHub:** Source control, CI checks (TypeScript, lint, dependency audit).
- **Bot Protection (Optional/Recommended):** Cloudflare Turnstile (or hCaptcha) for registration, submissions, and reports.
