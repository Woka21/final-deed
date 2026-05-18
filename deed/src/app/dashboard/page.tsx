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

  // Get recent audits from real data
  const recentAudits = data?.audits || []
  
  // Get active violations from recent audits
  const activeViolations = recentAudits.filter(a => a.status === 'critical' || a.status === 'warning')
  const violationCategories = new Map<string, number>()
  recentAudits.forEach(audit => {
    if (audit.violations && Array.isArray(audit.violations)) {
      audit.violations.forEach((v: any) => {
        const cat = v.category || 'other'
        violationCategories.set(cat, (violationCategories.get(cat) || 0) + 1)
      })
    }
  })

  return (
    <AppShell user={user}>
      <PageHeader title="Dashboard">
        <Btn onClick={() => router.push('/audit')}>
          ▶ Run Audit
        </Btn>
      </PageHeader>

      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:16,marginBottom:24}}>
          <StatCard label="Portfolio Health" value={`${data?.stats?.portfolio_health || 0}%`} sub={`${data?.stats?.total_audits || 0} total audits`} subColor={data?.stats?.portfolio_health && data.stats.portfolio_health > 80 ? 'var(--green)' : 'var(--amber)'}/>
          <StatCard label="Active Alerts" value={data?.stats?.critical || 0} sub={`Across ${data?.stats?.total_audits || 0} listings`} subColor={data?.stats?.critical && data.stats.critical > 0 ? 'var(--amber)' : 'var(--green)'}/>
          <StatCard label="Scans This Month" value={`${data?.stats?.scans_this_month || 0}/${data?.stats?.scan_limit || 10}`} sub={data?.stats?.plan === 'pro' || data?.stats?.plan === 'agency' ? 'Unlimited (Pro)' : 'Free Tier'} subColor={data?.stats?.scans_this_month && data.stats.scans_this_month >= data.stats.scan_limit ? 'var(--red)' : 'var(--green)'}/>
          <StatCard label="Compliance Rate" value={`${data?.stats?.passed || 0}/${data?.stats?.total_audits || 0}`} sub="Passed audits" subColor="var(--green)"/>
        </div>

        {activeViolations.length > 0 && (
          <div style={{background:'var(--amber-l)',border:'1px solid #fcd34d',borderRadius:10,padding:'16px 20px',marginBottom:24,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
            <div style={{fontSize:14}}>⚠ <strong>Active Alerts:</strong> {activeViolations.length} potential fair housing violations detected.</div>
            <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
              {Array.from(violationCategories.entries()).slice(0, 3).map(([cat, count]) => (
                <div key={cat} style={{background:'#fff',border:'1px solid #fca5a5',borderRadius:6,padding:'4px 12px',fontSize:12,color:'var(--red)'}}>
                  {cat.replace(/_/g, ' ')} · {count}
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
          <h3 style={{fontSize:15,fontWeight:600}}>Recent Audits</h3>
          <Btn variant="outline" size="sm" onClick={() => router.push('/audit')}>View All</Btn>
        </div>

        <Card>
          {recentAudits.length === 0 ? (
            <div style={{padding:'40px 20px',textAlign:'center',color:'var(--muted)'}}>
              <div style={{fontSize:24,marginBottom:8}}>📋</div>
              <div style={{fontSize:14,fontWeight:500}}>No audits yet</div>
              <div style={{fontSize:13,marginTop:4}}>Run your first compliance audit to get started</div>
            </div>
          ) : (
            recentAudits.slice(0, 5).map((a: any, i: number) => (
              <div key={a.id} style={{display:'flex',alignItems:'center',padding:'16px 20px',borderBottom:i < 4 ? '1px solid var(--border)' : 'none',gap:14,cursor:'pointer'}} onClick={() => router.push(`/audit?id=${a.id}`)}>
                <div style={{width:36,height:36,borderRadius:8,background:a.status==='critical'?'var(--red-l)':a.status==='warning'?'var(--amber-l)':a.status==='passed'?'var(--green-l)':'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>
                  {a.status === 'critical' ? '⚠' : a.status === 'warning' ? '!' : a.status === 'passed' ? '✓' : '⏳'}
                </div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:500}}>{a.property_address || 'Untitled Audit'}</div>
                  <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>
                    {a.id ? `#${a.id.slice(0, 8).toUpperCase()}` : ''} · {a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                    {a.risk_score !== null && a.risk_score !== undefined && ` · Risk: ${a.risk_score}%`}
                  </div>
                </div>
                <Badge variant={a.status === 'critical' ? 'critical' : a.status === 'warning' ? 'warning' : a.status === 'passed' ? 'pass' : 'active'}>
                  {a.status === 'critical' ? 'Critical' : a.status === 'warning' ? 'Warning' : a.status === 'passed' ? 'Passed' : 'Pending'}
                </Badge>
              </div>
            ))
          )}
        </Card>
      </div>
      <Toast/>
    </AppShell>
  )
}
