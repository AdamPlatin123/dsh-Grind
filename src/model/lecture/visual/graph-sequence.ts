/** A visit order is NOT a list of adjacent pairs. Match the order against
 * actual traversal frames, including the chosen start and neighbour rule. */
import type { Step } from '../types.js'
import type { Chalk, Revise } from '../chalk/types.js'
import type { Network } from '../chalk/graph-data.js'
import { frames } from '../chalk/graph-run.js'
import { wantsBfs, wantsDfs } from '../chalk/graph-ask.js'

const sequence=/访问(?:次序|顺序|序列)|遍历(?:顺序|序列|次序)|先后顺序|先后访问|依次访问|次序|邻居|访问一次|一串|逐个访问|[BD]FS|广度优先|深度优先|visit order|breadth.first|depth.first/i
const quote=(s:string)=>s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&')
const same=(a:string[],b:string[])=>a.length===b.length&&a.every((x,i)=>x===b[i])
const wrong='Check the stated visit order against the visible graph, start vertex and neighbour order. A visit sequence is not an edge list.'

export function graphSequence(scene:Chalk,g:Network,step:Step,source:string):Revise|string|undefined{
  if(!g.walk||g.start<0||g.algorithm!=='bfs'&&g.algorithm!=='dfs')return
  const a=step.do
  const raw=step.say+'\n'+(a?.type==='write'?a.text:a?.type==='table'?a.label??'':'')
  if(!sequence.test(raw)||/删|断开|改(?:从|为|成|走|边)|增加|新增|加一条|重接|换起点|换成|翻转|reverse|delete|add |change/i.test(raw))return
  const text=raw.replace(/[*$\x60]/g,'')
  const names=g.vertices.map(v=>v.name)
  const name='(?:'+[...names].sort((a,b)=>b.length-a.length).map(quote).join('|')+')'
  const ascending=/按(?:照)?(?:字母|字典|编号)(?:的)?(?:升序|顺序|序)|升序|从小到大|ascending|alphabetical/i.test(text)
  const descending=/逆序|倒序|降序|从大到小|descending/i.test(text)
  const start=new RegExp('(?:从\\s*('+name+')\\s*(?:开始|出发|起步)|起点(?:都)?(?:是|为|在)\\s*('+name+')(?=[^A-Za-z0-9_]|$))','gu')
  for(const m of text.matchAll(start))if((m[1]??m[2])!==names[g.start])return wrong
  if((ascending&&!descending&&g.order!=='asc')||(descending&&g.order!=='desc'))return wrong
  const visits:string[][]=[]
  const sep='(?:\\s*(?:、|，|,|→|->|—)\\s*|\\s+)'
  const list=new RegExp('(?<![A-Za-z0-9_])'+name+'(?:'+sep+name+'){2,}(?![A-Za-z0-9_])','gu')
  for(const m of text.matchAll(list))visits.push(m[0].split(new RegExp(sep,'gu')))
  if(a?.type==='table'){
    const data=a.rows.slice(1).map(r=>r.map(x=>x.trim())).filter(r=>r.length>=3&&r.slice(1).some(x=>names.includes(x)))
    if(visits.length&&data.some(r=>r.slice(1).some(x=>!names.includes(x))))return wrong
    // A complete comparison table is not a claim about one method.
    if(data.length>1)return
    if(data.length)visits.push(data[0]!.slice(names.includes(data[0]![0]!)?0:1))
  }
  if(a?.type==='fill'&&a.values.length>=3&&(visits.length||a.values.every(x=>names.includes(x.trim()))))visits.push(a.values.map(x=>x.trim()))
  const visit=visits[0]
  if(!visit){
    if((ascending||descending)&&/邻居|邻接点|邻点|neighbou?r/i.test(text)&&!/[→←↔]/.test(text))
      return {type:'revise',target:scene.id,focus:[g.vertices[g.start]!.id]}
    return
  }
  if(!visits.every(row=>same(visit,row)))return wrong
  if(visit.length<g.vertices.length&&!/(?:完整|最终|全部|整个)/.test(text)&&a?.type!=='table'&&a?.type!=='fill')return
  // Resolve anonymous “程序一/二” only for a requested comparison and
  // only if exactly one traversal has the stated order.
  const bfs=wantsBfs.test(text),dfs=wantsDfs.test(text)
  const comparing=wantsBfs.test(source)&&wantsDfs.test(source)
  if(bfs&&dfs)return
  const choices=(['bfs','dfs'] as const).map(algorithm=>{
    const trace=frames({...g,algorithm},true)
    return {algorithm,trace,row:trace.at(-1)!.order.map(i=>names[i]!)}
  }).filter(m=>same(visit,m.row)&&
    (bfs?m.algorithm==='bfs':dfs?m.algorithm==='dfs':comparing||m.algorithm===g.algorithm))
  if(!choices.length)return wrong
  if(choices.length!==1)return
  const run=choices[0]!
  const update=run.algorithm===g.algorithm?{}:{set:[{id:g.walk.id,algorithm:run.algorithm}]}
  return {type:'revise',target:scene.id,...update,at:run.trace.length-1,focus:[]}
}
