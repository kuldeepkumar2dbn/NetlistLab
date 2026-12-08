# Product Evolution Roadmap (`PRODUCT_ROADMAP.md`)

**Core Pillars:** **1. PROJECTS** | **2. SKILLS** | **3. OPPORTUNITIES**  
**Guiding Rule:** Extend the existing platform incrementally without rebuilding or breaking working features.

---

## Phase 1 — Portfolio, Skills, Case Studies & Discovery Foundation
- **Live Data Bridge:** Connect `projectService.ts` to live Supabase reads when `.env` is configured (retaining `sampleCatalog.ts` only for unconfigured local previews).
- **Project Editing (`/projects/:slug/edit`):** Enable owners to edit drafts/projects using `DynamicFormRenderer` + `submit-project`.
- **Project Case Study System:** Add structured case study fields (`problem_statement`, `objective`, `proposed_solution`, `results_testing`, `key_learnings`, `future_improvements`) via Universal Project Engine config + `project_assets` upload UI.
- **Skill-Based Profiles:** Structured `user_skills` with proficiency levels, project evidence links, and clear `self_reported` vs `evidence_linked` status.
- **Personal Portfolio Builder:** Education, experience, certificates, LinkedIn/contact preferences, featured projects, section visibility controls, and enhanced `/profile/:username`.
- **Bookmarking & Following:** Save/bookmark projects and follow creators, surfaced in `/dashboard`.

## Phase 2 — Learning, Ideas & Collaboration
- **Learning Roadmaps (`/roadmaps`, `/roadmaps/:slug`):** Admin-managed roadmaps across Embedded, Electronics, Robotics, Web, AI/ML, Data Science, Python, IoT with stage-by-stage progress tracking.
- **Project Ideas Library (`/ideas`):** Searchable library with difficulty, required skills/components, and one-click "Convert to Project Draft" into `/submit-project`.
- **Team Formation & Collaboration (`/teams`):** Skill/interest matching, team creation, invitations (accept/reject), and displaying team collaborators on project detail pages.
- **Mentor Connect (`/mentors`):** Mentor profiles, expertise areas, mentorship requests (accept/reject), reviews, and admin moderation/reporting.
- **Community Enhancements:** Threaded comment replies, likes, Q&A / knowledge-sharing posts.

## Phase 3 — Server-Side AI Services (Optional & Rate-Limited)
- **Reusable AI Edge Service (`supabase/functions/ai-assist`):** Server-side only, rate-limited, opt-in, never presented as guaranteed technical verification.
- **Capabilities:**
  1. AI Project Reviewer (missing sections, clarity, presentation feedback).
  2. AI Portfolio Assistant (intro, summaries, structure).
  3. AI Skill Analyzer (suggests skills from project evidence; requires explicit user approval).
  4. AI Project Idea Generator.
  5. AI Documentation Assistant (READMEs, summaries, explanations).

## Phase 4 — Career & Opportunity Ecosystem
- **Resume Builder (`/dashboard/resume`):** Generates clean, printable/PDF-exportable resumes from profile, education, skills, projects, experience, and verified achievements.
- **Internship & Opportunity Listings (`/opportunities`):** Authorized organizations/admins publish internships, entry-level roles, hackathons, and competitions; users apply with consent.
- **Recruiter Dashboard (`/recruiter`):** Authorized recruiters search public portfolios by skills and project evidence with strict privacy/consent controls.
- **Achievements & Verified Certificates (`/verify/:code`):** Milestone badges, roadmap completion, approved project recognition, and verifiable platform-scoped certificates.

## Phase 5 — Intelligence, Analytics & Polish
- **Personalized Recommendations:** Project, roadmap, and opportunity recommendations based on user skills and bookmarks.
- **Creator & Platform Analytics:** Privacy-respecting view/engagement insights on `/dashboard` and `/admin`.
- **Continuous Security & Accessibility Audits:** Full regression and RLS testing per milestone.
