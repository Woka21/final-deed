import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

const MODEL = 'claude-sonnet-4-20250514'

// ── FAIR HOUSING RULEBOOK (embedded for fast lookup) ────────────────────────
const FAIR_HOUSING_SYSTEM_PROMPT = `You are DEED AI's compliance engine — a specialized Fair Housing Act compliance expert with deep knowledge of:

1. THE FAIR HOUSING ACT (42 U.S.C. §§ 3601-3619)
   - Seven protected classes: Race, Color, National Origin, Religion, Sex, Familial Status, Disability
   - § 3604(a): Refusal to sell/rent
   - § 3604(b): Different terms & conditions
   - § 3604(c): Discriminatory notices/statements/advertisements
   - § 3604(d): Misrepresentation of availability
   - § 3604(f): Disability discrimination and reasonable accommodation
   - § 3617: Interference, coercion, intimidation

2. HUD REGULATIONS (24 C.F.R. Part 100)
   - § 100.75: Discriminatory notices, statements, and advertisements
   - § 100.80: Restrictive covenants
   - § 100.85: Blockbusting
   - § 100.90: Steering

3. STATE EXTENSIONS (additional protected classes in many states)
   - Marital status, sexual orientation, gender identity, source of income, military status, citizenship

4. KEY PROHIBITED LANGUAGE PATTERNS:
   FAMILIAL STATUS: "perfect for couples/singles", "no children", "adult community", "quiet household", "avoid noisy families", "childless preferred"
   RACE/NATIONAL ORIGIN: "changing neighborhood", "transitional area", "up-and-coming", "integrated", "predominantly [group]", "ethnic neighborhood", "gentrifying"
   RELIGION: "walk to church/synagogue/mosque", "[Religion] community", "near parish/temple/cathedral"
   DISABILITY: "able-bodied", "physically fit required", "ambulatory only", "no modifications", "active lifestyle only"
   SEX/AGE: "bachelor pad", "perfect for women/men", "young professionals", "retirees only", "mature adults"
   STEERING: "you'll fit in", "more comfortable in", "not for everyone", "exclusive community", "traditional values"

5. SAFE LANGUAGE PRINCIPLES:
   - Describe PROPERTY FEATURES, not WHO should live there
   - Use objective, factual descriptions
   - Avoid demographic references about neighborhoods
   - Never target advertising at specific protected classes
   - Use "near amenities" not "near [specific religious institution]"

Always cite specific statutory references (e.g., "42 U.S.C. § 3604(c)") in your analysis.
Risk levels: LOW (informational), MEDIUM (potential violation), HIGH (likely violation), CRITICAL (clear violation).`

