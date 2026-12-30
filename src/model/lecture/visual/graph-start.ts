/** Fill only a named cost or origin that the learner actually gave.
 * Do not treat an unfinished weighted network as if all its distances were 1. */
import type { Chalk, Part, Revise } from '../chalk/types.js'
import { isVertex, nameOf } from '../chalk/graph-data.js'
import { endpoints, parseQuestion } from '../chalk/graph-ask.js'

const running=(walk:Part|undefined)=>walk?.kind==='walk'&&['dfs','bfs','dijkstra'].includes(String(walk.algorithm))
const end=/遍历完|最终|最后|完整顺序|先看结果|结果为|依次是|访问顺序是|已经|走完|finish|final |full order|result is/i
const begin=/先|起点|第一步|出发|刚开始|初始|从.{1,16}开始|重新|换成|改成|start|begin|initial|switch/i

function fill(next:Chalk,source:string):Chalk {
  if(!source||next.example)return next
  const data=parseQuestion(source)
  if(data.error||!data.links.length)return next
  const vertices=next.parts.filter(isVertex)
  const names=new Set(data.names)
  const label=(p:Part)=>names.has(nameOf(p))?nameOf(p):names.has(p.id)?p.id:undefined
  const pairs=new Map(vertices.map(p=>[p.id,label(p)]))
  if(new Set(pairs.values()).size!==pairs.size)return next
  const explicit=endpoints(source,data.names).start
  const start=explicit&&vertices.find(p=>label(p)===explicit)?.id
  let changed=false
  const parts=next.parts.map(p=>{
    if(running(p)&&p.start===undefined&&start){
      changed=true
      return {...p,start}
    }
    if(p.kind!=='edge'||p.weight!==undefined)return p
    const a=pairs.get(String(p.from)),b=pairs.get(String(p.to))
    if(!a||!b)return p
    const links=data.links.filter(l=>l.a===a&&l.b===b||!l.directed&&l.b===a&&l.a===b)
    if(links.length!==1||links[0]!.weight===undefined)return p
    changed=true
    return {...p,weight:links[0]!.weight}
  })
  return changed?{...next,parts}:next
}

export function graphStart(action:Chalk|Revise,prior:Chalk|undefined,source:string,line:string):Chalk|Revise {
  if(action.type==='chalk'){
    if(action.domain!=='graph')return action
    const fixed=fill(action,source)
    if(fixed.at!==undefined||fixed.guess||end.test(line)||!begin.test(line)||!fixed.parts.some(running))return fixed
    return {...fixed,at:0}
  }
  if(action.at!==undefined||prior?.domain!=='graph'||prior.id!==action.target||end.test(line))return action
  const old=prior.parts.find(p=>p.kind==='walk')
  const added=action.add?.find(p=>p.kind==='walk')
  const fields=action.set?.find(p=>p.id===old?.id)
  const after=added??(old?{...old,...fields}:undefined)
  const restart=!!added||!!fields&&(fields.algorithm!==undefined||fields.start!==undefined||fields.order!==undefined)
  const topology=action.add?.some(p=>p.kind==='edge'||isVertex(p))||action.drop?.length||
    action.set?.some(p=>p.from!==undefined||p.to!==undefined||p.weight!==undefined||p.directed!==undefined)
  return running(after)&&(restart||topology)?{...action,at:0}:action
}
