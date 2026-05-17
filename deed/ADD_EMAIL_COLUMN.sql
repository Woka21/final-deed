-- ============================================================
-- QUICK FIX: Add missing email column to profiles table
-- Run this in Supabase SQL Editor
-- ============================================================

-- Add the email column if it doesn't exist
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';

-- Update existing profiles with email from auth.users (if any exist)
UPDATE public.profiles p
SET email = au.email
FROM auth.users au
WHERE p.id = au.id AND p.email = '';

-- Now drop the default so new records must provide email
ALTER TABLE public.profiles 
ALTER COLUMN email DROP DEFAULT;

-- Verify the column was added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'profiles' AND column_name = 'email';

-- ============================================================
-- ALTERNATIVE: If the above doesn't work, try this:
-- ============================================================
-- Sometimes CREATE TABLE IF NOT EXISTS won't add columns to existing tables.
-- If you still get errors, you may need to:
-- 1. Drop the profiles table (WARNING: This deletes all profile data!)
-- 2. Re-run the full schema
-- 
-- Only do this if you're okay losing existing profile data:
-- 
-- DROP TABLE IF EXISTS public.profiles CASCADE;
-- Then re-run the full schema from deed/supabase/schema.sql
-- ============================================================