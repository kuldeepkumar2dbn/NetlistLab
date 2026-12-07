# Security Architecture & Threat Model (`SECURITY_PLAN.md`)

**Version:** 1.0 (Phase 0 Baseline)  
**Standard:** OWASP Top 10 (2021) & OWASP ASVS Level 1/2 Principles  
**Principle:** Defense in depth. We do not claim the platform is unhackable; we systematically identify threats, minimize attack surfaces, enforce layered controls, and verify every control before launch.

---

## 1. Threat Model Summary

| Threat Category | Attack Vector | Impact | Layered Mitigation |
| :--- | :--- | :--- | :--- |
| **Broken Access Control (A01)** | User modifies `role` via PostgREST, accesses `/admin`, or edits another user's project (IDOR). | Privilege escalation, unauthorized data tampering. | RLS on all tables, `BEFORE UPDATE` trigger blocking `role` self-change, server-side `is_admin()` checks in Edge Functions. |
| **Unapproved Content Leak** | Visitor queries `projects` or guesses Storage URL for `pending_review` / `rejected` media. | Premature/unsafe content exposure. | RLS `status = 'published'` filter; private Storage bucket/RLS gating unapproved assets. |
| **Malicious File Upload** | Attacker renames `.exe`/`.html`/`.svg` with `<script>` to `.png` and uploads. | Stored XSS, malware distribution. | Signed upload to quarantine -> Edge Function magic-byte verification, strict MIME allowlist (no SVG in v1 or sanitized), size limits, UUID filenames, `Content-Disposition: attachment` for docs. |
| **Stored XSS (A03)** | Malicious `<script>` or `javascript:` URI in project description, comments, or links. | Session theft, defacement. | React auto-escaping, `react-markdown` with raw HTML disabled, strict `http:`/`https:` URL validator, CSP headers. |
| **SSRF / Unsafe Links (A10)** | User submits `http://169.254.169.254` or `javascript:alert(1)` as `live_url`. | Internal network probing or client XSS. | Backend never fetches user-submitted URLs; strict scheme validation (`http`/`https` only); no iframes in v1; `rel="noopener noreferrer"`. |
| **Auth & Brute Force (A07)** | Credential stuffing, account enumeration, weak passwords. | Account takeover. | Supabase Auth rate limits, strong password policy (min 10 chars + complexity), email verification, generic login/reset errors, optional MFA (TOTP). |
| **Abuse & Spam** | Bot-created accounts, comment/submission flooding. | Platform degradation, spam. | Edge Function sliding-window `rate_limits` table + Cloudflare Turnstile / hCaptcha on high-risk public forms. |
| **Secrets Exposure (A02)** | Committing `.env` or bundling `SUPABASE_SERVICE_ROLE_KEY` in Vite. | Full database bypass. | Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in client; `.env` in `.gitignore`; service role key strictly in Supabase Edge Function secrets. |

---

## 2. Detailed Security Controls

### 2.1 Authentication & Session Security
- Managed via **Supabase Auth** (GoTrue); passwords are never stored in application tables or logged.
- Minimum password length: 10 characters (enforced in Supabase Auth + client Zod schema).
- Email verification mandatory before project submission, commenting, rating, or reporting.
- Generic error responses on `/login` and password reset ("Invalid email or password" / "If an account exists...") to prevent account enumeration.
- Short-lived JWT access tokens with automatic refresh token rotation and explicit server-side session revocation on logout.
- MFA (TOTP) supported for all users and **strongly recommended/enforced** for `admin` accounts.

### 2.2 Authorization & Database Security
- **RLS Enabled Everywhere:** Every table in `public` has `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
- **Immutable Ownership & Roles:**
  - `author_id` on `projects` and `comments` cannot be reassigned by non-admins.
  - `profiles.role` and `profiles.is_suspended` are protected by a `BEFORE UPDATE` trigger (`prevent_role_self_escalation`).
- **Parameterized Queries:** All queries use Supabase client/PostgREST or parameterized SQL; zero string-concatenated SQL.
- **Minimal Public Projection:** Public queries select explicit non-sensitive columns; `audit_logs` and `rate_limits` are inaccessible to `anon` and `user`.

### 2.3 File Upload Security Pipeline
1. **Client Pre-Check:** Validates extension and size before requesting upload URL.
2. **Signed Upload to Quarantine:** Edge Function `create-upload-url` verifies auth, rate limit, and project ownership, then returns a short-lived signed upload URL to `uploads-quarantine/{user_id}/{uuid}`.
3. **Server-Side Magic-Byte Verification (`verify-upload` Edge Function):**
   - Reads file header bytes (e.g., PNG `89 50 4E 47`, JPEG `FF D8 FF`, WebP `52 49 46 46`, PDF `25 50 44 46`, MP4 `ftyp`).
   - Rejects mismatched MIME/magic bytes, HTML/JS payloads, SVG (unless explicitly sanitized in a future release), and executables.
   - Enforces max file sizes: Images `5 MB`, PDFs `10 MB`, Videos `50 MB`.
   - Moves verified file to `project-media/{project_id}/{random_uuid}.{ext}` and inserts `project_assets` with `is_verified = true`.
4. **Access Control:** `project-media` storage policies allow public read **only** when the linked `projects.status = 'published'`. Pending/draft assets require authenticated owner or admin signed URLs.

### 2.4 Website Link Safety
- All URL fields (`live_url`, `repo_url`, `website_url`, `github_url`, and dynamic `url` fields) pass a shared validator:
  - Must parse cleanly via `new URL(val)`.
  - Protocol must be strictly `https:` or `http:` (rejects `javascript:`, `data:`, `vbscript:`, `file:`).
  - Length capped at 2048 chars.
- Rendered with `target="_blank" rel="noopener noreferrer"`.
- No server-side `fetch()` on user-provided URLs (prevents SSRF).
- No `<iframe>` embedding of external sites in v1.

### 2.5 HTTP Security Headers (`vercel.json`)
- `Content-Security-Policy`: Restrict `default-src 'self'`, `script-src 'self'`, `connect-src 'self' https://*.supabase.co`, `img-src 'self' https://*.supabase.co data: blob:`, `frame-ancestors 'none'`, `object-src 'none'`.
- `X-Frame-Options: DENY` (anti-clickjacking)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`

### 2.6 API Rate Limiting & Audit Logging
- **Rate Limits (Edge Functions via `rate_limits` table):**
  - Project submissions: max 5/hour per user.
  - File upload URLs: max 20/hour per user.
  - Comments: max 15/10 minutes per user.
  - Reports: max 10/hour per user.
- **Audit Logs (`audit_logs`):** Records actor ID, action, target type/ID, timestamp, and hashed IP for all admin approvals, rejections, role changes, suspensions, and type/category edits.

---

## 3. Remaining Risks & Pre-Launch Dependencies
- **Virus/Malware Scanning:** Magic-byte validation prevents disguised executables, but deep antivirus scanning (e.g., ClamAV) is not native to Supabase Storage; PDFs/archives should be treated as untrusted downloads (`Content-Disposition: attachment`).
- **External Verification:** Production CSP headers, Supabase Auth brute-force thresholds, and live RLS penetration tests must be executed against the deployed staging environment in Phase 8.
