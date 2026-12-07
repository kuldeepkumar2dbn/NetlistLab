# Database Schema — Universal Project Showcase Platform

**Database Engine:** PostgreSQL 15+ (Supabase)  
**Security Posture:** Row Level Security (RLS) enabled on **every** public-schema table. Default-deny (`CREATE POLICY` required for any access).

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    profiles ||--o{ projects : "authors"
    categories ||--o{ projects : "categorizes"
    project_types ||--o{ projects : "defines schema"
    project_types ||--o{ project_type_fields : "has fields"
    projects ||--o{ project_field_values : "stores values"
    project_type_fields ||--o{ project_field_values : "validates"
    projects ||--o{ project_steps : "has build steps"
    projects ||--o{ project_assets : "owns media/docs"
    projects ||--o{ project_technologies : "uses"
    technologies ||--o{ project_technologies : "tagged in"
    projects ||--o{ comments : "receives"
    projects ||--o{ ratings : "receives"
    projects ||--o{ project_reviews : "moderated via"
    profiles ||--o{ reports : "submits"
    profiles ||--o{ audit_logs : "actor"
```

---

## 2. Core Tables & Specifications

### 2.1 `profiles`
Stores public profile metadata and server-enforced role/status for each `auth.users` account.
- **Columns:**
  - `id` `uuid` PK, FK -> `auth.users(id)` ON DELETE CASCADE
  - `username` `text` UNIQUE NOT NULL (lowercase `^[a-z0-9_-]{3,30}$`)
  - `display_name` `text` NOT NULL
  - `bio` `text` (max 500 chars)
  - `avatar_url` `text`
  - `website_url` `text` (HTTP/HTTPS validated)
  - `github_url` `text` (HTTP/HTTPS validated)
  - `skills` `text[]` DEFAULT `'{}'`
  - `role` `text` NOT NULL DEFAULT `'user'` CHECK (`role IN ('user', 'admin')`)
  - `is_suspended` `boolean` NOT NULL DEFAULT `false`
  - `created_at` `timestamptz` NOT NULL DEFAULT `now()`
  - `updated_at` `timestamptz` NOT NULL DEFAULT `now()`
- **Indexes:** `idx_profiles_username` (unique), `idx_profiles_role`.
- **Trigger:** `prevent_role_self_escalation()` — `BEFORE UPDATE` trigger blocking changes to `role` or `is_suspended` unless `current_setting('request.jwt.claim.role', true) = 'service_role'` or caller is verified `admin`.
- **RLS Policies:**
  - `SELECT`: Public can read non-suspended profiles (excluding any sensitive columns if added later).
  - `INSERT`: `auth.uid() = id` (with `role = 'user'`, `is_suspended = false` enforced by CHECK/trigger).
  - `UPDATE`: `auth.uid() = id` (cannot modify `role` or `is_suspended`), OR `is_admin()`.
  - `DELETE`: `is_admin()` only (or via Edge Function account deletion).

### 2.2 `categories`
Top-level discovery categories (e.g., *Electronics & Hardware*, *Embedded & IoT*, *Robotics*, *Websites & Apps*, *AI & Machine Learning*, *Software*).
- **Columns:** `id` `uuid` PK, `slug` `text` UNIQUE NOT NULL, `name` `text` NOT NULL, `description` `text`, `icon_name` `text`, `display_order` `int` DEFAULT `0`, `is_active` `boolean` DEFAULT `true`, `created_at` `timestamptz`.
- **RLS:** `SELECT` public (`is_active = true` or `is_admin()`); `INSERT/UPDATE/DELETE` `is_admin()` only.

### 2.3 `project_types`
Defines configurable project templates for the Universal Project Engine.
- **Columns:** `id` `uuid` PK, `slug` `text` UNIQUE NOT NULL, `name` `text` NOT NULL, `description` `text`, `icon_name` `text`, `is_active` `boolean` DEFAULT `true`, `created_at` `timestamptz`, `updated_at` `timestamptz`.
- **RLS:** `SELECT` public (`is_active = true` or `is_admin()`); `INSERT/UPDATE/DELETE` `is_admin()` only.

### 2.4 `project_type_fields`
Defines dynamic form fields, validation rules, and display sections for each `project_type`.
- **Columns:**
  - `id` `uuid` PK
  - `project_type_id` `uuid` NOT NULL FK -> `project_types(id)` ON DELETE CASCADE
  - `field_key` `text` NOT NULL (e.g., `circuit_diagram`, `live_url`, `ai_model_used`)
  - `label` `text` NOT NULL
  - `field_type` `text` NOT NULL CHECK (`field_type IN ('text', 'textarea', 'markdown', 'url', 'number', 'boolean', 'select', 'multi_select', 'list', 'key_value_list', 'asset_image', 'asset_file', 'asset_video', 'code_snippet')`)
  - `is_required` `boolean` NOT NULL DEFAULT `false`
  - `validation_rules` `jsonb` NOT NULL DEFAULT `'{}'` (minLength, maxLength, min, max, options, allowedMimes, maxBytes)
  - `display_section` `text` NOT NULL DEFAULT `'details'` (e.g., `overview`, `technical`, `media`, `outcomes`)
  - `display_order` `int` NOT NULL DEFAULT `0`
  - `placeholder` `text`
  - `help_text` `text`
  - `is_filterable` `boolean` NOT NULL DEFAULT `false`
  - `is_active` `boolean` NOT NULL DEFAULT `true`
  - `created_at` `timestamptz` NOT NULL DEFAULT `now()`
- **Constraints:** `UNIQUE (project_type_id, field_key)`.
- **Indexes:** `idx_ptf_type_order (project_type_id, display_order)`.
- **RLS:** `SELECT` public (`is_active = true` or `is_admin()`); `INSERT/UPDATE/DELETE` `is_admin()` only.

### 2.5 `projects`
Core common fields shared by every project regardless of type.
- **Columns:**
  - `id` `uuid` PK
  - `slug` `text` UNIQUE NOT NULL
  - `author_id` `uuid` NOT NULL FK -> `profiles(id)` ON DELETE CASCADE
  - `category_id` `uuid` NOT NULL FK -> `categories(id)`
  - `project_type_id` `uuid` NOT NULL FK -> `project_types(id)`
  - `title` `text` NOT NULL (3–120 chars)
  - `summary` `text` NOT NULL (20–300 chars)
  - `description` `text` NOT NULL (markdown, rendered safely without raw HTML)
  - `difficulty` `text` NOT NULL CHECK (`difficulty IN ('beginner', 'intermediate', 'advanced')`)
  - `status` `text` NOT NULL DEFAULT `'draft'` CHECK (`status IN ('draft', 'pending_review', 'published', 'rejected', 'archived')`)
  - `thumbnail_asset_id` `uuid` FK -> `project_assets(id)` ON DELETE SET NULL
  - `repo_url` `text` (HTTP/HTTPS validated)
  - `live_url` `text` (HTTP/HTTPS validated)
  - `view_count` `int` NOT NULL DEFAULT `0`
  - `rating_avg` `numeric(3,2)` NOT NULL DEFAULT `0.00`
  - `rating_count` `int` NOT NULL DEFAULT `0`
  - `published_at` `timestamptz`
  - `created_at` `timestamptz` NOT NULL DEFAULT `now()`
  - `updated_at` `timestamptz` NOT NULL DEFAULT `now()`
- **Indexes:**
  - `idx_projects_status_published (status, published_at DESC)`
  - `idx_projects_category (category_id, status)`
  - `idx_projects_type (project_type_id, status)`
  - `idx_projects_author (author_id, status)`
  - `idx_projects_search` GIN index on `to_tsvector('english', title || ' ' || summary || ' ' || description)`
- **RLS Policies:**
  - `SELECT`: `status = 'published'` OR `author_id = auth.uid()` OR `is_admin()`.
  - `INSERT`: `auth.uid() = author_id` AND `status IN ('draft', 'pending_review')` AND NOT `is_suspended(auth.uid())`.
  - `UPDATE`: (`auth.uid() = author_id` AND `status IN ('draft', 'rejected', 'published')` — cannot set `status = 'published'` directly if not already published) OR `is_admin()`.
  - `DELETE`: (`auth.uid() = author_id` AND `status = 'draft'`) OR `is_admin()`.

### 2.6 `project_field_values`
Stores validated project-type-specific values for each project.
- **Columns:**
  - `id` `uuid` PK
  - `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE
  - `field_id` `uuid` NOT NULL FK -> `project_type_fields(id)` ON DELETE RESTRICT
  - `value_text` `text`
  - `value_number` `numeric`
  - `value_boolean` `boolean`
  - `value_json` `jsonb` (for `list`, `multi_select`, `key_value_list`)
  - `asset_id` `uuid` FK -> `project_assets(id)` ON DELETE SET NULL
  - `updated_at` `timestamptz` NOT NULL DEFAULT `now()`
- **Constraints:** `UNIQUE (project_id, field_id)`.
- **Indexes:** `idx_pfv_project (project_id)`, `idx_pfv_field_text (field_id, value_text)`.
- **RLS:** Follows parent `projects` visibility (`SELECT` if parent project is visible; `INSERT/UPDATE/DELETE` if `author_id = auth.uid()` or `is_admin()`).

### 2.7 `project_steps`
Ordered build, setup, or implementation steps for any project.
- **Columns:** `id` `uuid` PK, `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE, `step_number` `int` NOT NULL, `title` `text` NOT NULL, `content` `text` NOT NULL, `image_asset_id` `uuid` FK -> `project_assets(id)` ON DELETE SET NULL, `created_at` `timestamptz`.
- **Constraints:** `UNIQUE (project_id, step_number)`.
- **RLS:** Follows parent `projects` visibility and ownership.

### 2.8 `project_assets`
Tracks uploaded images, circuit diagrams, PDFs, and videos stored in Supabase Storage.
- **Columns:**
  - `id` `uuid` PK
  - `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE
  - `uploader_id` `uuid` NOT NULL FK -> `profiles(id)`
  - `asset_kind` `text` NOT NULL CHECK (`asset_kind IN ('thumbnail', 'image', 'diagram', 'document', 'video')`)
  - `storage_bucket` `text` NOT NULL
  - `storage_path` `text` NOT NULL (randomized UUID path)
  - `original_filename` `text` NOT NULL (sanitized display name only)
  - `mime_type` `text` NOT NULL (verified via magic bytes)
  - `byte_size` `bigint` NOT NULL
  - `is_verified` `boolean` NOT NULL DEFAULT `false`
  - `created_at` `timestamptz` NOT NULL DEFAULT `now()`
- **RLS:** `SELECT` only when parent project is `published`, or `uploader_id = auth.uid()`, or `is_admin()`. `INSERT/DELETE` restricted to owner/Edge Function/admin.

### 2.9 `technologies` & `project_technologies`
- `technologies`: `id` `uuid` PK, `slug` `text` UNIQUE NOT NULL, `name` `text` UNIQUE NOT NULL, `category` `text`.
- `project_technologies`: `project_id` `uuid` FK -> `projects(id)` ON DELETE CASCADE, `technology_id` `uuid` FK -> `technologies(id)` ON DELETE CASCADE, PK `(project_id, technology_id)`.
- **RLS:** `technologies` public read, admin write. `project_technologies` follows parent `projects` visibility/ownership.

### 2.10 `comments`
- **Columns:** `id` `uuid` PK, `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE, `author_id` `uuid` NOT NULL FK -> `profiles(id)` ON DELETE CASCADE, `parent_id` `uuid` FK -> `comments(id)` ON DELETE CASCADE, `body` `text` NOT NULL (1–2000 chars), `is_hidden` `boolean` NOT NULL DEFAULT `false`, `created_at` `timestamptz`, `updated_at` `timestamptz`.
- **RLS:** `SELECT` if parent project is `published` and `is_hidden = false` (or `author_id = auth.uid()` or `is_admin()`). `INSERT` authenticated, non-suspended, on `published` project only. `UPDATE/DELETE` `author_id = auth.uid()` or `is_admin()`.

### 2.11 `ratings`
- **Columns:** `id` `uuid` PK, `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE, `user_id` `uuid` NOT NULL FK -> `profiles(id)` ON DELETE CASCADE, `score` `smallint` NOT NULL CHECK (`score BETWEEN 1 AND 5`), `created_at` `timestamptz`, `updated_at` `timestamptz`.
- **Constraints:** `UNIQUE (project_id, user_id)`.
- **Trigger:** Updates `projects.rating_avg` and `projects.rating_count` atomically on insert/update/delete.
- **RLS:** `SELECT` public on `published` projects; `INSERT/UPDATE/DELETE` `auth.uid() = user_id` on `published` projects (prevent self-rating own project if desired via CHECK/trigger).

### 2.12 `project_reviews`
Stores admin moderation decisions and feedback sent to project authors.
- **Columns:** `id` `uuid` PK, `project_id` `uuid` NOT NULL FK -> `projects(id)` ON DELETE CASCADE, `reviewer_id` `uuid` NOT NULL FK -> `profiles(id)`, `decision` `text` NOT NULL CHECK (`decision IN ('approved', 'rejected', 'changes_requested', 'unpublished')`), `feedback` `text` NOT NULL, `created_at` `timestamptz` NOT NULL DEFAULT `now()`.
- **RLS:** `SELECT` `is_admin()` OR parent `projects.author_id = auth.uid()`. `INSERT` `is_admin()` only.

### 2.13 `reports`
Community content moderation reports.
- **Columns:** `id` `uuid` PK, `reporter_id` `uuid` NOT NULL FK -> `profiles(id)`, `target_type` `text` NOT NULL CHECK (`target_type IN ('project', 'comment', 'profile')`), `target_id` `uuid` NOT NULL, `reason` `text` NOT NULL CHECK (`reason IN ('spam', 'malicious_link', 'inappropriate', 'copyright', 'harassment', 'other')`), `details` `text`, `status` `text` NOT NULL DEFAULT `'open'` CHECK (`status IN ('open', 'reviewing', 'resolved', 'dismissed')`), `resolved_by` `uuid` FK -> `profiles(id)`, `resolution_notes` `text`, `created_at` `timestamptz`, `resolved_at` `timestamptz`.
- **RLS:** `SELECT` `reporter_id = auth.uid()` OR `is_admin()`. `INSERT` authenticated non-suspended user (`reporter_id = auth.uid()`). `UPDATE` `is_admin()` only.

### 2.14 `audit_logs`
Append-only security and administrative activity log.
- **Columns:** `id` `uuid` PK, `actor_id` `uuid` FK -> `profiles(id)`, `action` `text` NOT NULL (e.g., `project.approve`, `user.role_change`, `user.suspend`, `type.update`), `target_type` `text`, `target_id` `uuid`, `metadata` `jsonb` DEFAULT `'{}'`, `ip_hash` `text`, `created_at` `timestamptz` NOT NULL DEFAULT `now()`.
- **RLS:** `SELECT` `is_admin()` only. `INSERT` via `service_role` / SECURITY DEFINER functions only. `UPDATE/DELETE` **denied** for all roles.

### 2.15 `rate_limits`
Server-side sliding-window / bucket counter for Edge Function rate limiting.
- **Columns:** `key` `text` PK, `count` `int` NOT NULL, `window_start` `timestamptz` NOT NULL.
- **RLS:** Enabled with **no** public policies (accessible only via `service_role` in Edge Functions).
