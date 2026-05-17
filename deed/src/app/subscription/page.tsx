'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function Subscription() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)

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
      <PageHeader title="Subscription & Billing"/>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 260px',gap:20,marginBottom:24}}>
          <Card padding={24}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16}}>
              <div><div style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)'}}>Current Subscription</div><div style={{fontSize:22,fontWeight:700,color:'var(--indigo)',marginTop:4}}>Free Tier</div></div>
              <Badge variant="active">Active</Badge>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6}}><span>Usage: 3/10 scans used</span><span>30% capacity</span></div>
              <div style={{height:8,background:'var(--border)',borderRadius:4,overflow:'hidden'}}>
                <div style={{height:'100%',width:'30%',background:'var(--indigo)',borderRadius:4}}/>
              </div>
            </div>
            <div style={{fontSize:13,color:'var(--muted)',fontStyle:'italic'}}>Your limit resets in 12 days.</div>
            <a href="#" style={{color:'var(--indigo)',fontSize:13,cursor:'pointer',display:'block',marginTop:10}}>View Usage Details ›</a>
          </Card>
          <Card padding={24} style={{background:'var(--indigo)',color:'#fff'}}>
            <h3 style={{fontSize:18,fontWeight:700,marginBottom:8}}>✦ Scale Up</h3>
            <p style={{fontSize:13,opacity:.85,marginBottom:14}}>Unlock unlimited audits and real-time risk reporting.</p>
            <Btn style={{background:'#fff',color:'var(--indigo)',width:'100%',fontWeight:600}} onClick={()=>showToast('Checkout session created')}>Compare Plans</Btn>
          </Card>
        </div>

        <h3 style={{fontSize:16,fontWeight:700,marginBottom:16}}>Select a Plan</h3>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
          {[{icon:'🚀',name:'Pro',price:'$29',desc:'Best for individual brokers and small offices',features:['Unlimited Document Scans','Exportable Audit PDF Reports','Email & Slack Alerts']},{icon:'🏢',name:'Agency',price:'Custom',desc:'For large brokerages needing custom workflows',features:['Everything in Pro','Multi-seat User Management','Dedicated Account Manager']}].map(p=>(
            <Card key={p.name} padding={24}>
              <div style={{fontSize:22,marginBottom:8}}>{p.icon}</div>
              <div style={{fontFamily:'var(--font-serif)',fontSize:28,color:'var(--indigo)'}}>
                {p.price}<span style={{fontSize:14,color:'var(--muted)',fontFamily:'var(--font-sans)'}}>/mo</span>
              </div>
              <h3 style={{fontSize:15,margin:'8px 0 4px'}}>{p.name} Plan</h3>
              <p style={{fontSize:13,color:'var(--muted)',marginBottom:10}}>{p.desc}</p>
              <ul style={{listStyle:'none',margin:'12px 0'}}>
                {p.features.map(f=>(
                  <li key={f} style={{fontSize:13,padding:'6px 0',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:8}}>
                    <span style={{color:'var(--green)',fontWeight:700}}>✓</span>{f}
                  </li>
                ))}
              </ul>
              <Btn fullWidth variant="outline" onClick={()=>showToast(p.name+' upgrade initiated')}>
                {p.name === 'Pro' ? 'Upgrade to Pro' : 'Contact Sales'}
              </Btn>
            </Card>
          ))}
        </div>

        <h3 style={{fontSize:16,fontWeight:700,marginBottom:14,textAlign:'center'}}>Compare All Features</h3>
        <Card padding={0} style={{marginBottom:24,overflow:'hidden'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{background:'var(--bg)'}}>
              <th style={{padding:'12px 16px',fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',textAlign:'left'}}>Feature</th>
              <th style={{padding:'12px 16px',fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',textAlign:'center'}}>Free</th>
              <th style={{padding:'12px 16px',fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',textAlign:'center'}}>Pro</th>
              <th style={{padding:'12px 16px',fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)',textAlign:'center'}}>Agency</th>
            </tr></thead>
            <tbody>
              {[{f:'Monthly Scans',v:['10','Unlimited','Unlimited']},{f:'Audit History',v:['30 Days','1 Year','Forever']},{f:'Team Collaboration',v:['—','—','Yes']},{f:'API Access',v:['—','Read-only','Full CRUD']},{f:'SSO Integration',v:['—','—','Yes']}].map(r=>(
                <tr key={r.f} style={{borderTop:'1px solid var(--border)'}}>
                  <td style={{padding:'14px 16px',fontSize:14}}>{r.f}</td>
                  {r.v.map((val,i)=><td key={i} style={{padding:'14px 16px',fontSize:14,textAlign:'center',borderTop:'1px solid var(--border)'}}>
                    {val==='Unlimited'||val==='Yes'||val==='Full CRUD'?<strong>{val}</strong>:val}
                  </td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <h3 style={{fontSize:16,fontWeight:700}}>Billing History</h3>
          <Btn variant="outline" size="sm" onClick={()=>showToast('All invoices downloaded!')}>⬇ Download All</Btn>
        </div>
        <Card padding={0} style={{overflow:'hidden'}}>
          {[{num:'#DEED-2024-001',date:'October 12, 2024',amt:'$0.00'},{num:'#DEED-2024-000',date:'September 12, 2024',amt:'$0.00'}].map((inv,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',padding:'16px 20px',borderBottom:i===0?'1px solid var(--border)':'none',gap:12}}>
              <div style={{width:36,height:36,borderRadius:8,background:'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>🧾</div>
              <div style={{flex:1}}><div style={{fontSize:14,fontWeight:500}}>Invoice {inv.num}</div><div style={{fontSize:12,color:'var(--muted)'}}>{inv.date}</div></div>
              <div style={{fontWeight:600}}>{inv.amt}</div>
              <Btn size="sm" variant="outline" onClick={()=>showToast('Invoice downloaded!')}>⬇</Btn>
            </div>
          ))}
        </Card>
      </div>
      <Toast/>
    </AppShell>
  )
}