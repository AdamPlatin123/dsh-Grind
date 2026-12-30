/** A teacher may still be explaining a completed deletion. Replay only
 * past actions on this board, then validate the explanation against the
 * affected matrix cells and adjacency lists before focusing either row. */
import { stepActions,type Step } from '../types.js'
import { revise } from '../chalk/state.js'
import { cell,checkGraph,network,type Network,type Edge } from '../chalk/graph-data.js'
import { substitute } from '../chalk/graph-edit.js'
import type { Chalk,Revise } from '../chalk/types.js'
import { rowFocus } from './row-reference.js'

type Removed={before:Network,edge:Edge,at:number}
function shape(g:Network){
  return JSON.stringify([g.vertices.map(v=>[v.id,v.name]),g.edges.map(e=>[e.id,e.u,e.v,e.directed,e.weighted,e.weight])])
}

export function removedEdge(id:string,current:Network,history:readonly Step[]):Removed|undefined{
  let first=history.length
  while(first>0){
    --first
    if(stepActions(history[first]!).some(a=>a.type==='chalk'&&a.id===id))break
  }
  let replay:Chalk|undefined,last:Removed|undefined
  for(let index=first;index<history.length;index++){
    for(const action of stepActions(history[index]!)){
      if(action.type==='chalk'&&action.id===id){
        replay=action.domain==='graph'?action:undefined
        last=undefined
        continue
      }
      if(action.type==='ask')last=undefined
      if(!replay||!('target' in action)||action.target!==id)continue
      if(action.type==='cross'&&!action.snippet)return
      if(action.type!=='revise')continue
      const old=substitute(replay)
      if(checkGraph(old).length)return
      const before=network(old)
      const step=revise(replay,action,true)
      if(!step.ok)return
      const after=network(step.resolved)
      if(shape(before)!==shape(after)){
        last=undefined
        const edge=before.edges.find(e=>e.id===action.drop?.[0])
        if(!replay.guess&&edge&&action.drop?.length===1&&!action.add?.length&&
          shape({...before,edges:before.edges.filter(e=>e!==edge)})===shape(after))
          last={before,edge,at:index}
      }
      replay=step.scene
    }
  }
  if(!last||!replay||history.length-last.at>4||shape(network(substitute(replay)))!==shape(current))return
  return last
}

