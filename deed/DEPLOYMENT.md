# DEED AI - Full Setup & Deployment Guide

## 📋 What's Included

A complete, production-ready Next.js + Supabase + Stripe full-stack application for real estate compliance AI.

- **Frontend**: Modern React/Next.js 14 UI (identical to mockups)
- **Backend**: Next.js API routes with AI integration
- **Database**: Supabase with complete schema + RLS policies
- **Payments**: Stripe integration with webhooks
- **AI**: Anthropic Claude API (with OpenAI fallback)
- **Fair Housing**: Complete compliance rules reference + AI-powered scanning

---

## 🚀 Quick Start (5 minutes)

### 1. Prerequisites
```bash
node --version  # v18+
npm --version   # v9+
```

### 2. Clone & Install
```bash
cd /home/claude/deed
npm install
```

### 3. Configure Environment
```bash
cp .env.example .env.local
# Edit .env.local with your API keys (see below)
```

### 4. Supabase Setup
```bash
# 1. Go to https://app.supabase.com
# 2. Create new project
# 3. In SQL Editor, run supabase_schema.sql (from root)
# 4. Copy URL & keys to .env.local
```

### 5. Stripe Setup
```bash
# 1. Go to https://dashboard.stripe.com
# 2. Create test/live keys
# 3. Create products: Pro Plan ($29/mo) & Agency Plan (custom)
# 4. Copy price IDs to .env.local
# 5. Set webhook endpoint to: https://yourapp.com/api/webhooks/stripe
```

### 6. AI Setup
```bash
# OPTION A: Anthropic (recommended)
# Go to https://console.anthropic.com → API Keys
# Copy key to ANTHROPIC_API_KEY in .env.local
# Set AI_PROVIDER=anthropic

# OPTION B: OpenAI (fallback)
# Go to https://platform.openai.com/api-keys
# Copy key to OPENAI_API_KEY in .env.local
# Set AI_PROVIDER=openai
```

### 7. Run Local Dev
```bash
npm run dev
# Visit http://localhost:3000
```

---

## 🔑 Environment Variables (.env.local)

