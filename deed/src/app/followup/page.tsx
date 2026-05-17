'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function FollowUpEngine() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)
  const [step, setStep] = useState(2)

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
      <PageHeader title="Follow-Up Engine">
        <Btn variant="outline" size="sm" onClick={()=>showToast('Analytics loaded')}>Analytics</Btn>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{background:'#fff',borderRadius:10,border:'1px solid var(--border)',padding:'16px 20px',marginBottom:20,display:'flex',alignItems:'center',gap:12}}>
          <div style={{display:'flex',gap:8}}>
            {[1,2,3,4,5,6].map(s=>(
              <div key={s} onClick={()=>setStep(s)} style={{width:36,height:36,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:600,border:'2px solid',borderColor:s<step?'var(--green)':s===step?'var(--indigo)':'var(--border)',background:s<step?'var(--green-l)':s===step?'var(--indigo)':'transparent',color:s<step?'var(--green)':s===step?'#fff':'var(--muted)',cursor:'pointer'}}>{s}</div>
            ))}
          </div>
          <div><div style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:2}}>Current Step</div><div style={{fontSize:14,fontWeight:600}}>Email {step} of 6: Value Proposition</div></div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 310px',gap:24}}>
          <Card padding={20}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
              <div style={{fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)'}}>AI-Generated Draft</div>
              <Badge variant="active">98% Compliance Score</Badge>
            </div>
            <div style={{fontSize:14,lineHeight:1.7}}>
              <div style={{fontWeight:600,paddingBottom:12,borderBottom:'1px solid var(--border)',marginBottom:14}}>Subject: Checking in — Deed compliance update</div>
              <div style={{marginBottom:12}}>Hi John,</div>
              <div style={{marginBottom:12}}>Just wanted to check in after our last conversation. I was looking over your current portfolio data and noticed a few compliance markers that DEED could help tighten up before the next audit cycle.</div>
              <div style={{marginBottom:12}}>No pressure at all, but I've put together a brief summary of how our automated audit history tool would handle your current documentation workflow. It's designed to give you that cognitive breathing room we talked about.</div>
              <div>Would you be open to a 10-minute walkthrough next Tuesday?</div>
              <div style={{marginTop:12}}>Best,<br/>Alex</div>
            </div>
            <div style={{display:'flex',gap:10,marginTop:14,justifyContent:'center'}}>
              <Btn variant="outline" size="sm">✏ Edit Before Copying</Btn>
              <Btn variant="outline" size="sm">↺ Regenerate</Btn>
            </div>
            <div style={{marginTop:10,textAlign:'center'}}>
              <Btn onClick={()=>{navigator.clipboard.writeText('Hi John, Just wanted to check in...');showToast('Email copied!')}}>📋 Copy to Clipboard</Btn>
            </div>
          </Card>

          <div>
            <Card padding={16} style={{marginBottom:14}}>
              <h4 style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:12}}>Lead Context</h4>
              {[{l:'Lead Type',v:'Brokerage Owner'},{l:'Stage',v:'Warm Consideration'},{l:'Primary Goal',v:'Audit Risk Mitigation'}].map((r,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:13,padding:'6px 0',borderBottom:i<2?'1px solid var(--border)':'none'}}>
                  <span>{r.l}</span><span style={{fontWeight:500}}>{r.v}</span>
                </div>
              ))}
            </Card>
            <Card padding={16}>
              <h4 style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',marginBottom:12}}>Agent Voice Profile</h4>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <div style={{width:38,height:38,borderRadius:'50%',background:'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🎙</div>
                <div><div style={{fontSize:13,fontWeight:600}}>"The Digital Auditor"</div><div style={{fontSize:12,color:'var(--muted)'}}>Professional, Institutional</div></div>
              </div>
              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                {['✓ No Tech-Bro jargon','✓ Mathematical harmony'].map(t=>(
                  <span key={t} style={{padding:'3px 10px',background:'var(--green-pale)',borderRadius:20,fontSize:12,color:'var(--green)'}}>{t}</span>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
      <Toast/>
    </AppShell>
  )
}