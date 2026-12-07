# Production Deployment Guide (`DEPLOYMENT.md`) — Phase 9

This guide covers deploying the **Universal Project Showcase Platform** using **GitHub** (source control & CI), **Supabase** (production PostgreSQL, Auth, Storage, Edge Functions), and **Vercel** (frontend CDN & security headers).

---

## 1. Environment Separation Rule
Maintain **two completely separate Supabase projects**:
- **Development / Staging:** Used for local testing and PR previews.
- **Production:** Used exclusively by the live production domain. Never share keys or databases between environments.

---

## 2. Step 1 — GitHub Repository Setup
1. Create a private or public GitHub repository.
2. Push your local branch:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
3. Verify `.github/workflows/ci.yml` passes (`npm test`, `typecheck`, `lint`, `build`).
4. In GitHub **Settings -> Branches**, enable branch protection on `main` (require pull request & passing `verify` CI check).

---

## 3. Step 2 — Supabase Production Setup
1. Create a new **Production** project in the Supabase Dashboard.
2. Open **SQL Editor** and run in exact order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/seed.sql`
3. Verify in **Database -> Tables** that RLS is enabled on all 16 `public` tables.
4. Configure **Authentication**:
   - **URL Configuration:** Set Site URL to `https://<your-production-domain>` and add redirect URLs (`https://<your-production-domain>/login`).
   - **Email:** Require email confirmation; configure custom SMTP (e.g., Resend) for reliable delivery.
   - **Security:** Set minimum password length to `10+` and enable TOTP MFA for administrator accounts.
5. Deploy Edge Functions via Supabase CLI:
   ```bash
   supabase link --project-ref <prod-project-ref>
   supabase functions deploy verify-upload
   supabase functions deploy submit-project
   supabase functions deploy admin-actions
   ```
6. Promote your initial administrator account securely via SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE id = '<your-admin-auth-user-uuid>';
   ```

---

## 4. Step 3 — Vercel Production Deployment
1. Import the GitHub repository in **Vercel -> Add New Project**.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Configure **Environment Variables** in Vercel (Project Settings -> Environment Variables):
   - `VITE_SUPABASE_URL` = Production Supabase URL
   - `VITE_SUPABASE_ANON_KEY` = Production Supabase `anon` key
   - *(Never add `SUPABASE_SERVICE_ROLE_KEY` to Vercel.)*
4. Deploy and attach your custom domain under **Settings -> Domains** (HTTPS is provisioned automatically).
5. Verify security headers from [vercel.json](file:///c:/antigravity%20ide%20projects/project%20showcase/vercel.json) on the live URL:
   ```bash
   curl -I https://<your-production-domain>
   ```
   Confirm `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Strict-Transport-Security` are present.

---

## 5. Step 4 — Backups, Monitoring & Final Security Sign-Off
1. **Backups:** Enable Supabase Pro daily automated backups (or schedule weekly `pg_dump` exports to encrypted off-site storage).
2. **Monitoring:** Monitor Vercel Build/Runtime Logs and Supabase Auth/Edge Function/Postgres logs.
3. **Final Security Gate:** Execute all 10 live tests (`SEC-01` through `SEC-10`) in [SECURITY_TEST_PLAN.md](file:///c:/antigravity%20ide%20projects/project%20showcase/SECURITY_TEST_PLAN.md) against your staging/production environment before opening to public users.
