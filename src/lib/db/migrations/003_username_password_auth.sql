-- ==============================================================================
-- FITLY MIGRATION 003: USERNAME + PASSWORD AUTHENTICATION
-- Enables registration and login with unique Name/Username + Password
-- without requiring an email address, while preserving existing email users.
-- ==============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Safely backfill unique usernames for any existing email-based accounts
UPDATE public.profiles
SET username = LOWER(REGEXP_REPLACE(SPLIT_PART(email, '@', 1), '[^a-zA-Z0-9_.-]', '', 'g')) || '_' || LEFT(id::text, 4)
WHERE username IS NULL AND email IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (LOWER(username))
  WHERE username IS NOT NULL;
