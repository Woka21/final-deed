'use client'
import { useState, useEffect, useRef } from 'react'

// ─── Button ─────────────────────────────────────────────────
type BtnVariant = 'primary'|'outline'|'ghost'|'danger'|'success'
export function Btn({children,variant='primary',size='md',onClick,disabled,style,fullWidth,loading}:{children:React.ReactNode,variant?:BtnVariant,size?:'sm'|'md'|'lg',onClick?:()=>void,disabled?:boolean,style?:React.CSSProperties,fullWidth?:boolean,loading?:boolean}) {
  const base:React.CSSProperties = {display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,border:'none',borderRadius:8,fontFamily:'var(--font-sans)',fontWeight:500,cursor:disabled||loading?'not-allowed':'pointer',opacity:disabled||loading?.7:1,transition:'all .2s',width:fullWidth?'100%':undefined,...{sm:{padding:'7px 14px',fontSize:13},md:{padding:'9px 20px',fontSize:14},lg:{padding:'13px 28px',fontSize:15}}[size]}
  const variants:Record<BtnVariant,React.CSSProperties> = {
    primary:{background:'var(--indigo)',color:'#fff'},
    outline:{background:'transparent',color:'var(--indigo)',border:'1.5px solid var(--indigo)'},
    ghost:{background:'transparent',color:'var(--muted)'},
    danger:{background:'var(--red)',color:'#fff'},
    success:{background:'var(--green)',color:'#fff'},
  }
  return <button style={{...base,...variants[variant],...style}} onClick={onClick} disabled={disabled||loading}>{loading?'Loading…':children}</button>
}

