# DEED AI — Complete Setup Checklist ✓

## ✅ Pre-Deployment Checklist

### 1. Extract & Install
- [ ] Extract `deed-ai-complete.tar.gz`
- [ ] `cd deed && npm install`
- [ ] Verify no errors: `npm run type-check`

### 2. Create Supabase Project
- [ ] Go to https://app.supabase.com
- [ ] Create new project (select region closest to users)
- [ ] Wait for database to be ready
- [ ] In SQL Editor tab, paste entire `supabase_schema.sql`
- [ ] Run all SQL queries (should show "Success" for each)

### 3. Get Supabase Keys
- [ ] In project settings → API
- [ ] Copy `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Copy `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Copy `service_role secret` → `SUPABASE_SERVICE_ROLE_KEY`

### 4. Create Stripe Account & Keys
- [ ] Go to https://dashboard.stripe.com
- [ ] Get API keys: Restricted API Keys tab (or in test mode)
- [ ] Copy `Publishable key` → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- [ ] Copy `Secret key` → `STRIPE_SECRET_KEY`

### 5. Create Stripe Products & Prices
- [ ] In Stripe dashboard: Products → Create Product
  - [ ] Product name: "DEED Pro"
  - [ ] Price: $29/month (recurring)
  - [ ] Copy price ID → `STRIPE_PRO_PRICE_ID`
- [ ] Create second product: "DEED Agency" (custom pricing)
  - [ ] Copy price ID → `STRIPE_AGENCY_PRICE_ID`

### 6. Set Up Stripe Webhook
- [ ] In Stripe: Developers → Webhooks → Add endpoint
- [ ] For local testing: Install Stripe CLI
  - `brew install stripe/stripe-cli/stripe` (macOS)
  - `stripe login` (authenticate)
  - `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
  - Copy signing secret → `STRIPE_WEBHOOK_SECRET`
- [ ] For production: Set endpoint URL to `https://yourapp.com/api/webhooks/stripe`
  - Listen for events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`

### 7. Get Anthropic API Key
- [ ] Go to https://console.anthropic.com
- [ ] Create API key
- [ ] Copy → `ANTHROPIC_API_KEY`
- [ ] Set `AI_PROVIDER=anthropic`

### 8. Create .env.local
```bash
cp .env.example .env.local
# Edit with all keys from steps 3-7
```

Complete `.env.local` should look like:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
STRIPE_PRO_PRICE_ID=price_xxxxx
STRIPE_AGENCY_PRICE_ID=price_xxxxx

ANTHROPIC_API_KEY=sk-ant-xxxxx
AI_PROVIDER=anthropic

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 9. Test Locally
- [ ] `npm run dev`
- [ ] Open http://localhost:3000
- [ ] Click "Sign Up" and create account
- [ ] Should redirect to `/dashboard` after signup
- [ ] Try generating a listing or running an audit
- [ ] Check browser console for errors
- [ ] Check terminal for API errors

### 10. Deploy to Vercel (Production)
- [ ] Push code to GitHub
- [ ] Go to https://vercel.com/dashboard
- [ ] New Project → Import from Git
- [ ] Select `deed` repo
- [ ] In Environment Variables:
  - [ ] Add all keys from `.env.local`
  - [ ] Set `NEXT_PUBLIC_APP_URL=https://yourapp.vercel.app`
- [ ] Click "Deploy"
- [ ] Wait for build to complete (~2 min)

### 11. Update Stripe Webhook for Production
- [ ] In Stripe Dashboard → Webhooks
- [ ] Update endpoint URL: `https://yourapp.vercel.app/api/webhooks/stripe`
- [ ] Copy new signing secret → update `STRIPE_WEBHOOK_SECRET` in Vercel

### 12. Enable Supabase Email Auth (Optional)
- [ ] In Supabase → Authentication → Providers
- [ ] Email: Enabled by default
- [ ] Google OAuth: 
  - [ ] Go to https://console.cloud.google.com
  - [ ] Create OAuth 2.0 credentials
  - [ ] Add Redirect URI: `https://xxxxx.supabase.co/auth/v1/callback`
  - [ ] Copy Client ID & Secret → Supabase Auth → Google → Credentials

### 13. Test Payment Flow
- [ ] In app: Go to Subscription page
- [ ] Click "Upgrade to Pro"
- [ ] Use Stripe test card: `4242 4242 4242 4242`
- [ ] Expiry: any future date, CVC: any 3 digits
- [ ] Should see "Success" and subscription updated
- [ ] In Stripe Dashboard → Customers, you should see your test charge

