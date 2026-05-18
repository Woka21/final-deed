import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'
import { generateFollowupEmail } from '@/lib/ai'

export async function GET(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase.from('followup_sequences').select('*, followup_emails(*)').eq('user_id', session.user.id).eq('is_active', true).order('created_at', { ascending: false })
  return NextResponse.json(data || [])
}

export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { action, sequence_id, step, voice_profile_id, lead_name, lead_email, lead_type, lead_stage, primary_goal } = body

    // Create a new sequence
    if (action === 'create_sequence') {
      const { data } = await supabase.from('followup_sequences').insert({
        user_id: session.user.id,
        lead_name,
        lead_email,
        lead_type,
        lead_stage,
        primary_goal,
        total_steps: 6,
        current_step: 1,
        is_active: true,
        voice_id: voice_profile_id || null
      }).select().single()
      return NextResponse.json(data)
    }

    // Generate email for a specific step
    if (action === 'generate_email') {
      // Get sequence and voice profile data
      const { data: sequence } = await supabase.from('followup_sequences').select('*').eq('id', sequence_id).eq('user_id', session.user.id).single()
      if (!sequence) return NextResponse.json({ error: 'Sequence not found' }, { status: 404 })

      let voiceData = null
      if (voice_profile_id) {
        const { data } = await supabase.from('voice_profiles').select('*').eq('id', voice_profile_id).eq('user_id', session.user.id).maybeSingle()
        voiceData = data
      }

      // Get training files for additional context
      const { data: trainingFiles } = await supabase.from('voice_training_files').select('extracted_text').eq('voice_id', voice_profile_id).eq('processed', true)
      const trainingTexts = trainingFiles?.filter(f => f.extracted_text).map(f => f.extracted_text) || []

      // Generate email using AI
      const generatedEmail = await generateFollowupEmail({
        leadName: sequence.lead_name,
        leadEmail: sequence.lead_email,
        leadType: sequence.lead_type,
        leadStage: sequence.lead_stage,
        primaryGoal: sequence.primary_goal,
        stepNumber: step,
        totalSteps: sequence.total_steps,
        voiceProfile: voiceData,
        trainingTexts
      })

      // Save or update the email
      const { data: existingEmail } = await supabase.from('followup_emails').select('id').eq('sequence_id', sequence_id).eq('step_number', step).maybeSingle()

      let emailResult
      if (existingEmail) {
        const { data } = await supabase.from('followup_emails').update({
          subject: generatedEmail.subject,
          body: generatedEmail.body,
          compliance_score: generatedEmail.complianceScore,
          status: 'draft',
          updated_at: new Date().toISOString()
        }).eq('id', existingEmail.id).select().single()
        emailResult = data
      } else {
        const { data } = await supabase.from('followup_emails').insert({
          sequence_id: sequence_id,
          user_id: session.user.id,
          step_number: step,
          subject: generatedEmail.subject,
          body: generatedEmail.body,
          compliance_score: generatedEmail.complianceScore,
          status: 'draft'
        }).select().single()
        emailResult = data
      }

      // Update current step if needed
      if (step >= sequence.current_step && step < sequence.total_steps) {
        await supabase.from('followup_sequences').update({ current_step: step + 1 }).eq('id', sequence_id)
      }

      return NextResponse.json({ email: emailResult, complianceScore: generatedEmail.complianceScore })
    }

    // Mark email as sent
    if (action === 'mark_sent') {
      const { data } = await supabase.from('followup_emails').update({
        status: 'sent',
        sent_at: new Date().toISOString()
      }).eq('id', body.email_id).eq('user_id', session.user.id).select().single()
      return NextResponse.json(data)
    }

    // Update sequence step
    if (action === 'update_step') {
      const { data } = await supabase.from('followup_sequences').update({
        current_step: body.step
      }).eq('id', sequence_id).eq('user_id', session.user.id).select().single()
      return NextResponse.json(data)
    }

    // Deactivate sequence
    if (action === 'deactivate') {
      await supabase.from('followup_sequences').update({
        is_active: false
      }).eq('id', sequence_id).eq('user_id', session.user.id)
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (e: any) {
    console.error('Followup error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}