import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'
import { analyzeVoice } from '@/lib/ai'

export async function GET(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data } = await supabase.from('voice_profiles').select('*, voice_training_files(*)').eq('user_id', session.user.id).maybeSingle()
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()

    if (body.action === 'submit_sample') {
      let { data: vp } = await supabase.from('voice_profiles').select('*').eq('user_id', session.user.id).maybeSingle()
      if (!vp) {
        const { data } = await supabase.from('voice_profiles').insert({ user_id: session.user.id, training_pct: 30 }).select().single()
        vp = data
      }
      const samples = [...((vp?.sample_texts as any[]) || []), body.sample_text]
      const analysis = await analyzeVoice(samples.slice(-5))
      const pct = Math.min(95, (vp?.training_pct || 30) + 15)
      const status = pct >= 85 ? 'complete' : pct >= 70 ? 'calibrating' : 'compliance_aligned'
      const { data: updated } = await supabase.from('voice_profiles').update({ sample_texts: samples, training_pct: pct, training_status: status, persona_name: analysis.persona_name, tone_descriptors: analysis.tone_descriptors, persona_traits: analysis.persona_traits }).eq('id', vp.id).select().single()
      return NextResponse.json(updated)
    }

    if (body.action === 'register_file') {
      let { data: vp } = await supabase.from('voice_profiles').select('id').eq('user_id', session.user.id).maybeSingle()
      if (!vp) {
        const { data } = await supabase.from('voice_profiles').insert({ user_id: session.user.id, training_pct: 30 }).select().single()
        vp = data
      }
      const { data } = await supabase.from('voice_training_files').insert({ voice_profile_id: vp!.id, user_id: session.user.id, file_name: body.file_name, file_size: body.file_size, storage_path: body.file_name }).select().single()
      return NextResponse.json(data)
    }

    if (body.action === 'remove_file') {
      await supabase.from('voice_training_files').delete().eq('id', body.file_id).eq('user_id', session.user.id)
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
