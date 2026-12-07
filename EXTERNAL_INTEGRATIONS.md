# External Services & API Integration Plan (`EXTERNAL_INTEGRATIONS.md`)

**Version:** 1.0  
**Core Stack:** React + TypeScript + Vite (Frontend) | Supabase (Database, Auth, Storage, Edge Functions) | GitHub (Source Control) | Vercel (Hosting & CDN)

> [!IMPORTANT]
> **Secret Hygiene Rule:** Never commit real API keys, tokens, or `.env` files to GitHub, frontend bundles, logs, or documentation. Request and configure credentials **only** when entering the phase that requires them.

---

## 1. Master Service Summary

| Service | Purpose | Tier / Cost | Necessity | Can Built-in Feature Replace It? |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub** | Source control, branch protection, CI/CD trigger | Free tier (public/private repos) | **Essential** | No (required for version control & Vercel deploys). |
| **Supabase** | PostgreSQL, Auth, Storage, Edge Functions | Free tier (2 projects, 500 MB DB, 1 GB storage); Pro \$25/mo for scale/backups | **Essential** | Replaces separate backend server, auth provider, S3 bucket, and Redis rate-limit store. |
| **Vercel** | Frontend SPA hosting, HTTPS, CDN, security headers | Free Hobby tier (commercial/team requires Pro) | **Essential** | No (chosen deployment host). |
| **Google Fonts** | `Inter` & `JetBrains Mono` web fonts | Free | **Optional** | Yes — system font stack (`system-ui`, `ui-monospace`) or self-hosted `.woff2` files in `public/fonts/` eliminates external font requests and tightens CSP. |
| **Cloudflare Turnstile** | Bot/CAPTCHA protection on registration & public forms | Free tier | **Optional** (Recommended for production) | Partially — Supabase Auth rate limits + Edge Function `rate_limits` handle basic abuse; Turnstile adds bot defense. |
| **Custom SMTP (e.g., Resend)** | Transactional auth emails (verification, password reset) | Free tier (3,000 emails/mo on Resend) | **Optional** (Required for high-volume production) | Yes for dev/early stage — Supabase built-in SMTP works for low volume (rate-limited). |
| **External Video Hosts (YouTube/Vimeo)** | Embedding/linking project demo videos | Free | **Optional** | Yes — Supabase Storage (`project-media`) supports MP4 uploads up to 50 MB, though external links save storage/bandwidth. |
| **Sentry** | Production frontend error monitoring | Free Developer tier | **Optional** | Partially — Vercel logs + Supabase Edge Function logs cover server/build errors. |

---

## 2. Phase-by-Phase Integration Checklist

### Phase 0 — Planning & Documentation
- **External Services Required:** None.
- **Accounts Needed:** None.
- **Credentials Required:** None.
- **Where Configured:** N/A (local Markdown documentation only).
- **Essential vs. Optional:** N/A.
- **Security Risks:** Accidentally documenting real keys or internal endpoints in `.md` files. Keep all examples as placeholders.
- **Built-in Replacement:** N/A.

---

### Phase 1 — Frontend Foundation
- **External Services Required:**
  - **GitHub** (Source control repository).
  - **npm Registry** (Package installation during local development).
  - **Google Fonts** (Optional — loaded via `index.html`).
- **Accounts Needed:** GitHub account (Free).
- **Credentials Required:** GitHub authentication (SSH key or HTTPS PAT via local Git credential manager).
- **Where Configured:** Local developer machine (`~/.ssh` or Windows Credential Manager). **Never** in repository files.
- **Free Tier / Payment:** Free.
- **Essential vs. Optional:** GitHub is **Essential**; Google Fonts is **Optional** (can be replaced by system fonts or self-hosted fonts).
- **Security Risks:**
  - Supply-chain risk from unnecessary npm packages — mitigated by minimal dependencies and `npm audit`.
  - Committing `.env` — mitigated by `.gitignore` + `.env.example`.
- **Built-in Replacement:** System font stack can replace Google Fonts with zero external requests.

---

### Phase 2 — Public Website
- **External Services Required:** None (uses local sample catalog `src/data/sampleCatalog.ts`).
- **Accounts Needed:** None beyond Phase 1.
- **Credentials Required:** None.
- **Where Configured:** N/A.
- **Free Tier / Payment:** N/A.
- **Essential vs. Optional:** N/A.
- **Security Risks:** Rendering untrusted external URLs — mitigated by `isValidHttpUrl` (`http:`/`https:` only) and `rel="noopener noreferrer"`.
- **Built-in Replacement:** Local seed catalog replaces live DB reads during UI construction.