// ── COMPLIANCE AUDIT ────────────────────────────────────────────────────────
export async function auditListingText(text: string, address?: string) {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2000,
    system: FAIR_HOUSING_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Analyze this real estate listing for Fair Housing Act violations. Return ONLY valid JSON.

LISTING${address ? ` (${address})` : ''}:
"${text}"

Return this exact JSON structure:
{
  "overall_status": "passed|warning|critical",
  "compliance_score": 0-100,
  "risk_score": 0-100,
  "summary": "one sentence summary",
  "violations": [
    {
      "category": "familial_status|race_national_origin|religion|disability|sex_age|steering|other",
      "severity": "warning|critical",
      "flagged_phrase": "exact phrase from listing",
      "explanation": "why this violates fair housing law",
      "hud_reference": "specific statute citation",
      "suggested_fix": "compliant alternative phrasing"
    }
  ],
  "suggested_full_text": "complete rewritten listing with all violations corrected",
  "safe_to_publish": true|false
}`
    }],
  })

  const content = response.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type')
  
  try {
    return JSON.parse(content.text)
  } catch {
    // Extract JSON if wrapped in markdown
    const match = content.text.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Failed to parse audit response')
  }
}

// ── LISTING GENERATOR ───────────────────────────────────────────────────────
export async function generateListingCopy({
  address, price, sqft, bedrooms, bathrooms, keyFeatures, usp, voiceProfile
}: {
  address: string
  price?: string
  sqft?: string
  bedrooms?: string
  bathrooms?: string
  keyFeatures?: string
  usp?: string
  voiceProfile?: {
    persona_name?: string
    tone_descriptors?: string[]
    style_keywords?: string[]
    jargon_disabled?: string[]
    sample_texts?: string[]
  }
}) {
  const voiceInstructions = voiceProfile ? `
VOICE PROFILE:
- Persona: ${voiceProfile.persona_name || 'Professional Real Estate Agent'}
- Tone: ${voiceProfile.tone_descriptors?.join(', ') || 'Professional, warm, aspirational'}
- Style: ${voiceProfile.style_keywords?.join(', ') || 'Narrative-first, storytelling'}
- Avoid jargon: ${voiceProfile.jargon_disabled?.join(', ') || 'None specified'}
${voiceProfile.sample_texts?.length ? `- Writing style examples:\n${voiceProfile.sample_texts.slice(0,2).join('\n---\n')}` : ''}` : ''

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1500,
    system: `${FAIR_HOUSING_SYSTEM_PROMPT}

You are also a world-class real estate copywriter. Your listings:
- Tell a story, not just list specs
- Create emotional connection with the property
- Are 100% Fair Housing compliant — NO violations ever
- Sound human and authentic, not robotic
- Focus on property FEATURES, never implied ideal resident demographics`,
    messages: [{
      role: 'user',
      content: `Write a compelling, Fair Housing compliant real estate listing description.

PROPERTY DETAILS:
- Address: ${address}
- Price: ${price || 'Not specified'}
- Size: ${sqft || 'Not specified'} sq ft
- Bedrooms: ${bedrooms || 'Not specified'}
- Bathrooms: ${bathrooms || 'Not specified'}
- Key Features: ${keyFeatures || 'Not specified'}
- Unique Selling Point: ${usp || 'Not specified'}

${voiceInstructions}

Write 3 paragraphs:
1. Opening hook — create emotional resonance with the property
2. Feature highlights — weave features into a narrative, not a list
3. Closing vision — aspirational close that invites action

Include one branded pull quote in italics.
CRITICAL: Do NOT use any language that targets or excludes any protected class. Describe the property, not who should live there.`
    }],
  })

  return response.content[0].type === 'text' ? response.content[0].text : ''
}

// ── PROSE ENHANCEMENT ────────────────────────────────────────────────────────
export async function enhanceListingCopy(originalCopy: string, voiceProfile?: any) {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1500,
    system: `${FAIR_HOUSING_SYSTEM_PROMPT}

You are a literary editor specializing in luxury real estate copy. Elevate prose to be more:
- Evocative and sensory
- Rhythmically sophisticated
- Free of clichés and over-used real estate phrases
- Authentic and distinctive
- 100% Fair Housing compliant`,
    messages: [{
      role: 'user',
      content: `Enhance this listing copy. Maintain the core information but elevate the prose quality. Keep Fair Housing compliance absolute.

ORIGINAL:
"${originalCopy}"

Return ONLY the enhanced copy, no explanations.`
    }],
  })

  return response.content[0].type === 'text' ? response.content[0].text : originalCopy
}

// ── FOLLOW-UP EMAIL GENERATOR ────────────────────────────────────────────────
export async function generateFollowUpEmail({
  stepNumber, totalSteps, leadName, leadType, leadStage, primaryGoal, voiceProfile, previousContext
}: {
  stepNumber: number
  totalSteps: number
  leadName: string
  leadType: string
  leadStage: string
  primaryGoal: string
  voiceProfile?: any
  previousContext?: string
}) {
  const stepTypes: Record<number, string> = {
    1: 'Initial Outreach — introduce yourself and establish credibility',
    2: 'Value Proposition — demonstrate specific value DEED provides for their situation',
    3: 'Case Study — share a concrete success story relevant to their profile',
    4: 'Objection Handling — proactively address common skepticism about AI compliance tools',
    5: 'Demo Offer — invite them to see DEED in action with their own listings',
    6: 'Final Touch — graceful last contact that leaves the door open',
  }

  const agentVoice = voiceProfile ? 
    `Voice persona: ${voiceProfile.persona_name || '"The Digital Auditor"'} — ${voiceProfile.tone_descriptors?.join(', ') || 'Professional, institutional, rigorous'}` :
    'Voice: Professional, institutional, no tech-bro jargon, rigorous and trustworthy'

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 800,
    system: `You write highly personalized, non-template B2B outreach emails for DEED AI — a Fair Housing compliance platform for real estate professionals. 

Rules:
- Sound genuinely human, NOT like an AI or sales template
- Reference specific details about the lead's situation
- Never use filler phrases like "I hope this email finds you well"
- One clear, low-pressure CTA per email
- 150-250 words max
- ${agentVoice}`,
    messages: [{
      role: 'user',
      content: `Write email step ${stepNumber} of ${totalSteps} for this lead.

LEAD PROFILE:
- Name: ${leadName}
- Type: ${leadType}
- Stage: ${leadStage}
- Primary Goal: ${primaryGoal}

THIS EMAIL'S PURPOSE: ${stepTypes[stepNumber] || 'Follow-up'}

${previousContext ? `CONTEXT FROM PREVIOUS CONTACT:\n${previousContext}` : ''}

Return JSON:
{
  "subject": "email subject line",
  "body": "full email body with proper paragraph breaks (use \\n\\n between paragraphs)",
  "compliance_score": 95-100
}`
    }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  try {
    const match = text.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('No JSON found')
  } catch {
    return {
      subject: `Checking in — DEED compliance for ${leadName}`,
      body: text,
      compliance_score: 98,
    }
  }
}

// ── VOICE PROFILE ANALYSIS ───────────────────────────────────────────────────
export async function analyzeVoiceProfile(sampleTexts: string[]) {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1000,
    system: 'You analyze writing style to extract a reusable voice profile for AI content generation.',
    messages: [{
      role: 'user',
      content: `Analyze these real estate listing samples and extract a voice profile. Return JSON only.

SAMPLES:
${sampleTexts.map((t, i) => `[${i+1}] ${t}`).join('\n\n---\n\n')}

Return:
{
  "persona_name": "2-4 word name for this writing voice (e.g. 'The Luxury Narrator')",
  "tone_descriptors": ["3-5 single words describing tone"],
  "style_keywords": ["5-8 keywords describing writing style"],
  "sentence_length": "short|medium|long|varied",
  "vocabulary_level": "accessible|professional|elevated|luxury",
  "story_focus": "property features|lifestyle vision|investment value|community",
  "jargon_disabled": ["clichés or overused phrases this writer avoids"],
  "signature_patterns": ["2-3 distinctive patterns in their writing"],
  "training_complete": true
}`
    }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  const match = text.match(/\{[\s\S]*\}/)
  if (match) {
    try { return JSON.parse(match[0]) } catch {}
  }
  return null
}

// ── COMPLIANCE LIBRARY QUERY ─────────────────────────────────────────────────
export async function queryComplianceLibrary(question: string) {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1000,
    system: FAIR_HOUSING_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Answer this fair housing compliance question with specific legal citations:

"${question}"

Provide:
1. Direct answer
2. Relevant statute(s)
3. Practical example
4. Safe alternative approach

Be precise and cite specific law sections.`
    }],
  })

  return response.content[0].type === 'text' ? response.content[0].text : ''
}
