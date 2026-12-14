-- NetlistLab: Fix Profiles Columns, RLS & Backfill Existing Auth Users
-- Idempotent SQL migration — safe to run directly in the Supabase SQL Editor.

-- 1. Ensure all profile columns expected by the UI exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS institute TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS github_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS collaboration_status TEXT NOT NULL DEFAULT 'open';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Ensure public/authenticated SELECT policy is active
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public" ON public.profiles
  FOR SELECT
  USING (
    is_suspended = FALSE
    OR id = auth.uid()
    OR public.is_admin()
  );

-- 3. Backfill any existing auth.users that do not yet have a public.profiles row
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  display_name,
  avatar_url,
  username,
  role
)
SELECT
  u.id,
  u.email,
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data ->> 'name'), ''),
    SPLIT_PART(COALESCE(u.email, 'builder'), '@', 1)
  ),
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data ->> 'name'), ''),
    SPLIT_PART(COALESCE(u.email, 'builder'), '@', 1)
  ),
  NULLIF(TRIM(u.raw_user_meta_data ->> 'avatar_url'), ''),
  LOWER(
    REGEXP_REPLACE(
      COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data ->> 'username'), ''),
        SPLIT_PART(COALESCE(u.email, 'builder'), '@', 1)
      ),
      '[^a-zA-Z0-9_-]+',
      '-',
      'g'
    )
  ) || '-' || SUBSTRING(u.id::TEXT, 1, 6),
  'user'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
);

-- Backfill missing usernames or display_name on existing rows
UPDATE public.profiles
SET
  username = COALESCE(
    NULLIF(TRIM(username), ''),
    LOWER(REGEXP_REPLACE(SPLIT_PART(COALESCE(email, 'builder'), '@', 1), '[^a-zA-Z0-9_-]+', '-', 'g'))
      || '-' || SUBSTRING(id::TEXT, 1, 6)
  ),
  display_name = COALESCE(NULLIF(TRIM(display_name), ''), full_name, SPLIT_PART(COALESCE(email, 'Builder'), '@', 1)),
  updated_at = NOW()
WHERE username IS NULL OR TRIM(username) = '' OR display_name IS NULL OR TRIM(display_name) = '';
