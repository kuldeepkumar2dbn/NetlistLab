# Security Test Plan & Acceptance Criteria (`SECURITY_TEST_PLAN.md`)

**Version:** 1.0 (Phase 0 Baseline)  
**Execution Phase:** Phase 8 (and incrementally in Phases 3–7)  
**Rule:** No test case may be marked as passing unless it has been executed against the running system and its actual response/output inspected.

---

## 1. Mandatory Security Test Cases

| ID | Test Case | Attack / Test Procedure | Expected Result (Pass Criteria) |
| :--- | :--- | :--- | :--- |
| **SEC-01** | **Cross-User Project Edit (IDOR)** | Authenticate as User A; send `PATCH` / Edge Function request to edit User B's `project_id`. | HTTP `403` / `404` or 0 rows affected by RLS; User B's project remains unchanged. |
| **SEC-02** | **Admin Route & API Bypass** | Authenticate as normal `user`; navigate to `/admin` and call admin Edge Functions (`admin-approve-project`, `admin-manage-user`) directly with valid JWT. | UI redirects; all admin Edge Functions return `403 Forbidden`; zero DB mutations. |
| **SEC-03** | **Role Self-Escalation** | Authenticate as normal `user`; send direct PostgREST `PATCH /rest/v1/profiles?id=eq.<uid>` with `{"role": "admin"}`. | Trigger/RLS rejects request (`403` / `42501` insufficient privilege); `role` stays `'user'`. |
| **SEC-04** | **Unapproved Project Visibility** | Create `draft`, `pending_review`, and `rejected` projects; query `/projects`, search API, and direct PostgREST `GET /rest/v1/projects` as `anon` and another `user`. | Only `published` projects are returned; unapproved projects return empty set. |
| **SEC-05** | **Private / Pending Media Access** | Upload an asset to a `pending_review` project; attempt to fetch its Storage URL as `anon` or another `user`. | HTTP `401`/`403`/`404`; unapproved media is not publicly downloadable. |
| **SEC-06** | **Malicious File Upload Bypass** | Rename an `.html` file containing `<script>alert(1)</script>` or an `.exe` binary to `diagram.png` and upload via `verify-upload`. | Rejected by magic-byte check (`400`/`415`); file is deleted from quarantine and never promoted. |
| **SEC-07** | **Stored XSS & Unsafe Links** | Submit `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, and `javascript:alert(1)` in title, markdown description, comments, and `live_url`. | `javascript:` URL rejected by Zod/server; HTML/script tags rendered as inert escaped text; zero script execution. |
| **SEC-08** | **API Rate Limit Abuse** | Send 10 rapid `submit-project` or 20 `create-report` requests within 1 minute from the same user. | Requests beyond threshold return `429 Too Many Requests`. |
| **SEC-09** | **Sequential / Arbitrary ID Tampering (IDOR)** | Attempt to read/modify `project_reviews`, `reports`, or `audit_logs` by substituting another user's `id` or `project_id`. | RLS blocks unauthorized `SELECT`/`UPDATE`/`DELETE`; `audit_logs` returns empty/403 for non-admins. |
| **SEC-10** | **RLS Policy Coverage Audit** | Run automated SQL check verifying `relrowsecurity = true` on every table in `public` schema and testing `anon`, `user`, `suspended_user`, and `admin` roles. | 100% of `public` tables have RLS enabled and explicit policies; suspended users cannot write. |

---

## 2. Static, Dependency & Header Checks

| Check | Command / Tool | Pass Criteria |
| :--- | :--- | :--- |
| **TypeScript Strict Check** | `npx tsc --noEmit` | 0 type errors. |
| **Dependency Vulnerabilities** | `npm audit --audit-level=high` | 0 unresolved critical or high vulnerabilities. |
| **Lint / Static Analysis** | `npm run lint` | 0 security-lint or code quality errors (no `dangerouslySetInnerHTML`, no hardcoded secrets). |
| **Secret Scan** | Verify `.env` is gitignored and `dist/` bundle contains no `service_role` string. | Zero secrets in repo or client bundle. |
| **Security Headers** | Inspect live Vercel deployment response headers (`curl -I`). | `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `Referrer-Policy` present. |

---

## 3. Sign-Off Criteria for Production (Phase 9 Gate)
- All 10 mandatory security tests (`SEC-01` through `SEC-10`) executed and passed.
- Zero critical or high severity findings open.
- Remaining accepted risks documented in `SECURITY_PLAN.md`.
