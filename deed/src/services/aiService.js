const { FAIR_HOUSING_RULES } = require('../data/fairHousingRules');

// Lazy-load AI clients based on provider
let openaiClient = null;
let anthropicClient = null;

const getOpenAI = () => {
  if (!openaiClient) {
    const OpenAI = require('openai');
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};

const getAnthropic = async () => {
  if (!anthropicClient) {
    const Anthropic = require('@anthropic-ai/sdk');
    anthropicClient = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
};

const AI_PROVIDER = process.env.AI_PROVIDER || 'anthropic';

// ============================================================
// Core AI call - routes to correct provider
// ============================================================
async function callAI({ systemPrompt, userPrompt, maxTokens = 1500, jsonMode = false }) {
  const start = Date.now();

  if (AI_PROVIDER === 'openai') {
    const openai = getOpenAI();
    const res = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      max_tokens: maxTokens,
      response_format: jsonMode ? { type: 'json_object' } : undefined,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    });
    return {
      text: res.choices[0].message.content,
      model: res.model,
      duration: Date.now() - start
    };
  }

  // Default: Anthropic
  const Anthropic = require('@anthropic-ai/sdk');
  const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }]
  });
  return {
    text: res.content[0].text,
    model: res.model,
    duration: Date.now() - start
  };
}

// ============================================================
// 1. COMPLIANCE AUDIT
// ============================================================
async function runComplianceAudit(listingText, propertyAddress) {
  const systemPrompt = FAIR_HOUSING_RULES.getComplianceSystemPrompt();
  const userPrompt = `Property Address: ${propertyAddress || 'Not provided'}\n\nListing Text to Analyze:\n${listingText}`;

  const { text, model, duration } = await callAI({
    systemPrompt,
    userPrompt,
    maxTokens: 2000,
    jsonMode: true
  });

  let result;
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    result = JSON.parse(clean);
  } catch {
    // Fallback: parse manually
    result = {
      status: 'warning',
      risk_score: 50,
      violations: [],
      suggested_text: listingText,
      explanation: 'AI analysis could not be fully parsed. Manual review recommended.'
    };
  }

  // Enrich with rule references
  result.rule_references = getRuleReferences(result.violations || []);
  result.ai_model_used = model;
  result.scan_duration_ms = duration;

  return result;
}

// ============================================================
// 2. LISTING GENERATION
// ============================================================
async function generateListing({ address, price, sqft, bedrooms, bathrooms, features, usp, voiceProfile }) {
  const systemPrompt = FAIR_HOUSING_RULES.getListingGenerationPrompt(voiceProfile);
  const userPrompt = `Generate a compelling, Fair Housing compliant listing description for:
Address: ${address}
Price: ${price || 'Not specified'}
Size: ${sqft || 'Not specified'} sq ft | ${bedrooms || '?'} bed | ${bathrooms || '?'} bath
Key Features: ${features || 'Not specified'}
Unique Selling Point: ${usp || 'Not specified'}`;

  const { text, model } = await callAI({ systemPrompt, userPrompt, maxTokens: 800 });

  return { listing_text: text, ai_model_used: model };
}

// ============================================================
// 3. PROSE ENHANCEMENT
// ============================================================
async function enhanceProse(listingText, voiceProfile) {
  const systemPrompt = `You are a luxury real estate copywriter. Enhance the following listing to be more sophisticated, evocative, and memorable. Maintain 100% Fair Housing compliance. Keep the same core facts. Make the prose flow like premium editorial content. Preserve the structure. Return ONLY the enhanced text.`;
  const userPrompt = listingText;

  const { text } = await callAI({ systemPrompt, userPrompt, maxTokens: 800 });
  return { enhanced_text: text };
}

