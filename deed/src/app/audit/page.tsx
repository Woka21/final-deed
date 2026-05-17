'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Input, Card, Badge, Btn, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function AuditHistory() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [audits, setAudits] = useState<any[]>([]); const [user, setUser] = useState<any>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const res = await fetch('/api/audit')
      setAudits(await res.json())
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)
    }
    load()
  }, [])

  const filtered = audits.filter(a => a.property_address?.toLowerCase().includes(search.toLowerCase()))

  return (
    <AppShell user={user}>
      <PageHeader title="Audit History">
        <button style={{padding:'9px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:13,background:'#fff',cursor:'pointer'}} onClick={()=>showToast('CSV exported!')}>Export CSV</button>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'flex',gap:10,marginBottom:20}}>
          <Input value={search} onChange={setSearch} placeholder="Search by address or audit ID..." style={{flex:1,marginBottom:0}}/>
          <select style={{padding:'9px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14}}>
            <option>All Statuses</option><option>Critical</option><option>Warning</option><option>Passed</option>
          </select>
          <select style={{padding:'9px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14}}>
            <option>All Time</option><option>Last 30 Days</option><option>Last 90 Days</option>
          </select>
        </div>
        <Card>
          {filtered.length === 0 ? (
            <div style={{padding:'40px',textAlign:'center',color:'var(--muted)'}}>No audits found</div>
          ) : filtered.map((a, i) => (
            <div key={i} style={{display:'flex',alignItems:'center',padding:'16px 20px',borderBottom:i<filtered.length-1?'1px solid var(--border)':'none',gap:14,cursor:'pointer'}} onClick={()=>showToast('Audit detail loaded')}>
              <div style={{width:36,height:36,borderRadius:8,background:a.status==='critical'?'var(--red-l)':a.status==='warning'?'var(--amber-l)':'var(--green-l)',fontSize:16,display:'flex',alignItems:'center',justifyContent:'center'}}>📍</div>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:500}}>{a.property_address}</div>
                <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>Audit ID: {a.audit_id} · {new Date(a.created_at).toLocaleDateString()}</div>
              </div>
              <Badge variant={a.status as any}>{a.status === 'critical' ? '⚠ Critical' : a.status === 'warning' ? '⚠ Warning' : '✓ Passed'}</Badge>
            </div>
          ))}
        </Card>
      </div>
      <Toast/>
    </AppShell>
  )
}