---

### Phase 3 — Backend and Authentication
- **External Services Required:** **Supabase** (PostgreSQL, GoTrue Auth, Storage, Edge Functions).
- **Accounts Needed:** Supabase account (Free tier for development; separate Supabase project for production in Phase 9).
- **Credentials Required:**
  - `VITE_SUPABASE_URL` (Public project URL)
  - `VITE_SUPABASE_ANON_KEY` (Public anon key — safe for browser only when RLS is enabled on all tables)
  - `SUPABASE_SERVICE_ROLE_KEY` (Secret — **server-only**, used by Edge Functions)
  - Supabase CLI access token (for deploying migrations/Edge Functions from local CLI)
- **Where Configured:**
  - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` -> Local `.env` (gitignored) and later Vercel Environment Variables.
  - `SUPABASE_SERVICE_ROLE_KEY` -> **Strictly** Supabase Edge Function Secrets (`supabase secrets set`). Never in `.env` for Vite or GitHub.
- **Free Tier / Payment:** Free tier (sufficient for dev and initial launch).
- **Essential vs. Optional:** **Essential** (primary backend).
- **Security Risks:**
  - Exposing `SUPABASE_SERVICE_ROLE_KEY` in frontend code bypasses all RLS.
  - Misconfigured RLS policies exposing `profiles` or unapproved `projects`.
  - Disguised file uploads to Storage — mitigated by `uploads-quarantine` + `verify-upload` magic-byte inspection.
- **Built-in Replacement:** Supabase replaces separate PostgreSQL hosting, Auth0/Clerk, AWS S3, and Redis rate-limiting (via `public.rate_limits` table).

---

### Phase 4 — Universal Project Engine
- **External Services Required:** **Supabase** (Database + `submit-project` Edge Function).
- **Accounts Needed:** Existing Supabase project from Phase 3.
- **Credentials Required:** Same as Phase 3 (`SUPABASE_SERVICE_ROLE_KEY` already in Edge Function secrets).
- **Where Configured:** Supabase Edge Functions runtime.
- **Free Tier / Payment:** Included in Supabase Free tier.
- **Essential vs. Optional:** **Essential**.
- **Security Risks:** Bypassing client Zod validation via direct API calls — mitigated by server-side validation in `submit-project` against `project_type_fields`.
- **Built-in Replacement:** PostgreSQL `project_types`, `project_type_fields`, and `project_field_values` replace external headless CMS services.

---

### Phase 5 — Admin Dashboard
- **External Services Required:** **Supabase** (`admin-actions` Edge Function + `audit_logs` + Auth MFA/TOTP).
- **Accounts Needed:** Existing Supabase project.
- **Credentials Required:** Existing Phase 3 credentials; Admin TOTP MFA enrollment in Supabase Auth.
- **Where Configured:** Supabase Auth & Edge Functions.
- **Free Tier / Payment:** Included in Supabase Free tier (TOTP MFA is built into Supabase Auth).
- **Essential vs. Optional:** **Essential**.
- **Security Risks:** Privilege escalation via modified frontend state — mitigated by server-side `profiles.role === 'admin'` verification in `admin-actions` and PostgreSQL `trg_profiles_role_guard`.
- **Built-in Replacement:** Built-in `audit_logs` table + Supabase Auth MFA replace external audit-trail SaaS and third-party MFA providers.

---

### Phase 6 — Website and AI Project Showcase Enhancements
- **External Services Required:**
  - **Supabase Storage** (`project-media` for screenshots).
  - **YouTube / Vimeo** (Optional external links for demonstration videos).
- **Accounts Needed:** None beyond Supabase (users provide their own public video links).
- **Credentials Required:** None (do **not** embed third-party AI API keys into the showcase platform unless building an AI feature inside the platform itself).
- **Where Configured:** N/A.
- **Free Tier / Payment:** Free.
- **Essential vs. Optional:** External video links are **Optional**.
- **Security Risks:** Unsafe `live_url` schemes (`javascript:`, `data:`), clickjacking, or SSRF — mitigated by strict `http:`/`https:` validation, no backend URL fetching, and no `<iframe>` embedding in v1.
- **Built-in Replacement:** Supabase Storage handles image/diagram uploads; no external screenshot/preview API is used.

---

### Phase 7 — Community Features
- **External Services Required:** **Supabase** (PostgreSQL RLS for `comments`, `ratings`, `reports`, and `profiles`).
- **Accounts Needed:** Existing Supabase project.
- **Credentials Required:** Existing Phase 3 credentials.
- **Where Configured:** Supabase PostgreSQL & RLS.
- **Free Tier / Payment:** Included in Supabase Free tier.
- **Essential vs. Optional:** **Essential**.
- **Security Risks:** Stored XSS in comments, spam flooding, or self-rating manipulation — mitigated by React auto-escaping, RLS preventing self-rating, and Edge Function/DB constraints.
- **Built-in Replacement:** Native PostgreSQL `comments`, `ratings`, and `reports` tables replace Disqus or external commenting widgets.

---

### Phase 8 — Security and Quality Assurance
- **External Services Required:**
  - **npm Audit Advisory Database** (via `npm audit`).
  - **Cloudflare Turnstile** (Optional — recommended before public launch if bot signups occur).
- **Accounts Needed:** Cloudflare account (Free) *only if enabling Turnstile*.
- **Credentials Required (if Turnstile enabled):**
  - `VITE_TURNSTILE_SITE_KEY` (Public) -> `.env` / Vercel Env Vars
  - `TURNSTILE_SECRET_KEY` (Secret) -> Supabase Edge Function Secrets
- **Where Configured:** Vercel (public site key) & Supabase Edge Function Secrets (secret key).
- **Free Tier / Payment:** Free.
- **Essential vs. Optional:** `npm audit` is **Essential**; Turnstile is **Optional** (recommended for high-risk public forms).
- **Security Risks:** Unverified CAPTCHA tokens if checked only on frontend — secret verification must happen in Supabase Edge Functions.
- **Built-in Replacement:** Supabase Auth rate limits + `public.rate_limits` cover basic rate-limiting without an external CAPTCHA during early testing.

---

### Phase 9 — Deployment (Production)
- **External Services Required:**
  - **Vercel** (Production frontend hosting + CDN + security headers via `vercel.json`).
  - **Supabase Production Project** (Separate from development!).
  - **GitHub** (Protected `main` branch triggering Vercel production builds).
  - **Custom SMTP Provider (e.g., Resend)** *(Optional — recommended for reliable production auth emails)*.
  - **Domain Registrar / DNS** *(Optional — if using a custom domain)*.
  - **Sentry** *(Optional — error monitoring)*.
- **Accounts Needed:** Vercel account, Production Supabase project, optional Resend/Sentry accounts.
- **Credentials Required:**
  - **Vercel Environment Variables:** `VITE_SUPABASE_URL` (prod), `VITE_SUPABASE_ANON_KEY` (prod), optional `VITE_TURNSTILE_SITE_KEY`.
  - **Supabase Production Secrets:** `SUPABASE_SERVICE_ROLE_KEY` (auto-managed in Edge Functions), optional `TURNSTILE_SECRET_KEY`, optional SMTP credentials (configured in Supabase Dashboard -> Auth -> SMTP Settings).
- **Where Configured:**
  - Vercel Project Settings -> Environment Variables (scoped to Production vs Preview).
  - Supabase Dashboard -> Edge Function Secrets & Auth SMTP Settings.
- **Free Tier / Payment:**
  - Vercel Hobby: Free (Pro \$20/mo for commercial/team use).
  - Supabase Free: Free (Pro \$25/mo recommended in production for daily automated backups and higher quotas).
  - Resend: Free up to 3,000 emails/month.
- **Essential vs. Optional:** GitHub, Vercel, and Production Supabase are **Essential**; Custom SMTP, Custom Domain, and Sentry are **Optional**.
- **Security Risks:**
  - Sharing dev and prod Supabase databases — **must** maintain separate projects and keys.
  - Missing security headers — mitigated by `vercel.json` CSP, `X-Frame-Options`, `HSTS`, `X-Content-Type-Options`.
  - Unmonitored quota exhaustion or missing backups — mitigated by Supabase Pro daily backups or scheduled `pg_dump` exports.
- **Built-in Replacement:** Supabase built-in email works for low-volume beta testing; Vercel Analytics/Logs and Supabase Logs cover basic observability without Sentry.

---

## 3. Credential Request Policy
Do **not** provide or commit any API keys until you are actively executing **Phase 3 (Dev Supabase)** or **Phase 9 (Production Vercel + Prod Supabase)**. All credentials must be entered directly into:
1. Local `.env` (gitignored, public `VITE_*` keys only)
2. Supabase Dashboard / Edge Function Secrets (all `SERVICE_ROLE` and secret keys)
3. Vercel Dashboard -> Environment Variables (public `VITE_*` keys for preview/production builds)
