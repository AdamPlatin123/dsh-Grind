/** Upgrade only electrically equivalent, newly authored DC boards. The caller also
 * checks the rest of the lesson for rewire actions, accents and interactions.
 * A saved lesson or an old graph should never be rewritten by this adapter.
 */
import type { Circuit, Schematic } from '../../circuit/plan.js'
import { meter } from '../../circuit/plan.js'
import { measured, solveDC, type Solved } from '../../circuit/solve.js'
import { read, solve } from './circuit-solve.js'
import { evidence, target } from './circuit-grid-check.js'
import { wireRoot } from './circuit-grid-shape.js'
import type { Chalk, Inquiry, Part } from './types.js'

interface Pins {
  name:Map<string,string>
  jumpers:{part:Part;lead:number}[]
}

/** Only bare wires can become one name. Solved.group already includes closed
 * switches and ammeters. Contracting that group would break both on the next edit.
 * Use the original split leads so a crossing without a terminal is NOT a join. */
function pins(d:Circuit,s:Solved):Pins{
  const {points,leads}=s.graph
  const root=wireRoot(s)
  const labels=new Map(d.nodes?.map(n=>[n.at,n.name]))
  const taken=new Set([...labels.values(),...d.parts.map(p=>p.id)])
  const fresh=(family:string)=>{
    let i=1
    while(taken.has(family+i))i++
    const id=family+i
    taken.add(id)
    return id
  }
  const detailed=new Set<string>()
  // A wire can have two named points. Also retain a wire bypassing a component,
  // since folding both component pins onto one node would delete that branch.
  for(const p of d.parts)if(root(p.a)===root(p.b))detailed.add(root(p.a))
  const chosen=new Map<string,string>()
  for(const [at,name] of labels){
    const key=root(at)
    if(chosen.has(key))detailed.add(key)
    else chosen.set(key,name)
  }
  const name=new Map<string,string>()
  const {a:plus,b:minus}=s.source
  for(const at of points){
    const key=root(at)
    const full=detailed.has(key)
    let id=full?labels.get(at):chosen.get(key)
    if(!id){
      if(full?minus===at:root(minus)===key)id='0'
      else if((full?plus===at:root(plus)===key)&&!taken.has('P'))id='P'
      else id=fresh('J')
      if(!full)chosen.set(key,id)
    }
    name.set(at,id)
  }
  const jumpers=leads.flatMap((l,lead)=>detailed.has(root(l.a))?[{
    lead,part:{id:fresh('W'),kind:'wire',a:name.get(l.a)!,b:name.get(l.b)!},
  }]:[])
  return {name,jumpers}
}

function sceneOf(raw:Schematic,s:Solved,n:Pins,q:Inquiry):Chalk|undefined{
  const d=raw.circuit
  const parts=d.parts.map<Part>(p=>({
    id:p.id,kind:p.kind,a:n.name.get(p.a)!,b:n.name.get(p.b)!,
    ...(p.value!==undefined?{value:p.value}:{}),
    ...(p.closed!==undefined?{closed:p.closed}:{}),
  }))
  const wanted=d.find??target(q,d)
  if(wanted){
    if(raw.trace==='path'&&wanted.id===s.source.id&&wanted.quantity!=='current')return
    const p=parts.find(p=>p.id===wanted.id)
    if(!p)return
    p.find=wanted.quantity
  }
  parts.push(...n.jumpers.map(w=>w.part))
  const focus=raw.trace==='path'?s.source.id:raw.trace??wanted?.id??s.source.id
  return {id:raw.id,type:'chalk',domain:'circuit',parts,focus:[focus],...(raw.label?{title:raw.label}:{})}
}

