# Additive Database Changes Plan (`DATABASE_CHANGES.md`)

**Rule:** All schema updates are **additive, versioned SQL migrations** (`0003_*` onward). No existing tables, columns, constraints, or RLS policies are dropped or weakened.

---

## 1. Phase 1 Migration (`0003_portfolio_skills_bookmarks.sql`)

### A. Extend `profiles` (Additive Columns)
- `headline` `text` (max 120 chars)
- `linkedin_url` `text` CHECK (`linkedin_url IS NULL OR linkedin_url ~ '^https?://'`)
- `collaboration_status` `text` NOT NULL DEFAULT `'open'` CHECK (`collaboration_status IN ('open', 'busy', 'not_looking')`)
- `open_to_opportunities` `boolean` NOT NULL DEFAULT `false` (explicit recruiter consent flag)
- `portfolio_visibility` `jsonb` NOT NULL DEFAULT `'{"show_education": true, "show_experience": true, "show_skills": true, "show_certificates": true}'`
- `featured_project_ids` `uuid[]` NOT NULL DEFAULT `'{}'`
- `resume_asset_path` `text` (private/controlled storage path)

### B. Portfolio Sub-Tables (Owner-Managed, RLS Protected)
- **`profile_education`:** `id`, `profile_id` FK -> `profiles(id)`, `institution`, `degree`, `field_of_study`, `start_year`, `end_year`, `is_current`, `created_at`.
- **`profile_experience`:** `id`, `profile_id` FK -> `profiles(id)`, `organization`, `role_title`, `description`, `start_date`, `end_date`, `is_current`, `created_at`.
- **`user_skills`:** `id`, `profile_id` FK -> `profiles(id)`, `skill_name`, `category` (`technical | soft | tool`), `proficiency` (`beginner | intermediate | advanced | expert`), `verification_status` (`self_reported | evidence_linked | admin_reviewed`), `created_at`, `UNIQUE (profile_id, skill_name)`.
  - *Security Guard:* Trigger prevents users from setting `verification_status = 'admin_reviewed'` directly.
- **`user_skill_evidence`:** `user_skill_id` FK -> `user_skills(id)`, `project_id` FK -> `projects(id)`, `notes`, PK `(user_skill_id, project_id)`.

### C. Bookmarks & Follows
- **`project_bookmarks`:** `user_id` FK -> `profiles(id)`, `project_id` FK -> `projects(id)`, `created_at`, PK `(user_id, project_id)`. (RLS: owner-only SELECT/INSERT/DELETE).
- **`user_follows`:** `follower_id` FK -> `profiles(id)`, `following_id` FK -> `profiles(id)`, `created_at`, PK `(follower_id, following_id)`, CHECK (`follower_id <> following_id`).

### D. Case Study Fields (Zero Schema Change!)
- Added purely as `project_type_fields` seed/admin records (`problem_statement`, `objective`, `proposed_solution`, `results_testing`, `key_learnings`, `future_improvements`) using the existing Universal Project Engine.

---

## 2. Phase 2 Migration (`0004_roadmaps_ideas_teams_mentors.sql`)
- **`roadmaps` & `roadmap_stages`:** Admin-managed (`is_admin()` write, public read when `is_published = true`).
- **`user_roadmap_progress`:** `user_id`, `stage_id`, `status` (`not_started | in_progress | completed`), `updated_at`, PK `(user_id, stage_id)`.
- **`project_ideas` & `saved_ideas`:** Admin/curated ideas with `converted_project_id` tracking.
- **`teams`, `team_members`, `team_invitations`, `project_teams`:** Clear ownership (`owner_id`) and role (`owner | contributor`), RLS restricting invitations to sender/recipient.
- **`mentor_profiles`, `mentorship_requests`, `mentor_reviews`:** Mentor opt-in profiles, request lifecycle (`pending | accepted | rejected | completed`), and moderation/reporting support.
- **`notifications`:** User-scoped notifications (`user_id`, `type`, `title`, `link`, `is_read`, `created_at`; RLS: `user_id = auth.uid()`).

---

## 3. Phase 3 Migration (`0005_ai_usage_logs.sql`)
- **`ai_usage_logs`:** Tracks per-user daily AI requests (`user_id`, `feature`, `created_at`) for strict server-side rate limiting and abuse prevention. Accessible only via `service_role` in Edge Functions.

---

## 4. Phase 4 Migration (`0006_opportunities_achievements.sql`)
- **Role / Recruiter Authorization:** Add `is_recruiter boolean NOT NULL DEFAULT false` (protected by `trg_profiles_role_guard` — only `admin` can grant recruiter access) + `organizations` table.
- **`opportunities` & `opportunity_applications`:** Internships, jobs, hackathons, competitions. Applications are private to applicant + posting organization/admin (`RLS`).
- **`achievements` & `certificates`:** `verification_code` (unique), `title`, `scope_note` (explicitly platform-scoped, no false external accreditation), `issued_at`, `is_revoked`. Public read on `/verify/:code` by `verification_code` only.
