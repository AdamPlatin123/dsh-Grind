import { inspect } from '../chalk/state.js'
import { comparedRoute,frameOf,traversalPath } from '../chalk/graph-run.js'
import type { Chalk, Revise } from '../chalk/types.js'

/** A described itinerary is evidence only when the endpoints, weights and
 * given total agree with the trace. A larger cost is a comparison, never a
 * new edge or a replacement for the best known distance. */
export function routeCue(scene:Chalk,line:string):Revise|undefined {
  if(!scene.parts.some(p=>p.kind==='walk'&&p.algorithm==='dijkstra')||
    /[?？]|先猜|准备|是否|假如|如果|要是|会不会|改为|新增|删掉|what if|suppose|guess/i.test(line)||
    !/经|通过|全程|总共|另外|另一|一共|用时|合计|最[快短]|总时间|总路程|总费用|共需|via|total|fastest|shortest|alternative/i.test(line))return
  const snap=inspect(scene)
  if(!snap.ok)return
  const {g,trace}=frameOf(snap.resolved,true)
  if(g.target<0||g.algorithm!=='dijkstra')return
  const end=trace.length-1,last=trace[end]!
  if(!last.order.includes(g.target))return
  const quote=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const names=g.vertices.map(p=>p.name).sort((a,b)=>b.length-a.length)
  const mentions:number[]=[]
  const letters=new RegExp('(?<![a-z0-9_])(?:'+names.map(quote).join('|')+')(?![a-z0-9_])','gu')
  const withoutNames=line.replace(letters,s=>{mentions.push(g.vertices.findIndex(v=>v.name===s));return ' '})
  const values=[...withoutNames.matchAll(/(?<![A-Za-z\d.])\d+(?:\.\d+)?(?![\d.])/g)].map(v=>Number(v[0]))
  const v=values.at(-1)
  if(v===undefined)return
  const patch=(at:number,focus:string[]):Revise|undefined=>
    scene.at===at&&scene.focus?.join()===focus.join()?undefined:{type:'revise',target:scene.id,at,focus}
  if(/另一|别的|其他|其余|换条|绕路|alternate|alternative|another/i.test(line)){
    const via=mentions.filter(i=>i!==g.start&&i!==g.target)
    const ids:number[]=[g.start,...via,g.target],focus:string[]=[]
    if(ids.length>81)return
    for(let i=1;i<ids.length;i++){
      const edges=g.rows[ids[i-1]!]!.filter(e=>e.to===ids[i])
      if(edges.length!==1)return
      focus.push(edges[0]!.edge.id)
    }
    const other=comparedRoute(g,last,focus)
    if(other&&Number(other.total)===v)return patch(end,focus)
    return
  }
  if(/全程|共需|总共|合计|最[快短]|总时间|总路程|总费用|一共|total|fastest|shortest/i.test(line)&&
    Number(last.distance[g.target])===v)return patch(end,[])
  if(mentions.length<2||!/经|通过|绕|via/i.test(line))return
  const updates=trace.filter(t=>t.event==='relax'&&t.arc&&mentions.includes(t.arc.from)&&mentions.includes(t.arc.to)&&
    Number(t.distance[t.arc.to])===v)
  if(updates.length!==1)return
  const t=updates[0]!
  return patch(trace.indexOf(t),traversalPath(t,t.arc!.to).map(a=>a.edge.id))
}
