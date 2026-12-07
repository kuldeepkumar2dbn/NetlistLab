# Product Requirements Document (PRD) — Universal Project Showcase Platform

**Version:** 1.0 (Phase 0 Baseline)  
**Status:** Draft for Review  
**Core Tagline:** *Every Build Deserves a Showcase.*

---

## 1. Executive Summary

The Universal Project Showcase Platform is an independent, multi-user web platform where students, developers, engineers, and creators publish, document, and showcase practical technology projects across hardware, software, web, robotics, embedded systems, and AI.

Unlike static personal portfolios or category-locked upload sites, the platform is powered by a **Universal, Configuration-Driven Project Engine** that adapts submission forms, validation, search filters, and detail views dynamically based on project-type configuration.

---

## 2. Target Audiences & Personas

| Audience | Goals | Key Needs |
| :--- | :--- | :--- |
| **Students & Learners** | Document academic/personal builds, get feedback, build credibility | Guided submission forms, step-by-step documentation, difficulty tags |
| **Developers & Engineers** | Publish software, AI, and hardware projects; grow public profile | Rich tech stack tagging, GitHub/live demo links, clean project pages |
| **Recruiters & Organizations** | Discover talent and evaluate real-world engineering work | Reliable search/filtering, verified author profiles, clear project outcomes |
| **Platform Administrators** | Maintain content quality, safety, and system configuration | Protected moderation queue, user/role management, configurable types, audit logs |

---

## 3. Product Scope (v1 Release)

### 3.1 Supported Project Domains (Initial Configuration)
1. **Electronics & Hardware** (circuit diagrams, BOM/components, wiring, working principle, demo video)
2. **Embedded Systems & IoT** (microcontroller/board, firmware repo, pinout/wiring, protocols)
3. **Robotics** (mechanical/electrical overview, sensors/actuators, control code, demo video)
4. **Software & Programming** (architecture, source repo, installation/usage, features)
5. **Websites & Web Applications** (live URL, desktop/mobile screenshots, features, challenges, learning outcomes, optional AI-assisted disclosure)
6. **AI-Powered Projects & Tools** (models/tools used, input/output examples, implementation details, demo link, source repo)

New project types and categories must be addable via configuration/database records without code rewrites.

### 3.2 Core Functional Requirements

#### FR-1: Public Discovery & Navigation
- Main navigation: `Home` | `Explore Projects` | `Engineering` | `Websites & Apps` | `AI Projects` | `Community` (plus separate Account actions: `Login`, `Register`, `Dashboard` / `Profile` / `Submit Project`).
- Search by project title and summary/description.
- Filter by category, project type, technologies, and difficulty level (`beginner`, `intermediate`, `advanced`).
- Sort by newest and popularity (views/rating).
- Only `published` projects are visible to visitors and non-owner users.

#### FR-2: Universal Project Submission & Lifecycle
- Authenticated users submit projects via `/submit-project` using a dynamic form driven by the selected `project_type`.
- Project lifecycle states: `draft` -> `pending_review` -> `published` | `rejected` -> `archived`.
- Users can save drafts, submit for review, edit their own projects, and view moderation feedback on `/dashboard`.
- Editing a `published` project's core content may either update directly or trigger re-review (see Open Questions in Section 7).

#### FR-3: Project Detail Pages (`/projects/:slug`)
- Displays common metadata (title, author, category, type, difficulty, technologies, dates, ratings).
- Dynamically renders project-type-specific sections (e.g., circuit diagram + components for Electronics; live URL + screenshots + challenges for Websites; model info + I/O examples for AI).
- Displays build/implementation steps (`project_steps`) and downloadable/viewable documents (`project_assets`).
- External links open safely (`rel="noopener noreferrer"`). No iframe embedding of arbitrary external sites in v1.
- Displays related projects and community comments/ratings.