```env
# SUPABASE
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...

# STRIPE
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_AGENCY_PRICE_ID=price_...

# AI
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-... (optional)
AI_PROVIDER=anthropic

# APP
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 📦 Project Structure

```
deed/
├── src/
│   ├── app/
│   │   ├── api/                 # API routes (all backend logic)
│   │   │   ├── audit/           # Compliance audit endpoint
│   │   │   ├── generate/        # Listing generation
│   │   │   ├── followup/        # Follow-up email generation
│   │   │   ├── voice/           # Voice profile training
│   │   │   ├── subscription/    # Billing management
│   │   │   ├── dashboard/       # User dashboard data
│   │   │   ├── profile/         # User profile management
│   │   │   ├── library/         # Fair housing rules reference
│   │   │   └── webhooks/stripe/ # Stripe webhook handler
│   │   ├── dashboard/           # App pages (all client components)
│   │   ├── audit/
│   │   ├── generate/
│   │   ├── followup/
│   │   ├── library/
│   │   ├── voice/
│   │   ├── subscription/
│   │   ├── settings/
│   │   ├── login/
│   │   ├── signup/
│   │   ├── page.tsx             # Landing page
│   │   ├── layout.tsx           # Root layout
│   │   └── globals.css          # Global styles
│   ├── components/
│   │   ├── layout/AppShell.tsx  # Main app shell with sidebar
│   │   └── ui/index.tsx         # Shared UI components (Btn, Input, Card, etc)
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client setup
│   │   ├── stripe.ts            # Stripe client & plan config
│   │   ├── ai.ts                # AI service (runAudit, generateListing, etc)
│   │   └── prompts.ts           # System prompts for AI
│   ├── data/
│   │   └── fairHousingRules.ts  # Complete Fair Housing Act rules & reference
│   └── types/
│       └── database.ts          # TypeScript database types
├── supabase_schema.sql          # Database schema (run in Supabase)
├── .env.example                 # Environment template
├── package.json
└── README.md
```

---

## 🎯 Core Features & API Endpoints

### Compliance Audit
**POST /api/audit**
```json
{
  "listing_text": "Gorgeous mid-century home...",
  "property_address": "123 Maple Ave, SF"
}
```
Returns risk score, violations, suggested text, compliance report.

### Listing Generation
**POST /api/generate**
```json
{
  "address": "123 Maple Ave",
  "price": "$1,250,000",
  "bedrooms": "3",
  "bathrooms": "2",
  "features": "Gourmet kitchen, hardwood floors",
  "usp": "Golden Gate views"
}
```
Generates Fair Housing-compliant listing copy using AI.

### Follow-Up Emails
**POST /api/followup**
```json
{
  "action": "generate_email",
  "sequence_id": "uuid",
  "step": 2
}
```
Generates natural, AI-written follow-up emails with compliance scoring.

### Voice Profile Training
**POST /api/voice**
```json
{
  "action": "submit_sample",
  "sample_text": "Welcome to this luxury property..."
}
```
Learns agent's writing style for personalized listing generation.

### Dashboard Stats
**GET /api/dashboard**
Returns portfolio health, audit stats, recent audits, scan limits.

### Subscription Management
**POST /api/subscription**
```json
{
  "action": "create_checkout",
  "plan": "pro"
}
```
Creates Stripe checkout sessions for Pro/Agency plans.

---

## 🔐 Database Schema Highlights

### Core Tables
- **profiles**: User accounts with subscription & compliance settings
- **audits**: Compliance scan history with violations & suggestions
- **listings**: Generated property descriptions
- **voice_profiles**: AI-learned agent writing styles
- **followup_sequences**: Multi-step email sequences with leads
- **followup_emails**: Individual email steps with tracking
- **invoices**: Billing history
- **stripe_events**: Webhook event log for audit trail

### Row-Level Security (RLS)
All tables have RLS enabled. Users can only access their own data. Service role bypasses RLS for webhooks/admin.

### Key Functions
- `increment_scan_count()`: Manages monthly scan limits
- `reset_scan_count()`: Automatic monthly reset
- `get_dashboard_stats()`: Aggregates audit statistics
- `update_updated_at()`: Auto-timestamp trigger

---

## 🛠️ Deployment (Production)

### 1. Build
```bash
npm run build
# Check for TypeScript errors
```

### 2. Deploy to Vercel (recommended)
```bash
# Connect repo to Vercel
# Set environment variables in Vercel dashboard
# Each push to main auto-deploys
```

### 3. Configure Stripe Webhook
- Vercel will give you a production URL
- Go to Stripe Dashboard → Webhooks
- Add endpoint: `https://yourapp.vercel.app/api/webhooks/stripe`
- Listen for: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`

### 4. Update NEXT_PUBLIC_APP_URL
```env
NEXT_PUBLIC_APP_URL=https://yourapp.vercel.app
```

---

## 🤖 AI Integration Details

### Anthropic Claude
- **Model**: claude-sonnet-4-20250514 (fast, capable)
- **Fallback**: claude-opus-4-6 (more powerful, slower, pricier)
- **Use Cases**: Compliance audit, listing generation, follow-up writing

### OpenAI GPT-4
- **Model**: gpt-4o (if AI_PROVIDER=openai)
- **Fallback**: gpt-4o-mini
- **Cost**: Similar to Claude but different pricing model

### Compliance Engine
The AI compliance audit uses a specialized system prompt that:
1. Analyzes Fair Housing Act (42 U.S.C. §§3601-3619) violations
2. Detects protected class targeting (race, religion, familial status, disability, etc)
3. Flags steering language and demographic implications
4. Returns risk score (0-100) and specific fixes
5. Tracks which statute is violated

### Fine-Tuning for Agents
Voice profiles learn agent writing style from 3-5 sample listings, then:
- Extract tone descriptors (warm, professional, etc)
- Identify vocabulary preferences
- Build compliance boundaries
- Generate new listings matching learned voice

---

## 📊 Fair Housing Reference (Complete)

The app includes a comprehensive Fair Housing Act compliance library covering:

### Protected Classes
- Race, Color, National Origin, Religion
- Sex/Gender (including LGBTQ+ per HUD guidance)
- Disability / Handicap
- Familial Status (families w/children under 18)
- Age (varies by state)
- Source of Income (many states/cities)

### Prohibited Language Patterns
- Familial Status: "no children", "adults only", "perfect for couples"
- Race/National Origin: "changing neighborhood", "up-and-coming", "diverse"
- Religion: "walk to church", "christian community"
- Disability: "able-bodied", "perfect for healthy"
- Sex/Gender: "perfect for bachelor", "man cave"
- Age: "young professionals", "retirees paradise"

### HUD Enforcement
- Penalties: $21,663 - $86,630 civil + unlimited punitive damages
- Statute of limitations: 2 years for private lawsuits, 1 year for HUD complaints
- Evidence: Both disparate treatment (intent) and disparate impact (effect) count

### Safe Alternatives
The system always provides compliant rewrites:
- ❌ "Perfect for couples" → ✅ "Spacious living areas"
- ❌ "Up-and-coming neighborhood" → ✅ "Growing market"
- ❌ "Walk to church" → ✅ "Near community centers"

---

## 🧪 Testing Locally

### Test Compliance Audit
```bash
curl -X POST http://localhost:3000/api/audit \
  -H "Content-Type: application/json" \
  -d '{"listing_text":"Perfect for professional couples or singles","property_address":"123 Main St"}'
