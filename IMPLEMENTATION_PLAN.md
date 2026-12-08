# Prioritized Implementation Plan (`IMPLEMENTATION_PLAN.md`)

**Execution Rule:** Implement **one feature at a time**, test after every step (both Light and Dark modes, responsive layouts, RLS/permissions, `npm test`, `typecheck`, `lint`, `build`), and never modify production data destructively.

---

## Pre-Phase 1 Checkpoint
- Commit current working-tree theme fixes cleanly to Git before creating Phase 1 feature changes.

## Phase 1 — Portfolio, Skills, Case Studies & Discovery Foundation
1. **Migration `0003_portfolio_skills_bookmarks.sql`:** Add portfolio columns, `profile_education`, `profile_experience`, `user_skills`, `user_skill_evidence`, `project_bookmarks`, `user_follows`, and RLS policies + verification guard triggers.
2. **Live Supabase Discovery Bridge:** Update `projectService.ts` to query Supabase when configured (keeping `sampleCatalog.ts` as fallback when `.env` is unconfigured).
3. **Project Case Study System & Editing:** Add case study fields to `project_type_fields` (`seed.sql` + `fieldConfigs.ts`), wire `asset_image` / `asset_file` uploads to `verify-upload`, and implement `/projects/:slug/edit`.
4. **Skill-Based Profiles & Portfolio Builder:** Build `/dashboard/portfolio` editor (bio, headline, education, experience, skills with project evidence links, visibility toggles, featured projects, LinkedIn, resume upload) and upgrade `/profile/:username` into a full public portfolio page.
5. **Bookmarks & Creator Following:** Add Bookmark & Follow buttons on `ProjectDetailPage` / `ProfilePage`, plus Saved Projects tab in `/dashboard`.

## Phase 2 — Learning, Ideas & Collaboration
6. **Migration `0004_roadmaps_ideas_teams_mentors.sql`** + RLS policies.
7. **Learning Roadmaps:** `/roadmaps`, `/roadmaps/:slug`, and `/admin/roadmaps` (admin-managed).
8. **Project Ideas Library:** `/ideas` with search/filters and "Convert Idea to Draft" -> `/submit-project`.
9. **Team Formation & Mentor Connect:** `/teams` and `/mentors` with invitations/requests and admin moderation.
10. **Community Enhancements:** Threaded replies, likes, Q&A / knowledge posts.

## Phase 3 — Server-Side AI Services (Opt-In)
11. **Migration `0005_ai_usage_logs.sql`** + `supabase/functions/ai-assist/index.ts` (rate-limited, server-side keys only).
12. **AI UI Integration:** `src/features/ai/aiService.ts` + opt-in helpers in `SubmitProjectPage`, `DashboardPage`, and `IdeasPage`.

## Phase 4 — Career & Opportunity Ecosystem
13. **Migration `0006_opportunities_achievements.sql`** + RLS policies.
14. **Resume Builder (`/dashboard/resume`):** Clean printable/PDF resume generated from profile, education, skills, projects, and certificates.
15. **Opportunities & Recruiter Dashboard (`/opportunities`, `/recruiter`):** Admin/org job & hackathon listings + consent-gated recruiter portfolio search.
16. **Achievements & Verified Certificates (`/verify/:code`):** Platform-scoped milestones and certificate verification.

## Phase 5 — Recommendations, Analytics & Final QA
17. Skill-based project/roadmap/opportunity recommendations, privacy-respecting analytics, and full security/accessibility regression testing.
