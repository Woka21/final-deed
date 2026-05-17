'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Input, Card, Btn, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function Settings() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null); const [tab, setTab] = useState('profile')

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
      <PageHeader title="Settings"/>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'inline-flex',background:'#fff',borderRadius:10,padding:4,border:'1px solid var(--border)',marginBottom:24}}>
          {['profile','notifications','integrations','security'].map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{padding:'8px 18px',borderRadius:7,fontSize:13,fontWeight:500,background:tab===t?'var(--indigo)':'transparent',color:tab===t?'#fff':'var(--muted)',border:'none',cursor:'pointer',transition:'all .15s',fontFamily:'var(--font-sans)'}}>
              {t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <>
            <Card padding={24} style={{marginBottom:20}}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Profile Information</h3>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                <Input label="Full Name" value={user?.full_name || ''} onChange={()=>{}} placeholder="John Doe"/>
                <Input label="Title" value={user?.title || ''} onChange={()=>{}} placeholder="Principal Broker"/>
                <Input label="Work Email" type="email" value={user?.email || ''} onChange={()=>{}} placeholder="marcus@thorne-realty.com"/>
                <Input label="Phone" value={user?.phone || ''} onChange={()=>{}} placeholder="+1 (512) 555-0182"/>
                <div style={{gridColumn:'1 / -1'}}>
                  <Input label="Brokerage Name" value={user?.brokerage_name || ''} onChange={()=>{}} placeholder="Thorne Realty Group"/>
                </div>
              </div>
              <Btn onClick={()=>showToast('Profile updated!')}>Save Changes</Btn>
            </Card>
            <Card padding={24}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Default Compliance Settings</h3>
              <div style={{display:'flex',flexDirection:'column',gap:14,marginBottom:16}}>
                {[{l:'Auto-scan all new listings on save',v:true},{l:'Block publishing on critical violations',v:true},{l:'Require manual approval for all AI-generated content',v:false},{l:'Enable Slack alerts for new violations',v:true}].map(s=>(
                  <label key={s.l} style={{display:'flex',alignItems:'center',gap:8,fontSize:13,cursor:'pointer'}}>
                    <input type="checkbox" defaultChecked={s.v} style={{cursor:'pointer'}}/>
                    {s.l}
                  </label>
                ))}
              </div>
              <Btn onClick={()=>showToast('Settings saved!')}>Save Preferences</Btn>
            </Card>
          </>
        )}

        {tab === 'notifications' && (
          <Card padding={24}>
            <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Notification Preferences</h3>
            <div style={{display:'flex',flexDirection:'column',gap:14,marginBottom:16}}>
              {[{l:'Email on Critical Violations',v:true},{l:'Daily Compliance Summary',v:true},{l:'Weekly Portfolio Report',v:false},{l:'Slack DM for new audit results',v:true},{l:'SMS alerts for critical issues',v:false}].map(n=>(
                <label key={n.l} style={{display:'flex',alignItems:'center',gap:8,fontSize:13,cursor:'pointer'}}>
                  <input type="checkbox" defaultChecked={n.v} style={{cursor:'pointer'}}/>
                  {n.l}
                </label>
              ))}
            </div>
            <Btn onClick={()=>showToast('Notifications saved!')}>Save</Btn>
          </Card>
        )}

        {tab === 'integrations' && (
          <Card padding={24}>
            <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Integrations</h3>
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              {[{name:'Slack',desc:'Get violation alerts in your workspace',status:true},{name:'MLS / Zillow',desc:'Auto-import listings for compliance check',status:false},{name:'Google Analytics',desc:'Track compliance impact on engagement',status:false}].map(i=>(
                <div key={i.name} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:14,border:'1px solid var(--border)',borderRadius:8}}>
                  <div><div style={{fontWeight:600,fontSize:14}}>{i.name}</div><div style={{fontSize:12,color:'var(--muted)'}}>{i.desc}</div></div>
                  <Btn size="sm" variant={i.status?'success':'outline'} onClick={()=>showToast(i.name+' '+(i.status?'connected':'connecting')+'!')}>
                    {i.status?'Connected':'Connect'}
                  </Btn>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'security' && (
          <>
            <Card padding={24} style={{marginBottom:20}}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Security Settings</h3>
              <Input label="Current Password" type="password" placeholder="••••••••••••"/>
              <Input label="New Password" type="password" placeholder="••••••••••••"/>
              <Input label="Confirm New Password" type="password" placeholder="••••••••••••"/>
              <Btn onClick={()=>showToast('Password updated!')}>Update Password</Btn>
            </Card>
            <Card padding={24}>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:18,paddingBottom:12,borderBottom:'1px solid var(--border)'}}>Two-Factor Authentication</h3>
              <p style={{fontSize:14,color:'var(--muted)',marginBottom:16}}>Add an extra layer of security to your account using an authenticator app.</p>
              <Btn variant="outline" onClick={()=>showToast('2FA setup email sent!')}>Enable 2FA</Btn>
            </Card>
          </>
        )}
      </div>
      <Toast/>
    </AppShell>
  )
}