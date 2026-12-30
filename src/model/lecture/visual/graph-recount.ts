/** A spoken walk only follows arcs already on the board. */
import { stepActions, type Step } from '../types.js'
import type { Chalk, Revise } from '../chalk/types.js'
import type { Network, Arc } from '../chalk/graph-data.js'
import { modifying } from '../chalk/graph-journey.js'
import { held } from './sketch-common.js'

const wrong='Check each arrow on the current graph, the endpoints and the number of steps. A walk uses one existing edge per step'
const escape=(s:string)=>s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&')
const plain=(s:string)=>s.replace(/\\(?:to|rightarrow|longrightarrow)\b|--?>/g,'→').replace(/\\(?:leftarrow|longleftarrow)\b|<--?/g,'←')
  .replace(/\\(?:text|mathrm)\{([^{}]*)\}/g,'$1').replace(/[*$\x60]/g,'')
const index=(s:string)=>s.charCodeAt(0)-0xe000
const size=(s:string)=>{
  if(/^[-+\d.]+$/.test(s))return Number(s)
  const digit=(n:string)=>n==='两'?2:'零一二三四五六七八九'.indexOf(n)
  const [a,b]=s.split('十')
  return b===undefined?digit(s):(a?digit(a):1)*10+(b?digit(b):0)
}

// Before another prediction, only retrace edges already pointed out on
// this same topology. Do not search the graph for a way to finish a path.
function shown(history:readonly Step[],scene:Chalk,g:Network,path:Arc[]){
  const seen=new Set<string>()
  for(const step of history){
    for(const a of stepActions(step)){
      if(a.type==='chalk'&&a.id===scene.id)seen.clear()
      if(a.type!=='revise'||a.target!==scene.id)continue
      if(a.add||a.set||a.drop||a.vars)seen.clear()
      const labels=plain(step.say).replace(/\s/g,'')
      const ids=a.focus??[]
      for(const arc of path){
        const edge=g.vertices[arc.from]!.name+'→'+g.vertices[arc.to]!.name
        if(ids.includes(arc.edge.id)&&(ids.length===1||labels.includes(edge)))seen.add(arc.edge.id)
      }
    }
  }
  return path.every(arc=>seen.has(arc.edge.id))
}

export function graphRecount(scene:Chalk,g:Network,step:Step,history?:readonly Step[]):Revise|string|undefined{
  if(g.algorithm!=='none'||g.weighted||step.do&&step.do.type!=='write')return
  const raw=plain(step.say+'\n'+(step.do?.text??''))
  if(raw.length>2400||!/[→←]/.test(raw)||held.test(raw)||/[\uE000-\uE01F?？]|如果|假如|假设|不通|不成立|不能走|不存在|并非|错误|猜|预测|能否|遍历|访问顺序|邻接矩阵|邻接表|BFS|DFS|Dijkstra|what if|suppose|predict|visit order/i.test(raw))return
  if(!/顺着?箭头|沿着?箭头|路径|回路|有向环|绕.+圈|回到|[步跳]|\b(?:walk|hops?|steps?|cycle|path)\b/i.test(raw))return
  const claim=raw.replace(/(?:没(?:有)?|未|不(?:用|必|需(?:要)?)?)\s*(?:把|将)?(?:哪|任(?:何)?|任意)?一?条?(?:边|路|箭头|方向)?(?:被|给|的方向)?(?:反过来|反转|翻转|颠倒|掉头)|\bwithout reversing\b/gi,'未')
  if(modifying(claim)||/改边|改向|倒转|重画|新画|换方向|转向|掉头|连一条|反过来|反向|走反|加一条|不该走|没法走|走不成/.test(claim))return

  const names=g.vertices.map(v=>v.name)
  const label=new RegExp('(?<![A-Za-z0-9_])(?:'+[...names].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z0-9_])','gu')
  const masked=raw.replace(label,n=>String.fromCharCode(0xe000+names.indexOf(n)))
    .replace(/[ \t]/g,'').replace(/^→(?=[^\uE000-\uE01F\n]+$)/gmu,'')
  const chain=/[\uE000-\uE01F](?:[→←][\uE000-\uE01F])+/gu
  const runs=masked.match(chain)?.map(row=>row.includes('←')?row.split('←').reverse().join('→'):row)
  if(!runs)return /[→←↔]/u.test(masked)?wrong:undefined
  if(/[→←↔]/u.test(masked.replace(chain,''))||/→[\uE000-\uE01F]←|←[\uE000-\uE01F]→/.test(masked))return wrong
  const ids=runs[0]!.split('→').map(index)
  if(runs.some(row=>row!==runs[0])){
    // Do not turn two different claims into one path, or ignore a bad
    // arrow in the second claim while accepting the first.
    for(const row of runs){
      const parts=row.split('→').map(index)
      if(parts.slice(1).some((v,i)=>!g.rows[parts[i]!]!.some(a=>a.to===v)))return wrong
    }
    return
  }
  const path:Arc[]=[]
  for(let i=1;i<ids.length;i++){
    const arcs=g.rows[ids[i-1]!]!.filter(a=>a.to===ids[i])
    if(!arcs.length)return wrong
    if(arcs.length>1)return // A vertex pair alone does not identify a parallel edge.
    path.push(arcs[0]!)
  }
  const distance=/(?<![第每上下那这前后\d十])([+-]?\d+(?:\.\d+)?|[零一二两三四五六七八九十]+)\s*(?:步|跳|条(?:有向|无向)?边|hops?\b|steps?\b)(?![也都]?[没未])/giu
  for(const m of claim.matchAll(distance))if(size(m[1]!)!==path.length)return wrong
  const closed=/回到(?:了)?(?:原|出发|起)点|绕(?:了)?一圈|(?:这个|构成|形成|是|组成|走完)(?:了|一个|一条)?(?:有向环|回路)|(?:有向环|回路)[:：]|\b(?:cycle|closed walk)\b/i
  if(closed.test(raw)&&ids[0]!==ids.at(-1))return wrong
  for(const m of masked.matchAll(/(?:从([\uE000-\uE01F])出发|(?:出发点|起点)(?:是|为)?([\uE000-\uE01F]))/gu))
    if(index(m[1]??m[2]!)!==ids[0])return wrong
  for(const m of masked.matchAll(/(?:回到|终点是|终点为|最后到达|最后到)了?([\uE000-\uE01F])/gu))
    if(index(m[1]!)!==ids.at(-1))return wrong
  const focus=history&&!shown(history,scene,g,path)?scene.focus:[...new Set(path.map(a=>a.edge.id))]
  return {type:'revise',target:scene.id,focus}
}
