export const FAIR_HOUSING_RULES = {
  protected_classes: {
    federal: [
      { id: 'race', name: 'Race', statute: '42 U.S.C. § 3604(c)' },
      { id: 'color', name: 'Color', statute: '42 U.S.C. § 3604(c)' },
      { id: 'national_origin', name: 'National Origin', statute: '42 U.S.C. § 3604(c)' },
      { id: 'religion', name: 'Religion', statute: '42 U.S.C. § 3604(c)' },
      { id: 'sex', name: 'Sex / Gender', statute: '42 U.S.C. § 3604(c)' },
      { id: 'disability', name: 'Disability', statute: '42 U.S.C. § 3604(f)' },
      { id: 'familial_status', name: 'Familial Status', statute: '42 U.S.C. § 3604(c)' },
    ]
  },
  prohibited_language: {
    familial_status: {
      protected_class: 'Familial Status', risk_level: 'critical', hud_reference: '24 CFR § 100.75',
      emoji: '👨‍👩‍👧',
      description: 'Avoid language that implies preference for or against families with children under 18, pregnant women, or persons with custody of children.',
      patterns: [
        { phrase: 'no children', risk: 'critical', explanation: 'Explicitly excludes families with children.' },
        { phrase: 'adults only', risk: 'critical', explanation: 'Restricts occupancy, excluding families with children under 18.' },
        { phrase: 'adult community', risk: 'critical', explanation: 'Implies restriction on families unless qualifying senior housing.' },
        { phrase: 'perfect for couples', risk: 'high', explanation: 'Implies preference for couples over families with children.' },
        { phrase: 'perfect for singles', risk: 'high', explanation: 'Implies preference for single occupants without families.' },
        { phrase: 'empty nesters', risk: 'high', explanation: 'Implies preference for households without children.' },
        { phrase: 'professional couples or singles', risk: 'critical', explanation: 'Dual violation: familial status and age.' },
        { phrase: 'avoid the noise of busy households', risk: 'critical', explanation: '"Noise" codes for families with children.' },
        { phrase: 'child-free', risk: 'critical', explanation: 'Explicitly excludes children.' },
        { phrase: 'no families', risk: 'critical', explanation: 'Explicitly excludes families.' },
        { phrase: 'mature couple', risk: 'high', explanation: 'Implies preference for adults without children.' },
        { phrase: 'ideal for professionals', risk: 'medium', explanation: 'May imply preference against families; context-dependent.' },
      ],
      safe_alternatives: ['spacious living areas', 'tranquil setting', 'serene environment', 'low-maintenance property', 'flexible floor plan', 'versatile spaces', 'open layout', 'well-insulated for sound privacy']
    },
    race_national_origin: {
      protected_class: 'Race & National Origin', risk_level: 'critical', hud_reference: '24 CFR § 100.75(c)(1)',
      emoji: '🌍',
      description: 'Describing a neighborhood\'s demographic composition or cultural character can constitute illegal steering.',
      patterns: [
        { phrase: 'changing neighborhood', risk: 'critical', explanation: 'Classic steering language implying demographic shifts.' },
        { phrase: 'transitional area', risk: 'critical', explanation: 'Implies demographic change; steering indicator.' },
        { phrase: 'up-and-coming neighborhood', risk: 'high', explanation: 'May imply gentrification / demographic shifts.' },
        { phrase: 'integrated community', risk: 'critical', explanation: 'Explicitly references racial composition.' },
        { phrase: 'diverse neighborhood', risk: 'high', explanation: 'Referencing racial/ethnic composition is prohibited even positively.' },
        { phrase: 'predominantly [any group]', risk: 'critical', explanation: 'Any description of neighborhood racial/ethnic makeup is prohibited.' },
        { phrase: 'exclusive neighborhood', risk: 'high', explanation: '"Exclusive" may imply racial or ethnic exclusivity.' },
      ],
      safe_alternatives: ['vibrant community', 'close-knit neighborhood', 'thriving area', 'growing market', 'established community', 'conveniently located']
    },
    religion: {
      protected_class: 'Religion', risk_level: 'high', hud_reference: '24 CFR § 100.75(c)(1)',
      emoji: '⛪',
      description: 'References to religious institutions as selling points can create an implied preference or limitation.',
      patterns: [
        { phrase: 'walk to church', risk: 'high', explanation: 'References specific religious institution type.' },
        { phrase: 'walk to synagogue', risk: 'high', explanation: 'References specific religious institution.' },
        { phrase: 'walk to mosque', risk: 'high', explanation: 'References specific religious institution.' },
        { phrase: 'christian community', risk: 'critical', explanation: 'Explicitly states religious community preference.' },
        { phrase: 'near the parish', risk: 'high', explanation: 'References Catholic-specific religious institution.' },
      ],
      safe_alternatives: ['near community centers', 'walkable to local services', 'close to local amenities']
    },
    disability: {
      protected_class: 'Disability', risk_level: 'high', hud_reference: '24 CFR § 100.201–205',
      emoji: '♿',
      description: 'Avoid language implying limitations based on physical or mental ability. Focus on property features, not who can use them.',
      patterns: [
        { phrase: 'able-bodied', risk: 'critical', explanation: 'Explicitly excludes persons with disabilities.' },
        { phrase: 'perfect for healthy', risk: 'high', explanation: 'Implies unsuitability for persons with disabilities.' },
        { phrase: 'physically active lifestyle', risk: 'medium', explanation: 'May imply unsuitability for persons with mobility impairments.' },
        { phrase: 'no handicapped access', risk: 'critical', explanation: 'Discriminatory disclosure that may deter protected class members.' },
      ],
      safe_alternatives: ['accessible layout', 'near public transportation', 'within [X] miles of amenities', 'step-free entry available']
    },
    sex_gender: {
      protected_class: 'Sex / Gender', risk_level: 'high', hud_reference: '24 CFR § 100.65',
      emoji: '👤',
      description: 'Language targeting specific genders violates the Fair Housing Act.',
      patterns: [
        { phrase: 'perfect for bachelor', risk: 'critical', explanation: 'Targets specific gender.' },
        { phrase: 'ideal for young women', risk: 'critical', explanation: 'Targets specific gender.' },
        { phrase: 'man cave', risk: 'medium', explanation: 'Gender-coded language; may imply preference.' },
        { phrase: 'girls/ladies only', risk: 'critical', explanation: 'Explicit sex discrimination.' },
      ],
      safe_alternatives: ['flexible bonus room', 'multipurpose space', 'recreation room', 'home office', 'hobby room']
    },
    age: {
      protected_class: 'Age (varies by state)', risk_level: 'medium', hud_reference: 'State laws vary',
      emoji: '🎂',
      description: 'Age is protected in many states. Exception: qualifying 55+ or 62+ senior housing communities.',
      patterns: [
        { phrase: 'young professionals', risk: 'high', explanation: 'Age-targeted language; violates many state laws.' },
        { phrase: 'retirees paradise', risk: 'medium', explanation: 'Age-targeted unless qualifying senior housing.' },
        { phrase: 'ideal for millennials', risk: 'high', explanation: 'Generational targeting implies age preference.' },
      ],
      safe_alternatives: ['flexible layout', 'modern design', 'timeless aesthetic', 'suitable for any lifestyle']
    },
    source_of_income: {
      protected_class: 'Source of Income (state/local)', risk_level: 'high', hud_reference: 'State/local laws',
      emoji: '💰',
      description: 'Protected in many jurisdictions including NY, CA, OR, WA, NJ, CT, MA, DC and many cities.',
      patterns: [
        { phrase: 'no section 8', risk: 'critical', explanation: 'Illegal in many jurisdictions.' },
        { phrase: 'no housing vouchers', risk: 'critical', explanation: 'Discriminatory in source-of-income protected jurisdictions.' },
        { phrase: 'private pay only', risk: 'high', explanation: 'May constitute source of income discrimination.' },
      ],
      safe_alternatives: ['all applicants welcome', 'equal opportunity housing']
    },
  },
  enforcement: {
    penalties: {
      civil_money: 'Up to $21,663 first violation; $43,315 second within 5 years; $86,630 third+ (2024, indexed annually)',
      private_lawsuit: 'Actual damages, punitive damages (no cap), attorneys fees, injunctive relief',
      doj_action: 'Up to $100,000 per violation in pattern-or-practice cases',
    },
    statute_of_limitations: '2 years for private lawsuits; 1 year for HUD administrative complaints',
    complaint_url: 'https://www.hud.gov/program_offices/fair_housing_equal_opp/online-complaint',
  },
}