const context=/矩阵|格子|[一两二三\d]格|邻接表|的链|链表|邻居|表里|表那边|两个方向|adjacency (?:matrix|list)/iu
const future=/如果|假如|假设|还没|尚未|并没|没有删|要是|会怎样|猜|先想|请|再删|再去掉|再移|接着删|换成|变为有向|改成|改为|加上|增加|添加|加一条|添边|补|新建|另一个|下一步|稍后|先把|现在把|试试|能不能|是否|是不是|怎么删|如何删|would|suppose|predict/i
const past=/删(?:去|掉|除)?(?:了|过|后|一次)|删[^。；，]{1,34}(?:之后|以后|后)|少了|少一个|变空|变成空|没了|刚才|刚刚|原来|之前|已经|同一条边|不再|刚删|去掉.{0,30}后|移除.{0,30}后/u
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const number=(s:string)=>s==='两'||s==='二'?2:s==='一'?1:Number(s)
function agrees(text:string,g:Network,{before,edge:e}:Removed){
  const count=e.directed?1:2
  if(e.u===e.v||before.weighted||/无向图/.test(text)&&e.directed||
    /有向图/.test(text)&&!e.directed||e.directed&&/两格|两边|两处|两个方向|两个格子|对称/.test(text))return false
  const a=g.vertices[e.u]!.name,b=g.vertices[e.v]!.name
  const allowed=(x:string,y:string)=>x===a&&y===b||!e.directed&&x===b&&y===a
  const gone=(i:number,j:number)=>cell(before,i,j).text==='1'&&cell(g,i,j).text==='0'
  if(!gone(e.u,e.v)||!e.directed&&!gone(e.v,e.u))return false
  for(const m of text.matchAll(/(?:共|动|改了|改动了|要改|是|影响了)\s*([一二两三四五六七八九十\d]+)\s*个?(?:格子?|位置|处)/gu)){
    if(m.index&&text[m.index-1]==='不')continue
    if(number(m[1]!)!==count)return false
  }
  const names=g.vertices.map(v=>v.name)
  const label='('+[...names].sort((x,y)=>y.length-x.length).map(escape).join('|')+')'
  const seen=new Set<string>()
  let identified=false
  for(const m of text.matchAll(/\(\s*([^,()\s]+)\s*,\s*([^,()\s]+)\s*\)/gu)){
    const [x,y]=[m[1]!,m[2]!]
    if(!allowed(x,y))return false
    seen.add(x)
    identified=true
  }
  if(seen.size&&seen.size!==count&&/两格|两处|两个格子|两个位置/.test(text))return false
  // Values attached to cells are not vertex labels, even when the graph
  // contains vertices called “0” and “1”.
  const body=text.replace(/\)(\s*)(?:从\s*)?1\s*(?:→|变成|变为|改为|改成)\s*0/gu,')')
    .replace(/(?:从|由)\s*1\s*(?:→|变成|变为|改成|改为)\s*0/gu,'')
  if(/\)\s*(?:从\s*)?\d+\s*(?:→|变成|变为|改成|改为)|从\s*\d+\s*(?:变成|变为|改成|改为)\s*\d+/.test(body))return false
  const pair=new RegExp('(?<![A-Za-z0-9_])'+label+String.raw`\s*(→|←|—|–|-|能到|可以到|直达|连到|指向)\s*`+label+'(?![A-Za-z0-9_])','gu')
  for(const m of body.matchAll(pair)){
    const [x,op,y]=[m[1]!,m[2]!,m[3]!]
    if(e.directed&&/[-—–]/.test(op)||!(op==='←'?allowed(y,x):allowed(x,y)))return false
    identified=true
  }
  const row=new RegExp(label+String.raw`\s*的?\s*(?:邻接表|链表|链)(?:上|里|中)?\s*(?:也|就|直接)?\s*(?:少了?|去掉了|删掉了|没有了)\s*(?:一?个)?\s*(?:结点|节点|邻居)?\s*`+label,'gu')
  for(const m of body.matchAll(row)){
    if(!allowed(m[1]!,m[2]!))return false
    identified=true
  }
  const empty=new RegExp(label+String.raw`\s*的?\s*(?:邻接表|链表|链)\s*(?:也|就|直接)?\s*(?:变成空|变空|空了|为空)`,'gu')
  for(const m of body.matchAll(empty)){
    const v=names.indexOf(m[1]!)
    if(v!==e.u&&(e.directed||v!==e.v)||before.rows[v]!.length!==1||g.rows[v]!.length!==0)return false
  }
  return identified
}

/** history ends immediately before this sentence. Never pass future steps. */
export function graphDelta(scene:Chalk,line:string,history:readonly Step[]):Revise|undefined{
  if(scene.domain!=='graph'||scene.guess||!history.length||line.length>2000)return
  const text=line.replace(/["*`$“”]/gu,'').replace(/[（]/gu,'(').replace(/[）]/gu,')').replace(/，/gu,',').replace(/->|\\to\b|\\rightarrow/gu,'→')
  if(!context.test(text)||future.test(text)||!past.test(text))return
  // A rhetorical why followed immediately by an explanation is a recap.
  // A standalone question must leave the student's prediction untouched.
  if(/[?？]/.test(text)&&!/为什么[^?？]{1,60}[?？]\s*(?:这是|因为|由于|原因|无向图|有向图)/u.test(text))return
  const verbs=text.replace(/(?:删掉|删除|删去|去掉|移除|删)[^,。；！？]{0,34}?(?:之后|以后|后|过|了)/gu,'')
    .replace(/(?:所以|因此)?删一次(?=[,。；]|就|两边)/gu,'')
  if(/删|去掉|移除|断开|反向|再连|重连|调换|改接|新加|加边|另加|再加|添加|改一下|改动一下/.test(verbs))return
  const resolved=substitute(scene)
  if(checkGraph(resolved).length)return
  const g=network(resolved)
  if(g.algorithm!=='none'||g.weighted||g.walk?.property)return
  const last=removedEdge(scene.id,g,history)
  if(!last||!agrees(text,g,last))return
  const {u,v}=last.edge
  return rowFocus(scene,g,[g.vertices[u]!.id,g.vertices[v]!.id],text)
}
