import { checkGraph, network } from '../chalk/graph-data.js'
import { directedDegrees } from '../chalk/graph-property.js'
import { degreeRecap } from './graph-recap.js'
import type { Chalk } from '../chalk/types.js'
import type { Step, TableAction } from '../types.js'

const clean=(s:string)=>s.replace(/[\s*$]/g,'')
function read(scene?:Chalk){
  if(!scene||scene.domain!=='graph'||scene.guess||checkGraph(scene).length)return
  const g=network(scene),degrees=directedDegrees(g)
  if(!degrees||g.algorithm!=='none')return
  const nodes=new Map(g.vertices.map((v,i)=>[v.name,{id:v.id,...degrees[i]!}]))
  return {nodes,total:g.edges.length,walk:g.walk}
}
type Counts=NonNullable<ReturnType<typeof read>>

function column(title:string){
  const m=/^(原来|原先|之前|改前|反向前|旧|before|old|现在|当前|改后|反向后|新|after|new)?(?:的)?(入度|出度|in-?degree|out-?degree)$/i.exec(clean(title))
  if(!m)return
  return {prior:/^(原来|原先|之前|改前|反向前|旧|before|old)$/i.test(m[1]??''),key:/^入|^in/i.test(m[2]!)?'into' as const:'out' as const}
}
function compare(t:TableAction,now:Counts,old:Counts|undefined){
  const headers=t.rows[0]?.slice(1).map(column)
  if(!headers||!headers.length||headers.some(c=>!c||c.prior&&!old)||!headers.some(c=>!c?.prior))return
  for(const row of t.rows.slice(1)){
    const name=clean(row[0]??''),sum=/^(?:合计|总计|总和|共计|和|total|sum)$/i.test(name)
    if(!sum&&!now.nodes.has(name))return
    for(const [i,c] of headers.entries()){
      if(!c)continue
      const value=clean(row[i+1]??'')
      if(/^[?？…._—□]*$/u.test(value))continue
      if(!/^[+-]?\d+(?:\.\d+)?$/.test(value))return
      const data=c.prior?old!:now
      if(Number(value)!==(sum?data.total:data.nodes.get(name)?.[c.key]))return false
    }
  }
  return true
}

// A recap can repeat “reverse” after the actual edit. Validate the totals
// and the named differences against the two graphs, without editing either.
const totals=/(?:入度(?:之和|总和|和)|出度(?:之和|总和|和)|两列(?:各自|分别)?(?:加起来|合计|总和)|边数)(?:都|各自|仍然|仍|还|依然)?(?:是|为|等于|=|有)?([+-]?\d+(?:\.\d+)?)/gu
function summary(line:string,now:Counts,old:Counts){
  const sums=[...line.matchAll(totals)]
  if(!sums.length)return
  if(sums.some(m=>Number(m[1])!==now.total))return false
  const label=[...now.nodes.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|')
  for(const m of line.matchAll(/(?:贡献|只记|记了)(\d+)次(?:出度|入度)(?:[、,，](\d+)次(?:出度|入度))?/gu)){
    if(Number(m[1])!==1||m[2]&&Number(m[2])!==1)return false
  }
  const delta=new RegExp('('+label+')(?:的)?(入度|出度)?(?:又|就)?(多|少|增加|减少)(?:了)?(\\d+)','gu')
  for(const m of line.matchAll(delta)){
    const type=m[2]??line.slice(0,m.index).match(/出度|入度/g)?.at(-1)
    const then=old.nodes.get(m[1]!),current=now.nodes.get(m[1]!)
    if(!type||!then||!current)return
    const axis=type==='入度'?'into':'out'
    if(current[axis]-then[axis]!==Number(m[4])*(/多|增加/.test(m[3]!)?1:-1))return false
  }
  return true
}

export function graphDegree(previous:Chalk,steps:readonly Step[],index:number,zh:boolean,original?:Chalk):Step|string|undefined {
  const step=steps[index],action=step?.do
  if(!step||step.beside||!action||action.type!=='table'&&action.type!=='fill'&&action.type!=='light'&&action.type!=='write')return
  const now=read(previous)
  if(now?.walk?.property!=='degree')return
  const old=original?.id===previous.id?read(original):undefined
  const problem=zh?'请按箭头重新核对改前和改后的数字。起点记 1 次出度，终点记 1 次入度，每一列的和都等于有向边数。'
    :'Check the directed graph. Each edge counts once out of its source and once into its destination.'
  const edited=steps.slice(0,index).some(s=>s.do?.type==='revise'&&s.do.target===previous.id&&(s.do.add?.length||s.do.drop?.length||s.do.set?.some(e=>e.from||e.to)))
  if(action.type==='write'){
    const line=clean(step.say+'。'+action.text)
    if(!old||!original||!/(入度|出度)/.test(line))return
    if(/删|封|去掉|移除|断开|切断/.test(line)){
      const cue=degreeRecap(original,previous,steps.slice(0,index),step.say,action.text)
      return cue===false?problem:cue?{...step,beside:cue}:undefined
    }
    if(!edited||/[?？]|如果|假如|请|再(?:把|加|反|改|删|添)|现在把|新增|改成|改为|接下来|下一步/.test(line))return
    const checked=summary(line,now,old)
    return checked===undefined?undefined:checked?step:problem
  }
  const table=action.type==='table'?action:steps.slice(0,index).find(s=>s.do?.type==='table'&&s.do.id===action.target)?.do
  if(table?.type!=='table'||table.style&&table.style!=='table')return
  const rows=table.rows.map(row=>[...row])
  for(const s of steps.slice(0,index+1)){
    const fill=s.do
    if(fill?.type!=='fill'||fill.target!==table.id)continue
    const row=rows[fill.row],offset=(fill.col??1)-1
    if(!row||offset<1||offset+fill.values.length>row.length)return
    row.splice(offset,fill.values.length,...fill.values)
  }
  const valid=compare({...table,rows},now,edited?old:undefined)
  if(!valid)return valid===false?problem:undefined
  const spoken=clean(step.say)
  for(const m of spoken.matchAll(/(\d+(?:\+\d+)+)=(\d+)/g)){
    if(m[1]!.split('+').reduce((s,v)=>s+Number(v),0)!==Number(m[2]))return problem
  }
  for(const m of spoken.matchAll(/([^,，。；;：:]{1,40}?)(?:进来|入度)(\d+)条?[,，、](?:出去|出度)(\d+)/gu)){
    const node=now.nodes.get(m[1]!)
    if(node&&(node.into!==Number(m[2])||node.out!==Number(m[3])))return problem
  }
  if(action.type==='light'&&action.row){
    const item=now.nodes.get(clean(rows[action.row]?.[0]??''))
    if(item)return {...step,beside:{type:'revise',target:previous.id,focus:[item.id]}}
  }
  return step
}
