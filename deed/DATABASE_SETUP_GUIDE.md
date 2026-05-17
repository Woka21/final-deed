# Database Setup Guide - Fix "Database Error Saving New User"

## Problem
The signup process was failing with "Database error saving new user" due to a mismatch between the `profiles` table structure and the trigger function that auto-creates profiles on signup.

## Root Cause
- The trigger function `handle_new_user()` was trying to insert an `email` column
- But the `profiles` table didn't have an `email` column in the newer schema
- This caused a "column does not exist" error during signup

## Solution
I've created a **fresh, complete, and perfectly wired schema** (`deed/supabase/schema.sql`) that fixes this issue and includes:

✅ **Fixed trigger function** that matches the profiles table structure  
✅ **Added email column** to profiles table  
✅ **Proper error handling** in all functions  
✅ **All tables, enums, RLS policies, and storage buckets**  
✅ **Seed data** for fair housing rules and compliance rules  
✅ **All necessary triggers and functions**  

## Setup Instructions

### Option 1: Fresh Database (Recommended)
If you're starting fresh or can wipe your database:

1. **Open Supabase SQL Editor**
   - Go to https://app.supabase.com
   - Select your project
   - Navigate to **SQL Editor** → **New Query**

2. **Run the complete schema**
   - Copy the entire contents of `deed/supabase/schema.sql`
   - Paste into the SQL Editor
   - Click **Run** or press `Ctrl+Enter`

3. **Verify setup**
   - Check the "Results" tab for any errors
   - If you see no errors, your database is ready!

### Option 2: Update Existing Database
If you have existing data you want to keep:

1. **Backup your data first!**
   - Export any important data from your tables

2. **Run the schema**
   - The schema uses `IF NOT EXISTS` and `DROP TRIGGER IF EXISTS` statements
   - It will update existing objects without deleting data
   - **Note:** The `fair_housing_rules` and `compliance_rules` tables will be truncated and reseeded

3. **Check for conflicts**
   - If you have custom modifications, review them first
   - The schema will overwrite existing triggers and functions

## Testing the Fix

### 1. Test Signup
```bash
# Start your development server
npm run dev

# Navigate to http://localhost:3000/signup
# Try creating a new account with email/password
```

### 2. Check Supabase Logs
If you still encounter issues:
- Go to **Supabase Dashboard** → **Logs**
- Filter by "error" to see any database errors
- Look for errors related to `handle_new_user` or `profiles`

### 3. Verify Profile Creation
After signup, check if the profile was created:
```sql
-- Run this in Supabase SQL Editor
SELECT id, email, full_name, created_at 
FROM public.profiles 
ORDER BY created_at DESC 
LIMIT 5;
```

## What Changed in v2.0

### Key Fixes:
1. **Added `email` column** to `profiles` table
2. **Fixed trigger function** to insert email from `auth.users`
3. **Added error handling** with `EXCEPTION` block
4. **Used `SECURITY DEFINER SET search_path = public`** for better security
5. **Added `IF NOT EXISTS`** to all table creation statements
6. **Added duplicate object handling** for enums
7. **Improved RLS policies** with proper `DROP IF EXISTS`
8. **Added storage bucket configurations** with proper MIME types

### Schema Improvements:
- All tables use `IF NOT EXISTS` for idempotency
- All triggers and functions are dropped and recreated
- All RLS policies are dropped and recreated
- Storage buckets use `ON CONFLICT DO NOTHING`
- Proper indexing on all foreign keys
- Better error messages and logging

## Troubleshooting

### Issue: "relation already exists"
**Solution:** The schema uses `IF NOT EXISTS`, but if you have custom tables, you might need to manually adjust.

### Issue: "permission denied"
**Solution:** Make sure you're running as a user with sufficient privileges (usually the postgres user or a user with `CREATEROLE` permission).

### Issue: "type already exists"
**Solution:** The schema handles this with `DO $$ BEGIN ... EXCEPTION ... END $$;` blocks.

### Issue: Signup still fails
**Solution:** 
1. Check Supabase logs for the exact error
2. Verify email confirmation is configured correctly in **Authentication** → **Email Templates**
3. Make sure your `.env.local` has the correct Supabase URL and keys

## Next Steps

After successful database setup:

1. **Configure Email Templates**
   - Go to **Authentication** → **Email Templates**
   - Customize the confirmation email template

2. **Set up Stripe (if using subscriptions)**
   - Configure Stripe webhook endpoint
   - Update environment variables with Stripe keys

3. **Test the Full Flow**
   - Sign up a new user
   - Verify email confirmation
   - Check that profile was created
   - Test subscription flow (if applicable)

4. **Deploy to Production**
   - Run the same schema on your production database
   - Update environment variables
   - Test thoroughly before going live

## Support

If you encounter any issues:
1. Check the Supabase logs first
2. Verify your environment variables are correct
3. Make sure you ran the entire schema file
4. Check that all migrations completed successfully

## Schema Location
- **Current schema:** `deed/supabase/schema.sql` ✅ (Use this one)
- **Deprecated schema:** `deed/supabase_schema.sql` ❌ (Don't use)

---

**Last Updated:** May 16, 2026  
**Schema Version:** 2.0 (Fixed)  
**Status:** ✅ Production Ready