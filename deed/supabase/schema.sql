-- ============================================================
-- DEED AI - Complete Supabase Database Schema (v2.0 - Fixed)
-- Run this ENTIRE file in Supabase SQL Editor
-- https://app.supabase.com → SQL Editor → New Query
-- ============================================================
-- This schema fixes the "Database error saving new user" issue
-- by ensuring the trigger function matches the profiles table structure.
-- ============================================================

-- ============================================================
-- 1. CLEANUP (Run this first if you have existing tables)
-- ============================================================
-- Uncomment these lines ONLY if you want to start fresh:
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- DROP FUNCTION IF EXISTS public.handle_new_user();
-- DROP FUNCTION IF EXISTS public.update_updated_at();
-- DROP FUNCTION IF EXISTS public.sync_subscription_plan();
-- DROP FUNCTION IF EXISTS public.increment_scan_count(UUID);
-- DROP FUNCTION IF EXISTS public.reset_monthly_scans();
-- DROP TABLE IF EXISTS public.violations CASCADE;
-- DROP TABLE IF EXISTS public.audit_log CASCADE;
-- DROP TABLE IF EXISTS public.followup_emails CASCADE;
-- DROP TABLE IF EXISTS public.followup_sequences CASCADE;
-- DROP TABLE IF EXISTS public.audits CASCADE;
-- DROP TABLE IF EXISTS public.listings CASCADE;
-- DROP TABLE IF EXISTS public.voice_training_files CASCADE;
-- DROP TABLE IF EXISTS public.voice_profiles CASCADE;
-- DROP TABLE IF EXISTS public.invoices CASCADE;
-- DROP TABLE IF EXISTS public.subscriptions CASCADE;
-- DROP TABLE IF EXISTS public.notification_preferences CASCADE;
-- DROP TABLE IF EXISTS public.compliance_rules CASCADE;
-- DROP TABLE IF EXISTS public.fair_housing_rules CASCADE;
-- DROP TABLE IF EXISTS public.profiles CASCADE;
-- DROP TYPE IF EXISTS plan_tier CASCADE;
-- DROP TYPE IF EXISTS audit_status CASCADE;
-- DROP TYPE IF EXISTS violation_category CASCADE;
-- DROP TYPE IF EXISTS subscription_status CASCADE;
-- DROP TYPE IF EXISTS email_step_status CASCADE;

