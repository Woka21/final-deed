'use client'
import { usePathname, useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase-browser'
const NAV = [
  { label:'Dashboard', icon:'⊞', href:'/dashboard' },
  { label:'Audit History', icon:'🕐', href:'/audit' },
  { label:'Listing Generator', icon:'✏️', href:'/generate' },
  { label:'Follow-Up Engine', icon:'📧', href:'/followup' },
  { label:'Compliance Library', icon:'📚', href:'/library' },
  { label:'Voice Training', icon:'🎙', href:'/voice' },
  { label:'Subscription', icon:'💳', href:'/subscription' },
  { label:'Settings', icon:'⚙️', href:'/settings' },
]
export default function AppShell({ children, user }: { children: React.ReactNode, user?: any }) {
  const router = useRouter(); const pathname = usePathname()
  const initials = user?.full_name?.split(' ').map((n:string)=>n[0]).join('').slice(0,2).toUpperCase() || user?.email?.[0]?.toUpperCase() || 'MT'
  return (
    <div style={{display:'flex',minHeight:'100vh',fontFamily:'var(--font-sans)'}}>
      <aside style={{width:'var(--sidebar-w)',background:'#fff',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',position:'fixed',left:0,top:0,bottom:0,zIndex:50}}>
        <div onClick={()=>router.push('/')} style={{padding:'20px 20px 8px',fontWeight:700,fontSize:16,color:'var(--indigo)',display:'flex',alignItems:'center',gap:8,cursor:'pointer'}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>DEED AI
        </div>
        {user?.plan && <div style={{margin:'4px 12px 8px',background:user.plan!=='free'?'var(--indigo-pale)':'var(--bg)',borderRadius:6,padding:'4px 10px',fontSize:11,color:user.plan!=='free'?'var(--indigo)':'var(--muted)',fontWeight:600,textTransform:'uppercase',letterSpacing:.5}}>{user.plan} PLAN</div>}
        <nav style={{flex:1,padding:'4px 12px',overflowY:'auto'}}>
          {NAV.map(item=>{const a=pathname.startsWith(item.href);return(
            <div key={item.href} onClick={()=>router.push(item.href)} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 12px',borderRadius:8,fontSize:13,color:a?'var(--indigo)':'var(--muted)',fontWeight:a?500:400,background:a?'var(--indigo-pale)':'transparent',cursor:'pointer',marginBottom:2}}>
              <span style={{fontSize:15,width:20,textAlign:'center'}}>{item.icon}</span>{item.label}
            </div>
          )})}
        </nav>
        <div style={{padding:12,borderTop:'1px solid var(--border)'}}>
          <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderRadius:8,cursor:'pointer'}} onClick={()=>router.push('/settings')}>
            <div style={{width:32,height:32,borderRadius:'50%',background:'var(--indigo)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:600,flexShrink:0}}>{initials}</div>
            <div><div style={{fontSize:13,fontWeight:500}}>{user?.full_name||'My Account'}</div><div style={{fontSize:11,color:'var(--muted)'}}>{user?.title||'Broker'}</div></div>
          </div>
        </div>
      </aside>
      <main style={{marginLeft:'var(--sidebar-w)',flex:1,display:'flex',flexDirection:'column',minHeight:'100vh'}}>{children}</main>
    </div>
  )
}
