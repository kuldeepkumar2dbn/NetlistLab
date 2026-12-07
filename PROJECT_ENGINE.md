# Universal Configuration-Driven Project Engine (`PROJECT_ENGINE.md`)

**Version:** 1.0 (Phase 0 Baseline)

---

## 1. Core Concept

Instead of building separate upload forms, validation logic, and detail pages per category, the platform uses a single **Universal Project Engine** driven by database configuration (`project_types` + `project_type_fields`).

Adding a new project domain (e.g., *3D Printing & CAD*, *Biohacking*, *Game Dev*) requires inserting a `project_types` record and its `project_type_fields` definitions via the Admin Dashboard—**zero code changes or redeployments required**.

---

## 2. Engine Architecture

```mermaid
flowchart LR
    Config["DB: project_types + project_type_fields"] --> SchemaGen["Dynamic Zod Schema Builder"]
    Config --> FormGen["DynamicFormRenderer (Submit / Edit)"]
    Config --> DetailGen["DynamicDetailRenderer (/projects/:slug)"]
    FormGen --> SchemaGen
    SchemaGen -->|Client Validation| Edge["Edge Function: submit-project"]
    Config --> Edge
    Edge -->|Server Validation| DB["DB: projects + project_field_values"]
    DB --> DetailGen
```

---

## 3. Supported Field Types (`field_type`)

| `field_type` | Input UI Component | Storage Column | Detail View Rendering |
| :--- | :--- | :--- | :--- |
| `text` | Single-line text input | `value_text` | Inline text |
| `textarea` | Multi-line text area | `value_text` | Formatted paragraph |
| `markdown` | Markdown editor (safe preview) | `value_text` | Sanitized Markdown (no raw HTML) |
| `url` | URL input (HTTP/HTTPS enforced) | `value_text` | Safe external link button (`noopener noreferrer`) |
| `number` | Numeric input | `value_number` | Formatted number + unit |
| `boolean` | Toggle / checkbox | `value_boolean` | Yes/No badge |
| `select` | Dropdown | `value_text` | Badge / label |
| `multi_select` | Multi-select chips | `value_json` | Tag chip list |
| `list` | Dynamic string list (add/remove) | `value_json` | Bulleted or numbered list |
| `key_value_list` | Dynamic pairs (e.g., Component + Qty) | `value_json` | Clean 2-column specification table |
| `asset_image` | Image uploader (magic-byte checked) | `asset_id` | Responsive image lightbox |
| `asset_file` | Document uploader (PDF, etc.) | `asset_id` | Secure download card |
| `asset_video` | Video uploader / validated video | `asset_id` | HTML5 video player |
| `code_snippet` | Code editor / monospace textarea | `value_text` | Syntax-highlighted code block |

---

## 4. Validation Rules Schema (`validation_rules` JSONB)

Each `project_type_fields` row carries a `validation_rules` JSON object evaluated identically on both the frontend (for UX) and the backend Edge Function (for security):

```json
{
  "minLength": 10,
  "maxLength": 5000,
  "min": 0,
  "max": 1000,
  "options": ["Arduino", "ESP32", "Raspberry Pi", "STM32"],
  "allowedMimes": ["image/png", "image/jpeg", "image/webp", "application/pdf"],
  "maxBytes": 5242880,
  "maxItems": 50
}
```

---

## 5. Initial Seeded Project Types

### 5.1 Electronics & Hardware (`electronics`)
- `circuit_diagram` (`asset_image` / `asset_file`, section: `technical`, required)
- `components_list` (`key_value_list`, section: `technical`, required — Component & Quantity/Spec)
- `wiring_instructions` (`markdown`, section: `technical`, required)
- `working_principle` (`markdown`, section: `overview`, required)
- `hardware_requirements` (`list`, section: `technical`)
- `source_code_url` (`url`, section: `technical`)
- `demo_video_url` (`url`, section: `media`)

### 5.2 Websites & Web Applications (`website-app`)
- `live_website_url` (`url`, section: `overview`, required)
- `github_repo_url` (`url`, section: `overview`)
- `desktop_screenshots` (`asset_image`, section: `media`, required)
- `mobile_screenshots` (`asset_image`, section: `media`)
- `main_features` (`list`, section: `overview`, required)
- `development_explanation` (`markdown`, section: `technical`, required)
- `challenges_faced` (`markdown`, section: `outcomes`)
- `learning_outcomes` (`markdown`, section: `outcomes`)
- `ai_tools_used` (`boolean`, section: `technical`)

### 5.3 AI-Powered Projects & Tools (`ai-project`)
- `ai_models_used` (`list`, section: `technical`, required)
- `input_output_examples` (`markdown`, section: `overview`, required)
- `main_features` (`list`, section: `overview`, required)
- `implementation_details` (`markdown`, section: `technical`, required)
- `demo_link` (`url`, section: `overview`)
- `source_repo_url` (`url`, section: `technical`)

### 5.4 Embedded Systems & IoT (`embedded-iot`)
- `microcontroller_board` (`text`, section: `technical`, required)
- `pinout_diagram` (`asset_image`, section: `technical`)
- `communication_protocols` (`multi_select`, section: `technical`)
- `firmware_repo_url` (`url`, section: `technical`)
- `power_requirements` (`text`, section: `technical`)

### 5.5 Robotics (`robotics`)
- `mechanical_overview` (`markdown`, section: `technical`, required)
- `sensors_actuators` (`key_value_list`, section: `technical`, required)
- `control_architecture` (`markdown`, section: `technical`)
- `demo_video_url` (`url`, section: `media`)

### 5.6 Software & Programming (`software`)
- `architecture_overview` (`markdown`, section: `technical`, required)
- `installation_usage` (`markdown`, section: `technical`, required)
- `main_features` (`list`, section: `overview`, required)
- `source_repo_url` (`url`, section: `overview`)

---

## 6. Lifecycle & Shared Engine Responsibilities

1. **Submission (`/submit-project`):** User selects `project_type` -> Engine fetches active `project_type_fields` -> `DynamicFormRenderer` groups fields by `display_section` -> Client validates via dynamic Zod schema -> Edge Function re-validates against DB rules and writes `projects` + `project_field_values` + `project_steps` + `project_technologies`.
2. **Editing (`/projects/:slug/edit`):** Loads existing `project_field_values` mapped by `field_id` into `DynamicFormRenderer`.
3. **Rendering (`/projects/:slug`):** `DynamicDetailRenderer` reads `project_type_fields` + `project_field_values` and renders each `display_section` cleanly in `display_order`, skipping empty optional fields.
4. **Search & Filtering (`/projects`):** Common fields (`category_id`, `project_type_id`, `difficulty`, `technologies`) + fields marked `is_filterable = true` power unified search/filter queries.
5. **Admin Review (`/admin/projects`):** Displays the exact same `DynamicDetailRenderer` preview so admins review all type-specific fields before approving/rejecting.
