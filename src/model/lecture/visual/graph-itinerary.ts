/** Existing routes can be explained in prose, in a column of fares or
 * by accumulating partial sums. Check them against the resolved edges.
 * The only edit emitted here is a focus or a verified traversal frame. */
import type { Step } from '../types.js'
import type { Chalk, Revise } from '../chalk/types.js'
import { checkGraph,network,type Network,type Arc } from '../chalk/graph-data.js'
import { endpoints,parseQuestion } from '../chalk/graph-ask.js'
import { modifying } from '../chalk/graph-journey.js'
import { substitute } from '../chalk/graph-edit.js'
import { routeText,routeUnit } from '../chalk/graph-stops.js'
import { unitNames } from '../chalk/graph-lesson.js'
import { held } from './sketch-common.js'
import { completeGraph } from './graph-start.js'
import { graphSequence } from './graph-sequence.js'
import { graphRecount } from './graph-recount.js'

const wrong='Check the travel direction, individual costs, units and sum against the displayed graph. Do not edit a route while explaining it.'
const equal=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=32*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b))
const cost=(path:Arc[])=>path.reduce((s,a)=>s+a.edge.weight,0)
const same=(a:Arc[],b:Arc[])=>a.length===b.length&&a.every((x,i)=>x===b[i])
const count=(n:string)=>n==='两'?2:/^\d+$/.test(n)?Number(n):'零一二三四五六七八九'.indexOf(n)
const escape=(s:string)=>s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&')
const digit='(?:\\d+(?:\\.\\d+)?)'
const mark='[\\uE000-\\uE01F]'
const code=(s:string)=>s.charCodeAt(0)-0xe000

/** Bound exploration. Large graphs and ambiguous parallel arcs still use
 * the regular traversal tools. Never treat a truncated list as all routes. */
function alternatives(g:Network,start:number,end:number){
  const out:Arc[][]=[],seen=new Set<number>()
  let visits=0
  function follow(u:number,arcs:Arc[]):boolean{
    if(++visits>512||out.length>32)return false
    if(u===end){out.push(arcs);return true}
    seen.add(u)
    for(const a of g.rows[u]!){
      if(seen.has(a.to))continue
      if(g.rows[u]!.some(b=>a!==b&&a.to===b.to)||!follow(a.to,[...arcs,a]))return false
    }
    seen.delete(u)
    return true
  }
  if(follow(start,[])&&out.length&&out.length<=32)return out
}

/** Preserve the order of the addends. A partial sum can stand in for
 * a prefix of the same route, never for an unrelated route of equal cost. */
function ledger(p:Arc[],parts:number[]){
  for(let i=1;i+parts.length-1<=p.length;i++){
    if(!equal(cost(p.slice(0,i)),parts[0]!))continue
    if(parts.slice(1).every((v,k)=>equal(v,p[i+k]!.edge.weight)))return i+parts.length-1
  }
}

