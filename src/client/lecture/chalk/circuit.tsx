import type { ReactNode } from 'react'
import type { ChalkViewProps } from '../../../model/lecture/chalk/types.js'
import { metric, ohmic, supply } from '../../../model/lecture/chalk/circuit-net.js'
import { solve } from '../../../model/lecture/chalk/circuit-solve.js'
import { flowing, junction, nodeFlow, outcome, selected } from '../../../model/lecture/chalk/circuit-report.js'
import { blue, ink, line, sub } from './circuit-parts.js'
import type { DiagramProps } from './circuit-parts.js'
import { commonNode, standard, wheatstone } from './circuit-series.js'
import { amplifier } from './circuit-amplifier.js'
import { rails } from './circuit-rails.js'
import { Edit } from './circuit-edit.js'
import { singleSupply } from './current-change.js'
import { Prediction } from './circuit-predict.js'
import { Trace } from './circuit-scope.js'

function reading(d:DiagramProps){
  const {zh,active:p,s}=d,{v,i}=s.branch.get(p.id)!
  if(p.kind==='opamp')return `V+ = ${metric(s.potential.get(p.plus)!,'V')}   ·   V− = ${metric(s.potential.get(p.minus)!,'V')}`
  if(p.kind==='capacitor')return `U = ${metric(v,'V')}   ·   i = ${metric(i,'A')}`
  if(ohmic(p)){
    if(p.find==='power')return `P = ${metric(v*i,'W')}   ·   U = ${metric(v,'V')}`
    return `ΔV = ${metric(v,'V')}   ·   ${flowing(s,p)}`
  }
  if(p.kind==='ammeter'||p.kind==='voltmeter')return p.kind==='ammeter'?metric(i,'A'):metric(v,'V')
  if(p===s.net.target){const label=outcome(s,zh);return label.startsWith(p.id+' ')?label.slice(p.id.length+1):label}
  return supply(p)?(zh?'输出 ':'Output ')+metric(-i,'A'):`${metric(v,'V')}   ·   ${flowing(s,p)}`
}

function Nodes({d}:{d:DiagramProps}){
  const {s,zh,active}=d
  const n=junction(s)
  const nodes=[active.a,active.b,...(n?[n]:[])].filter((x,i,a)=>a.indexOf(x)===i)
  return <details style={{marginTop:4,fontSize:14,color:sub}}>
    <summary style={{cursor:'pointer',paddingBlock:7}}>{zh?'端点电位和电流方向':'Pin voltages and current directions'}</summary>
    <div>{zh?'电位以 ':'Reference '}{s.net.ground} = 0 V</div>
    {nodes.map(x=>{
      const incoming=nodeFlow(s,x).filter(a=>a.incoming!==0)
      return <div key={x} style={{paddingBlock:5}}>
        <strong style={{color:ink}}>{x} · {metric(s.potential.get(x)!,'V')}</strong>
        <div style={{display:'flex',gap:'4px 15px',flexWrap:'wrap'}}>
          {incoming.map(a=><span key={a.id}>{a.id}{a.incoming>0?' → ':' ← '}{x}　{metric(Math.abs(a.incoming),'A')}</span>)}
        </div>
      </div>
    })}
  </details>
}

export function View(props:ChalkViewProps & {afterReading?:ReactNode}){
  const {scene,zh,narrow,edit,pick,guess}=props
  const hidden=props.hidden||!!props.detail
  const s=solve(scene)
  const active=selected(s,scene)
  const total=!hidden&&ohmic(active)&&scene.focus?.length===2?singleSupply(s):undefined
  function select(id:string){
    const p=s.net.edges.find(x=>x.id===id)!
    if(!edit)pick?.(id)
    else if(p.kind==='switch')edit({focus:[id],set:[{id,closed:!p.closed}]})
    else edit({focus:[id]})
  }
  const d:DiagramProps={s,active,zh,narrow,hidden,compact:!!props.afterReading,select:!hidden&&(edit||pick)?select:undefined}
  const loop=s.net.amp?amplifier(d,props.detail):undefined
  const picture=s.net.amp?loop??rails(d):standard(d)??commonNode(d)??wheatstone(d)??rails(d)
  const linked=(s.net.cap||s.net.amp)&&!hidden
  const wide=linked&&!narrow
  const under=!!s.net.cap&&linked&&narrow
  return <div style={{color:ink,fontSize:14,lineHeight:1.53,fontVariantNumeric:'tabular-nums',minWidth:0}}>
    <div style={{display:'grid',gridTemplateColumns:wide?'repeat(auto-fit, minmax(min(100%,320px), 1fr))':'minmax(0,1fr)',
      gap:wide?14:0,alignItems:'center'}}>
      {picture}
      {linked&&!under&&<Trace d={d} scene={scene} edit={edit} guess={guess}/>}
    </div>
    {!props.detail&&(!hidden||!!scene.guess)&&<Prediction d={d} props={props}/>}
    {!hidden&&(!loop||active.kind!=='opamp')&&<div style={{borderTop:'1px solid '+line,paddingTop:7,display:'flex',alignItems:'baseline',gap:'2px 10px',
      flexWrap:'wrap',justifyContent:'center',overflowWrap:'anywhere'}}>
      <strong style={{color:blue}}>{active.id}</strong>
      <span>{reading(d)}</span>
      {total&&scene.focus?.includes(total.id)&&<span data-chalk-id={total.id}>{zh?'干路 ':'Total '}{metric(-s.branch.get(total.id)!.i,'A')}</span>}
    </div>}
    {under&&<Trace d={d} scene={scene} edit={edit} guess={guess}/>}
    {props.afterReading}
    {!hidden&&edit&&<>
      <Edit key={active.id} d={d} props={props}/>
      <Nodes d={d}/>
    </>}
  </div>
}
