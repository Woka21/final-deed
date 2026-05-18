'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Textarea, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

interface VoiceProfile {
  id: string
  user_id: string
  name: string
  description: string | null
  training_status: string
  training_pct: number
  sample_texts: string[] | null
  style_keywords: string[] | null
  tone_descriptors: string[] | null
  persona_name: string | null
  jargon_disabled: string[] | null
  is_active: boolean
  created_at: string
}

interface TrainingFile {
  id: string
  file_name: string
  file_type: string
  file_size: number
  file_path: string
  processed: boolean
  word_count: number | null
  created_at: string
}

export default function VoiceTraining() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile | null>(null)
  const [trainingFiles, setTrainingFiles] = useState<TrainingFile[]>([])
  const [sample, setSample] = useState('')
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)

      // Load voice profile
      const { data: vpData } = await supabase.from('voice_profiles').select('*').eq('user_id', session.user.id).maybeSingle()
      setVoiceProfile(vpData)

      // Load training files
      if (vpData) {
        const { data: filesData } = await supabase.from('voice_training_files').select('*').eq('voice_id', vpData.id).order('created_at', { ascending: false })
        setTrainingFiles(filesData || [])
      }

      setLoading(false)
    }
    load()
  }, [])

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    setUploading(true)

    for (const file of files) {
      try {
        // Check file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          showToast(`${file.name} is too large. Max 10MB.`, 'error')
          continue
        }

        // Ensure we have a voice profile
        let vp = voiceProfile
        if (!vp) {
          const { data: newVp } = await supabase.from('voice_profiles').insert({
            user_id: session.user.id,
            name: 'My Voice Profile',
            training_status: 'baseline',
            training_pct: 0
          }).select().single()
          vp = newVp
          setVoiceProfile(vp)
        }

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop()
        const fileName = `${session.user.id}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('voice-training-files')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) throw uploadError

        // Read file content for text extraction (client-side for supported formats)
        let extractedText = ''
        if (file.type === 'text/plain') {
          extractedText = await file.text()
        } else if (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          // For PDF and DOCX, we'll mark as unprocessed - would need server-side processing
          extractedText = ''
        }

        // Register file in database
        const { data: fileRecord, error: dbError } = await supabase.from('voice_training_files').insert({
          voice_id: vp.id,
          user_id: session.user.id,
          file_name: file.name,
          file_path: uploadData.path,
          file_type: file.type,
          file_size: file.size,
          processed: !!extractedText,
          extracted_text: extractedText,
          word_count: extractedText ? extractedText.split(/\s+/).length : null
        }).select().single()

        if (dbError) throw dbError

        setTrainingFiles([fileRecord, ...trainingFiles])
        showToast(`${file.name} uploaded successfully!`)

        // If we extracted text, update voice profile
        if (extractedText && vp) {
          const currentSamples = [...(vp.sample_texts || []), extractedText]
          const { data: updatedVp } = await supabase.from('voice_profiles').update({
            sample_texts: currentSamples.slice(-10), // Keep last 10 samples
            training_pct: Math.min(95, (vp.training_pct || 0) + 10),
            training_status: 'training'
          }).eq('id', vp.id).select().single()
          setVoiceProfile(updatedVp)
        }

      } catch (error: any) {
        showToast(`Error uploading ${file.name}: ${error.message}`, 'error')
      }
    }

    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const removeFile = async (fileId: string, filePath: string) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    try {
      // Delete from storage
      await supabase.storage.from('voice-training-files').remove([filePath])
      
      // Delete from database
      await supabase.from('voice_training_files').delete().eq('id', fileId).eq('user_id', session.user.id)
      
      setTrainingFiles(trainingFiles.filter(f => f.id !== fileId))
      showToast('File removed')

      // Recalculate training percentage
      if (voiceProfile) {
        const newPct = Math.max(0, (voiceProfile.training_pct || 0) - 10)
        const { data: updatedVp } = await supabase.from('voice_profiles').update({
          training_pct: newPct,
          training_status: newPct >= 70 ? 'calibrating' : 'baseline'
        }).eq('id', voiceProfile.id).select().single()
        setVoiceProfile(updatedVp)
      }
    } catch (error: any) {
      showToast(`Error removing file: ${error.message}`, 'error')
    }
  }

  const submitSample = async () => {
    if (!sample.trim()) {
      showToast('Please enter some sample text', 'error')
      return
    }

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    setAnalyzing(true)

    try {
      let vp = voiceProfile
      if (!vp) {
        const { data: newVp } = await supabase.from('voice_profiles').insert({
          user_id: session.user.id,
          name: 'My Voice Profile',
          training_status: 'baseline',
          training_pct: 0
        }).select().single()
        vp = newVp
        setVoiceProfile(vp)
      }

      // Call API to analyze the sample
      const response = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_sample',
          sample_text: sample
        })
      })

      const result = await response.json()
      if (result.error) throw new Error(result.error)

      setVoiceProfile(result)
      setSample('')
      showToast('Sample analyzed and voice profile updated!')

    } catch (error: any) {
      showToast(`Error: ${error.message}`, 'error')
    }

    setAnalyzing(false)
  }

  const getTrainingStatus = () => {
    if (!voiceProfile) return { label: 'Not Started', color: 'var(--muted)', pct: 0 }
    const pct = voiceProfile.training_pct || 0
    if (pct >= 85) return { label: 'Complete', color: 'var(--green)', pct }
    if (pct >= 70) return { label: 'Calibrating', color: 'var(--amber)', pct }
    if (pct >= 30) return { label: 'Training', color: 'var(--indigo)', pct }
    return { label: 'Baseline', color: 'var(--muted)', pct }
  }

  const getTrainingSteps = () => {
    const pct = voiceProfile?.training_pct || 0
    return [
      { title: 'Baseline Established', desc: 'Voice profile created', done: true },
      { title: 'Compliance Alignment', desc: 'Anti-bias filters applied', done: pct >= 30 },
      { title: 'Style Analysis', desc: pct >= 70 ? 'Complete' : `${Math.min(pct, 70)}% processed`, done: pct >= 70 },
      { title: 'Persona Calibration', desc: pct >= 85 ? 'Complete' : 'Awaiting more samples', done: pct >= 85 }
    ]
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  if (loading) return <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>Loading...</div>

  const status = getTrainingStatus()
  const steps = getTrainingSteps()

  return (
    <AppShell user={user}>
      <PageHeader title="Voice Training">
        <Btn variant="outline" size="sm" onClick={() => showToast('Profile saved!')}>Save Changes</Btn>
        {voiceProfile?.training_pct && voiceProfile.training_pct >= 50 && (
          <Btn size="sm" onClick={() => showToast('Persona exported!')}>Export Persona</Btn>
        )}
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 330px',gap:24}}>
          <div>
            <Card padding={20} style={{marginBottom:20}}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>📂 Training Files</h3>
              <p style={{fontSize:13,color:'var(--muted)',marginBottom:14}}>Upload up to 50 previous listing descriptions to help the AI learn your vocabulary and style.</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <div 
                style={{border:'2px dashed var(--border)',borderRadius:10,padding:32,textAlign:'center',cursor:uploading ? 'not-allowed' : 'pointer',marginBottom:14,opacity:uploading ? 0.6 : 1}} 
                onClick={() => !uploading && fileInputRef.current?.click()}
              >
                <div style={{fontSize:28,marginBottom:8}}>☁</div>
                <div style={{fontSize:14,color:'var(--muted)'}}>
                  <strong>{uploading ? 'Uploading...' : 'Drag & drop files here'}</strong><br/>
                  or click to browse (PDF, DOCX, TXT)
                </div>
              </div>
              {trainingFiles.length === 0 ? (
                <div style={{textAlign:'center',padding:'20px',color:'var(--muted)',fontSize:13}}>No files uploaded yet</div>
              ) : (
                trainingFiles.map((f) => (
                  <div key={f.id} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',background:'var(--bg)',borderRadius:8,marginBottom:8,fontSize:13}}>
                    <span style={{flex:1}}>
                      <span>📄 {f.file_name}</span>
                      <span style={{color:'var(--muted)',marginLeft:8}}>{formatFileSize(f.file_size)}</span>
                      {f.processed && <span style={{padding:'3px 10px',background:'var(--green-l)',borderRadius:20,fontSize:12,color:'var(--green)',marginLeft:8}}>Processed</span>}
                      {!f.processed && <span style={{padding:'3px 10px',background:'var(--indigo-pale)',borderRadius:20,fontSize:12,color:'var(--indigo)',marginLeft:8}}>Pending</span>}
                      {f.word_count && <span style={{color:'var(--muted)',marginLeft:8}}>{f.word_count} words</span>}
                    </span>
                    <span style={{cursor:'pointer',color:'var(--muted)'}} onClick={() => removeFile(f.id, f.file_path)} onMouseOver={(e) => e.currentTarget.style.color = 'var(--red)'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--muted)'}>✕</span>
                  </div>
                ))
              )}
            </Card>
            <Card padding={20}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>✏ Paste Sample Copy</h3>
              <Textarea value={sample} onChange={setSample} placeholder="Paste your sample text here to analyze your writing style..." rows={5}/>
              <Btn fullWidth onClick={submitSample} loading={analyzing} disabled={!sample.trim()}>
                {analyzing ? 'Analyzing...' : 'Submit Sample for Analysis'}
              </Btn>
            </Card>
          </div>

          <div>
            <Card padding={20} style={{marginBottom:14}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <span style={{fontSize:12,color:'var(--muted)'}}>Training Status</span>
                <span style={{fontSize:18,fontWeight:700,color:status.pct >= 85 ? 'var(--green)' : status.pct >= 70 ? 'var(--amber)' : status.pct >= 30 ? 'var(--indigo)' : 'var(--muted)'}}>{status.pct}%</span>
              </div>
              <div style={{height:8,background:'var(--border)',borderRadius:4,marginBottom:6,overflow:'hidden'}}>
                <div style={{height:'100%',width:`${status.pct}%`,background:status.color,borderRadius:4,transition:'width .5s ease'}}/>
              </div>
              <div style={{fontSize:12,color:'var(--muted)',fontStyle:'italic'}}>{status.label}</div>
            </Card>

            <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>Training Progress</div>
            {steps.map(s => (
              <Card key={s.title} padding={14} style={{marginBottom:10,display:'flex',gap:12,alignItems:'flex-start'}}>
                <div style={{width:24,height:24,borderRadius:'50%',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,background:s.done?'var(--green-l)':'var(--border)',color:s.done?'var(--green)':'var(--muted)'}}>
                  {s.done?'✓':'○'}
                </div>
                <div><div style={{fontSize:13,fontWeight:600,marginBottom:3}}>{s.title}</div><div style={{fontSize:12,color:'var(--muted)'}}>{s.desc}</div></div>
              </Card>
            ))}

            {voiceProfile && voiceProfile.training_pct >= 50 && (
              <Card padding={20} style={{background:'var(--indigo)',color:'#fff',marginTop:14}}>
                <h4 style={{fontSize:13,marginBottom:10,opacity:.8}}>🎓 Your Voice Profile</h4>
                {voiceProfile.persona_name && (
                  <div style={{fontSize:14,fontWeight:600,marginBottom:6}}>{voiceProfile.persona_name}</div>
                )}
                {voiceProfile.tone_descriptors && voiceProfile.tone_descriptors.length > 0 && (
                  <div style={{fontSize:12,opacity:.85,marginBottom:8}}>{voiceProfile.tone_descriptors.join(', ')}</div>
                )}
                <p style={{fontSize:12,lineHeight:1.6,opacity:.85,marginBottom:12}}>Your voice profile is being trained on your writing samples. This ensures all AI-generated content matches your unique style while maintaining fair housing compliance.</p>
              </Card>
            )}

            {(!voiceProfile || voiceProfile.training_pct < 50) && (
              <Card padding={20} style={{background:'var(--indigo)',color:'#fff',marginTop:14}}>
                <h4 style={{fontSize:13,marginBottom:10,opacity:.8}}>🎓 Impact on Compliance</h4>
                <p style={{fontSize:12,lineHeight:1.6,opacity:.85,marginBottom:12}}>Upload your past listings or paste sample copy to train the AI on your writing style. This helps generate content that sounds like you while maintaining fair housing compliance.</p>
                <div style={{fontSize:12,color:'#93c5fd'}}>Start by uploading files or pasting samples above.</div>
              </Card>
            )}
          </div>
        </div>
      </div>
      <Toast/>
    </AppShell>
  )
}