import { metric,ohmic } from '../../../model/lecture/chalk/circuit-net.js'
import { solve } from '../../../model/lecture/chalk/circuit-solve.js'
import type { Result } from '../../../model/lecture/chalk/circuit-solve.js'
import type { Chalk } from '../../../model/lecture/chalk/types.js'

// "Total" is unambiguous only for a passive load with one source.
export function singleSupply(s:Result) {
  const active=s.net.edges.filter(p=>!ohmic(p)&&!['wire','switch','ammeter','voltmeter','diode'].includes(p.kind))
  if(active.length===1&&active[0]!.kind==='source')return active[0]!
}

/** On a phone only one circuit is visible. Keep the same branch in view even
 * when the teacher switches the target quantity between the two conditions. */
export function currentChange(before:Chalk,after:Chalk,zh:boolean) {
  if(after.domain!=='circuit'||before.domain!=='circuit'||!after.focus?.length||after.focus.length>2)return
  const left=solve(before),right=solve(after)
  const a=singleSupply(left),b=singleSupply(right)
  if(!a||!b||a.id!==b.id||right.net.quantity!=='current')return
  const parts:string[]=[]
  for(const id of after.focus) {
    const p=left.net.edges.find(e=>e.id===id),q=right.net.edges.find(e=>e.id===id)
    if(!p||!q||p.kind!==q.kind||(!ohmic(p)&&id!==a.id))return
    const source=id===b.id
    const name=source?(zh?'干路':'Total'):id
    const value=(s:Result)=>source?-s.branch.get(id)!.i:Math.abs(s.branch.get(id)!.i)
    const x=value(left),y=value(right)
    if(Math.abs(x-y)<=1e-10*Math.max(Math.abs(x),Math.abs(y))){
      parts.push(name+(zh?' 电流不变':' unchanged'))
      continue
    }
    const [u,unit]=metric(x,'A',7).split(' '),v=metric(y,'A',7)
    if(v===metric(x,'A',7))return
    parts.push(name+' '+(v.endsWith(' '+unit)?u:metric(x,'A',7))+' → '+v)
  }
  return parts.join(' · ')
}
