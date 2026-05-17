import { NextRequest, NextResponse } from 'next/server'
import { FAIR_HOUSING_RULES } from '@/data/fairHousingRules'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')?.toLowerCase()

  const rules = Object.entries(FAIR_HOUSING_RULES.prohibited_language).map(([key, val]: [string, any]) => ({
    id: key, ...val,
    patterns: q ? val.patterns.filter((p: any) => p.phrase.includes(q) || p.explanation.toLowerCase().includes(q)) : val.patterns
  })).filter(r => !q || r.patterns.length > 0)

  return NextResponse.json({ rules, protected_classes: FAIR_HOUSING_RULES.protected_classes, enforcement: FAIR_HOUSING_RULES.enforcement })
}
