import { useEffect, useRef, useState } from 'react'
import type { ChalkViewProps, Part } from '../../../model/lecture/chalk/types.js'
import { args, digital, sampling, sources } from '../../../model/lecture/chalk/signal-network.js'
import { connection, fmt, focus, sampled, stamp } from '../../../model/lecture/chalk/signal-read.js'
import { products, solve, type Trace } from '../../../model/lecture/chalk/signal-solve.js'
import { blue, Diagram, dim, hot, ink, line } from './signal-diagram.js'
import { button, Editor } from './signal-edit.js'
import { Waves } from './signal-waves.js'

function Details({t,p,zh,hidden}:{t:Trace;p:Part;zh:boolean;hidden:boolean}){
  const rows=p.kind==='conv'&&!hidden?products(t,p,t.at):[]
  const samples=hidden?[]:sampled(t,p)
  const show=samples.length>0&&p.kind==='sample'&&digital(t.byId.get(String(p.input))!)
  const z=(a:string,b:string)=>zh?a:b
  return <div style={{display:'grid',gap:4,padding:'4px 4px 8px',fontSize:13,overflowWrap:'anywhere',color:dim}}>
    <div><strong style={{fontWeight:600,color:blue}}>{p.id}</strong>{'  ·  '}{connection(p,zh)}</div>
    {show&&<div>{z('按取样顺序','Sample order')}{'  '}
      <b style={{letterSpacing:2,fontVariantNumeric:'tabular-nums',color:ink}}>{samples.map(v=>fmt(v)).join('')}</b>
    </div>}
    {rows.length>0&&<div style={{display:'flex',gap:12,alignItems:'center',overflowX:'auto',padding:'6px 0'}}>
      <div style={{display:'grid',gap:5,flex:'none',color:ink}}>
        <span>{args(p)[0]}[k]</span>
        <span>{args(p)[1]}[{t.at}−k]</span>
        <span style={{borderTop:`1px solid ${line}`}}>{z('积','Product')}</span>
      </div>
      {rows.map(({k,left,right,term})=><div key={k} style={{display:'grid',gap:5,textAlign:'center',flex:'none',minWidth:26}}>
        <span style={{color:ink}}>{fmt(left)}</span>
        <span style={{color:blue}}>× {fmt(right)}</span>
        <b style={{borderTop:`1px solid ${line}`,color:hot}}>{fmt(term)}</b>
      </div>)}
    </div>}
  </div>
}
export function View(props:ChalkViewProps){
  const {scene,zh,narrow,edit,hidden,guess,predict,pick}=props
  const outer=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(narrow?300:524)
  const [selected,selectId]=useState<string>()
  useEffect(()=>{
    const node=outer.current
    if(!node)return
    const measure=()=>{if(node.clientWidth)resize(node.clientWidth)}
    measure()
    if(typeof ResizeObserver==='undefined')return
    const watcher=new ResizeObserver(measure)
    watcher.observe(node)
    return ()=>watcher.disconnect()
  },[])
  useEffect(()=>selectId(undefined),[scene.id,scene.focus?.join(' ')])
  const select=(id:string)=>{selectId(id);pick?.(id)}
  let t:Trace
  try{t=solve(scene)}catch(e){
    return <p role="status">{e instanceof Error?e.message:zh?'请检查时间轴和接线。':'Check the time base and wires.'}</p>
  }
  const target=focus(t,scene)
  const active=selected?t.byId.get(selected)??target:target
  const chosen=hidden?target:active
  const binary=digital(target)||sampling(target)&&digital(t.byId.get(String(target.input))!)
  const w=Math.max(225,width)
  const seek=edit&&!hidden?(n:number)=>edit({at:n}):undefined
  return <div ref={outer} style={{minWidth:0,width:'100%',maxWidth:'100%',color:ink,fontSize:13,lineHeight:1.45,
    fontVariantNumeric:'tabular-nums',overflowX:'auto'}}>
    <Diagram net={t} w={w} zh={zh} select={select} hidden={hidden} active={chosen.id}/>
    <Details t={t} p={chosen} zh={zh} hidden={hidden}/>
    <div style={{display:'flex',fontSize:13,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',
      gap:4,borderTop:`1px solid ${line}`,padding:'8px 4px 1px'}}>
      <span style={{color:hot,fontWeight:600}}>{stamp(t)}</span>
      {seek&&<span style={{color:dim,fontSize:12}}>{zh?'拖竖线 · 点元件改接':'Drag the cursor · Select a block'}</span>}
    </div>
    <Waves net={t} w={w} active={chosen.id} target={target.id} zh={zh} hidden={hidden} select={select}
      seek={seek} guess={guess} predict={predict}/>
    {hidden&&predict&&binary&&!sources.includes(target.kind)&&<div style={{display:'flex',gap:7,padding:4,alignItems:'center'}}>
      <span>{zh?'标出你的预测':'Place your prediction'} · {target.id}</span>
      {[0,1].map(v=><button key={v} type="button" aria-pressed={guess===v}
        style={{...button,minWidth:40,borderColor:guess===v?blue:line}} onClick={()=>predict(v)}>{v}</button>)}
    </div>}
    {edit&&!hidden&&<Editor {...props} net={t} active={chosen} select={select}/>}
  </div>
}