### 14. Monitor & Maintain
- [ ] Set up Vercel Analytics (optional but recommended)
- [ ] Monitor Supabase database usage
- [ ] Check Stripe webhook delivery status monthly
- [ ] Review Anthropic token usage & cost
- [ ] Keep dependencies updated: `npm update`

---

## 🚀 Quick Commands Reference

```bash
# Local development
npm run dev                 # Start on http://localhost:3000

# Build & test
npm run build              # Compile for production
npm run type-check         # Check TypeScript errors
npm run lint               # Run linter

# Database (requires Supabase CLI)
npm run db:setup           # Push local schema to Supabase
npm run db:pull            # Pull remote schema to local

# Testing
curl -X POST http://localhost:3000/api/audit \
  -H "Content-Type: application/json" \
  -d '{"listing_text":"test","property_address":"123 Main"}'

# Stripe testing
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Deploy to production
git push origin main       # Automatically triggers Vercel deploy
```

---

## 📊 What's Included in This Project

### Frontend (All Pages)
- ✅ Landing page with features, pricing, CTA
- ✅ Login/Signup with email & Google OAuth
- ✅ Dashboard with portfolio stats & audit history
- ✅ Audit History with filtering & search
- ✅ Listing Generator with live preview
- ✅ Follow-Up Engine with 6-step sequences
- ✅ Compliance Library (full Fair Housing reference)
- ✅ Voice Training page with file upload & progress
- ✅ Subscription page with plan comparison
- ✅ Settings with profile, notifications, integrations, security

### Backend (All APIs)
- ✅ `/api/audit` — Compliance scan with AI
- ✅ `/api/generate` — AI-written listing generation
- ✅ `/api/followup` — Email generation for sequences
- ✅ `/api/voice` — Voice profile training
- ✅ `/api/dashboard` — User stats & analytics
- ✅ `/api/profile` — User management
- ✅ `/api/subscription` — Billing & checkout
- ✅ `/api/library` — Fair Housing rules reference
- ✅ `/api/webhooks/stripe` — Payment webhook processor

### Database
- ✅ Complete schema with 10+ tables
- ✅ Row-Level Security (RLS) on all tables
- ✅ User isolation enforced at DB level
- ✅ Automatic triggers for timestamps
- ✅ Monthly scan limit reset function
- ✅ Dashboard stats aggregation function

### AI Integration
- ✅ Anthropic Claude compliance engine
- ✅ Fair Housing system prompt (500+ rules)
- ✅ Listing generation prompt
- ✅ Follow-up email prompt
- ✅ Voice profile analysis prompt
- ✅ OpenAI fallback support

### Compliance Reference
- ✅ 42 U.S.C. §§3601-3619 (Fair Housing Act)
- ✅ 24 CFR Part 100 (HUD Regulations)
- ✅ 7 protected classes (federal)
- ✅ 50+ prohibited language patterns
- ✅ HUD enforcement & penalties
- ✅ State/local extensions (age, source of income, etc)

---

## 🔒 Security Checklist

- [ ] `.env.local` is in `.gitignore` (never commit secrets)
- [ ] All API keys are environment variables
- [ ] Supabase RLS policies enforce user isolation
- [ ] JWT tokens required on all protected endpoints
- [ ] Stripe webhook signature verified
- [ ] CORS configured (Vercel default is secure)
- [ ] HTTPS enforced in production
- [ ] Rate limiting on auth endpoints (Supabase default)

---

## 📞 Support & Resources

### Documentation
- DEPLOYMENT.md — Full setup & production guide
- README.md — Project overview & feature guide
- supabase_schema.sql — Database structure

### External Links
- **Anthropic**: https://console.anthropic.com
- **Supabase**: https://app.supabase.com
- **Stripe**: https://dashboard.stripe.com
- **Vercel**: https://vercel.com/dashboard
- **Fair Housing Act**: https://www.hud.gov/program_offices/fair_housing_equal_opp

### Troubleshooting
1. Check `.env.local` has all required keys
2. Verify Supabase database is not paused (free tier)
3. Test API endpoints with curl or Postman
4. Check browser console & server logs for errors
5. Use Stripe Dashboard to debug webhook failures

---

## 🎯 Next Steps

1. ✅ Complete this checklist
2. ✅ Test all features locally
3. ✅ Deploy to Vercel
4. ✅ Test payment flow with Stripe test cards
5. ✅ Monitor logs & analytics
6. ✅ Iterate on AI prompts if needed
7. ✅ Consider adding custom branding

---

**Version**: 1.0.0  
**Status**: Production-Ready  
**Last Updated**: May 14, 2024
