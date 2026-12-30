/** Fill only a named cost or origin that the learner actually gave.
 * Do not treat an unfinished weighted network as if all its distances were 1. */
import type { Chalk, Part, Revise } from '../chalk/types.js'
import { conflict } from '../chalk/graph.js'
import { unitNames } from '../chalk/graph-lesson.js'
import { substitute } from '../chalk/graph-edit.js'
import { checkGraph, isVertex, nameOf, network } from '../chalk/graph-data.js'
import { endpoints, parseQuestion } from '../chalk/graph-ask.js'

const running=(walk:Part|undefined)=>walk?.kind==='walk'&&['dfs','bfs','dijkstra'].includes(String(walk.algorithm))
const end=/遍历完|最终|最后|完整顺序|先看结果|结果为|依次是|访问顺序是|已经|走完|finish|final |full order|result is/i
const begin=/先|起点|第一步|出发|刚开始|初始|从.{1,16}开始|重新|换成|改成|start|begin|initial|switch/i

/** conflict() deliberately permits a valid partial graph when teaching in
 * stages. Relabelling a supplied example needs the converse too: every
 * vertex, direction, cost and unit must already be visible and accounted for. */
export function completeGraph(source:string,scene:Chalk){
  if(!source||scene.domain!=='graph'||source.length>2500)return false
  const data=parseQuestion(source)
  if(data.error||!data.links.length||data.links.some(l=>l.directed===undefined))return false
  const resolved=substitute(scene)
  if(checkGraph(resolved).length)return false
  const g=network(resolved),units=unitNames(source)
  if(g.vertices.length!==data.names.length||g.vertices.some(v=>!data.names.includes(v.name))||
    g.edges.length!==data.links.length||units.size>1||g.unit!==([...units][0]??''))return false
  const rest=[...data.links]
  for(const edge of g.edges){
    const a=g.vertices[edge.u]!.name,b=g.vertices[edge.v]!.name
    const i=rest.findIndex(l=>l.directed===edge.directed&&l.weight===(edge.weighted?edge.weight:undefined)&&
      (a===l.a&&b===l.b||!edge.directed&&a===l.b&&b===l.a))
    if(i<0)return false
    rest.splice(i,1)
  }
  return !conflict({text:source,context:'',id:scene.id,zh:true},resolved)
}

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
    const fixed=action.example&&completeGraph(source,action)?{...action}:fill(action,source)
    if(action.example&&fixed!==action)delete fixed.example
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
