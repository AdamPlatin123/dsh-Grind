/** Compare *electrical* connections. A resistor may be drawn in either
 * orientation. Series order inside an unnamed chain and parallel order inside
 * a bundle are immaterial, but membership in each bundle is not. */
import type { Circuit } from '../../circuit/plan.js'
import { resistive } from '../../circuit/plan.js'
import type { Solved } from '../../circuit/solve.js'
import { layoutRs, parallel, series } from './circuit-topology.js'
import { listRs, type Given } from './circuit-values.js'
import type { Part } from './types.js'

/** Bare wire continuity survives opening any switch or removing any meter. */
export function wireRoot(s:Solved){
  const {points,leads}=s.graph
  const roots=new Map(points.map(at=>[at,at]))
  const root=(at:string)=>roots.get(at)!
  for(const l of leads){
    const a=root(l.a),b=root(l.b)
    for(const p of points)if(root(p)===b)roots.set(p,a)
  }
  return root
}

interface Leg {a:string;b:string;key:string}
interface Path extends Leg {op?:'series'|'parallel';items?:string[]}
type Ends={a:string;b:string}

function combine(a:string,b:string,left:Path,right:Path,op:'series'|'parallel'):Path{
  const names=(p:Path)=>p.op===op?p.items!:[p.key]
  const items=[...names(left),...names(right)].sort()
  return {a,b,op,items,key:op+'('+items.join(',')+')'}
}
function collapse(legs:Leg[],source:Ends):string|undefined{
  const pool:Path[]=[...legs]
  if(!legs.length||legs.some(e=>e.a===e.b))return
  const parallel=(a:Ends,b:Ends)=>a.a===b.a&&a.b===b.b||a.a===b.b&&a.b===b.a
  const pins=new Set(legs.flatMap(e=>[e.a,e.b]))
  pins.delete(source.a);pins.delete(source.b)
  while(pool.length>1){
    let changed=false
    for(const a of pool){
      const b=pool.find(p=>p!==a&&parallel(a,p))
      if(!b)continue
      pool.splice(pool.indexOf(b),1)
      pool[pool.indexOf(a)]=combine(a.a,a.b,a,b,'parallel')
      changed=true
      break
    }
    if(changed)continue
    for(const at of pins){
      const pair=pool.filter(p=>p.a===at||p.b===at)
      if(pair.length!==2)continue
      const [a,b]=pair as [Path,Path]
      const from=a.a===at?a.b:a.a,to=b.a===at?b.b:b.a
      if(from===to)return
      pool.splice(pool.indexOf(b),1)
      pool[pool.indexOf(a)]=combine(from,to,a,b,'series')
      changed=true
      break
    }
    if(!changed)return
  }
  if(pool[0]&&parallel(pool[0],source))return pool[0].key
}

const eq=(a:number,b:number)=>Math.abs(a-b)<=1e-11*Math.max(Math.abs(a),Math.abs(b))
const byValue=(a:number,b:number)=>a-b
export function sameValues(a:number[],b:number[]){
  const x=[...a].sort(byValue),y=[...b].sort(byValue)
  return x.length===y.length&&x.every((v,i)=>eq(v,y[i]!))
}

export function changedShape(d:Circuit,s:Solved,expected:Part[],source:Ends,
  named:Set<string>,root=(a:string)=>a){
  const rs=d.parts.filter(resistive)
  if(rs.length<2||rs.length!==expected.length||d.parts.some(p=>p.kind==='switch'&&!p.closed))return false
  if(!sameValues(rs.map(p=>p.value!),expected.map(p=>Number(p.value))))return false
  const key=(id:string,value:number)=>{
    const k=id.toUpperCase()
    return named.has(k)?k:'#'+Number(value.toPrecision(10))
  }
  const actual=rs.map(p=>({a:s.group[p.a]!,b:s.group[p.b]!,key:key(p.id,p.value!)}))
  const ask=expected.map(p=>({a:root(String(p.a)),b:root(String(p.b)),key:key(p.id,Number(p.value))}))
  const old=collapse(actual,{a:s.group[s.source.a]!,b:s.group[s.source.b]!})
  const next=collapse(ask,{a:root(source.a),b:root(source.b)})
  return old!==undefined&&next!==undefined&&old!==next
}

/** Convert a complete inline arithmetic network, e.g. 5 Ω + (2 Ω ∥ 7 Ω),
 * into the same named expression used by the circuit editor. Only accept a
 * complete list with explicit operators and balanced parentheses. */
