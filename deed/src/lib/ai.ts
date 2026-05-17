import Anthropic from '@anthropic-ai/sdk'
import { FAIR_HOUSING_SYSTEM_PROMPT, LISTING_SYSTEM_PROMPT, FOLLOWUP_SYSTEM_PROMPT } from './prompts'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
const MODEL = 'claude-sonnet-4-20250514'

async function callAI(system: string, user: string, maxTokens = 1800): Promise<{text: string, model: string, ms: number}> {
  const t0 = Date.now()
  const provider = process.env.AI_PROVIDER || 'anthropic'

  if (provider === 'openai') {
    const { OpenAI } = await import('openai')
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })
    const res = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      max_tokens: maxTokens,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
    })
    return { text: res.choices[0].message.content || '', model: res.model, ms: Date.now() - t0 }
  }

  const res = await anthropic.messages.create({
    model: MODEL, max_tokens: maxTokens,
    system, messages: [{ role: 'user', content: user }]
  })
  return { text: (res.content[0] as any).text, model: res.model, ms: Date.now() - t0 }
}

// ── Compliance Audit ──────────────────────────────────────────
export async function runAudit(text: string, address: string) {
  const { text: raw, model, ms } = await callAI(
    FAIR_HOUSING_SYSTEM_PROMPT,
    `Property: ${address}\n\nListing text:\n${text}`,
    2000
  )
  let result: any
  try { result = JSON.parse(raw.replace(/```json|```/g, '').trim()) }
  catch { result = { status:'warning', risk_score:50, violations:[], suggested_text:text, explanation:'Parse error – manual review recommended.' } }
  return { ...result, ai_model_used: model, scan_duration_ms: ms }
}

// ── Listing Generation ────────────────────────────────────────
export async function generateListing(data: {
  address:string, price:string, sqft:string,
  bedrooms:string, bathrooms:string, features:string, usp:string, voiceProfile?:any
}) {
  const { text, model } = await callAI(
    LISTING_SYSTEM_PROMPT(data.voiceProfile),
    `Address: ${data.address}\nPrice: ${data.price}\nSize: ${data.sqft} sqft | ${data.bedrooms} bed | ${data.bathrooms} bath\nKey Features: ${data.features}\nUSP: ${data.usp}`,
    900
  )
  return { listing_text: text, ai_model_used: model }
}

// ── Prose Enhancement ─────────────────────────────────────────
export async function enhanceProse(text: string) {
  const { text: enhanced } = await callAI(
    `You are a luxury real estate copywriter. Enhance the prose to be more sophisticated and evocative while maintaining 100% Fair Housing compliance. Return ONLY the enhanced listing text, no commentary.`,
    text, 900
  )
  return { enhanced_text: enhanced }
}

// ── Follow-Up Email ───────────────────────────────────────────
export async function generateFollowUp(lead: any, step: number, voiceProfile?: any) {
  const stepGoals = [
    'Brief intro – ask about their compliance workflow pain point',
    'Value proposition – specific benefit for their portfolio and goals',
    'Social proof – real case study from a similar brokerage',
    'Objection handling – address the most common concern for their stage',
    'Demo offer – propose a 15-min screen-share on their actual listings',
    'Final graceful last touch – keep the door open, no pressure',
  ]
  const { text, model } = await callAI(
    FOLLOWUP_SYSTEM_PROMPT(voiceProfile),
    `Lead: ${lead.lead_name} (${lead.lead_type}, ${lead.lead_stage})\nGoal: ${lead.primary_goal}\nStep ${step} of 6: ${stepGoals[step-1]}`,
    500
  )
  const lines = text.split('\n')
  const subLine = lines.find((l: string) => l.toLowerCase().startsWith('subject:'))
  const subject = subLine ? subLine.replace(/^subject:\s*/i,'').trim() : `Following up — Deed compliance`
  const body = lines.filter((l: string) => !l.toLowerCase().startsWith('subject:')).join('\n').trim()
  return { subject, body, ai_model_used: model }
}

// ── Voice Analysis ────────────────────────────────────────────
export async function analyzeVoice(samples: string[]) {
  const { text } = await callAI(
    `Analyze this real estate agent's writing style. Return JSON with: persona_name, tone_descriptors (array), key_vocabulary (array), persona_traits (array), training_pct (50-95). No markdown.`,
    samples.join('\n\n---\n\n'), 600
  )
  try { return JSON.parse(text.replace(/```json|```/g,'').trim()) }
  catch { return { persona_name:'Professional & Warm', tone_descriptors:['Professional','Clear','Warm'], persona_traits:['Precise','Trustworthy'], training_pct:65 } }
}