// ============================================================
// 4. FOLLOW-UP EMAIL GENERATION
// ============================================================
async function generateFollowUpEmail({ lead, stepNumber, voiceProfile }) {
  const stepGoals = [
    'Initial outreach — introduce DEED briefly, ask if they have a compliance pain point',
    'Value proposition — share specific benefit relevant to their portfolio size and goals',
    'Social proof — share a brief case study or specific result from a similar brokerage',
    'Objection handling — address the most common concern for their stage (cost, trust, need)',
    'Demo offer — propose a short screen-share showing DEED on their actual listings',
    'Final follow-up — brief, graceful last touch; leave the door open'
  ];

  const systemPrompt = FAIR_HOUSING_RULES.getFollowUpPrompt(lead, { number: stepNumber, goal: stepGoals[stepNumber - 1] }, voiceProfile);
  const userPrompt = `Write email step ${stepNumber} for ${lead.name} (${lead.type}, ${lead.stage} stage). Goal: ${stepGoals[stepNumber - 1]}`;

  const { text, model } = await callAI({ systemPrompt, userPrompt, maxTokens: 400 });

  const lines = text.split('\n');
  const subjectLine = lines.find(l => l.startsWith('Subject:'));
  const subject = subjectLine ? subjectLine.replace('Subject:', '').trim() : `Checking in — Deed compliance update`;
  const body = lines.filter(l => !l.startsWith('Subject:')).join('\n').trim();

  return { subject, body, ai_model_used: model };
}

// ============================================================
// 5. VOICE PROFILE ANALYSIS
// ============================================================
async function analyzeVoiceProfile(sampleTexts) {
  const combined = sampleTexts.join('\n\n---\n\n');
  const systemPrompt = `You are analyzing real estate listing copy to extract an agent's unique writing voice and brand persona.

Analyze the provided sample listings and return a JSON object with:
- "persona_name": a 2-4 word evocative label for their voice (e.g., "The Storytelling Broker", "The Precision Professional")
- "tone_descriptors": array of 3-5 adjectives describing their tone
- "key_vocabulary": array of 10-15 distinctive words/phrases they favor
- "sentence_structure": "short_punchy" | "long_narrative" | "balanced"
- "emotional_register": "warm_personal" | "professional_formal" | "enthusiastic" | "measured"
- "risk_phrases_found": array of any fair housing risk phrases detected in their samples
- "training_notes": brief paragraph on what makes their voice distinctive

Return ONLY valid JSON.`;

  const { text } = await callAI({ systemPrompt, userPrompt: combined, maxTokens: 1000, jsonMode: true });

  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    return { persona_name: 'Professional & Warm', tone_descriptors: ['Professional', 'Trustworthy', 'Clear'], key_vocabulary: [], training_notes: 'Analysis pending more samples.' };
  }
}

// ============================================================
// Helpers
// ============================================================
function getRuleReferences(violations) {
  const refs = [];
  violations.forEach(v => {
    const cls = (v.protected_class || '').toLowerCase();
    if (cls.includes('familial')) refs.push({ statute: '42 U.S.C. § 3604(c)', cfr: '24 CFR § 100.75', class: 'Familial Status' });
    if (cls.includes('race') || cls.includes('national')) refs.push({ statute: '42 U.S.C. § 3604(c)', cfr: '24 CFR § 100.75(c)(1)', class: 'Race/National Origin' });
    if (cls.includes('religion')) refs.push({ statute: '42 U.S.C. § 3604(c)', cfr: '24 CFR § 100.75(c)(1)', class: 'Religion' });
    if (cls.includes('disab')) refs.push({ statute: '42 U.S.C. § 3604(f)', cfr: '24 CFR § 100.201', class: 'Disability' });
    if (cls.includes('sex') || cls.includes('gender')) refs.push({ statute: '42 U.S.C. § 3604(c)', cfr: '24 CFR § 100.65', class: 'Sex/Gender' });
    if (cls.includes('steering')) refs.push({ statute: '42 U.S.C. § 3604(a)', cfr: '24 CFR § 100.70', class: 'Steering' });
  });
  return [...new Map(refs.map(r => [r.class, r])).values()];
}

module.exports = { runComplianceAudit, generateListing, enhanceProse, generateFollowUpEmail, analyzeVoiceProfile };
