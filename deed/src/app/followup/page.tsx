'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Card, Btn, Badge, Input, Textarea, Toast, showToast, Modal } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

interface Sequence {
  id: string
  lead_name: string
  lead_email: string
  lead_type: string
  lead_stage: string
  primary_goal: string
  total_steps: number
  current_step: number
  is_active: boolean
  voice_id: string | null
  created_at: string
}

interface Email {
  id: string
  sequence_id: string
  step_number: number
  subject: string
  body: string
  compliance_score: number | null
  status: string
  sent_at: string | null
  created_at: string
}

interface VoiceProfile {
  id: string
  persona_name: string | null
  tone_descriptors: string[] | null
  persona_traits: string[] | null
}

export default function FollowUpEngine() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)
  const [sequences, setSequences] = useState<Sequence[]>([])
  const [currentSequence, setCurrentSequence] = useState<Sequence | null>(null)
  const [emails, setEmails] = useState<Email[]>([])
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newLead, setNewLead] = useState({ name: '', email: '', type: 'Individual Agent', stage: 'Warm Consideration', goal: '' })

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      
      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(profileData)

      // Load sequences
      const { data: seqData } = await supabase.from('followup_sequences').select('*').eq('user_id', session.user.id).eq('is_active', true).order('created_at', { ascending: false })
      setSequences(seqData || [])

      // Load voice profile
      const { data: voiceData } = await supabase.from('voice_profiles').select('*').eq('user_id', session.user.id).maybeSingle()
      setVoiceProfile(voiceData)

      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (currentSequence) {
      loadEmails(currentSequence.id)
    }
  }, [currentSequence])

  const loadEmails = async (sequenceId: string) => {
    const { data } = await supabase.from('followup_emails').select('*').eq('sequence_id', sequenceId).order('step_number')
    setEmails(data || [])
  }

  const selectSequence = (seq: Sequence) => {
    setCurrentSequence(seq)
  }

  const generateEmail = async () => {
    if (!currentSequence) return
    setGenerating(true)
    
    try {
      const response = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_email',
          sequence_id: currentSequence.id,
          step: currentSequence.current_step,
          voice_profile_id: voiceProfile?.id
        })
      })
      
      const result = await response.json()
      if (result.email) {
        loadEmails(currentSequence.id)
        showToast('Email generated successfully!')
      }
    } catch (e: any) {
      showToast(e.message, 'error')
    }
    
    setGenerating(false)
  }

  const createSequence = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const { data } = await supabase.from('followup_sequences').insert({
      user_id: session.user.id,
      lead_name: newLead.name,
      lead_email: newLead.email,
      lead_type: newLead.type,
      lead_stage: newLead.stage,
      primary_goal: newLead.goal,
      total_steps: 6,
      current_step: 1,
      is_active: true
    }).select().single()

    if (data) {
      setSequences([data, ...sequences])
      setCurrentSequence(data)
      setShowCreateModal(false)
      setNewLead({ name: '', email: '', type: 'Individual Agent', stage: 'Warm Consideration', goal: '' })
      showToast('Follow-up sequence created!')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    showToast('Copied to clipboard!')
  }

  if (loading) return <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>Loading...</div>

  const currentEmail = currentSequence ? emails.find(e => e.step_number === currentSequence.current_step) : null
  const stepNames = ['Introduction', 'Value Proposition', 'Case Study', 'Objection Handling', 'Demo Offer', 'Close']

  return (
    <AppShell user={user}>
      <PageHeader title="Follow-Up Engine">
        <Btn variant="outline" size="sm" onClick={() => setShowCreateModal(true)}>+ New Sequence</Btn>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1,display:'flex',gap:24}}>
        {/* Left Sidebar - Sequences List */}
        <div style={{width:280,flexShrink:0}}>
          <h3 style={{fontSize:13,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:12}}>Active Sequences</h3>
          {sequences.length === 0 ? (
            <Card padding={16} style={{textAlign:'center',color:'var(--muted)'}}>
              <div style={{fontSize:13}}>No active sequences</div>
              <Btn size="sm" style={{marginTop:8}} onClick={() => setShowCreateModal(true)}>Create First</Btn>
            </Card>
          ) : (
            sequences.map(seq => (
              <div key={seq.id} onClick={() => selectSequence(seq)} style={{cursor:'pointer'}}>
                <Card padding={14} style={{marginBottom:8,border: currentSequence?.id === seq.id ? '2px solid var(--indigo)' : '1px solid var(--border)'}}>
                  <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>{seq.lead_name}</div>
                  <div style={{fontSize:12,color:'var(--muted)'}}>{seq.lead_type}</div>
                  <div style={{fontSize:12,color:'var(--muted)',marginTop:4}}>Step {seq.current_step}/{seq.total_steps}</div>
                  <div style={{marginTop:6}}>
                    <Badge variant={seq.lead_stage === 'Hot' ? 'critical' : seq.lead_stage === 'Warm Consideration' ? 'warning' : 'active'}>{seq.lead_stage}</Badge>
                  </div>
                </Card>
              </div>
            ))
          )}
        </div>

        {/* Main Content */}
        <div style={{flex:1}}>
          {currentSequence ? (
            <>
              {/* Step Progress */}
              <div style={{background:'#fff',borderRadius:10,border:'1px solid var(--border)',padding:'16px 20px',marginBottom:20,display:'flex',alignItems:'center',gap:12}}>
                <div style={{display:'flex',gap:8}}>
                  {Array.from({length: currentSequence.total_steps}, (_, i) => i + 1).map(s => {
                    const email = emails.find(e => e.step_number === s)
                    return (
                      <div key={s} style={{width:36,height:36,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:600,border:'2px solid',borderColor: s < currentSequence.current_step ? 'var(--green)' : s === currentSequence.current_step ? 'var(--indigo)' : 'var(--border)',background: s < currentSequence.current_step ? 'var(--green-l)' : s === currentSequence.current_step ? 'var(--indigo)' : 'transparent',color: s < currentSequence.current_step ? 'var(--green)' : s === currentSequence.current_step ? '#fff' : 'var(--muted)',cursor:'pointer'}} onClick={() => {}}>
                        {email ? '✓' : s}
                      </div>
                    )
                  })}
                </div>
                <div><div style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:2}}>Current Step</div><div style={{fontSize:14,fontWeight:600}}>Email {currentSequence.current_step} of {currentSequence.total_steps}: {stepNames[currentSequence.current_step - 1] || `Step ${currentSequence.current_step}`}</div></div>
              </div>

              <div style={{display:'grid',gridTemplateColumns:'1fr 310px',gap:24}}>
                <Card padding={20}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
                    <div style={{fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)'}}>
                      {currentEmail ? 'Generated Email' : 'No Email Generated'}
                    </div>
                    {currentEmail?.compliance_score && <Badge variant="active">{currentEmail.compliance_score}% Compliance</Badge>}
                  </div>
                  
                  {currentEmail ? (
                    <>
                      <div style={{fontSize:14,lineHeight:1.7}}>
                        <div style={{fontWeight:600,paddingBottom:12,borderBottom:'1px solid var(--border)',marginBottom:14}}>Subject: {currentEmail.subject}</div>
                        <div style={{marginBottom:12}}>Hi {currentSequence.lead_name.split(' ')[0]},</div>
                        <div style={{whiteSpace:'pre-wrap'}}>{currentEmail.body}</div>
                      </div>
                      <div style={{display:'flex',gap:10,marginTop:14,justifyContent:'center'}}>
                        <Btn variant="outline" size="sm" onClick={() => showToast('Edit feature coming soon')}>✏ Edit</Btn>
                        <Btn variant="outline" size="sm" onClick={generateEmail}>↺ Regenerate</Btn>
                      </div>
                      <div style={{marginTop:10,textAlign:'center'}}>
                        <Btn onClick={() => copyToClipboard(`${currentEmail.subject}\n\n${currentEmail.body}`)}>📋 Copy to Clipboard</Btn>
                      </div>
                    </>
                  ) : (
                    <div style={{padding:'40px 20px',textAlign:'center',color:'var(--muted)'}}>
                      <div style={{fontSize:24,marginBottom:8}}>📧</div>
                      <div style={{fontSize:14,fontWeight:500}}>No email generated for this step</div>
                      <div style={{fontSize:13,marginTop:4,marginBottom:16}}>Click generate to create an AI-powered follow-up email</div>
                      <Btn onClick={generateEmail} loading={generating}>Generate with AI</Btn>
                    </div>
                  )}
                </Card>

                <div>
                  <Card padding={16} style={{marginBottom:14}}>
                    <h4 style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:12}}>Lead Context</h4>
                    {[
                      {l:'Lead Type',v:currentSequence.lead_type},
                      {l:'Stage',v:currentSequence.lead_stage},
                      {l:'Primary Goal',v:currentSequence.primary_goal || 'Not specified'},
                      {l:'Email',v:currentSequence.lead_email || 'Not provided'}
                    ].map((r,i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:13,padding:'6px 0',borderBottom:i<3?'1px solid var(--border)':'none'}}>
                        <span>{r.l}</span><span style={{fontWeight:500}}>{r.v}</span>
                      </div>
                    ))}
                  </Card>
                  
                  {voiceProfile && (
                    <Card padding={16}>
                      <h4 style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:12}}>Your Voice Profile</h4>
                      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                        <div style={{width:38,height:38,borderRadius:'50%',background:'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🎙</div>
                        <div><div style={{fontSize:13,fontWeight:600}}>{voiceProfile.persona_name || 'Custom Voice'}</div><div style={{fontSize:12,color:'var(--muted)'}}>
                          {voiceProfile.tone_descriptors?.join(', ') || 'Professional tone'}
                        </div></div>
                      </div>
                      {voiceProfile.persona_traits && voiceProfile.persona_traits.length > 0 && (
                        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                          {voiceProfile.persona_traits.map((t, i) => (
                            <span key={i} style={{padding:'3px 10px',background:'var(--green-pale)',borderRadius:20,fontSize:12,color:'var(--green)'}}>✓ {t}</span>
                          ))}
                        </div>
                      )}
                    </Card>
                  )}
                </div>
              </div>
            </>
          ) : (
            <Card padding={40} style={{textAlign:'center',maxWidth:500,margin:'0 auto'}}>
              <div style={{fontSize:48,marginBottom:16}}>🎯</div>
              <h3 style={{fontSize:20,fontWeight:600,marginBottom:8}}>Select or Create a Sequence</h3>
              <p style={{fontSize:14,color:'var(--muted)',marginBottom:24}}>Choose an active follow-up sequence from the sidebar or create a new one to get started with AI-powered follow-ups.</p>
              <Btn onClick={() => setShowCreateModal(true)}>Create New Sequence</Btn>
            </Card>
          )}
        </div>
      </div>

      {/* Create Sequence Modal */}
      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="New Follow-Up Sequence">
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          <Input label="Lead Name" value={newLead.name} onChange={v => setNewLead({...newLead, name: v})} placeholder="John Smith" />
          <Input label="Lead Email" type="email" value={newLead.email} onChange={v => setNewLead({...newLead, email: v})} placeholder="john@example.com" />
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:500,color:'var(--muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>Lead Type</label>
              <select value={newLead.type} onChange={e => setNewLead({...newLead, type: e.target.value})} style={{width:'100%',padding:'10px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font-sans)',background:'#fff',outline:'none',cursor:'pointer'}}>
                <option>Individual Agent</option>
                <option>Brokerage Owner</option>
                <option>Investor</option>
                <option>Property Manager</option>
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:500,color:'var(--muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>Stage</label>
              <select value={newLead.stage} onChange={e => setNewLead({...newLead, stage: e.target.value})} style={{width:'100%',padding:'10px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font-sans)',background:'#fff',outline:'none',cursor:'pointer'}}>
                <option>Cold</option>
                <option>Warm Consideration</option>
                <option>Hot</option>
              </select>
            </div>
          </div>
          <Textarea label="Primary Goal" value={newLead.goal} onChange={v => setNewLead({...newLead, goal: v})} placeholder="What is the main objective of this follow-up?" rows={3} />
          <Btn onClick={createSequence}>Create Sequence</Btn>
        </div>
      </Modal>

      <Toast/>
    </AppShell>
  )
}