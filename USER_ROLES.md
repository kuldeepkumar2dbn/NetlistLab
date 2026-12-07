# User Roles & Permissions (`USER_ROLES.md`)

**Version:** 1.0 (Phase 0 Baseline)  
**Enforcement Principle:** Zero-trust frontend. Every permission is enforced at **both** the PostgreSQL RLS layer and Supabase Edge Functions.

---

## 1. Role Definitions

| Role | Identifier | Description |
| :--- | :--- | :--- |
| **Visitor** | Unauthenticated (`anon`) | Public guest browsing published projects and public profiles. |
| **Registered User** | `role = 'user'` (authenticated) | Verified community member who can publish projects, comment, rate, and report. |
| **Administrator** | `role = 'admin'` (authenticated + MFA recommended) | Platform operator with moderation, configuration, user management, and audit access. |

---

## 2. Permission Matrix

| Capability / Resource | Visitor | Registered User | Administrator |
| :--- | :---: | :---: | :---: |
| Browse `published` projects | Yes | Yes | Yes |
| View `draft` / `pending_review` / `rejected` projects | No | Own only | All |
| View public profiles (`/profile/:username`) | Yes (non-suspended) | Yes (non-suspended) | All |
| Search & filter projects | Yes | Yes | Yes |
| Register / Login / Reset Password | Yes | N/A | N/A |
| Edit own profile (bio, links, skills, avatar) | No | Yes | Yes |
| Change own `role` or `is_suspended` | **Never** | **Never** | Via Admin Edge Fn (cannot self-demote last admin) |
| Submit new project / upload media | No | Yes (if email verified & not suspended) | Yes |
| Edit / delete own `draft` project | No | Yes | Yes |
| Edit own `published` project | No | Yes | Yes |
| Approve / reject / unpublish any project | No | No | Yes |
| Post comments & rate `published` projects | No | Yes (not suspended) | Yes |
| Edit / delete own comments | No | Yes | Yes |
| Hide / delete any comment | No | No | Yes |
| Submit content reports | No | Yes | Yes |
| View & resolve reports | No | No | Yes |
| Manage categories, technologies & project types | No | No | Yes |
| Suspend / unsuspend users | No | No | Yes |
| View `audit_logs` | No | No | Yes |

---

## 3. Server-Side & Database Enforcement Rules

1. **No Frontend-Only Checks:** React `<ProtectedRoute>` and `<AdminRoute>` only improve UX; they provide zero security.
2. **Immutable Role Column for Users:** A PostgreSQL `BEFORE UPDATE` trigger on `profiles` rejects any `role` or `is_suspended` modification unless executed by `service_role` or a verified `admin`.
3. **Admin Verification Helper (`is_admin()`):**
   ```sql
   CREATE OR REPLACE FUNCTION public.is_admin()
   RETURNS boolean
   LANGUAGE sql
   STABLE
   SECURITY DEFINER
   AS $$
     SELECT EXISTS (
       SELECT 1 FROM public.profiles
       WHERE id = auth.uid()
         AND role = 'admin'
         AND is_suspended = false
     );
   $$;
   ```
4. **Suspended Account Enforcement:** Suspended users (`is_suspended = true`) are blocked by RLS from inserting projects, comments, ratings, or reports, and Edge Functions reject their mutations with `403 Forbidden`.
5. **Privilege Escalation Safeguards:**
   - New signups always receive `role = 'user'` via database trigger/default.
   - Admin accounts are promoted only via direct SQL migration/seed or an existing admin using the `admin-manage-user` Edge Function (which logs to `audit_logs`).
   - Admins must enable MFA (TOTP) in production (enforced/encouraged via Supabase Auth AAL2 check on sensitive admin Edge Functions).
