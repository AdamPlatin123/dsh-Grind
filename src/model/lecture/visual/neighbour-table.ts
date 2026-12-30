import { checkGraph, network, type Network } from '../chalk/graph-data.js'
import type { Chalk, Revise } from '../chalk/types.js'
import { stepActions, type Step } from '../types.js'

const before=/修(?:路|桥)前|(?:增加|添加|加|连|修|补|改|修改|更新)(?:上|这条|新|这条新)?(?:边|路|连接|线)?(?:之|以)?前|原来|原始|原先|之前的|旧(?:表|名单|邻接表)|\b(?:before|original|previous|old)\b/iu
const listed=/邻接表|邻居|邻点|相邻|邻接点|直达|一步能到|出边|neighbou?rs?|adjacen(?:t|cy)|outgoing/iu
const clean=(text:string)=>text.replace(/[$*]/g,'').trim()
const same=(a:number[],b:number[])=>a.length===b.length&&a.every((x,i)=>x===b[i])
const neighbours=(g:Network,i:number)=>g.rows[i]!.map(e=>e.to).sort((a,b)=>a-b)

function readRow(g:Network,text:string){
  const body=clean(text).replace(/^\[([^\]]*)\]$|^\{([^}]*)\}$/,'$1$2').trim()
  const index=(s:string)=>g.vertices.findIndex(v=>v.name===s)
  if(index(body)>=0)return [index(body)]
  if(/^(?:|无|空|没有|空集|∅|—|-|none|null)$/i.test(body))return []
  const items=body.split(/\s*(?:[,，、;；]|→|->)\s*/)
  const values=(items.length===1&&/\s/.test(body)?body.split(/\s+/):items).map(index)
  return values.includes(-1)?undefined:values.sort((a,b)=>a-b)
}

/** The earlier revision has already changed the network. Undo only a
 * witnessed addition on a private copy to verify the teacher's starting
 * list. A display change or focus beside a prior fill is not another edit. */
function addedEdges(scene:Chalk,steps:readonly Step[],start:number,end:number){
  const walk=scene.parts.find(p=>p.kind==='walk')
  for(let k=end-1;k>=0;k--){
    for(const action of stepActions(steps[k]!).reverse()){
      if(action.type==='ask'||action.type==='chalk'||action.type==='cross'&&action.target===scene.id)return
      if(action.type!=='revise'||action.target!==scene.id)continue
      if(action.drop?.length||action.set?.some(e=>e.id!==walk?.id||Object.keys(e).some(key=>key!=='id'&&key!=='view')))return
      if(!action.add?.length)continue
      if(k>=start||action.add.some(p=>p.kind!=='edge'||!scene.parts.some(q=>q.id===p.id&&q.kind==='edge'&&
        q.from===p.from&&q.to===p.to&&q.directed===p.directed)))return
      return action.add.map(e=>e.id)
    }
  }
}

/** Keep the live, edited graph beside the teacher's row-by-row rewrite. The
 * table caption persists through fills, so it describes the transition.
 * Only the diagram title and focus track which rows have changed so far. */
export function neighbourTable(previous:Chalk,steps:readonly Step[],index:number,zh:boolean):Step|string|undefined {
  const step=steps[index],action=step?.do
  if(previous.domain!=='graph'||previous.guess||!step||step.beside||!action||action.type!=='table'&&action.type!=='fill')return
  const start=action.type==='table'?index:steps.findIndex((s,i)=>i<index&&s.do?.type==='table'&&s.do.id===action.target)
  const first=steps[start],table=first?.do
  if(!first||table?.type!=='table'||table.style&&table.style!=='table'||table.rows.some(row=>row.length!==2))return
  const description=first.say+' '+(table.label??'')
  if(!before.test(description)||!listed.test(description+' '+table.rows[0]?.[1])||checkGraph(previous).length)return
  const added=addedEdges(previous,steps,start,index)
  if(!added)return
  const graph=network(previous)
  if(graph.weighted||graph.algorithm!=='none'||graph.walk?.property||table.rows.length!==graph.vertices.length+1)return
  const old=network({...previous,parts:previous.parts.filter(p=>!added.includes(p.id))})
  if(graph.vertices.some(v=>/[,，、;；→]|->/.test(v.name)))return
  const rows=table.rows.slice(1)
  const at=rows.map(row=>graph.vertices.findIndex(v=>v.name===clean(row[0]!)))
  if(at.includes(-1)||new Set(at).size!==graph.vertices.length)return
  const changed=new Set(at.filter(i=>!same(neighbours(old,i),neighbours(graph,i))))
  if(!changed.size)return
  const incorrect=zh?'请用加边前的邻接表作起点，每次只更新对应顶点的邻居。检查方向和新添的邻居。'
    :'Check the original adjacency list and update only neighbours reached by the added edge.'
  for(const [row,i] of at.entries()){
    const found=readRow(old,rows[row]![1]!)
    if(!found)return
    if(!same(found,neighbours(old,i)))return incorrect
  }
  let focus=added
  for(let k=start+1;k<=index;k++){
    const write=steps[k]?.do
    if(write?.type!=='fill'||write.target!==table.id)continue
    const row=write.row-1,i=at[row],col=write.col??1
    if(i===undefined||col<1||col>2||write.values.length!==3-col)return
    if(col===1&&clean(write.values[0]!)!==graph.vertices[i]!.name)return incorrect
    const found=readRow(graph,write.values[2-col]!)
    if(!found||!same(found,neighbours(graph,i)))return incorrect
    changed.delete(i)
    focus=[graph.vertices[i]!.id]
  }
  const title=changed.size?zh?'改后图 · 正在更新名单':'Updated graph · editing the list'
    :zh?'改后图 · 名单已对齐':'Updated graph · list matches'
  const beside:Revise={type:'revise',target:previous.id,focus,title}
  if(graph.walk&&graph.view!=='graph')beside.set=[{id:graph.walk.id,view:'graph'}]
  if(action.type==='fill')return {...step,beside}
  const label=zh?'邻接表 · 从改前的名单逐行更新':'Adjacency list · updating the old rows'
  return {...step,do:{...table,label},beside}
}
