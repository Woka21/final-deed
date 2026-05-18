'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

interface Invoice {
  id: string
  amount_paid: number
  currency: string
  status: string
  invoice_pdf_url: string | null
  hosted_invoice_url: string | null
  period_start: string | null
  period_end: string | null
  created_at: string
}

interface Profile {
  id: string
  plan: string
  scans_used: number
  scans_limit: number
  scans_reset_at: string
}

export default function Subscription() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)
      setProfile(data)

      // Load invoices
      const { data: invoiceData } = await supabase.from('invoices').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(10)
      setInvoices(invoiceData || [])

      // Check for success/cancel params
      if (searchParams.get('success') === 'true') {
        showToast('Subscription activated successfully!')
        router.replace('/subscription')
      } else if (searchParams.get('cancelled') === 'true') {
        showToast('Checkout was cancelled', 'info')
        router.replace('/subscription')
      }
    }
    load()
  }, [searchParams])

  const createCheckout = async (plan: string) => {
    setProcessing(plan)
    try {
      const response = await fetch('/api/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_checkout', plan })
      })

      const result = await response.json()
      if (result.error) throw new Error(result.error)

      if (result.checkout_url) {
        window.location.href = result.checkout_url
      } else {
        showToast('Checkout session created')
      }
    } catch (error: any) {
      showToast(error.message, 'error')
    }
    setProcessing(null)
  }

  const openBillingPortal = async () => {
    try {
      const response = await fetch('/api/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_portal' })
      })

      const result = await response.json()
      if (result.error) throw new Error(result.error)

      if (result.portal_url) {
        window.location.href = result.portal_url
      }
    } catch (error: any) {
      showToast(error.message, 'error')
    }
  }

  const downloadInvoice = (invoice: Invoice) => {
    if (invoice.invoice_pdf_url) {
      window.open(invoice.invoice_pdf_url, '_blank')
    } else if (invoice.hosted_invoice_url) {
      window.open(invoice.hosted_invoice_url, '_blank')
    } else {
      showToast('Invoice not available', 'info')
    }
  }

  const getUsagePercent = () => {
    if (!profile) return 0
    return Math.min(100, Math.round((profile.scans_used / profile.scans_limit) * 100))
  }

  const getDaysUntilReset = () => {
    if (!profile?.scans_reset_at) return 0
    const resetDate = new Date(profile.scans_reset_at)
    const now = new Date()
    const diff = resetDate.getTime() - now.getTime()
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
  }

  const plans = [
    {
      icon: '🚀',
      name: 'Pro',
      price: '$29',
      desc: 'Best for individual brokers and small offices',
      features: [
        'Unlimited Document Scans',
        'Exportable Audit PDF Reports',
        'Email & Slack Alerts',
        'Voice Training (5 files)',
        'Follow-up Sequences (10 active)'
      ],
      priceId: process.env.NEXT_PUBLIC_PRO_PRICE_ID
    },
    {
      icon: '🏢',
      name: 'Agency',
      price: '$99',
      desc: 'For large brokerages needing custom workflows',
      features: [
        'Everything in Pro',
        'Multi-seat User Management',
        'Dedicated Account Manager',
        'Unlimited Voice Training',
        'Unlimited Follow-up Sequences',
        'API Access',
        'Custom Compliance Rules'
      ],
      priceId: process.env.NEXT_PUBLIC_AGENCY_PRICE_ID
    }
  ]

  return (
    <AppShell user={user}>
      <PageHeader title="Subscription & Billing"/>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 260px',gap:20,marginBottom:24}}>
          <Card padding={24}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16}}>
              <div>
                <div style={{fontSize:11,textTransform:'uppercase',letterSpacing:1,color:'var(--muted)'}}>Current Subscription</div>
                <div style={{fontSize:22,fontWeight:700,color:'var(--indigo)',marginTop:4}}>
                  {profile?.plan === 'pro' ? 'Pro Plan' : profile?.plan === 'agency' ? 'Agency Plan' : 'Free Tier'}
                </div>
              </div>
              <Badge variant={profile?.plan === 'free' ? 'active' : 'pass'}>
                {profile?.plan === 'free' ? 'Active' : profile?.plan === 'pro' ? 'Pro' : 'Agency'}
              </Badge>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6}}>
                <span>Usage: {profile?.scans_used || 0}/{profile?.scans_limit || 10} scans used</span>
                <span>{getUsagePercent()}% capacity</span>
              </div>
              <div style={{height:8,background:'var(--border)',borderRadius:4,overflow:'hidden'}}>
                <div style={{height:'100%',width:`${getUsagePercent()}%`,background: getUsagePercent() > 80 ? 'var(--amber)' : 'var(--indigo)',borderRadius:4,transition:'width .3s ease'}}/>
              </div>
            </div>
            <div style={{fontSize:13,color:'var(--muted)',fontStyle:'italic'}}>
              Your limit resets in {getDaysUntilReset()} days.
            </div>
            {profile?.plan !== 'free' && (
              <div style={{marginTop:12}}>
                <Btn variant="outline" size="sm" onClick={openBillingPortal}>Manage Subscription</Btn>
              </div>
            )}
          </Card>
          <Card padding={24} style={{background:'var(--indigo)',color:'#fff'}}>
            <h3 style={{fontSize:18,fontWeight:700,marginBottom:8}}>✦ Scale Up</h3>
            <p style={{fontSize:13,opacity:.85,marginBottom:14}}>Unlock unlimited audits and real-time risk reporting.</p>
            <Btn style={{background:'#fff',color:'var(--indigo)',width:'100%',fontWeight:600}} onClick={() => router.push('/subscription')} variant="outline">
              Compare Plans
            </Btn>
          </Card>
        </div>

        <h3 style={{fontSize:16,fontWeight:700,marginBottom:16}}>Select a Plan</h3>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
          {plans.map(p => (
            <Card key={p.name} padding={24}>
              <div style={{fontSize:22,marginBottom:8}}>{p.icon}</div>
              <div style={{fontFamily:'var(--font-serif)',fontSize:28,color:'var(--indigo)'}}>
                {p.price}<span style={{fontSize:14,color:'var(--muted)',fontFamily:'var(--font-sans)'}}>/mo</span>
              </div>
              <h3 style={{fontSize:15,margin:'8px 0 4px'}}>{p.name} Plan</h3>
              <p style={{fontSize:13,color:'var(--muted)',marginBottom:10}}>{p.desc}</p>
              <ul style={{listStyle:'none',margin:'12px 0'}}>
                {p.features.map(f => (
                  <li key={f} style={{fontSize:13,padding:'6px 0',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:8}}>
                    <span style={{color:'var(--green)',fontWeight:700}}>✓</span>{f}
                  </li>
                ))}
              </ul>
              <Btn 
                fullWidth 
                variant="outline" 
                onClick={() => createCheckout(p.name.toLowerCase())}
                loading={processing === p.name.toLowerCase()}
                disabled={profile?.plan === p.name.toLowerCase()}
              >
                {profile?.plan === p.name.toLowerCase() ? 'Current Plan' : p.name === 'Agency' ? 'Contact Sales' : `Upgrade to ${p.name}`}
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
              {[
                {f:'Monthly Scans',v:['10','Unlimited','Unlimited']},
                {f:'Audit History',v:['30 Days','1 Year','Forever']},
                {f:'Team Collaboration',v:['—','—','Yes']},
                {f:'Voice Training Files',v:['0','5','Unlimited']},
                {f:'Follow-up Sequences',v:['0','10','Unlimited']}
              ].map(r => (
                <tr key={r.f} style={{borderTop:'1px solid var(--border)'}}>
                  <td style={{padding:'14px 16px',fontSize:14}}>{r.f}</td>
                  {r.v.map((val,i) => (
                    <td key={i} style={{padding:'14px 16px',fontSize:14,textAlign:'center',borderTop:'1px solid var(--border)'}}>
                      {val==='Unlimited'||val==='Yes'?<strong>{val}</strong>:val}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        {invoices.length > 0 && (
          <>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
              <h3 style={{fontSize:16,fontWeight:700}}>Billing History</h3>
            </div>
            <Card padding={0} style={{overflow:'hidden'}}>
              {invoices.map((inv,i) => (
                <div key={inv.id} style={{display:'flex',alignItems:'center',padding:'16px 20px',borderBottom:i < invoices.length - 1 ? '1px solid var(--border)' : 'none',gap:12}}>
                  <div style={{width:36,height:36,borderRadius:8,background:'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>🧾</div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:14,fontWeight:500}}>
                      Invoice #{inv.id.slice(0, 8).toUpperCase()}
                    </div>
                    <div style={{fontSize:12,color:'var(--muted)'}}>
                      {inv.period_start && inv.period_end 
                        ? `${new Date(inv.period_start).toLocaleDateString()} - ${new Date(inv.period_end).toLocaleDateString()}`
                        : new Date(inv.created_at).toLocaleDateString()
                      }
                    </div>
                  </div>
                  <div style={{fontWeight:600}}>
                    {inv.amount_paid === 0 ? 'Free' : `$${(inv.amount_paid / 100).toFixed(2)}`}
                  </div>
                  <Btn 
                    size="sm" 
                    variant="outline" 
                    onClick={() => downloadInvoice(inv)}
                  >
                    ⬇
                  </Btn>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>
      <Toast/>
    </AppShell>
  )
}