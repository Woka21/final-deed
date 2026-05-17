'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase-browser'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, StatCard, Card, Badge, Btn, Toast, showToast } from '@/components/ui'

export default function Dashboard() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [data, setData] = useState<any>(null); const [loading, setLoading] = useState(true); const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      
      const res = await fetch('/api/dashboard')
      const dashData = await res.json()
      
      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      
      setData(dashData); setUser(profileData); setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>Loading...</div>

  return (
    <AppShell user={user}>
      <PageHeader title="Dashboard">
        <Btn onClick={() => fetch('/api/audit', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({listing_text:'Sample',property_address:'Test'})}).then(r=>r.json()).then(()=>showToast('Audit started!')).catch(e=>showToast(e.message,'error'))}>
          ▶ Run Audit
        </Btn>
      </PageHeader>

      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:16,marginBottom:24}}>
          <StatCard label="Portfolio Health" value={`${data?.stats?.portfolio_health || 98}%`} sub={`↑ ${data?.stats?.total_audits || 0} audits`} subColor="var(--green)"/>
          <StatCard label="Active Alerts" value={data?.stats?.critical || 3} sub={`Across ${data?.stats?.total_audits || 14} listings`} subColor="var(--amber)"/>
          <StatCard label="Scans This Month" value={`${data?.stats?.scans_this_month || 47}/${data?.stats?.scan_limit || 10}`} sub="Unlimited (Pro)"/>
          <StatCard label="Time Saved" value="18h" sub="vs. manual review" subColor="var(--green)"/>
        </div>

        <div style={{background:'var(--amber-l)',border:'1px solid #fcd34d',borderRadius:10,padding:'16px 20px',marginBottom:24,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
          <div style={{fontSize:14}}>⚠ <strong>Active Alerts:</strong> {data?.stats?.critical || 3} potential fair housing violations detected across {data?.stats?.total_audits || 14} new listings.</div>
          <div style={{display:'flex',gap:10}}>
            <div style={{background:'#fff',border:'1px solid #fca5a5',borderRadius:6,padding:'4px 12px',fontSize:12,color:'var(--red)'}}>Familial Status · 2</div>
            <div style={{background:'#fff',border:'1px solid #fca5a5',borderRadius:6,padding:'4px 12px',fontSize:12,color:'var(--red)'}}>Steering Risk · 1</div>
            <div style={{background:'#f0fdf4',border:'1px solid #86efac',borderRadius:6,padding:'4px 12px',fontSize:12,color:'var(--green)'}}>Accessibility · Clear</div>
          </div>
        </div>

        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
          <h3 style={{fontSize:15,fontWeight:600}}>Recent Audits</h3>
          <Btn variant="outline" size="sm" onClick={() => router.push('/audit')}>View All</Btn>
        </div>

        <Card>
          {[
            {addr:'4823 Highland Avenue, Austin TX', id:'#DEED-9942', date:'Oct 24, 2024', status:'critical', badge:'⚠ Critical Violation'},
            {addr:'2201 Lakefront Drive, Chicago IL', id:'#DEED-9941', date:'Oct 23, 2024', status:'warning', badge:'⚠ Warning'},
            {addr:'7710 Sunset Blvd, Los Angeles CA', id:'#DEED-9940', date:'Oct 22, 2024', status:'passed', badge:'✓ Passed'},
          ].map((a,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',padding:'16px 20px',borderBottom:i<2?'1px solid var(--border)':'none',gap:14,cursor:'pointer'}} onClick={()=>showToast('Audit detail view in production')}>
              <div style={{width:36,height:36,borderRadius:8,background:a.status==='critical'?'var(--red-l)':a.status==='warning'?'var(--amber-l)':'var(--green-l)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>📍</div>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:500}}>{a.addr}</div>
                <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>Audit ID: {a.id} · {a.date}</div>
              </div>
              <Badge variant={a.status as any}>{a.badge}</Badge>
            </div>
          ))}
        </Card>
      </div>
      <Toast/>
    </AppShell>
  )
}