// ─── Input ───────────────────────────────────────────────────
export function Input({label,id,type='text',value,onChange,placeholder,style,required}:{label?:string,id?:string,type?:string,value?:string,onChange?:(v:string)=>void,placeholder?:string,style?:React.CSSProperties,required?:boolean}) {
  return (
    <div style={{marginBottom:16,...(style||{})}}>
      {label&&<label htmlFor={id} style={{display:'block',fontSize:12,fontWeight:500,color:'var(--muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>{label}</label>}
      <input id={id} type={type} value={value} onChange={e=>onChange?.(e.target.value)} placeholder={placeholder} required={required}
        style={{width:'100%',padding:'10px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font-sans)',background:'#fff',outline:'none'}}
        onFocus={e=>{e.target.style.borderColor='var(--indigo)'}} onBlur={e=>{e.target.style.borderColor='var(--border)'}}/>
    </div>
  )
}

// ─── Textarea ────────────────────────────────────────────────
export function Textarea({label,value,onChange,placeholder,rows=4}:{label?:string,value?:string,onChange?:(v:string)=>void,placeholder?:string,rows?:number}) {
  return (
    <div style={{marginBottom:16}}>
      {label&&<label style={{display:'block',fontSize:12,fontWeight:500,color:'var(--muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>{label}</label>}
      <textarea value={value} onChange={e=>onChange?.(e.target.value)} placeholder={placeholder} rows={rows}
        style={{width:'100%',padding:'10px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font-sans)',background:'#fff',resize:'vertical',outline:'none'}}
        onFocus={e=>{(e.target as HTMLTextAreaElement).style.borderColor='var(--indigo)'}} onBlur={e=>{(e.target as HTMLTextAreaElement).style.borderColor='var(--border)'}}/>
    </div>
  )
}

// ─── Select ──────────────────────────────────────────────────
export function Select({label,value,onChange,options}:{label?:string,value?:string,onChange?:(v:string)=>void,options:{label:string,value:string}[]}) {
  return (
    <div style={{marginBottom:16}}>
      {label&&<label style={{display:'block',fontSize:12,fontWeight:500,color:'var(--muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>{label}</label>}
      <select value={value} onChange={e=>onChange?.(e.target.value)} style={{width:'100%',padding:'10px 14px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font-sans)',background:'#fff',outline:'none',cursor:'pointer'}}>
        {options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

// ─── Card ────────────────────────────────────────────────────
export function Card({children,style,padding=24}:{children:React.ReactNode,style?:React.CSSProperties,padding?:number}) {
  return <div style={{background:'#fff',borderRadius:'var(--rl)',border:'1px solid var(--border)',padding,...style}}>{children}</div>
}

// ─── Badge ───────────────────────────────────────────────────
type BadgeVariant='critical'|'warning'|'pass'|'active'|'info'
export function Badge({children,variant='info'}:{children:React.ReactNode,variant?:BadgeVariant}) {
  const styles:Record<BadgeVariant,React.CSSProperties> = {
    critical:{background:'var(--red-l)',color:'var(--red)'},
    warning:{background:'var(--amber-l)',color:'var(--amber)'},
    pass:{background:'var(--green-l)',color:'var(--green)'},
    active:{background:'var(--indigo-pale)',color:'var(--indigo)'},
    info:{background:'var(--bg)',color:'var(--muted)'},
  }
  return <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'4px 10px',borderRadius:20,fontSize:12,fontWeight:500,...styles[variant]}}>{children}</span>
}

// ─── Toast ───────────────────────────────────────────────────
let toastFn:(msg:string,type?:'success'|'error'|'info')=>void = ()=>{}
export function Toast() {
  const [toast,setToast]=useState<{msg:string,type:string}|null>(null)
  useEffect(()=>{
    toastFn=(msg,type='success')=>{
      setToast({msg,type})
      setTimeout(()=>setToast(null),2800)
    }
  },[])
  if(!toast) return null
  return <div style={{position:'fixed',bottom:24,left:'50%',transform:'translateX(-50%)',background:toast.type==='error'?'var(--red)':'var(--indigo)',color:'#fff',padding:'12px 24px',borderRadius:8,fontSize:14,zIndex:300,whiteSpace:'nowrap',boxShadow:'0 4px 20px rgba(0,0,0,.2)'}}>{toast.msg}</div>
}
export const showToast = (msg:string,type?:'success'|'error'|'info') => toastFn(msg,type)

// ─── Modal ───────────────────────────────────────────────────
export function Modal({open,onClose,title,children}:{open:boolean,onClose:()=>void,title:string,children:React.ReactNode}) {
  if(!open) return null
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.4)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={onClose}>
      <div style={{background:'#fff',borderRadius:14,padding:32,maxWidth:540,width:'90%'}} onClick={e=>e.stopPropagation()}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
          <h2 style={{fontSize:18,fontWeight:700}}>{title}</h2>
          <button onClick={onClose} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'var(--muted)'}}>×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── PageHeader ──────────────────────────────────────────────
export function PageHeader({title,children}:{title:string,children?:React.ReactNode}) {
  return (
    <div style={{background:'#fff',borderBottom:'1px solid var(--border)',padding:'0 32px',height:'var(--header-h)',display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:40}}>
      <h2 style={{fontSize:16,fontWeight:600}}>{title}</h2>
      <div style={{display:'flex',alignItems:'center',gap:10}}>{children}</div>
    </div>
  )
}

// ─── StatCard ────────────────────────────────────────────────
export function StatCard({label,value,sub,subColor}:{label:string,value:string|number,sub?:string,subColor?:string}) {
  return (
    <div style={{background:'#fff',borderRadius:'var(--r)',border:'1px solid var(--border)',padding:20}}>
      <div style={{fontSize:12,color:'var(--muted)',marginBottom:6}}>{label}</div>
      <div style={{fontSize:30,fontWeight:600,fontFamily:'var(--font-serif)',color:'var(--indigo)'}}>{value}</div>
      {sub&&<div style={{fontSize:12,marginTop:4,color:subColor||'var(--muted)'}}>{sub}</div>}
    </div>
  )
}

// ─── Spinner ─────────────────────────────────────────────────
export function Spinner({size=24}:{size?:number}) {
  return <div style={{width:size,height:size,border:`2px solid var(--border)`,borderTopColor:'var(--indigo)',borderRadius:'50%',animation:'spin .7s linear infinite'}}/>
}
