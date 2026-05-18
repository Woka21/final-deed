import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'
import { runAudit } from '@/lib/ai'

export async function GET(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Get all audits for the user
    const { data: audits, error } = await supabase
      .from('audits')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json(audits || [])
  } catch (e: any) {
    console.error('Audit GET error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { text, address } = body

    if (!text || !address) {
      return NextResponse.json({ error: 'Missing required fields: text and address' }, { status: 400 })
    }

    // Run the compliance audit
    const result = await runAudit(text, address)

    // Map violations array to violations table
    const violationsToInsert = (result.violations || []).map((v: any) => ({
      category: v.category || 'other',
      severity: v.severity || 'warning',
      flagged_phrase: v.phrase || '',
      explanation: v.explanation || '',
      suggested_fix: v.suggestion || ''
    }))

    // Save audit to database
    const { data: auditRecord, error: auditError } = await supabase
      .from('audits')
      .insert({
        user_id: session.user.id,
        address: address,
        original_text: text,
        suggested_text: result.suggested_text,
        status: result.status,
        risk_score: result.risk_score,
        processing_ms: result.scan_duration_ms
      })
      .select()
      .single()

    if (auditError) throw auditError

    // Insert violations if any
    if (violationsToInsert.length > 0) {
      await supabase.from('violations').insert(
        violationsToInsert.map((v: any) => ({
          ...v,
          audit_id: auditRecord.id,
          user_id: session.user.id
        }))
      )
    }

    return NextResponse.json({
      status: result.status,
      risk_score: result.risk_score,
      violations: result.violations,
      suggested_text: result.suggested_text,
      explanation: result.explanation,
      ai_model_used: result.ai_model_used,
      scan_duration_ms: result.scan_duration_ms,
      audit_id: auditRecord.id
    })
  } catch (e: any) {
    console.error('Audit POST error:', e)
    return NextResponse.json({ error: e.message || 'Audit failed' }, { status: 500 })
  }
}