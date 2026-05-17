import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const allowed = ['full_name','title','brokerage_name','phone','slack_webhook_url','email_alerts','slack_alerts','auto_scan','block_on_critical','require_manual_approval']
  const updates: any = {}
  allowed.forEach(k => { if (k in body) updates[k] = body[k] })
  const { data, error } = await supabase.from('profiles').update(updates).eq('id', session.user.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