-- ============================================================
-- 2. ENABLE REQUIRED EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 3. CREATE ENUMS
-- ============================================================
DO $$ BEGIN
    CREATE TYPE plan_tier AS ENUM ('free', 'pro', 'agency');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE audit_status AS ENUM ('pending', 'passed', 'warning', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE violation_category AS ENUM (
        'familial_status',
        'race_national_origin',
        'religion',
        'disability',
        'sex_age',
        'steering',
        'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE subscription_status AS ENUM ('active', 'canceled', 'past_due', 'trialing', 'incomplete');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE email_step_status AS ENUM ('draft', 'sent', 'opened', 'replied');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================
-- 4. PROFILES TABLE (extends Supabase auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL, -- Add email column to match trigger
    full_name TEXT,
    title TEXT DEFAULT 'Real Estate Agent',
    brokerage TEXT,
    phone TEXT,
    avatar_url TEXT,
    plan plan_tier NOT NULL DEFAULT 'free',
    scans_used INTEGER NOT NULL DEFAULT 0,
    scans_limit INTEGER NOT NULL DEFAULT 10,
    scans_reset_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    onboarded BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 5. AUTO-CREATE PROFILE ON SIGNUP (FIXED TRIGGER)
-- ============================================================
-- Drop existing trigger and function to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Create the function with proper error handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    -- Insert into profiles with email from auth.users
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email, -- Use email from auth.users
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
EXCEPTION
    WHEN others THEN
        -- Log error and re-raise
        RAISE LOG 'Error in handle_new_user: %', SQLERRM;
        RAISE;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 6. PROFILES RLS POLICIES
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;

-- Create RLS policies
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================================
-- 7. SUBSCRIPTIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    stripe_customer_id TEXT UNIQUE,
    stripe_subscription_id TEXT UNIQUE,
    stripe_price_id TEXT,
    plan plan_tier NOT NULL DEFAULT 'free',
    status subscription_status NOT NULL DEFAULT 'active',
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    canceled_at TIMESTAMPTZ,
    trial_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer ON public.subscriptions(stripe_customer_id);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own subscription" ON public.subscriptions;
CREATE POLICY "Users read own subscription" ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);

-- ============================================================
-- 8. INVOICES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES public.subscriptions(id),
    stripe_invoice_id TEXT UNIQUE,
    amount_paid INTEGER NOT NULL DEFAULT 0, -- in cents
    currency TEXT NOT NULL DEFAULT 'usd',
    status TEXT NOT NULL DEFAULT 'paid',
    invoice_pdf_url TEXT,
    hosted_invoice_url TEXT,
    period_start TIMESTAMPTZ,
    period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON public.invoices(user_id);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own invoices" ON public.invoices;
CREATE POLICY "Users read own invoices" ON public.invoices FOR SELECT USING (auth.uid() = user_id);

-- ============================================================
-- 9. VOICE PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.voice_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'My Voice Profile',
    description TEXT,
    training_status TEXT NOT NULL DEFAULT 'baseline', -- baseline | training | calibrating | complete
    training_pct INTEGER NOT NULL DEFAULT 0,
    sample_texts TEXT[],
    style_keywords TEXT[],
    tone_descriptors TEXT[],
    persona_name TEXT,
    jargon_disabled TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_profiles_user_id ON public.voice_profiles(user_id);

ALTER TABLE public.voice_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own voice profiles" ON public.voice_profiles;
CREATE POLICY "Users CRUD own voice profiles" ON public.voice_profiles FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 10. VOICE TRAINING FILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.voice_training_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    voice_id UUID NOT NULL REFERENCES public.voice_profiles(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL, -- Supabase Storage path
    file_type TEXT NOT NULL,
    file_size INTEGER,
    processed BOOLEAN NOT NULL DEFAULT FALSE,
    word_count INTEGER,
    extracted_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.voice_training_files ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own training files" ON public.voice_training_files;
CREATE POLICY "Users CRUD own training files" ON public.voice_training_files FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 11. LISTINGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    price TEXT,
    sqft TEXT,
    bedrooms TEXT,
    bathrooms TEXT,
    key_features TEXT,
    usp TEXT,
    generated_copy TEXT,
    enhanced_copy TEXT,
    voice_id UUID REFERENCES public.voice_profiles(id),
    is_finalized BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_user_id ON public.listings(user_id);

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own listings" ON public.listings;
CREATE POLICY "Users CRUD own listings" ON public.listings FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 12. AUDITS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
    address TEXT NOT NULL,
    original_text TEXT NOT NULL,
    suggested_text TEXT,
    status audit_status NOT NULL DEFAULT 'pending',
    risk_score INTEGER, -- 0-100
    compliance_score INTEGER, -- 0-100
    processing_ms INTEGER,
    dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    fixes_applied BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audits_user_id ON public.audits(user_id);
CREATE INDEX IF NOT EXISTS idx_audits_status ON public.audits(status);
CREATE INDEX IF NOT EXISTS idx_audits_created_at ON public.audits(created_at DESC);

ALTER TABLE public.audits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own audits" ON public.audits;
CREATE POLICY "Users CRUD own audits" ON public.audits FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 13. VIOLATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.violations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    audit_id UUID NOT NULL REFERENCES public.audits(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category violation_category NOT NULL,
    severity TEXT NOT NULL DEFAULT 'warning', -- warning | critical
    flagged_phrase TEXT NOT NULL,
    explanation TEXT NOT NULL,
    suggested_fix TEXT,
    hud_reference TEXT, -- e.g. "42 U.S.C. § 3604(c)"
    dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    fix_applied BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_violations_audit_id ON public.violations(audit_id);
CREATE INDEX IF NOT EXISTS idx_violations_user_id ON public.violations(user_id);

ALTER TABLE public.violations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own violations" ON public.violations;
DROP POLICY IF EXISTS "Users update own violations" ON public.violations;
CREATE POLICY "Users read own violations" ON public.violations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own violations" ON public.violations FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- 14. FOLLOW-UP SEQUENCES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.followup_sequences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    lead_name TEXT NOT NULL,
    lead_email TEXT,
    lead_type TEXT, -- 'Brokerage Owner' | 'Individual Agent' | 'Investor'
    lead_stage TEXT, -- 'Cold' | 'Warm Consideration' | 'Hot'
    primary_goal TEXT,
    total_steps INTEGER NOT NULL DEFAULT 6,
    current_step INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    voice_id UUID REFERENCES public.voice_profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_followup_sequences_user_id ON public.followup_sequences(user_id);

ALTER TABLE public.followup_sequences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own sequences" ON public.followup_sequences;
CREATE POLICY "Users CRUD own sequences" ON public.followup_sequences FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 15. FOLLOW-UP EMAILS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.followup_emails (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sequence_id UUID NOT NULL REFERENCES public.followup_sequences(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    subject TEXT,
    body TEXT,
    compliance_score INTEGER,
    status email_step_status NOT NULL DEFAULT 'draft',
    sent_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    replied_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_followup_emails_sequence_id ON public.followup_emails(sequence_id);

ALTER TABLE public.followup_emails ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own followup emails" ON public.followup_emails;
CREATE POLICY "Users CRUD own followup emails" ON public.followup_emails FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 16. NOTIFICATION PREFERENCES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notification_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    email_critical BOOLEAN NOT NULL DEFAULT TRUE,
    email_daily_summary BOOLEAN NOT NULL DEFAULT TRUE,
    email_weekly_report BOOLEAN NOT NULL DEFAULT FALSE,
    slack_violations BOOLEAN NOT NULL DEFAULT TRUE,
    slack_webhook_url TEXT,
    sms_critical BOOLEAN NOT NULL DEFAULT FALSE,
    sms_phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own notification prefs" ON public.notification_preferences;
CREATE POLICY "Users CRUD own notification prefs" ON public.notification_preferences FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 17. COMPLIANCE RULES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.compliance_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category violation_category NOT NULL,
    rule_name TEXT NOT NULL,
    description TEXT NOT NULL,
    prohibited_terms TEXT[] NOT NULL DEFAULT '{}',
    safe_alternatives TEXT[] NOT NULL DEFAULT '{}',
    hud_reference TEXT,
    severity TEXT NOT NULL DEFAULT 'warning',
    is_system BOOLEAN NOT NULL DEFAULT TRUE, -- system rules vs user-added
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.compliance_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "All read system compliance rules" ON public.compliance_rules;
CREATE POLICY "All read system compliance rules" ON public.compliance_rules FOR SELECT USING (is_system = TRUE OR auth.uid() IS NOT NULL);

-- ============================================================
-- 18. FAIR HOUSING RULES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.fair_housing_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section TEXT NOT NULL, -- e.g. "42 U.S.C. § 3604"
    title TEXT NOT NULL,
    protected_class TEXT NOT NULL,
    description TEXT NOT NULL,
    prohibited_acts TEXT NOT NULL,
    examples JSONB, -- array of {phrase, explanation, alternative}
    penalties TEXT,
    exceptions TEXT,
    source_url TEXT,
    effective_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.fair_housing_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read fair housing rules" ON public.fair_housing_rules;
CREATE POLICY "Public read fair housing rules" ON public.fair_housing_rules FOR SELECT TO anon, authenticated USING (TRUE);

-- ============================================================
-- 19. AUDIT LOG TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    metadata JSONB,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
-- Service role only for audit log
DROP POLICY IF EXISTS "Service role only" ON public.audit_log;
CREATE POLICY "Service role only" ON public.audit_log FOR ALL USING (auth.role() = 'service_role');

-- ============================================================
-- 20. STORAGE BUCKETS
-- ============================================================
-- Insert storage buckets (ignore if they already exist)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('voice-training-files', 'voice-training-files', FALSE, 10485760, ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']),
    ('listing-images', 'listing-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
    ('audit-exports', 'audit-exports', FALSE, 5242880, ARRAY['application/pdf', 'text/plain'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
DROP POLICY IF EXISTS "Users upload own training files" ON storage.objects;
DROP POLICY IF EXISTS "Users read own training files" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own training files" ON storage.objects;
DROP POLICY IF EXISTS "Public read listing images" ON storage.objects;
DROP POLICY IF EXISTS "Users upload listing images" ON storage.objects;

CREATE POLICY "Users upload own training files"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'voice-training-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own training files"
    ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'voice-training-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own training files"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'voice-training-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Public read listing images"
    ON storage.objects FOR SELECT TO anon, authenticated
    USING (bucket_id = 'listing-images');

CREATE POLICY "Users upload listing images"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'listing-images' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- 21. FUNCTIONS & TRIGGERS
-- ============================================================

-- Update updated_at on row change
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Apply update triggers to all tables with updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON public.subscriptions;
DROP TRIGGER IF EXISTS update_voice_profiles_updated_at ON public.voice_profiles;
DROP TRIGGER IF EXISTS update_listings_updated_at ON public.listings;
DROP TRIGGER IF EXISTS update_audits_updated_at ON public.audits;
DROP TRIGGER IF EXISTS update_followup_sequences_updated_at ON public.followup_sequences;
DROP TRIGGER IF EXISTS update_followup_emails_updated_at ON public.followup_emails;
DROP TRIGGER IF EXISTS update_notification_preferences_updated_at ON public.notification_preferences;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_voice_profiles_updated_at BEFORE UPDATE ON public.voice_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_listings_updated_at BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_audits_updated_at BEFORE UPDATE ON public.audits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_followup_sequences_updated_at BEFORE UPDATE ON public.followup_sequences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_followup_emails_updated_at BEFORE UPDATE ON public.followup_emails FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_notification_preferences_updated_at BEFORE UPDATE ON public.notification_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Sync plan from subscription to profile
CREATE OR REPLACE FUNCTION public.sync_subscription_plan()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    IF NEW.status = 'active' OR NEW.status = 'trialing' THEN
        UPDATE public.profiles 
        SET plan = NEW.plan,
            scans_limit = CASE NEW.plan WHEN 'free' THEN 10 WHEN 'pro' THEN 999999 WHEN 'agency' THEN 999999 END
        WHERE id = NEW.user_id;
    ELSIF NEW.status IN ('canceled', 'past_due') THEN
        UPDATE public.profiles SET plan = 'free', scans_limit = 10 WHERE id = NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_plan_on_subscription_change ON public.subscriptions;
CREATE TRIGGER sync_plan_on_subscription_change
    AFTER INSERT OR UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.sync_subscription_plan();

-- Reset monthly scans
CREATE OR REPLACE FUNCTION public.reset_monthly_scans()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    UPDATE public.profiles
    SET scans_used = 0,
        scans_reset_at = NOW() + INTERVAL '30 days'
    WHERE scans_reset_at <= NOW();
END;
$$;

-- Increment scan count with proper error handling
CREATE OR REPLACE FUNCTION public.increment_scan_count(p_user_id UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_profile public.profiles%ROWTYPE;
BEGIN
    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', FALSE, 'error', 'Profile not found');
    END IF;
    
    -- Reset if period expired
    IF v_profile.scans_reset_at <= NOW() THEN
        UPDATE public.profiles 
        SET scans_used = 0, scans_reset_at = NOW() + INTERVAL '30 days' 
        WHERE id = p_user_id;
        v_profile.scans_used := 0;
    END IF;
    
    IF v_profile.scans_used >= v_profile.scans_limit THEN
        RETURN json_build_object('success', FALSE, 'error', 'Scan limit reached');
    END IF;
    
    UPDATE public.profiles SET scans_used = scans_used + 1 WHERE id = p_user_id;
    RETURN json_build_object('success', TRUE, 'scans_used', v_profile.scans_used + 1);
END;
$$;

-- ============================================================
-- 22. SEED DATA: FAIR HOUSING RULEBOOK
-- ============================================================
-- Clear existing data first (optional)
TRUNCATE TABLE public.fair_housing_rules RESTART IDENTITY;
TRUNCATE TABLE public.compliance_rules RESTART IDENTITY;

-- Insert fair housing rules
INSERT INTO public.fair_housing_rules (section, title, protected_class, description, prohibited_acts, examples, penalties, exceptions, source_url) VALUES

('42 U.S.C. § 3604(a)', 'Refusal to Sell or Rent', 'Race, Color, National Origin, Religion, Sex, Familial Status, Disability',
'It is unlawful to refuse to sell or rent a dwelling to any person because of a protected characteristic.',
'Refusing to rent or sell; imposing different terms or conditions; falsely representing that a dwelling is unavailable.',
'[{"phrase": "No families with children", "explanation": "Explicitly refuses familial status - direct violation", "alternative": "Property available to all qualified applicants"},
 {"phrase": "Looking for a professional only", "explanation": "Can imply discrimination by sex, age, or familial status", "alternative": "Seeking qualified tenants meeting income requirements"}]'::jsonb,
'Civil penalties up to $21,663 for first violation; $43,000+ for subsequent violations within 5 years.',
'Qualified senior housing communities (55+ or 62+) may restrict familial status under limited conditions.',
'https://www.hud.gov/program_offices/fair_housing_equal_opp/fair_housing_act_overview'),

('42 U.S.C. § 3604(c)', 'Discriminatory Advertisements', 'All Protected Classes',
'It is unlawful to make, print, or publish any notice, statement, or advertisement with respect to the sale or rental of a dwelling that indicates any preference, limitation, or discrimination.',
'Publishing ads that indicate preference for/against any protected class; using words, phrases, photographs, symbols, or forms that convey discriminatory intent.',
'[{"phrase": "perfect for couples or singles", "explanation": "Implies preference against families with children (familial status violation)", "alternative": "Spacious living areas ideal for any lifestyle"},
 {"phrase": "walk to church/synagogue/mosque", "explanation": "References religious institutions implying preferred religion", "alternative": "Walking distance to community centers and local amenities"},
 {"phrase": "great for young professionals", "explanation": "Targets specific age group, potential age discrimination", "alternative": "Ideal location for those seeking a dynamic urban lifestyle"},
 {"phrase": "quiet neighborhood, no noisy families", "explanation": "Direct familial status discrimination", "alternative": "Peaceful, well-maintained neighborhood"},
 {"phrase": "perfect bachelor pad", "explanation": "Sex-based preference", "alternative": "Efficient, well-designed space"},
 {"phrase": "up-and-coming neighborhood", "explanation": "Can imply racial or ethnic steering", "alternative": "Growing area with strong investment potential"},
 {"phrase": "changing neighborhood", "explanation": "Classic steering language indicating demographic shift", "alternative": "Established neighborhood with new development"},
 {"phrase": "exclusive community", "explanation": "Can imply race or national origin discrimination", "alternative": "Private, well-maintained community"},
 {"phrase": "integrated neighborhood", "explanation": "Highlights racial composition, implying race-based decision", "alternative": "Diverse, welcoming community"},
 {"phrase": "predominantly [ethnic group] area", "explanation": "Direct reference to national origin of residents", "alternative": "Vibrant, culturally rich neighborhood"},
 {"phrase": "no wheelchairs", "explanation": "Disability discrimination", "alternative": "All units are accessible per local code"},
 {"phrase": "able-bodied preferred", "explanation": "Direct disability discrimination", "alternative": "Property features described objectively"},
 {"phrase": "safe neighborhood for women", "explanation": "Sex-based targeting", "alternative": "Safe, well-lit neighborhood with low crime rates"},
 {"phrase": "Christian community", "explanation": "Religious preference in advertising", "alternative": "Close-knit, welcoming community"},
 {"phrase": "avoid the noise of busy households", "explanation": "Implies preference against families with children", "alternative": "Quiet, peaceful setting"},
 {"phrase": "retiree paradise", "explanation": "Age discrimination", "alternative": "Low-maintenance living in a serene setting"}]'::jsonb,
'Civil penalties, injunctive relief, actual damages, punitive damages. HUD can refer to DOJ.',
'None applicable to advertising - all ads must be non-discriminatory.',
'https://www.hud.gov/program_offices/fair_housing_equal_opp/advertising'),

('42 U.S.C. § 3604(d)', 'Misrepresentation of Availability', 'All Protected Classes',
'It is unlawful to represent to any person because of a protected characteristic that any dwelling is not available for inspection, sale, or rental when such dwelling is in fact available.',
'Telling protected class members a unit is unavailable when it is; showing only certain units to certain groups; steering.',
'[{"phrase": "This neighborhood might not suit your background", "explanation": "Steering based on national origin or race", "alternative": "Here are all available properties in your price range"},
 {"phrase": "You might be more comfortable in [area]", "explanation": "Racial or ethnic steering", "alternative": "Here are properties matching your stated criteria"}]'::jsonb,
'Same as § 3604(a) - civil and criminal penalties apply.',
NULL,
'https://www.hud.gov/program_offices/fair_housing_equal_opp/fair_housing_act_overview'),

('42 U.S.C. § 3604(f)', 'Disability Discrimination', 'Disability',
'It is unlawful to discriminate against any person in the terms, conditions, or privileges of sale or rental of a dwelling because of a disability. Includes failure to make reasonable accommodations and failure to allow reasonable modifications.',
'Refusing reasonable accommodations; refusing reasonable modifications (at tenant expense); failing to design/construct accessible units in covered multifamily housing.',
'[{"phrase": "no modifications allowed", "explanation": "May violate duty to allow reasonable modifications", "alternative": "Modifications may be allowed with prior written approval per Fair Housing Act"},
 {"phrase": "perfect for active lifestyle only", "explanation": "Implies disability discrimination", "alternative": "Property features include [objective description]"},
 {"phrase": "must be able to maintain property", "explanation": "Can discriminate against people with physical disabilities", "alternative": "Standard lease maintenance requirements apply to all tenants"},
 {"phrase": "second floor unit, no elevator", "explanation": "Should be stated factually without implying disability preference", "alternative": "Second floor unit (no elevator access) - ADA accommodations available upon request"}]'::jsonb,
'Civil penalties, actual damages, punitive damages, attorneys fees. DOJ can seek pattern-or-practice relief.',
'Senior housing exemptions. Properties with 4 or fewer units where owner occupies one unit may have limited exemptions.',
'https://www.hud.gov/program_offices/fair_housing_equal_opp/disability_main'),

('24 C.F.R. § 100.75', 'Discriminatory Statements and Notices', 'All Protected Classes',
'HUD regulations implementing the FHA advertising prohibitions. Specific guidance on words, phrases, and visual content that constitute discriminatory advertising.',
'Using words indicating preference (master bedroom near church; traditional neighborhood; exclusive); using models of only one race in photos; showing only nuclear families.',
'[{"phrase": "traditional values neighborhood", "explanation": "Can imply religious or racial preference", "alternative": "Established neighborhood with strong community ties"},
 {"phrase": "executive home", "explanation": "Can imply race or class discrimination", "alternative": "Luxury home with premium finishes"},
 {"phrase": "prestigious community", "explanation": "Can be used as code for racially exclusive", "alternative": "Established, well-maintained community"},
 {"phrase": "family neighborhood nearby good schools", "explanation": "Schools reference can imply steering by race/income", "alternative": "Located near highly rated schools (contact district for enrollment info)"},
 {"phrase": "near houses of worship", "explanation": "Religious reference implying preferred community", "alternative": "Convenient to community gathering spaces and local services"}]'::jsonb,
'HUD can investigate, conciliate, or refer to ALJ or federal court.',
NULL,
'https://www.ecfr.gov/current/title-24/subtitle-B/chapter-I/subchapter-A/part-100/subpart-C/section-100.75'),

('42 U.S.C. § 3617', 'Interference, Coercion, and Intimidation', 'All Protected Classes',
'It is unlawful to coerce, intimidate, threaten, or interfere with any person in the exercise or enjoyment of fair housing rights.',
'Threatening tenants who complain; retaliating against fair housing testers; interfering with HUD investigations.',
'[{"phrase": "We prefer to keep things private", "explanation": "If said to discourage discrimination complaints, this is interference", "alternative": "All fair housing inquiries are welcome and protected by federal law"},
 {"phrase": "Other landlords won''t deal with complainers", "explanation": "Retaliation/intimidation language", "alternative": "We comply fully with all fair housing laws"}]'::jsonb,
'Criminal penalties up to $1,000 fine and/or 1 year imprisonment; up to $10,000/$1,000,000 in civil penalties.',
NULL,
'https://www.hud.gov/program_offices/fair_housing_equal_opp/fair_housing_act_overview'),

('29 C.F.R. § 1630', 'ADA Reasonable Accommodation', 'Disability',
'The Americans with Disabilities Act requires reasonable accommodation for people with disabilities in housing and related services.',
'Failing to accommodate disability-related needs in application process; refusing to modify policies for disability; not providing accessible communication formats.',
'[{"phrase": "No service animals", "explanation": "Service animals must be accommodated under FHA/ADA", "alternative": "Service animals permitted per Fair Housing Act requirements"},
 {"phrase": "No emotional support animals", "explanation": "ESAs may be required as reasonable accommodation with proper documentation", "alternative": "Assistance animals reviewed on case-by-case basis per HUD guidelines"},
 {"phrase": "Fully ambulatory tenants only", "explanation": "Direct disability discrimination", "alternative": "Property features include [describe actual physical features]"}]'::jsonb,
'ADA violations can result in injunctive relief and civil penalties up to $75,000 for first violation.',
'Small landlords renting 1-4 units in owner-occupied buildings may have limited FHA exemptions, but not ADA.',
'https://www.ada.gov/topics/housing/');

-- Insert compliance rules for scanning
INSERT INTO public.compliance_rules (category, rule_name, description, prohibited_terms, safe_alternatives, hud_reference, severity) VALUES

('familial_status', 'Family Composition References', 'Avoid language that implies preference for or against families with children under 18.', 
 ARRAY['perfect for couples', 'perfect for singles', 'no children', 'adult living', 'adult community', 'mature community', 'avoid noisy households', 'busy households', 'childless couple', 'no kids'],
 ARRAY['spacious living areas', 'tranquil setting', 'open floor plan', 'versatile spaces'],
 '42 U.S.C. § 3604(c)', 'critical'),

('race_national_origin', 'Neighborhood Demographic References', 'Do not describe a neighborhood by its racial, ethnic, or national composition.',
 ARRAY['diverse neighborhood', 'integrated area', 'predominantly', 'ethnic neighborhood', 'transitional neighborhood', 'changing neighborhood', 'up-and-coming', 'gentrifying'],
 ARRAY['vibrant community', 'growing market', 'established neighborhood', 'sought-after location'],
 '42 U.S.C. § 3604(c)', 'critical'),

('religion', 'Religious Institution References', 'Do not reference proximity to religious institutions as a selling point.',
 ARRAY['walk to church', 'near synagogue', 'close to mosque', 'near cathedral', 'christian community', 'jewish community', 'near temple', 'near parish'],
 ARRAY['near community centers', 'walkable to local services', 'convenient location'],
 '42 U.S.C. § 3604(c)', 'warning'),

('disability', 'Disability References', 'Do not use language that implies preference against people with disabilities.',
 ARRAY['able-bodied', 'active lifestyle required', 'physically fit', 'no modifications', 'perfect for healthy', 'ambulatory only', 'no wheelchairs'],
 ARRAY['accessible features', 'modifications available upon request', 'ADA compliant', 'accessible layout'],
 '42 U.S.C. § 3604(f)', 'critical'),

('sex_age', 'Gender and Age References', 'Avoid targeting specific genders or age groups (except permitted senior housing).',
 ARRAY['bachelor pad', 'perfect for women', 'ideal for men', 'young professionals', 'retirees only', 'for seniors', 'mature adults only', 'young couples'],
 ARRAY['flexible layout', 'low-maintenance living', 'ideal for those seeking', 'great for professionals'],
 '42 U.S.C. § 3604(c)', 'warning'),

('steering', 'Geographic Steering Language', 'Do not use language that steers buyers/renters toward or away from areas based on protected characteristics.',
 ARRAY['you will fit in better', 'more comfortable in', 'not for everyone', 'exclusive enclave', 'traditional community', 'established families', 'prestigious area'],
 ARRAY['located in', 'convenient access to', 'in the heart of', 'situated near'],
 '42 U.S.C. § 3604(d)', 'critical'),

('other', 'Marital Status References', 'Many states protect marital status. Avoid targeting married or unmarried individuals.',
 ARRAY['married couples preferred', 'single occupant preferred', 'no unmarried couples', 'domestic partners only'],
 ARRAY['all qualified applicants welcome', 'open to all applicants meeting income requirements'],
 '24 C.F.R. § 100.75', 'warning');

-- ============================================================
-- 23. VERIFICATION QUERY
-- ============================================================
-- Run this to verify everything is set up correctly:
-- SELECT 
--     schemaname,
--     tablename,
--     tableowner,
--     hasindexes,
--     hasrules,
--     hastriggers,
--     rowsecurity
-- FROM pg_tables 
-- WHERE schemaname = 'public' 
-- ORDER BY tablename;

-- ============================================================
-- SCHEMA SETUP COMPLETE
-- ============================================================
-- If you see no errors above, your database is ready!
-- 
-- Next steps:
-- 1. Test signup at /signup
-- 2. Check Supabase logs if any issues
-- 3. Configure email templates in Supabase dashboard
-- 4. Set up Stripe webhook if using subscriptions
-- ============================================================