```

### Test Listing Generation
```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"address":"123 Maple","price":"$1.2M","bedrooms":"3","bathrooms":"2","features":"Kitchen","usp":"Views"}'
```

### Test Voice Profile
```bash
curl -X POST http://localhost:3000/api/voice \
  -H "Content-Type: application/json" \
  -d '{"action":"submit_sample","sample_text":"Welcome to this stunning property..."}'
```

---

## 🐛 Troubleshooting

### "Unauthorized" on API calls
- Check you're logged in: `supabase.auth.getSession()`
- Verify JWT token is being sent in Authorization header
- Check Supabase RLS policies allow your user

### Stripe webhook not processing
- Verify webhook secret in .env matches Stripe dashboard
- Check webhook endpoint URL is publicly accessible
- Look at Stripe webhook logs for failures
- Ensure headers match (use Stripe CLI locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`)

### AI generation slow/timeout
- Check API key is valid and not rate-limited
- Monitor token usage in API dashboard
- Consider using faster model (haiku vs opus)
- Increase timeout if needed

### Supabase connection refused
- Verify SUPABASE_URL is correct (no trailing slash)
- Check anon key has correct permissions
- Ensure database isn't paused (free tier pauses after 1 week inactivity)

---

## 📈 Scaling Considerations

1. **Database**: Supabase handles up to millions of rows. Archive old audits to cold storage.
2. **API Rate Limits**: Anthropic has rate limits. Implement request queuing for bulk operations.
3. **File Storage**: Use Supabase Storage buckets for PDFs and training files.
4. **Caching**: Add Redis for frequently-accessed compliance rules.
5. **CDN**: Vercel auto-caches static assets globally.

---

## 💡 Pro Tips

1. **Batch Audits**: Queue multiple audits to save on API costs
2. **Cache Rules**: Fair Housing rules change rarely; cache them client-side
3. **Webhook Retry**: Stripe retries webhooks automatically; log all events for idempotency
4. **User Onboarding**: Require voice profile sample before first listing generation
5. **Monitor Compliance**: Track false positives and refine prompt over time

---

## 📞 Support

- **Docs**: https://docs.claude.com
- **Supabase**: https://supabase.com/docs
- **Stripe**: https://stripe.com/docs
- **Fair Housing**: https://www.hud.gov/program_offices/fair_housing_equal_opp

---

**Version**: 1.0.0  
**Last Updated**: May 2024  
**License**: MIT
