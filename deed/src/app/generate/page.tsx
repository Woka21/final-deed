'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { PageHeader, Input, Select, Textarea, Card, Btn, Badge, Toast, showToast } from '@/components/ui'
import { supabaseBrowser } from '@/lib/supabase-browser'

export default function ListingGenerator() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [addr, setAddr] = useState('123 Maple Avenue, San Francisco, CA')
  const [price, setPrice] = useState('$1,250,000')
  const [sqft, setSqft] = useState('2,450')
  const [beds, setBeds] = useState('3')
  const [baths, setBaths] = useState('2')
  const [features, setFeatures] = useState('Gourmet kitchen, hardwood floors, solar panels, private balcony')
  const [usp, setUsp] = useState('Unobstructed views of the Golden Gate')
  const [output, setOutput] = useState('Welcome to your future sanctuary...')

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setUser(data)
    }
    load()
  }, [])

  const handleGenerate = async () => {
    setLoading(true)
    const res = await fetch('/api/generate', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address:addr,price,sqft,bedrooms:beds,bathrooms:baths,features,usp})})
    const result = await res.json()
    setLoading(false)
    if (result.listing_text) { setOutput(result.listing_text); showToast('Listing generated!') }
    else { showToast(result.error || 'Generation failed','error') }
  }

  return (
    <AppShell user={user}>
      <PageHeader title="Listing Generator">
        <Badge variant="active">🎙 Professional & Warm (85% Trained)</Badge>
      </PageHeader>
      <div style={{padding:'28px 32px',flex:1}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:24}}>
          <Card padding={24}>
            <h3 style={{fontSize:15,fontWeight:600,marginBottom:18}}>📄 Property Details</h3>
            <Input label="Property Address" value={addr} onChange={setAddr}/>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <Input label="Price" value={price} onChange={setPrice}/>
              <Input label="Sqft" value={sqft} onChange={setSqft}/>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <Select label="Bedrooms" value={beds} onChange={setBeds} options={[{label:'3 Beds',value:'3'},{label:'2 Beds',value:'2'},{label:'4 Beds',value:'4'}]}/>
              <Select label="Bathrooms" value={baths} onChange={setBaths} options={[{label:'2 Baths',value:'2'},{label:'1 Bath',value:'1'},{label:'3 Baths',value:'3'}]}/>
            </div>
            <Textarea label="Key Features" value={features} onChange={setFeatures}/>
            <Input label="Unique Selling Point" value={usp} onChange={setUsp}/>
            <Btn fullWidth loading={loading} onClick={handleGenerate} style={{marginTop:0}}>✦ Generate Description</Btn>
            <div style={{background:'var(--green-pale)',border:'1px solid #bbf7d0',borderRadius:8,padding:'12px 16px',marginTop:14,display:'flex',gap:10,fontSize:13,color:'var(--green)'}}>
              <span>🛡</span><div><strong>Fair Housing Check</strong><br/>AI-assisted screening for non-compliant terminology is active.</div>
            </div>
          </Card>

          <Card padding={24}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
              <h3 style={{fontSize:15,fontWeight:600,margin:0}}>✏ Live Draft</h3>
              <div style={{display:'flex',gap:8}}>
                <Btn size="sm" variant="outline" onClick={()=>{navigator.clipboard.writeText(output);showToast('Copied!')}}>Copy</Btn>
                <Btn size="sm" onClick={()=>{setOutput(output+' (enhanced)');showToast('Enhanced!')}}>✦ Enhance</Btn>
              </div>
            </div>
            <div style={{fontSize:14,lineHeight:1.8,color:'var(--text)',maxHeight:400,overflowY:'auto'}}>{output}</div>
            <div style={{display:'flex',gap:10,marginTop:18,paddingTop:16,borderTop:'1px solid var(--border)'}}>
              <Btn variant="outline" style={{flex:1}}>Discard</Btn>
              <Btn style={{flex:2}}>Finalize & Export</Btn>
            </div>
          </Card>
        </div>
      </div>
      <Toast/>
    </AppShell>
  )
}