#### FR-4: Community & Profiles
- Public user profiles (`/profile/:username`) showing bio, links, skills, and published projects.
- Registered users can rate projects (1–5 stars, one rating per user per project), post comments, and report inappropriate projects or comments.
- No fake users, fake ratings, or inflated statistics.

#### FR-5: Protected Admin Dashboard (`/admin/*`)
- Accessible exclusively to server-verified `admin` users.
- Overview metrics: total users, total published projects, pending submissions, rejected submissions, recent activity.
- Project moderation queue: approve, reject with required feedback, or unpublish.
- User management: view users, suspend/ban accounts, manage roles (with safeguards).
- Category, technology, and project-type/field configuration management.
- Reports queue: review reported projects/comments and take moderation action.
- Read-only audit logs for all administrative and security-sensitive actions.

---

## 4. Non-Functional Requirements

| Area | Requirement |
| :--- | :--- |
| **Security** | OWASP Top 10 alignment, strict RLS on all tables, server-side validation, magic-byte file verification, no service-role keys in frontend. |
| **UI/UX** | Clean, modern, light-first palette (off-white background, charcoal/navy text, blue accent, grey borders). No sci-fi/neon/heavy glassmorphism. |
| **Responsiveness** | Fully usable on desktop, tablet, and mobile viewports. |
| **Performance** | Fast initial load, paginated queries, indexed search/filters, optimized image delivery. |
| **Maintainability** | Strict TypeScript, modular component architecture, clear separation of frontend, Edge Functions, and database policies. |

---

## 5. Routes Map

- `/` — Home (hero, featured/recent published projects, category highlights)
- `/projects` — Explore all projects (search, filters, sorting, pagination)
- `/projects/:slug` — Universal project detail view
- `/categories` — Browse all categories
- `/categories/:slug` — Category-specific projects
- `/submit-project` — Universal dynamic project submission (authenticated)
- `/projects/:slug/edit` — Edit own project (authenticated owner)
- `/profile/:username` — Public user profile
- `/dashboard` — User dashboard (my projects, statuses, admin feedback, profile settings)
- `/login` — Login
- `/register` — Registration
- `/admin` — Admin overview & metrics
- `/admin/projects` — Project moderation queue
- `/admin/users` — User & role management
- `/admin/categories` — Category & project-type/field configuration
- `/admin/reports` — Reports & comment moderation (plus Audit Logs view)

---

## 6. Missing Requirements & Recorded Assumptions

### Recorded Assumptions
1. **Default Moderation Workflow:** New project submissions require admin approval (`pending_review` -> `published`) before appearing publicly, as implied by "Pending submissions" and "Project approval and rejection" in the Admin Dashboard.
2. **File Size & Media Limits (v1 Baseline):** Images up to 5 MB (JPEG, PNG, WebP), PDFs/documents up to 10 MB, and demonstration videos up to 50 MB (MP4/WebM) or external YouTube/Vimeo links.
3. **Comment Threading:** Flat comments or 1-level replies in v1 to keep moderation and UI clean.
4. **Email Verification:** Required before a registered user can submit projects, comment, or rate.
5. **Language:** English UI in v1.

### Essential Questions for Review
1. **Re-moderation on Edit:** When an author edits an already `published` project, should it stay live immediately or return to `pending_review`?
2. **Video Hosting:** Should v1 allow direct video file uploads to Supabase Storage (higher storage/bandwidth cost), or prefer external video links (YouTube/Vimeo) with optional small MP4/WebM uploads?
3. **Username & Profile Visibility:** Should newly registered users be required to choose a unique `username` during registration, and are all profiles public by default?
4. **Account Deletion / GDPR:** Should users be able to delete their own account and projects from `/dashboard`, or request deletion?

---

## 7. Out of Scope for v1
- Real-time chat / direct messaging between users.
- Payment processing, paid courses, or marketplace transactions.
- Live code execution sandboxes or arbitrary external site iframe embeds.
- Native mobile apps (responsive web app only in v1).
