'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Input, Card, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function ComplianceLibrary() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null); const [search, setSearch] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)
    }
    load()
  }, [])

  const rules = [
    {emoji:'👨‍👩‍👧',title:'Familial Status',desc:'Avoid language that implies preference for or against families with children under 18.',bad:['no children','adults only','perfect for couples','empty nesters'],good:['spacious living areas','tranquil setting','low-maintenance property']},
    {emoji:'🌍',title:'Race & National Origin',desc:'Describing neighborhood demographics is prohibited, even positively.',bad:['changing neighborhood','transitional area','up-and-coming','diverse neighborhood'],good:['vibrant community','close-knit neighborhood','thriving area']},
    {emoji:'⛪',title:'Religion',desc:'References to religious institutions as selling points create implied preference.',bad:['walk to church','christian community','near the parish'],good:['near community centers','walkable to local services']},
    {emoji:'♿',title:'Disability',desc:'Avoid language implying limitations based on ability.',bad:['able-bodied','perfect for healthy','no handicapped access'],good:['accessible layout','near public transportation']},
  ]

  return (
    <AppShell user={user}>
      <PageHeader title="Compliance Library">
        <Input value={search} onChange={setSearch} placeholder="Search library..." style={{width:200,marginBottom:0}}/>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <p style={{fontSize:14,color:'var(--muted)',marginBottom:20}}>A reference guide to Fair Housing Act compliance, prohibited terms, and safe alternatives.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:16}}>
          {rules.filter(r=>!search||r.title.toLowerCase().includes(search.toLowerCase())||r.bad.some(b=>b.includes(search.toLowerCase()))).map(r=>(
            <Card key={r.title} padding={20}>
              <div style={{fontSize:20,marginBottom:8}}>{r.emoji}</div>
              <h4 style={{fontSize:15,fontWeight:600,marginBottom:6}}>{r.title}</h4>
              <p style={{fontSize:13,color:'var(--muted)',lineHeight:1.5,marginBottom:12}}>{r.desc}</p>
              <div style={{marginBottom:8}}><strong style={{fontSize:12,color:'var(--red)'}}>Prohibited:</strong></div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>
                {r.bad.map(b=><span key={b} style={{padding:'3px 10px',borderRadius:20,fontSize:12,background:'var(--red-l)',color:'var(--red)'}}>{b}</span>)}
              </div>
              <div style={{marginBottom:8}}><strong style={{fontSize:12,color:'var(--green)'}}>Safe Alternatives:</strong></div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {r.good.map(g=><span key={g} style={{padding:'3px 10px',borderRadius:20,fontSize:12,background:'var(--indigo-pale)',color:'var(--indigo)'}}>{g}</span>)}
              </div>
            </Card>
          ))}
        </div>
      </div>
      <Toast/>
    </AppShell>
  )
}