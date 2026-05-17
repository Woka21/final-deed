import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const uid = session.user.id
  const [{ data: profile }, { data: audits }, { data: listings }, { data: sequences }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', uid).single(),
    supabase.from('audits').select('id,status,risk_score,property_address,created_at,violations').eq('user_id', uid).order('created_at', { ascending: false }).limit(10),
    supabase.from('listings').select('id,status,property_address,created_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(5),
    supabase.from('followup_sequences').select('id,lead_name,status,current_step,total_steps').eq('user_id', uid).eq('status', 'active').limit(5),
  ])

  const allAudits = audits || []
  const total = allAudits.length
  const passed = allAudits.filter(a => a.status === 'passed').length
  const warnings = allAudits.filter(a => a.status === 'warning').length
  const critical = allAudits.filter(a => a.status === 'critical').length
  const portfolioHealth = total > 0 ? Math.round(100 * (passed + warnings) / total) : 100

  return NextResponse.json({
    profile, audits: allAudits, listings: listings || [],
    sequences: sequences || [],
    stats: { total_audits: total, passed, warnings, critical, portfolio_health: portfolioHealth, scans_this_month: profile?.scan_count_this_month || 0, scan_limit: profile?.scan_limit || 10, plan: profile?.plan || 'free' }
  })
}
