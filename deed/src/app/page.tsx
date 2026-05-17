'use client'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { useEffect } from 'react'

export default function Home() {
  const router = useRouter()
  const supabase = supabaseBrowser()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard')
    })
  }, [])

  return (
    <div style={{fontFamily:'var(--font-sans)',minHeight:'100vh',display:'flex',flexDirection:'column'}}>
      {/* NAV */}
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 60px',height:64,background:'#fff',borderBottom:'1px solid var(--border)',position:'sticky',top:0,zIndex:100}}>
        <Logo />
        <div style={{display:'flex',alignItems:'center',gap:28}}>
          <a href="#how" style={{fontSize:14,color:'var(--muted)'}}>How it works</a>
          <a href="#pricing" style={{fontSize:14,color:'var(--muted)'}}>Pricing</a>
          <button onClick={()=>router.push('/login')} style={{background:'none',border:'none',fontSize:14,color:'var(--muted)',cursor:'pointer'}}>Log In</button>
        </div>
        <button onClick={()=>router.push('/signup')} style={{background:'var(--indigo)',color:'#fff',border:'none',padding:'9px 22px',borderRadius:8,fontSize:14,fontWeight:600,cursor:'pointer'}}>Sign Up — Free</button>
      </nav>

      {/* HERO */}
      <section style={{padding:'80px 60px',display:'flex',alignItems:'center',gap:60,background:'#fff'}}>
        <div style={{flex:1}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'var(--green-pale)',border:'1px solid #bbf7d0',borderRadius:20,padding:'5px 14px',fontSize:12,color:'var(--green)',marginBottom:20,fontWeight:600}}>✓ Fair Housing Compliant AI</div>
          <h1 style={{fontFamily:'var(--font-serif)',fontSize:52,lineHeight:1.1,color:'var(--indigo)',marginBottom:16}}>Write less.<br/>Close more.<br/><span style={{color:'var(--green)'}}>Sound like yourself.</span></h1>
          <p style={{fontSize:16,color:'var(--muted)',maxWidth:420,lineHeight:1.7,marginBottom:32}}>AI-powered writing + compliance for real estate agents. Catch violations before they cost you $26,262. Scale your marketing without the regulatory risk.</p>
          <div style={{display:'flex',gap:12}}>
            <button onClick={()=>router.push('/signup')} style={{background:'var(--indigo)',color:'#fff',border:'none',padding:'13px 28px',borderRadius:8,fontSize:15,fontWeight:600,cursor:'pointer'}}>Get Started Free</button>
            <button onClick={()=>router.push('/dashboard')} style={{background:'transparent',color:'var(--indigo)',border:'1.5px solid var(--indigo)',padding:'13px 28px',borderRadius:8,fontSize:15,fontWeight:500,cursor:'pointer'}}>▶ Live Demo</button>
          </div>
        </div>
        <div style={{width:420,height:280,background:'linear-gradient(135deg,#1e3a5f,#2a6499)',borderRadius:14,position:'relative',overflow:'hidden',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <div style={{width:'78%',height:'68%',background:'rgba(255,255,255,.08)',borderRadius:8,border:'1px solid rgba(255,255,255,.15)',overflow:'hidden'}}>
            <div style={{height:26,background:'rgba(255,255,255,.12)',display:'flex',alignItems:'center',padding:'0 10px',gap:5}}>
              {[0,1,2].map(i=><span key={i} style={{width:7,height:7,borderRadius:'50%',background:'rgba(255,255,255,.3)',display:'block'}}/>)}
            </div>
            <div style={{padding:12}}>
              {[90,70,80].map((w,i)=><div key={i} style={{height:6,background:'rgba(255,255,255,.15)',borderRadius:3,marginBottom:8,width:`${w}%`}}/>)}
              <div style={{display:'inline-flex',background:'rgba(22,163,74,.3)',border:'1px solid rgba(22,163,74,.5)',borderRadius:4,padding:'3px 8px',fontSize:9,color:'#86efac',marginTop:6}}>✓ Compliance Passed</div>
            </div>
          </div>
          <div style={{position:'absolute',bottom:14,right:14,background:'var(--green)',color:'#fff',padding:'5px 12px',borderRadius:20,fontSize:11,fontWeight:600}}>✓ COMPLIANCE SECURED</div>
        </div>
      </section>

      {/* DIFFERENCE */}
      <section id="how" style={{padding:'60px 60px',background:'var(--bg)'}}>
        <div style={{fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:2,color:'var(--muted)',marginBottom:10}}>The Difference</div>
        <h2 style={{fontFamily:'var(--font-serif)',fontSize:36,color:'var(--indigo)',marginBottom:36}}>The Old Way vs. Deed</h2>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
          <DiffCard type="old" items={['Manual legal checks that take hours.','Generic AI that sounds like a robot.','Risk of $26k+ Fair Housing fines.']}/>
          <DiffCard type="new" items={['Real-time scanning against Fair Housing laws.','Custom training to match your unique brand voice.','1-click publishing with peace of mind.']}/>
        </div>
      </section>

      {/* PROCESS */}
      <section style={{padding:'60px 60px',background:'#fff'}}>
        <div style={{fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:2,color:'var(--muted)',marginBottom:10}}>Process</div>
        <h2 style={{fontFamily:'var(--font-serif)',fontSize:36,color:'var(--indigo)',marginBottom:36}}>Compliance in Seconds</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:30}}>
          {[{e:'🔗',t:'Connect & Train',d:'Sync your past listings. Deed learns your specific tone and style instantly.'},{e:'🔍',t:'Generate & Scan',d:"Write your copy. Deed's AI auditor scans every word for regulatory violations in real-time."},{e:'✅',t:'Post & Close',d:'Get a green light audit report and post to your channels. Focus on closing, not worrying.'}].map(s=>(
            <div key={s.t} style={{textAlign:'center',padding:'30px 20px'}}>
              <div style={{width:56,height:56,borderRadius:'50%',background:'var(--indigo-pale)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px',fontSize:22}}>{s.e}</div>
              <h3 style={{fontSize:15,fontWeight:600,marginBottom:8}}>{s.t}</h3>
              <p style={{fontSize:14,color:'var(--muted)',lineHeight:1.5}}>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={{background:'var(--indigo)',padding:'70px 60px',textAlign:'center',color:'#fff'}}>
        <div style={{fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:2,opacity:.5,marginBottom:10}}>Simple, Unified Pricing</div>
        <h2 style={{fontFamily:'var(--font-serif)',fontSize:36,color:'#fff',marginBottom:12}}>No complex tiers.</h2>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:36,fontSize:15}}>One professional tool for agents who value their time and reputation.</p>
        <div style={{maxWidth:460,margin:'0 auto',background:'#fff',borderRadius:14,padding:36,color:'var(--text)',textAlign:'left'}}>
          <div style={{fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:2,color:'var(--muted)',marginBottom:8}}>Pro Plan</div>
          <div style={{fontFamily:'var(--font-serif)',fontSize:48,color:'var(--indigo)'}}>$29<span style={{fontSize:16,color:'var(--muted)',fontFamily:'var(--font-sans)'}}>/month</span></div>
          <div style={{margin:'20px 0'}}>
            {['Unlimited AI Content Generation','Real-time Compliance Audits','Brand Voice Training (1 Profile)','Fair Housing Risk Scoring'].map(f=>(
              <div key={f} style={{display:'flex',alignItems:'center',gap:10,fontSize:14,padding:'8px 0',borderBottom:'1px solid var(--border)'}}><span style={{color:'var(--green)',fontWeight:700}}>✓</span>{f}</div>
            ))}
          </div>
          <button onClick={()=>router.push('/signup')} style={{width:'100%',background:'var(--indigo)',color:'#fff',border:'none',padding:14,borderRadius:8,fontSize:15,fontWeight:600,cursor:'pointer'}}>Get Started Now</button>
          <p style={{fontSize:12,color:'var(--muted)',marginTop:10,textAlign:'center'}}>No credit card required to start.</p>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{background:'var(--indigo)',color:'#fff',padding:'28px 60px',display:'flex',alignItems:'center',justifyContent:'space-between',borderTop:'1px solid rgba(255,255,255,.1)'}}>
        <div style={{fontSize:20,fontWeight:700}}>DEED</div>
        <div style={{fontSize:12,opacity:.6}}>© 2024 DEED Compliance AI. All rights reserved.</div>
        <div style={{display:'flex',gap:20}}>
          {['Privacy Policy','Terms of Service','Fair Housing Guide','Contact Support'].map(l=>(
            <a key={l} href="#" style={{fontSize:13,opacity:.7,color:'#fff'}}>{l}</a>
          ))}
        </div>
      </footer>
    </div>
  )
}

function Logo() {
  const router = useRouter()
  return (
    <div onClick={()=>router.push('/')} style={{display:'flex',alignItems:'center',gap:8,fontWeight:700,fontSize:18,color:'var(--indigo)',cursor:'pointer'}}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      DEED
    </div>
  )
}

function DiffCard({type,items}:{type:'old'|'new',items:string[]}) {
  const isNew = type === 'new'
  return (
    <div style={{borderRadius:14,padding:28,background:isNew?'#f0fdf4':'#fff5f5',border:`1px solid ${isNew?'#bbf7d0':'#fecaca'}`}}>
      <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>{isNew ? '✓ The Deed Way' : '⊗ The Old Way'}</h3>
      {items.map(item=>(
        <div key={item} style={{display:'flex',alignItems:'center',gap:10,fontSize:14,marginBottom:10,color:'var(--muted)'}}>
          <div style={{width:20,height:20,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,flexShrink:0,background:isNew?'#dcfce7':'#fee2e2',color:isNew?'var(--green)':'var(--red)'}}>
            {isNew ? '✓' : '✕'}
          </div>
          {item}
        </div>
      ))}
    </div>
  )
}