function matches(d:Circuit,s:Solved,n:Pins,scene:Chalk){
  const next=solve(scene)
  const voltage=s.source.value!
  const current=Math.max(s.total,...Object.values(s.part).map(p=>Math.abs(p.amps)))
  // A roundoff budget near a balanced junction. Never use a 1 V or 1 A floor
  // that could hide a wrong reading on a small signal.
  const close=(a:number,b:number,scale:number)=>Number.isFinite(a)&&Number.isFinite(b)&&
    Math.abs(a-b)<=2e-9*Math.max(Math.abs(a),Math.abs(b))+128*Number.EPSILON*scale
  for(const at of s.graph.points){
    if(!close(s.volts[at]!,next.potential.get(n.name.get(at)!)!,voltage))return false
  }
  for(const p of d.parts){
    const from=s.part[p.id]!,to=next.branch.get(p.id)!
    if(!close(from.volts,to.v,voltage)||!close(from.amps,to.i,current)||
      !close(from.watts,to.i*to.v,voltage*current))return false
  }
  for(const w of n.jumpers){
    const line=next.branch.get(w.part.id)!
    if(!close(s.wire[w.lead]!,line.i,current)||!close(0,line.v,voltage))return false
  }
  const find=scene.parts.find(p=>p.find)
  if(find){
    const measuredPart=d.parts.find(p=>p.id===find.id)!
    // Legacy worksheets request magnitudes on ordinary loads and delivered
    // power on a source. Chalk reads oriented drops and absorbed power. Do
    // not silently flip terminals to force the same answer.
    const quantity=find.find
    if(quantity!=='current'&&quantity!=='voltage'&&quantity!=='power')return false
    if(meter(measuredPart)&&quantity!==(measuredPart.kind==='ammeter'?'current':'voltage'))return false
    if(measuredPart.kind==='source'&&quantity==='power')return false
    const was=measured({...d,find:{id:find.id,quantity}},s)!
    if(!close(was,read(next),0))return false
  }
  return true
}

/** A partial drawing, an unsupported drawing and a proven contradiction
 * have different meanings. Only the last one is a reason to ask for repair. */
export function gridConflict(raw:Schematic,q:Inquiry):string|undefined{
  try{
    if(raw.guess!==undefined||raw.circuit.hide!==undefined)return
    const s=solveDC(raw.circuit)
    if(s.ok)return evidence(q,raw.circuit,s)?.why
  }catch{ /* Schema and old drawing validation handle malformed input. */ }
  return
}

export function liftSchematic(raw:Schematic,q:Inquiry):Chalk|undefined{
  try{
    if(raw.type!=='schematic'||raw.guess!==undefined||raw.circuit.hide!==undefined)return
    if(!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(raw.id)||raw.label!==undefined&&(!raw.label.trim()||raw.label.length>96))return
    const d=raw.circuit
    // Preserve junction-by-junction explanations, pin overlays and any grid
    // lesson where crossing geometry is itself the subject.
    if(raw.trace!==undefined&&raw.trace!=='path'&&!d.parts.some(p=>p.id===raw.trace))return
    if(/跨线|跳线|跳接|交叉点|交叉处|接线柱位置|交叉.{0,8}相连|灯泡?.{0,8}(?:亮|灭|明暗)|谁更亮|brightness|brighter|\b(?:crossing|grid position|wire jump)\b/i.test(q.text))return
    const s=solveDC(d)
    if(!s.ok||evidence(q,d,s))return
    const names=new Set([...d.parts.map(p=>p.id),...(d.nodes??[]).map(n=>n.name)])
    const mentioned=q.text.match(/(?<![a-z0-9])[a-e][1-6](?![a-z0-9])/gi)??[]
    const grid=new Set([...s.graph.points,...s.graph.bridges.map(p=>p.at)])
    if(mentioned.some(at=>grid.has(at.toUpperCase())&&!names.has(at.toUpperCase())))return
    const n=pins(d,s),scene=sceneOf(raw,s,n,q)
    if(scene&&matches(d,s,n,scene))return scene
  }catch{ /* No lossless upgrade. Keep the original schematic. */ }
  return
}
