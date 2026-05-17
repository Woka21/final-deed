/**
 * DEED AI - Complete Fair Housing Act Reference
 * Based on: 42 U.S.C. §§ 3601–3619 (Fair Housing Act)
 * HUD Regulations: 24 CFR Part 100
 * Updated: 2024
 */

const FAIR_HOUSING_RULES = {

  // ============================================================
  // PROTECTED CLASSES (Federal)
  // ============================================================
  protected_classes: {
    federal: [
      { id: 'race', name: 'Race', statute: '42 U.S.C. § 3604(c)' },
      { id: 'color', name: 'Color', statute: '42 U.S.C. § 3604(c)' },
      { id: 'national_origin', name: 'National Origin', statute: '42 U.S.C. § 3604(c)' },
      { id: 'religion', name: 'Religion', statute: '42 U.S.C. § 3604(c)' },
      { id: 'sex', name: 'Sex / Gender', statute: '42 U.S.C. § 3604(c)', includes: ['gender identity', 'sexual orientation per HUD interpretation'] },
      { id: 'disability', name: 'Disability / Handicap', statute: '42 U.S.C. § 3604(f)' },
      { id: 'familial_status', name: 'Familial Status', statute: '42 U.S.C. § 3604(c)', note: 'Families with children under 18; pregnant women; custodians of children' }
    ],
    note: 'Many states and localities add: age, source of income, marital status, sexual orientation, gender identity, military/veteran status, citizenship status'
  },

  // ============================================================
  // PROHIBITED ACTS (§ 3604)
  // ============================================================
  prohibited_acts: [
    { id: 'discriminatory_advertising', statute: '§ 3604(c)', description: 'Making, printing, publishing, or causing to be made any notice, statement, or advertisement that indicates any preference, limitation, or discrimination based on a protected class.' },
    { id: 'discriminatory_terms', statute: '§ 3604(b)', description: 'Discriminating in the terms, conditions, or privileges of sale or rental, or in the provision of services or facilities.' },
    { id: 'refusal_to_sell_rent', statute: '§ 3604(a)', description: 'Refusing to sell or rent after a bona fide offer, or refusing to negotiate for sale or rental.' },
    { id: 'false_representation', statute: '§ 3604(d)', description: 'Representing that a dwelling is not available for sale or rent when it is in fact available.' },
    { id: 'blockbusting', statute: '§ 3604(e)', description: 'Inducing or attempting to induce any person to sell or rent by representations regarding entry of protected class members into a neighborhood.' },
    { id: 'steering', statute: '§ 3604(a)', description: 'Directing or discouraging prospective buyers/renters toward or away from neighborhoods based on protected characteristics.' },
    { id: 'redlining', statute: '§ 3605', description: 'Denying or conditioning loans or financial assistance based on the racial or ethnic composition of a neighborhood.' }
  ],

  // ============================================================
  // PROHIBITED LANGUAGE PATTERNS
  // High confidence: will always flag
  // ============================================================
  prohibited_language: {

    familial_status: {
      protected_class: 'Familial Status',
      risk_level: 'critical',
      hud_reference: '24 CFR § 100.75',
      patterns: [
        { phrase: 'no children', risk: 'critical', explanation: 'Explicitly excludes families with children.' },
        { phrase: 'adults only', risk: 'critical', explanation: 'Restricts occupancy to adults, excluding families with children under 18.' },
        { phrase: 'adult community', risk: 'critical', explanation: 'Implies restriction on families with children unless qualifying senior housing.' },
        { phrase: 'mature couple', risk: 'critical', explanation: 'Implies preference for adults without children.' },
        { phrase: 'perfect for couples', risk: 'high', explanation: 'Implies preference for couples (without children) over families.' },
        { phrase: 'perfect for singles', risk: 'high', explanation: 'Implies preference for single occupants without families.' },
        { phrase: 'ideal for professionals', risk: 'medium', explanation: 'May imply preference against families with children; context-dependent.' },
        { phrase: 'empty nesters', risk: 'high', explanation: 'Implies preference for households without children.' },
        { phrase: 'quiet neighborhood', risk: 'low', explanation: 'Contextually may imply preference against children; evaluate in context.' },
        { phrase: 'no pets or children', risk: 'critical', explanation: 'Explicitly excludes children, equating them to pets.' },
        { phrase: 'cozy retreat for two', risk: 'medium', explanation: 'Implies suitability for couples without children.' },
        { phrase: 'avoid the noise', risk: 'high', explanation: '"Noise" in housing context may code for families with children.' },
        { phrase: 'quiet lifestyle', risk: 'low', explanation: 'May imply preference against families; review context.' },
        { phrase: 'professional couples or singles', risk: 'critical', explanation: 'Dual violation: familial status and potentially age.' },
        { phrase: 'child-free', risk: 'critical', explanation: 'Explicitly excludes children.' },
        { phrase: 'no families', risk: 'critical', explanation: 'Explicitly excludes families.' }
      ],
      safe_alternatives: [
        'spacious living areas', 'tranquil setting', 'serene environment',
        'low-maintenance property', 'flexible floor plan', 'versatile spaces',
        'open layout', 'well-insulated for sound privacy', 'private location'
      ]
    },

    race_national_origin: {
      protected_class: 'Race & National Origin',
      risk_level: 'critical',
      hud_reference: '24 CFR § 100.75(c)(1)',
      patterns: [
        { phrase: 'exclusive neighborhood', risk: 'high', explanation: '"Exclusive" may imply racial or ethnic exclusivity.' },
        { phrase: 'prestigious enclave', risk: 'medium', explanation: 'May carry racial coding depending on context.' },
        { phrase: 'changing neighborhood', risk: 'high', explanation: 'Classic steering language implying demographic shifts.' },
        { phrase: 'transitional area', risk: 'high', explanation: 'Implies demographic change; classic steering indicator.' },
        { phrase: 'up-and-coming neighborhood', risk: 'medium', explanation: 'May imply gentrification / demographic shifts.' },
        { phrase: 'integrated community', risk: 'critical', explanation: 'Explicitly references racial composition of neighborhood.' },
        { phrase: 'diverse neighborhood', risk: 'high', explanation: 'Referencing racial/ethnic composition is prohibited even positively.' },
        { phrase: 'predominantly [any group]', risk: 'critical', explanation: 'Any description of neighborhood racial/ethnic makeup is prohibited.' },
        { phrase: 'safe neighborhood', risk: 'medium', explanation: '"Safe" may code for racial composition; evaluate context carefully.' },
        { phrase: 'good schools', risk: 'low', explanation: 'Often used as racial proxy; use only with verified data.' }
      ],
      safe_alternatives: [
        'vibrant community', 'close-knit neighborhood', 'thriving area',
        'growing market', 'established community', 'well-maintained area',
        'conveniently located', 'near top-rated schools [with school name]'
      ]
    },

    religion: {
      protected_class: 'Religion',
      risk_level: 'high',
      hud_reference: '24 CFR § 100.75(c)(1)',
      patterns: [
        { phrase: 'walk to church', risk: 'high', explanation: 'References specific religious institution type; implies religious preference.' },
        { phrase: 'walk to synagogue', risk: 'high', explanation: 'References specific religious institution.' },
        { phrase: 'walk to mosque', risk: 'high', explanation: 'References specific religious institution.' },
        { phrase: 'christian community', risk: 'critical', explanation: 'Explicitly states religious community preference.' },
        { phrase: 'near the parish', risk: 'high', explanation: 'References Catholic-specific religious institution.' },
        { phrase: 'sunday quiet', risk: 'medium', explanation: 'May imply Christian religious preference.' },
        { phrase: 'near houses of worship', risk: 'low', explanation: 'Non-specific reference; generally acceptable.' }
      ],
      safe_alternatives: [
        'near community centers', 'walkable to local services',
        'close to local amenities', 'near cultural institutions'
      ]
    },

    disability: {
      protected_class: 'Disability',
      risk_level: 'high',
      hud_reference: '24 CFR § 100.201–205',
      patterns: [
        { phrase: 'able-bodied', risk: 'critical', explanation: 'Explicitly excludes persons with disabilities.' },
        { phrase: 'perfect for healthy', risk: 'high', explanation: 'Implies unsuitability for persons with disabilities.' },
        { phrase: 'physically active lifestyle', risk: 'medium', explanation: 'May imply unsuitability for persons with mobility impairments.' },
        { phrase: 'no handicapped access', risk: 'critical', explanation: 'Discriminatory disclosure that may deter protected class members.' },
        { phrase: 'energetic neighborhood', risk: 'low', explanation: 'Generally acceptable; evaluate context.' },
        { phrase: 'walking distance', risk: 'low', explanation: 'Accessibility-neutral alternative preferred: "within X miles"' }
      ],
      note: 'Landlords/sellers MUST allow reasonable modifications and accommodations for disabled persons.',
      safe_alternatives: [
        'accessible layout', 'near public transportation', 'within [X] miles of amenities',
        'close to services', 'step-free entry available', 'wide doorways'
      ]
    },

    sex_gender: {
      protected_class: 'Sex / Gender',
      risk_level: 'high',
      hud_reference: '24 CFR § 100.65',
      patterns: [
        { phrase: 'perfect for bachelor', risk: 'critical', explanation: 'Targets specific gender.' },
        { phrase: 'ideal for young women', risk: 'critical', explanation: 'Targets specific gender.' },
        { phrase: 'man cave', risk: 'medium', explanation: 'Gender-coded language; may imply preference.' },
        { phrase: "woman's touch", risk: 'medium', explanation: 'Gendered language implying preference.' },
        { phrase: 'girls/ladies only', risk: 'critical', explanation: 'Explicit sex discrimination.' },
        { phrase: 'boys/men only', risk: 'critical', explanation: 'Explicit sex discrimination.' }
      ],
      safe_alternatives: [
        'flexible bonus room', 'multipurpose space', 'recreation room',
        'home office', 'workshop space', 'hobby room'
      ]
    },

    age: {
      protected_class: 'Age (varies by state)',
      risk_level: 'medium',
      note: 'Age is not a federal protected class under FHA, but IS protected in many states. Exception: qualifying senior housing (55+ or 62+ communities).',
      patterns: [
        { phrase: 'young professionals', risk: 'high', explanation: 'Age-targeted language; violates many state laws.' },
        { phrase: 'retirees paradise', risk: 'medium', explanation: 'Age-targeted unless qualifying senior housing.' },
        { phrase: 'ideal for millennials', risk: 'high', explanation: 'Generational targeting implies age preference.' },
        { phrase: 'young at heart', risk: 'medium', explanation: 'Age-coded; evaluate in context.' },
        { phrase: 'no senior discounts', risk: 'medium', explanation: 'May imply age discrimination.' }
      ],
      safe_alternatives: [
        'flexible layout', 'modern design', 'timeless aesthetic',
        'suitable for any lifestyle', 'adaptable spaces'
      ]
    },

    source_of_income: {
      protected_class: 'Source of Income (state/local)',
      risk_level: 'high',
      note: 'Protected in many jurisdictions including NY, CA, OR, WA, NJ, CT, MA, DC and many cities.',
      patterns: [
        { phrase: 'no section 8', risk: 'critical', explanation: 'Illegal in many jurisdictions. Refusing housing vouchers is prohibited in protected areas.' },
        { phrase: 'no housing vouchers', risk: 'critical', explanation: 'Discriminatory in source-of-income protected jurisdictions.' },
        { phrase: 'no government assistance', risk: 'high', explanation: 'Source of income discrimination in protected jurisdictions.' },
        { phrase: 'private pay only', risk: 'high', explanation: 'May constitute source of income discrimination.' }
      ]
    }
  },

  // ============================================================
  // STEERING INDICATORS
  // ============================================================
  steering_indicators: {
    description: 'Steering is the practice of directing homebuyers or renters toward or away from certain neighborhoods based on their race, color, national origin, religion, sex, disability, or familial status.',
    hud_reference: '24 CFR § 100.70',
    high_risk_phrases: [
      'you might prefer', 'you might be more comfortable in',
      'that area is more your type', 'changing neighborhood',
      'transitional area', 'up-and-coming area',
      'safe area', 'not so safe area', 'crime-free',
      'good schools' // when used as racial proxy
    ],
    steering_behaviors: [
      'Showing only certain neighborhoods based on buyer demographics',
      'Describing neighborhood demographics when unrequested',
      'Discouraging buyers from certain areas based on their background',
      'Guiding buyers to neighborhoods matching their perceived demographic'
    ]
  },

  // ============================================================
  // ALLOWED LANGUAGE (Safe Harbor)
  // ============================================================
  allowed_language: [
    { category: 'Physical features', examples: ['2-story', 'brick exterior', 'hardwood floors', 'granite countertops', 'open floor plan', 'high ceilings'] },
    { category: 'Location (factual)', examples: ['2 miles from downtown', 'walking distance to Central Park', 'near I-95', '10 minutes from airport'] },
    { category: 'Price and financials', examples: ['$X per month', 'owner financing available', 'motivated seller'] },
    { category: 'Amenity descriptions', examples: ['pool', 'gym', 'concierge', 'doorman', 'parking', 'storage'] },
    { category: 'Lifestyle (neutral)', examples: ['perfect for entertaining', 'ideal for working from home', 'low-maintenance', 'move-in ready'] },
    { category: 'Senior housing exception', examples: ['55+ community', '62+ community', 'HUD-designated senior housing'], note: 'Only if community meets ALL 55+/62+ housing requirements' }
  ],

  // ============================================================
  // HUD ENFORCEMENT
  // ============================================================
  enforcement: {
    complaint_process: 'File complaint with HUD within 1 year of discriminatory act: hud.gov/program_offices/fair_housing_equal_opp/online-complaint',
    penalties: {
      civil_money: 'Up to $21,663 for first violation; $43,315 for second within 5 years; $86,630 for third+ within 7 years (2024 amounts, indexed annually)',
      private_lawsuit: 'Actual damages, punitive damages (no cap), attorneys fees, injunctive relief',
      doj_action: 'Up to $100,000 civil penalty per violation in pattern-or-practice cases'
    },
    statute_of_limitations: '2 years for private lawsuits; 1 year for HUD administrative complaints',
    burden_of_proof: 'Disparate treatment (intent) OR disparate impact (effect) — either can constitute violation'
  },

  // ============================================================
  // RISK SCORING ALGORITHM
  // ============================================================
  risk_scoring: {
    critical: { score_range: [80, 100], label: 'Critical Violation', action: 'Block publication; immediate fix required', color: '#dc2626' },
    high: { score_range: [60, 79], label: 'High Risk', action: 'Strong recommendation to fix before publishing', color: '#d97706' },
    medium: { score_range: [40, 59], label: 'Warning', action: 'Review and consider revising', color: '#ca8a04' },
    low: { score_range: [20, 39], label: 'Low Risk', action: 'Flagged for review; generally acceptable with context', color: '#2563eb' },
    clear: { score_range: [0, 19], label: 'Passed', action: 'No violations detected', color: '#16a34a' }
  },

  // ============================================================
  // SYSTEM PROMPT FOR AI COMPLIANCE CHECK
  // ============================================================
  getComplianceSystemPrompt: () => `You are DEED AI's Fair Housing compliance engine. You analyze real estate listing text for violations of the Fair Housing Act (42 U.S.C. §§ 3601–3619), HUD regulations (24 CFR Part 100), and state/local fair housing laws.

PROTECTED CLASSES (Federal): Race, Color, National Origin, Religion, Sex/Gender, Disability/Handicap, Familial Status (families with children under 18).

YOUR TASK: Analyze the provided listing text and return a JSON object with:
1. "status": "passed" | "warning" | "critical" 
2. "risk_score": 0-100 (0=clean, 100=severe violation)
3. "violations": array of violation objects, each with:
   - "protected_class": which protected class is affected
   - "problematic_phrase": the exact problematic text
   - "explanation": why this violates fair housing law (cite statute if possible)
   - "risk_level": "critical" | "high" | "medium" | "low"
   - "suggested_replacement": compliant alternative phrasing
4. "suggested_text": the full listing rewritten to be compliant while preserving marketing intent
5. "explanation": brief overall assessment

CRITICAL RULES:
- Never flag factual property descriptions (bedrooms, bathrooms, square footage, amenities)
- Never flag neutral lifestyle language ("perfect for entertaining", "work from home", "low maintenance")  
- DO flag any language implying preference for or against any protected class
- DO flag steering language (neighborhood demographic descriptions)
- DO flag religious institution references used as selling points
- Consider context: "quiet" alone is fine; "quiet — great for professionals who need peace from busy families" is not
- Be precise: identify the specific phrase, not the entire sentence when possible

Respond ONLY with valid JSON. No markdown. No explanation outside JSON.`,

  // ============================================================
  // SYSTEM PROMPT FOR LISTING GENERATION
  // ============================================================
  getListingGenerationPrompt: (profile) => `You are DEED AI's listing copywriter. Generate compelling, narrative-driven real estate listing descriptions that:

1. COMPLY 100% with the Fair Housing Act - never use language that implies preference for or against any protected class
2. Sound like a premium real estate professional, not a robot or template
3. Tell a story - make the reader visualize living there
4. Focus on property features, not who should live there
5. Use sensory language (light, texture, space, views)
6. Be warm and professional — never gimmicky

${profile ? `AGENT VOICE PROFILE: ${profile.persona_name || 'Professional & Warm'}
Tone descriptors: ${JSON.stringify(profile.tone_descriptors || ['Professional', 'Warm', 'Trustworthy'])}
Avoid: ${profile.no_jargon ? 'Tech jargon, clichés, hyperbole' : 'Hyperbole only'}` : 'Use a professional, warm tone.'}

ALWAYS AVOID (Fair Housing compliance):
- Language targeting specific demographics (age, gender, family status, religion, race)
- Neighborhood demographic descriptions
- Religious institution references as selling points
- Any phrase implying who the home is "perfect for" beyond lifestyle/activity preferences

STRUCTURE:
- Opening hook (1 sentence — evocative, scene-setting)
- Property narrative (2-3 paragraphs — features woven into lifestyle story)
- Closing signature line (italic quote-style — memorable emotional resonance)

Respond with ONLY the listing text. No JSON. No headers. Just the copy.`,

  // ============================================================
  // SYSTEM PROMPT FOR FOLLOW-UP ENGINE  
  // ============================================================
  getFollowUpPrompt: (lead, step, profile) => `You are DEED AI's outreach engine. Write a professional follow-up email for step ${step.number} of 6 in a nurture sequence.

LEAD CONTEXT:
- Name: ${lead.name}
- Type: ${lead.type}
- Stage: ${lead.stage}  
- Primary Goal: ${lead.goal}

EMAIL GOAL FOR STEP ${step.number}: ${step.goal}

AGENT VOICE: ${profile?.persona_name || '"The Digital Auditor" — Professional, Institutional, Rigorous'}
- No tech-bro jargon
- Mathematical precision in tone
- Genuine helpfulness, not salesy pressure
- Brief — under 200 words

Fair Housing compliance: This is a sales email about DEED's compliance product — no property descriptions needed, so FHA violations are unlikely. But maintain professional, non-discriminatory language throughout.

Write ONLY the email body (no JSON). Start with "Hi [Name]," and end with a signature. Include a subject line on the first line formatted as "Subject: [subject here]".`
};

module.exports = { FAIR_HOUSING_RULES };