function routes(g:Network,scene:Chalk,step:Step,source:string):Revise|string|undefined{
  const action=step.do
  if(action&&action.type!=='write'&&action.type!=='derive')return
  if(g.algorithm!=='none'||g.walk?.property||!g.weighted||g.edges.some(e=>!e.weighted||e.weight<0))return
  const board=action?.type==='write'?action.text:action?.lines.map(l=>l.tex+' '+(l.why??'')).join('\n')??''
  const raw=step.say+'\n'+board
  if(raw.length>2400||held.test(board)||/[?？]|没有直达|并非|不是|不通|不存在|不能到|不能走|并不|别加|不要/.test(raw)||/[\uE000-\uE01F]|猜|是否|先想|如果|假设|假如|要是|预测|再加一|改|断掉|施工|封路|反向|重连|新增|另开|改道|更换|反过来|suppose|what if|predict/i.test(raw))return
  const spoken=routeText(raw.replace(/[*$\x60]/g,'').replace(/\\(?:to\b|rightarrow|longrightarrow)/g,'→')
    .replace(/\\(?:text|mathrm)\{([^{}]+)\}/g,'$1').replace(/[＋＝]/g,c=>c==='＋'?'+':'='))
  if(!/直达|换车|换乘|转车|经由|经[^\s]+、|走法|最少|最短|最快|最省|用时|总时间|总费用|总路程|总成本|少\s*\d|多\s*\d/u.test(spoken)||
    modifying(spoken.replace(/再?加(?:上)?\s*(?=[\d\p{Script=Han}]+(?:→|到|分钟|公里|元|秒))/gu,'')))return
  // This proof is only for the complete network supplied by the student.
  // A later edit invalidates that premise; other cues handle the new board.
  if(!completeGraph(source,scene))return
  const parsed=parseQuestion(source)
  const ends=endpoints(parsed.query??source,parsed.names)
  const names=g.vertices.map(v=>v.name),start=names.indexOf(ends.start??''),end=names.indexOf(ends.to??'')
  if(start<0||end<0||start===end)return
  const paths=alternatives(g,start,end)
  if(!paths)return
  const direct=paths.find(p=>p.length===1),min=Math.min(...paths.map(cost))
  const label=new RegExp('(?<![A-Za-z0-9_])(?:'+names.toSorted((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z0-9_])','gu')
  const masked=spoken.replace(label,n=>String.fromCharCode(0xe000+names.indexOf(n)))
  if([...unitNames(masked)].some(unit=>unit!==g.unit))return wrong
  const text=masked.replace(new RegExp('(?<=\\d)\\s*'+routeUnit,'giu'),'').replace(/[ \t　]/g,'')
  if(/←|↔/.test(text))return
  const rows=text.split('\n')
  const stated:Arc[][]=[]
  const extent=new Map<Arc[],number>()
  let choices=paths,adding=false,best=false
  function resolve(ids:number[]){
    const arcs:Arc[]=[]
    for(let i=1;i<ids.length;i++){
      const matches=g.rows[ids[i-1]!]!.filter(a=>a.to===ids[i])
      if(matches.length!==1)return
      arcs.push(matches[0]!)
    }
    return arcs
  }
  const sums=new RegExp('('+digit+'(?:\\+'+digit+')+)(?:=('+digit+'))?','gu')
  const amount=new RegExp('^(?:[(:]|耗时|用时|是|需|要|合计|共需|总共|总计|全程|共)?('+digit+')(?![\\d.+])','u')
  const chains=new RegExp(mark+'(?:→'+mark+')+','gu')
  for(const row of rows){
    const segments:Arc[][]=[]
    if(row.replace(chains,'').includes('→'))return wrong
    for(const m of row.matchAll(chains)){
      const p=resolve(m[0].split('→').map(code))
      if(!p||!paths.some(r=>r.some((a,i)=>a===p[0]&&same(p,r.slice(i,i+p.length)))))return wrong
      const v=amount.exec(row.slice(m.index+m[0].length))
      if(v&&!equal(Number(v[1]),cost(p)))return wrong
      stated.push(p);segments.push(p)
    }
    for(const m of row.matchAll(sums)){
      const parts=m[1]!.split('+').map(Number)
      if(m[2]!==undefined&&!equal(parts.reduce((x,y)=>x+y,0),Number(m[2])))return wrong
      adding=true
      choices=choices.filter(p=>{
        const n=ledger(p,parts)
        if(n===undefined||segments.some(span=>!same(span,p.slice(n-span.length,n))))return false
        extent.set(p,Math.max(extent.get(p)??0,n))
        return true
      })
    }
  }
  const total=new RegExp('(?:最少|最快|最省|最短)(?:用时|时间|耗时|费用|成本)?(?:是|为|:|只需|需要|只要|要)?('+digit+')','gu')
  for(const m of text.matchAll(total)){
    if(!equal(Number(m[1]),min))return wrong
    best=true
  }
  const via=new RegExp('(?:经由|经过|经)('+mark+'(?:、'+mark+')*)换([一二两三四五六七八九\\d]+)次车','gu')
  for(const m of text.matchAll(via)){
    const stations=m[1]!.split('、').map(code)
    const p=resolve([start,...stations,end])
    if(!p||stations.length!==count(m[2]!)||!paths.some(r=>same(p,r)))return wrong
    stated.push(p)
  }
  const changed=new RegExp(mark+'到'+mark+'(?:,?(?:再)?换(?:车到|乘到|到)?'+mark+')+','gu')
  for(const m of text.matchAll(changed)){
    const p=resolve([...m[0].matchAll(new RegExp(mark,'gu'))].map(t=>code(t[0])))
    if(!p||!paths.some(r=>same(p,r)))return wrong
    stated.push(p)
  }
  for(const m of text.matchAll(/(?:只有|一共|共有|总共)([一二两三四五六七八九\d]+)条(?:路|路径|走法)?/gu))
    if(count(m[1]!)!==paths.length)return wrong
  const allCosts=paths.map(cost)
  const comparisons=new RegExp('('+digit+')比('+digit+')(少|多|快|慢|省)('+digit+')','gu')
  for(const m of text.matchAll(comparisons)){
    const a=Number(m[1]),b=Number(m[2]),delta=Number(m[4])
    if(![a,b].every(v=>allCosts.some(t=>equal(t,v)))||!equal(/少|快|省/.test(m[3]!)?b-a:a-b,delta))return wrong
  }
  const delta=new RegExp('(?:少|多|省)(?:了)?('+digit+')','gu')
  for(const m of text.matchAll(delta)){
    if(text.slice(Math.max(m.index-1,0),m.index)==='最')continue
    if(!allCosts.some(a=>allCosts.some(b=>equal(Math.abs(a-b),Number(m[1])))))return wrong
  }
  const inequality=new RegExp('('+digit+')([<>])('+digit+')','gu')
  for(const m of text.matchAll(inequality)){
    const a=Number(m[1]),b=Number(m[3])
    if(![a,b].every(v=>allCosts.some(t=>equal(t,v)))||!(m[2]==='<'?a<b:a>b))return wrong
  }
  if(best||/最快|最少|最省|最短/.test(text)){
    choices=choices.filter(p=>equal(cost(p),min)&&stated.every(span=>same(span,p)))
    best=true
  }
  if(!choices.length)return wrong
  const selected=adding||best?choices.length===1?choices[0]:undefined:
    direct&&/直达/.test(text)&&stated.some(p=>same(p,direct))?direct:stated.length===1?stated[0]:undefined
  if(!selected||selected.length>8)return
  const visible=adding&&!best?selected.slice(0,extent.get(selected)):selected
  return {type:'revise',target:scene.id,focus:visible.map(a=>a.edge.id)}
}

export function graphItinerary(scene:Chalk,step:Step,source:string,beforePrediction?:readonly Step[]):Revise|string|undefined{
  if(scene.domain!=='graph'||scene.guess||step.beside||step.accent||step.do?.type==='ask'||step.say.length>1800||
    held.test(step.say)||/[?？]|猜|如果|要是|假设|假如|想想|再试|先试|会不会|怎么走|能不能|suppose|guess|predict/i.test(step.say))return
  const current=substitute(scene)
  if(checkGraph(current).length)return
  const g=network(current)
  const recount=graphRecount(scene,g,step,beforePrediction)
  if(beforePrediction||recount)return recount
  return graphSequence(scene,g,step,source)??routes(g,scene,step,source)
}
