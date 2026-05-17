export type PlanTier = 'free' | 'pro' | 'agency'
export type AuditStatus = 'pending' | 'passed' | 'warning' | 'critical'
export type ViolationCategory = 'familial_status' | 'race_national_origin' | 'religion' | 'disability' | 'sex_age' | 'steering' | 'other'
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete'

export interface Profile {
  id: string
  full_name: string | null
  title: string | null
  brokerage: string | null
  phone: string | null
  avatar_url: string | null
  plan: PlanTier
  scans_used: number
  scans_limit: number
  scans_reset_at: string
  onboarded: boolean
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  user_id: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  stripe_price_id: string | null
  plan: PlanTier
  status: SubscriptionStatus
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  canceled_at: string | null
  trial_end: string | null
  created_at: string
  updated_at: string
}

export interface Invoice {
  id: string
  user_id: string
  subscription_id: string | null
  stripe_invoice_id: string | null
  amount_paid: number
  currency: string
  status: string
  invoice_pdf_url: string | null
  hosted_invoice_url: string | null
  period_start: string | null
  period_end: string | null
  created_at: string
}

export interface VoiceProfile {
  id: string
  user_id: string
  name: string
  description: string | null
  training_status: string
  training_pct: number
  sample_texts: string[] | null
  style_keywords: string[] | null
  tone_descriptors: string[] | null
  persona_name: string | null
  jargon_disabled: string[] | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Listing {
  id: string
  user_id: string
  address: string
  price: string | null
  sqft: string | null
  bedrooms: string | null
  bathrooms: string | null
  key_features: string | null
  usp: string | null
  generated_copy: string | null
  enhanced_copy: string | null
  voice_id: string | null
  is_finalized: boolean
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface Audit {
  id: string
  user_id: string
  listing_id: string | null
  address: string
  original_text: string
  suggested_text: string | null
  status: AuditStatus
  risk_score: number | null
  compliance_score: number | null
  processing_ms: number | null
  dismissed: boolean
  fixes_applied: boolean
  created_at: string
  updated_at: string
  violations?: Violation[]
}

export interface Violation {
  id: string
  audit_id: string
  user_id: string
  category: ViolationCategory
  severity: 'warning' | 'critical'
  flagged_phrase: string
  explanation: string
  suggested_fix: string | null
  hud_reference: string | null
  dismissed: boolean
  fix_applied: boolean
  created_at: string
}

export interface FollowupSequence {
  id: string
  user_id: string
  lead_name: string
  lead_email: string | null
  lead_type: string | null
  lead_stage: string | null
  primary_goal: string | null
  total_steps: number
  current_step: number
  is_active: boolean
  voice_id: string | null
  created_at: string
  updated_at: string
}

export interface FollowupEmail {
  id: string
  sequence_id: string
  user_id: string
  step_number: number
  subject: string | null
  body: string | null
  compliance_score: number | null
  status: 'draft' | 'sent' | 'opened' | 'replied'
  sent_at: string | null
  opened_at: string | null
  replied_at: string | null
  created_at: string
  updated_at: string
}

export interface FairHousingRule {
  id: string
  section: string
  title: string
  protected_class: string
  description: string
  prohibited_acts: string
  examples: Array<{ phrase: string; explanation: string; alternative: string }> | null
  penalties: string | null
  exceptions: string | null
  source_url: string | null
  effective_date: string | null
}

export interface ComplianceRule {
  id: string
  category: ViolationCategory
  rule_name: string
  description: string
  prohibited_terms: string[]
  safe_alternatives: string[]
  hud_reference: string | null
  severity: string
  is_system: boolean
}

// Supabase Database type
export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
      subscriptions: { Row: Subscription; Insert: Partial<Subscription>; Update: Partial<Subscription> }
      invoices: { Row: Invoice; Insert: Partial<Invoice>; Update: Partial<Invoice> }
      voice_profiles: { Row: VoiceProfile; Insert: Partial<VoiceProfile>; Update: Partial<VoiceProfile> }
      listings: { Row: Listing; Insert: Partial<Listing>; Update: Partial<Listing> }
      audits: { Row: Audit; Insert: Partial<Audit>; Update: Partial<Audit> }
      violations: { Row: Violation; Insert: Partial<Violation>; Update: Partial<Violation> }
      followup_sequences: { Row: FollowupSequence; Insert: Partial<FollowupSequence>; Update: Partial<FollowupSequence> }
      followup_emails: { Row: FollowupEmail; Insert: Partial<FollowupEmail>; Update: Partial<FollowupEmail> }
      fair_housing_rules: { Row: FairHousingRule; Insert: Partial<FairHousingRule>; Update: Partial<FairHousingRule> }
      compliance_rules: { Row: ComplianceRule; Insert: Partial<ComplianceRule>; Update: Partial<ComplianceRule> }
    }
  }
}