function inline(t:string,values:Given[],parts:Part[]){
  if(values.some(v=>v.id))return
  const first=values[0]!,last=values.at(-1)!
  let line=t.slice(0,first.start).match(/[(\s]*$/)?.[0]??''
  let start=first.start
  for(const [i,x] of values.entries()){
    line+=t.slice(start,x.start)
    if(i&&t[x.start]==='+')line+='+'
    line+=parts[i]!.id
    start=x.end
  }
  line+=t.slice(last.end).match(/^[)\s]*/)?.[0]??''
  const e=line.replace(/\s/g,'').replace(/串联?/g,'+').replace(/并联?|\/\//g,'∥')
  if(!/^\(*R\d+(?:\)*[+∥]\(*R\d+)+\)*$/.test(e))return
  const stack=['']
  for(const token of e.match(/[+∥()]/g)??[]){
    if(token==='(')stack.push('')
    else if(token===')'){if(stack.length===1)return;stack.pop()}
    else if(stack.at(-1)&&stack.at(-1)!==token)return
    else stack[stack.length-1]=token
  }
  if(stack.length===1)return e
}

/** Use the existing circuit parser on the student's topology alone. In
 * particular, "find the current through the 8 Ω branch" is not another load. */
export function requestedShape(text:string,g:Given[],d:Circuit,s:Solved){
  if(/改|换|增|减|对比|比较|区别|两种|还是|等效成|等效为|是否|是不是|吗|假如|并非|不是|不再|或者|\b(?:compare|or|change|replace|equivalent to|instead)\b/i.test(text))return false
  const rs=d.parts.filter(resistive)
  if(rs.length<2)return false
  const ids=new Set(rs.map(r=>r.id))
  const values=g.filter(v=>v.unit==='Ω')
  const refs=(t:string)=>Array.from(t.matchAll(/(?<![A-Za-z0-9])R\d{1,2}(?![A-Za-z0-9])/gi))
  if(/(?:电流表|电压表|开关|ammeter|voltmeter|switch)[^,;。]{0,12}[并串]|[并串][^,;。]{0,8}(?:电流表|电压表|开关)/i.test(text))return false
  const mixed=parallel.test(text)&&(series.test(text)||/[Ω)\d]\s*\+/.test(text))
  // With no numerical givens, a complete list of exact component IDs may
  // still state the topology. Use their unmodified values as parser metadata.
  if(!values.length){
    const tokens=refs(text)
    const names=tokens.map(m=>m[0].toUpperCase())
    if(names.length!==rs.length||new Set(names).size!==rs.length||names.some(k=>!ids.has(k)))return false
    for(const [i,m] of tokens.entries()){
      const id=names[i]!,p=rs.find(p=>p.id===id)!
      values.push({id,unit:'Ω',value:p.value!,start:m.index,end:m.index+m[0].length,left:'',right:'',symmetric:false})
    }
  }
  const named=new Set(values.flatMap(v=>v.id&&ids.has(v.id.toUpperCase())?[v.id.toUpperCase()]:[]))
  if(values.length!==rs.length)return false
  // Restrict a mixed verbal description to a complete and unambiguous ordering.
  const tail=text.slice(values.at(-1)?.end??0)
  const after=refs(tail).map(m=>m[0].toUpperCase())
  if(after.length&&(after.length!==rs.length||new Set(after).size!==rs.length||after.some(k=>!named.has(k))))return false
  const normalized=text.replace(/(R\d+|\))\s*串联?(?=\s*(?:\(|R\d+))/gi,'$1+')
    .replace(/(R\d+|\))\s*并联?(?=\s*(?:\(|R\d+))/gi,'$1∥')
  // IDs assigned automatically by the compiler carry no information from the student.
  try{
    const parts=listRs(values)
    const coded=inline(text,values,parts)
    if(!coded&&mixed&&!/\(|再|后|then|branch|group/i.test(text))return false
    if(!coded&&!mixed&&rs.length>2&&!/全部|三个都|全都|\ball\b/i.test(text)){
      // "R2 and R3 in parallel" says nothing about R1 even if its value
      // occurs in a preceding clause. Do not extrapolate that local statement.
      const listed=values.slice(1).every((v,i)=>/^[\s,、]*((和|与|及|and)\s*)?(R\d+\s*=\s*)?$/i.test(text.slice(values[i]!.end,v.start)))
      if(!listed||/[()]/.test(text))return false
      if(after.length){
        const names=refs(tail)
        const span=tail.slice(names[0]!.index,names.at(-1)!.index)
        if(span.replace(/R\d+|and|[和与及,、\s]/gi,''))return false
      }
    }
    if(!coded&&!named.size&&/[Ω)]\s*\+/.test(text)&&parallel.test(text))return false
    const expected=layoutRs(coded??(/[串并]/.test(normalized)?text:normalized),parts,values)
    return changedShape(d,s,expected,{a:'P',b:'0'},named)
  }catch{return false}
}
