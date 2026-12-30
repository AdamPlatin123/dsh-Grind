/** Old diagrams have directed edges. Bring the exact named diagram into graph views, preserving
 * its identity, positions and labels. Never reinterpret descriptive edge captions as numeric costs. */
import type { DiagramAction } from '../types.js'
import type { Chalk, Inquiry, Part } from '../chalk/types.js'
import { uniqueId } from '../chalk/graph-data.js'
import { direction, parseQuestion } from '../chalk/graph-ask.js'
import { makeWalk } from '../chalk/graph-lesson.js'

export function liftDiagram(raw:DiagramAction,q:Inquiry,line:string):Chalk|undefined {
  const {nodes,edges}=raw
  const names=nodes.map(n=>n.label)
  if(nodes.some(n=>n.value)||new Set(names).size!==nodes.length)return
  const byName=new Map(nodes.map(n=>[n.label,n.id]))
  const seen=new Set(byName.values())
  const text=q.text+'\n'+line
  const weighted=edges.some(e=>e.label)
  if(weighted&&edges.some(e=>!e.label||!/^[-+]?\d+(?:\.\d+)?$/.test(e.label)))return
  if(!weighted&&/(权重|边权|加权|带权|权值|weighted)/i.test(text))return
  const input=parseQuestion(q.text)
  if(input.links.length&&(input.links.length!==edges.length||input.names.some(k=>!byName.has(k))||
    !weighted&&input.links.some(e=>e.weight!==undefined)))return
  if(direction(q.text)!==undefined&&direction(line)!==undefined&&direction(line)!==direction(q.text))return
  const directed=direction(text)??true
  const walk=makeWalk(uniqueId(seen,'walk'),text,names,byName,weighted,directed)
  if(!walk)return
  const axis=(k:'col'|'row')=>{
    const values=nodes.map(n=>n[k]),min=Math.min(...values),span=Math.max(...values)-min
    return (v:number)=>span?(v-min)*100/span:50
  }
  const x=axis('col'),y=axis('row')
  const parts:Part[]=nodes.map(n=>({id:n.id,kind:'vertex',label:n.label,x:x(n.col),y:y(n.row)}))
  for(const e of edges)parts.push({kind:'edge',id:uniqueId(seen,'edge'),from:e.from,to:e.to,...(weighted?{weight:Number(e.label)}:{})})
  return {type:'chalk',id:q.id,domain:'graph',parts:[...parts,walk],at:0,...(input.links.length?{}:{example:true})}
}
