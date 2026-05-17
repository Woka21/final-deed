'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Textarea, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function VoiceTraining() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null); const [files, setFiles] = useState<string[]>(['Summer_Collection_2023.pdf','Downtown_Loft_Copy.docx']); const [sample, setSample] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)
    }
    load()
  }, [])

  return (
    <AppShell user={user}>
      <PageHeader title="Voice Training">
        <Btn variant="outline" size="sm" onClick={()=>showToast('Changes saved!')}>Save Changes</Btn>
        <Btn size="sm" onClick={()=>showToast('Persona exported!')}>Export Persona</Btn>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 330px',gap:24}}>
          <div>
            <Card padding={20} style={{marginBottom:20}}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>📂 Past Listings</h3>
              <p style={{fontSize:13,color:'var(--muted)',marginBottom:14}}>Upload up to 50 previous listing descriptions to help the AI learn your vocabulary and style.</p>
              <div style={{border:'2px dashed var(--border)',borderRadius:10,padding:32,textAlign:'center',cursor:'pointer',marginBottom:14}} onClick={()=>{setFiles([...files,'NewFile.pdf']);showToast('File uploaded!')}}>
                <div style={{fontSize:28,marginBottom:8}}>☁</div>
                <div style={{fontSize:14,color:'var(--muted)'}}><strong>Drag & drop files here</strong><br/>or click to browse</div>
              </div>
              {files.map((f,i)=>(
                <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',background:'var(--bg)',borderRadius:8,marginBottom:8,fontSize:13}}>
                  <span>📄 {f}</span><span style={{marginLeft:'auto',cursor:'pointer',color:'var(--muted)'}} onClick={()=>{setFiles(files.filter((_,j)=>j!==i));showToast('File removed')}}>✕</span>
                </div>
              ))}
            </Card>
            <Card padding={20}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>✏ Paste Sample Copy</h3>
              <Textarea value={sample} onChange={setSample} placeholder="Paste your sample text here..." rows={5}/>
              <Btn fullWidth onClick={()=>{setSample('');showToast('Sample submitted for training!')}}>Submit Sample</Btn>
            </Card>
          </div>

          <div>
            <Card padding={20} style={{marginBottom:14}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <span style={{fontSize:12,color:'var(--muted)'}}>Current Status</span>
                <span style={{fontSize:18,fontWeight:700,color:'var(--green)'}}>85% Trained</span>
              </div>
              <div style={{height:8,background:'var(--border)',borderRadius:4,marginBottom:6,overflow:'hidden'}}>
                <div style={{height:'100%',width:'85%',background:'var(--green)',borderRadius:4}}/>
              </div>
              <div style={{fontSize:12,color:'var(--muted)',fontStyle:'italic'}}>Optimization required for "Persona Calibration" phase.</div>
            </Card>

            <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>≋ Training Progress</div>
            {[{title:'Baseline Establishing',desc:'Processed 5,000+ keywords from your history.',done:true},{title:'Compliance Alignment',desc:'Anti-bias filters applied and cross-referenced.',done:true},{title:'Persona Calibration',desc:'Awaiting more sample copy to refine adjectives.',done:false}].map(s=>(
              <Card key={s.title} padding={14} style={{marginBottom:10,display:'flex',gap:12,alignItems:'flex-start'}}>
                <div style={{width:24,height:24,borderRadius:'50%',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,background:s.done?'var(--green-l)':'var(--border)',color:s.done?'var(--green)':'var(--muted)'}}>
                  {s.done?'✓':'○'}
                </div>
                <div><div style={{fontSize:13,fontWeight:600,marginBottom:3}}>{s.title}</div><div style={{fontSize:12,color:'var(--muted)'}}>{s.desc}</div></div>
              </Card>
            ))}

            <Card padding={20} style={{background:'var(--indigo)',color:'#fff',marginTop:14}}>
              <h4 style={{fontSize:13,marginBottom:10,opacity:.8}}>🎓 Impact on Compliance</h4>
              <p style={{fontSize:12,lineHeight:1.6,opacity:.85,marginBottom:12}}>Our LLM uses a specialized 'Legal-Layer' that monitors your training data. By providing high-quality, compliant past listings, the AI builds a safe linguistic boundary.</p>
              <div style={{fontSize:12,color:'#93c5fd',cursor:'pointer'}}>Read Technical Whitepaper →</div>
            </Card>
          </div>
        </div>
      </div>
      <Toast/>
    </AppShell>
  )
}