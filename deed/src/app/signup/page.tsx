'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { Btn, Input, Toast, showToast } from '@/components/ui'
export default function Signup() {
  const router = useRouter(); const supabase = supabaseBrowser()
  const [name,setName]=useState(''); const [email,setEmail]=useState(''); const [pass,setPass]=useState(''); const [loading,setLoading]=useState(false)
  const handleSignup = async () => {
    if(!name||!email||!pass){showToast('Fill in all fields','error');return}
    if(pass.length<12){showToast('Password must be at least 12 characters','error');return}
    setLoading(true)
    const {error} = await supabase.auth.signUp({email,password:pass,options:{data:{full_name:name}}})
    setLoading(false)
    if(error) showToast(error.message,'error'); else router.push('/dashboard')
  }
  const handleGoogle = async () => { await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${window.location.origin}/dashboard`}}) }
  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center',padding:40,fontFamily:'var(--font-sans)',position:'relative'}}>
      <div style={{background:'#fff',borderRadius:14,border:'1px solid var(--border)',padding:'44px 40px',width:'100%',maxWidth:480}}>
        <div style={{textAlign:'center',marginBottom:20,fontWeight:700,fontSize:22,color:'var(--indigo)',display:'flex',alignItems:'center',justifyContent:'center',gap:8}}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Deed
        </div>
        <h1 style={{fontSize:22,fontWeight:700,textAlign:'center',marginBottom:6}}>Create your account</h1>
        <p style={{fontSize:14,color:'var(--muted)',textAlign:'center',marginBottom:24}}>Join the institutional real estate compliance platform.</p>
        <button onClick={handleGoogle} style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:11,border:'1.5px solid var(--border)',borderRadius:8,fontSize:14,fontWeight:500,background:'#fff',cursor:'pointer',marginBottom:4,fontFamily:'var(--font-sans)'}}>
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
          Sign up with Google
        </button>
        <div style={{display:'flex',alignItems:'center',gap:16,margin:'16px 0'}}><div style={{flex:1,height:1,background:'var(--border)'}}/><span style={{fontSize:12,color:'var(--muted)',textTransform:'uppercase',letterSpacing:1}}>or continue with email</span><div style={{flex:1,height:1,background:'var(--border)'}}/></div>
        <Input label="Full Name" value={name} onChange={setName} placeholder="John Doe"/>
        <Input label="Work Email" type="email" value={email} onChange={setEmail} placeholder="name@company.com"/>
        <Input label="Password" type="password" value={pass} onChange={setPass} placeholder="••••••••••••"/>
        <p style={{fontSize:12,color:'var(--muted)',marginBottom:12}}>Must be at least 12 characters.</p>
        <Btn fullWidth loading={loading} onClick={handleSignup} size="lg">Create Account</Btn>
        <p style={{fontSize:12,color:'var(--muted)',textAlign:'center',marginTop:10}}>By clicking Create Account, you agree to our <a href="#" style={{color:'var(--indigo)'}}>Terms of Service</a> and <a href="#" style={{color:'var(--indigo)'}}>Privacy Policy</a>.</p>
        <p style={{textAlign:'center',marginTop:14,fontSize:14,color:'var(--muted)'}}>Already have an account? <a href="/login" style={{color:'var(--indigo)',fontWeight:500}}>Sign In</a></p>
      </div>
      <div style={{position:'fixed',bottom:24,right:24,background:'#fff',border:'1px solid var(--border)',borderRadius:10,padding:'14px 18px',fontSize:12,maxWidth:220}}>
        <div style={{color:'var(--green)',fontWeight:600,display:'flex',alignItems:'center',gap:6,marginBottom:4}}>🛡 COMPLIANCE SHIELD ACTIVE</div>
        <div style={{fontSize:12,color:'var(--muted)'}}>Institutional rigor for modern real estate portfolios.</div>
      </div>
      <Toast/>
    </div>
  )
}