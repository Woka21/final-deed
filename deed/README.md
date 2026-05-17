# DEED AI — Real Estate Compliance Platform

**AI-powered writing + compliance for real estate agents.** Catch Fair Housing violations before they cost you $26,262.

![DEED AI](https://img.shields.io/badge/platform-next.js-black) ![TypeScript](https://img.shields.io/badge/lang-typescript-3178c6) ![License](https://img.shields.io/badge/license-MIT-green)

## 🎯 Overview

DEED AI is a full-stack SaaS platform that helps real estate agents:

1. **🔍 Scan listings** for Fair Housing Act violations in real-time
2. **✏️ Generate compliant copy** using AI that learns agent's unique voice
3. **📧 Automate follow-ups** with personalized, compliance-vetted email sequences
4. **📚 Reference Fair Housing rules** with complete legal guidance

Built with **Next.js 14**, **Supabase**, **Stripe**, and **Anthropic Claude**.

## ⚡ Features

- **Real-Time Compliance Audit**: AI scans listing text against 42 U.S.C. §§3601-3619 (Fair Housing Act)
- **Risk Scoring**: 0-100 score with violation categories (critical/warning/passed)
- **AI Listing Generation**: Claude generates compelling, compliant property descriptions
- **Voice Training**: Learn agent's writing style for personalized copy
- **Follow-Up Engine**: 6-step email sequences with compliance scoring
- **Subscription Management**: Stripe integration with Pro & Agency tiers
- **Dashboard**: Real-time portfolio health, audit history, analytics
- **Complete Legal Reference**: Fair Housing rules, protected classes, safe language

## 🏗️ Architecture

```
Frontend (React/Next.js)
    ↓
API Routes (Next.js)
    ├→ AI Service (Anthropic Claude)
    ├→ Database (Supabase)
    └→ Payments (Stripe)
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# Clone
cd deed

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your API keys

# Run local dev server
npm run dev
```

Visit **http://localhost:3000**

### Environment Setup

1. **Supabase** (Database)
   - Create project at supabase.com
   - Run `supabase_schema.sql` in SQL Editor
   - Copy URL & anon key to `.env.local`

2. **Stripe** (Payments)
   - Create account at stripe.com
   - Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and price IDs

3. **Anthropic** (AI)
   - Get API key from console.anthropic.com
   - Set `ANTHROPIC_API_KEY` in `.env.local`

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed setup.

## 📁 Project Structure

```
src/
├── app/
│   ├── api/              # Backend: audit, generate, followup, voice, subscription
│   ├── dashboard/        # App pages (all wrapped in AppShell)
│   ├── [other pages]/    # audit, generate, followup, library, voice, settings
│   └── page.tsx          # Landing page
├── components/
│   ├── layout/AppShell   # Main app shell with nav sidebar
│   └── ui/               # Button, Input, Card, Badge, etc
├── lib/
│   ├── supabase.ts       # DB client setup
│   ├── stripe.ts         # Stripe config
│   ├── ai.ts             # AI functions (audit, generate, enhance, followup)
│   └── prompts.ts        # System prompts for Claude
├── data/
│   └── fairHousingRules.ts  # Complete Fair Housing rules reference
└── types/
    └── database.ts       # TypeScript types
```

## 🔌 API Endpoints

All endpoints require authentication (Supabase JWT).

### POST /api/audit
Scan listing for Fair Housing violations.
```json
{
  "listing_text": "Perfect for professional couples...",
  "property_address": "123 Main St, San Francisco"
}
```
**Response**: Risk score, violations, suggested fixes, compliance report

### POST /api/generate
Generate AI-written, compliant listing copy.
```json
{
  "address": "123 Maple Ave",
  "price": "$1,250,000",
  "bedrooms": "3",
  "bathrooms": "2",
  "features": "Hardwood floors, kitchen",
  "usp": "Golden Gate views"
}
```
**Response**: Generated listing text, AI model used

### POST /api/followup
Generate follow-up email.
```json
{
  "action": "generate_email",
  "sequence_id": "uuid",
  "step": 1
}
```
**Response**: Email subject & body with compliance score

### POST /api/voice
Train AI on agent's writing style.
```json
{
  "action": "submit_sample",
  "sample_text": "Welcome to this stunning property..."
}
```
**Response**: Updated voice profile with training percentage

### GET /api/dashboard
Fetch user dashboard data (stats, recent audits, scan limits).

### POST /api/subscription
Manage billing & checkout.
```json
{
  "action": "create_checkout",
  "plan": "pro"
}
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete API reference.

## 🧠 AI Compliance Engine

The core Fair Housing scanning uses Claude with a specialized system prompt that:

1. **Analyzes protected class targeting** (race, religion, familial status, disability, sex, age, national origin)
2. **Detects steering language** (neighborhood demographic implications)
3. **Flags problematic phrases** with specific statute references
4. **Returns actionable fixes** that preserve marketing intent
5. **Assigns risk score** (0-100) based on violation severity

**Example:**
- ❌ Input: "Perfect for professional couples or singles"
- ✅ Output: Risk Score 85 (Critical). Violation: Familial Status targeting. Suggested: "Flexible layout suitable for any lifestyle"

## 📚 Fair Housing Rules Reference

Complete coverage of:

- **Protected Classes**: 42 U.S.C. § 3601-3619
- **Prohibited Acts**: Steering, redlining, false representation, blockbusting
- **Prohibited Language Patterns**: By protected class (race, religion, disability, etc)
- **Allowed Language**: Safe alternatives for every use case
- **HUD Enforcement**: Penalties ($21k-$86k+), statute of limitations, burden of proof
- **State/Local Extensions**: Age, source of income, marital status, sexual orientation

All accessible via `/api/library` or embedded in the Compliance Library page.

## 💳 Subscription Plans

| Feature | Free | Pro | Agency |
|---------|------|-----|--------|
| Monthly Scans | 10 | Unlimited | Unlimited |
| Compliance Audit | ✓ | ✓ | ✓ |
| Voice Training | ✓ | ✓ | ✓ |
| Follow-Up Engine | ✓ | ✓ | ✓ |
| Audit History | 30 days | 1 year | Forever |
| Team Collaboration | — | — | ✓ |
| API Access | — | Read-only | Full CRUD |
| SSO | — | — | ✓ |
| Price | Free | $29/mo | Custom |

## 🔒 Security

- **Authentication**: Supabase Auth (email + Google OAuth)
- **Database**: Row-Level Security (RLS) enforces user isolation
- **Payments**: PCI-compliant via Stripe; no card data stored
- **API**: JWT tokens required; service role only for webhooks
- **Webhooks**: Signed with secret; idempotency keys prevent duplicates

## 📊 Database Schema

### Core Tables
- `profiles`: Users with subscription & settings
- `audits`: Scan history with violations & suggestions
- `listings`: Generated property descriptions
- `voice_profiles`: Learned agent writing styles
- `followup_sequences`: Multi-step email campaigns
- `followup_emails`: Individual email steps
- `invoices`: Billing history
- `stripe_events`: Webhook audit log

All tables use Row-Level Security to prevent unauthorized access.

## 🚀 Deployment

### Vercel (Recommended)
```bash
# 1. Push to GitHub
# 2. Connect repo to Vercel
# 3. Set environment variables in Vercel dashboard
# 4. Auto-deploys on push
```

### Docker / Self-Hosted
```bash
npm run build
npm run start
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full deployment guide.

## 🧪 Testing

### Local Testing
```bash
# Compliance audit
curl -X POST http://localhost:3000/api/audit \
  -H "Content-Type: application/json" \
  -d '{"listing_text":"Perfect for couples","property_address":"123 Main"}'

# Listing generation
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"address":"123 Maple","price":"$1.2M","bedrooms":"3"...}'
```

### Stripe Testing
```bash
# Use test API keys (pk_test_*, sk_test_*)
# Use test card: 4242 4242 4242 4242
# Webhook testing: stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

## 📖 Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — Full setup & production guide
- [supabase_schema.sql](./supabase_schema.sql) — Database DDL
- [Fair Housing Rules](./src/data/fairHousingRules.ts) — Complete legal reference

## 🐛 Troubleshooting

**"Unauthorized" on API calls**
- Ensure you're logged in via Supabase Auth
- Check JWT token is in Authorization header
- Verify RLS policies allow your user

**Stripe webhook not firing**
- Check webhook secret matches .env
- Verify endpoint URL is publicly accessible
- Use `stripe listen` locally for testing

**AI generation slow**
- Check API key is valid and not rate-limited
- Monitor token usage in Anthropic dashboard
- Consider using faster model (haiku vs opus)

See [DEPLOYMENT.md](./DEPLOYMENT.md#troubleshooting) for more.

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repo
2. Create a feature branch
3. Submit a pull request

## 📄 License

MIT — see LICENSE file for details

## 🙋 Support

- **Docs**: https://docs.anthropic.com
- **Supabase**: https://supabase.com/docs
- **Stripe**: https://stripe.com/docs
- **Fair Housing**: https://www.hud.gov/program_offices/fair_housing_equal_opp

---

**Built with ❤️ for real estate compliance.**

Made with Next.js, Supabase, Stripe, and Anthropic Claude.
