/** Read an existing itinerary in a teacher's explanation. No inferred edge,
 * traversal step, weight or answer is ever written back by this recognizer. */
import { checkGraph,network,type Arc,type Network } from '../chalk/graph-data.js'
import { substitute } from '../chalk/graph-edit.js'
import { modifying } from '../chalk/graph-journey.js'
import { frames,traversalPath } from '../chalk/graph-run.js'
import { routeText,routeUnit } from '../chalk/graph-stops.js'
import { directedDegrees } from '../chalk/graph-property.js'
import { removedEdge } from './graph-delta.js'
import type { Step } from '../types.js'
import type { Chalk,Revise } from '../chalk/types.js'

const num=String.raw`\d+(?:\.\d+)?`
const value=String.raw`${num}(?:\s*${routeUnit})?`
const equal=(a:number,b:number)=>Math.abs(a-b)<=Number.EPSILON*32*Math.max(1,Math.abs(a),Math.abs(b))
const plus=/(?:\+|再?加(?:上)?)/u
const arithmetic=new RegExp(String.raw`(${value}(?:\s*${plus.source}\s*${value}){1,31})\s*(?:=|等于|就是|合计|一共|是|共)\s*(${num})(?:\s*${routeUnit})?`,'giu')
const numbers=(s:string)=>Array.from(s.matchAll(new RegExp(num,'gu')),m=>Number(m[0]))
const escaped=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')

// “再加 4 分钟” can be arithmetic. A requested change, including a new
// parallel route with exactly the existing duration, is still an edit.
function narration(s:string){
  if(/[?？]|如果|假设|若是|假如|是否|先猜|想想|能否|会不会|能不能|怎么走|未知|走不通|不能走|不存在|不经过|改|新建|增|重接|另接|换成|替换|补|平行|重边|减去|关停|撤|重新连接|标上|调成|设为|翻转|反向|起点换|终点换|BFS|DFS|Dijkstra|遍历|邻接表|邻接矩阵/i.test(s))return false
  const plain=s.replace(/(?:并|也)?(?:没有|未|没有被|未被)(?:切断|封闭|移除|断开|封掉)/gu,'')
    .replace(/封路(?:后|以后|之后|前)/gu,'')
    .replace(new RegExp(String.raw`再?加(?:上)?\s*(?=${num}\s*(?:${routeUnit})(?!\s*的?(?:边|路线|道路|路段|通道|弧)))`,'giu'),'+')
    .replace(/(\d)\s*加(?:上)?\s*(?=\d)/gu,'$1+')
  return !modifying(plain)&&!/封|切断|加(?!起来|在一起|法|权|和)|去掉|断路|新开|多一条|开通|调高|调低/.test(plain)
}

type Itinerary={arcs:Arc[],end:number}
type Stop={v:number;start:number;end:number}
const connector=/^(?:→|[,;]?(?:先|后|再|然后|接着|继续|接下来|最后|接下来再|再直接|然后再)?(?:直接|可以|能|再)?(?:到达|到|去|至|通往|直达|经由|经过|经|走到|走向))$/u
const repeat=/^(?:[,;。]?(?:再|接着|继续|然后|最后)?(?:从|由)?)$/u
const duration=new RegExp(String.raw`^(?:[(]|用时|耗时|需要|需|用|要|花|走|耗费|共需)?(${num})(?:${routeUnit})?[)]?`,'iu')
function paths(g:Network,s:string,stops:Stop[]){
  const runs:Itinerary[]=[]
  let run:Itinerary|undefined,arrows=0
  const legValues:number[]=[]
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1]!,b=stops[i]!
    let gap=s.slice(a.end,b.start).replace(/\s/g,'')
    if(run){
      const time=duration.exec(gap)
      if(time)gap=gap.slice(time[0].length)
    }
    if(run&&a.v===b.v&&repeat.test(gap))continue
    if(!connector.test(gap)){
      if(/[→←↔]/.test(gap))return
      run=undefined
      continue
    }
    if(gap==='→')arrows++
    const arcs=g.rows[a.v]!.filter(c=>c.to===b.v)
    const arc=arcs[0]
    if(!arc||arcs.length!==1||!arc.edge.weighted||a.v===b.v)return
    if(!run){
      run={arcs:[],end:b.end}
      runs.push(run)
    }
    run.arcs.push(arc)
    run.end=b.end
    const after=s.slice(b.end,stops[i+1]?.start).trim()
    const tight=after.replace(/\s/g,'')
    const claim=duration.exec(tight)
    if(claim&&!/^[+加=]/.test(tight.slice(claim[0].length))){
      const amount=Number(claim[1])
      if(equal(amount,arc.edge.weight))legValues.push(arc.edge.weight)
      else if(legValues.length||tight.startsWith('(')||!equal(amount,sum(weights(run))))return
    }
  }
  if(!runs.length||arrows!==(s.match(/→/g)??[]).length||runs.some(r=>r.arcs.length<2))return
  return {runs,legValues}
}

const weights=(r:Itinerary)=>r.arcs.map(a=>a.edge.weight)
const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0)
function fits(xs:number[],ys:number[]){
  return xs.length===ys.length&&xs.every((x,i)=>equal(x,ys[i]!))
}

/** A second sum may be a comparison via one other named place. Require
 * exactly one directed two-leg route with the given costs in that order. */
function via(g:Network,r:Itinerary,stops:Stop[],xs:number[]){
  if(xs.length!==2)return false
  const from=r.arcs[0]!.from,to=r.arcs.at(-1)!.to
  const choices=g.rows[from]!.filter(a=>{
    if(a.to===from||a.to===to||!stops.some(v=>v.v===a.to))return false
    const next=g.rows[a.to]!.filter(b=>b.to===to)
    return next.length===1&&fits(xs,[a.edge.weight,next[0]!.edge.weight])
  })
  return choices.length===1
}

/** For teacher prose and any attached write text, before detecting edits.
 * An inconclusive match leaves normal editing and conflict checks intact. */
export function graphRecap(scene:Chalk,line:string):Revise|undefined{
  if(scene.domain!=='graph'||scene.guess||line.length>2500)return
  const text=routeText(line).replaceAll('**','').replaceAll('＋','+').replaceAll('＝','=')
  if(!/到|去|至|经|通往|直达|走向|→/.test(text)||!narration(text))return
  const resolved=substitute(scene)
  if(checkGraph(resolved).length)return
  const g=network(resolved)
  if(!g.weighted||g.algorithm!=='none'||g.walk?.property||g.vertices.length<3||g.edges.some(e=>!e.weighted||e.weight<0))return
  const names=g.vertices.map(v=>v.name)
  const choices=[...names].sort((a,b)=>b.length-a.length).map(escaped).join('|')
  const boundary=String.raw`(?:(?![A-Za-z0-9_])|(?<=\p{Script=Han})(?=${num}\s*${routeUnit}))`
  const label=new RegExp('(?<![A-Za-z0-9_])(?:'+choices+')'+boundary,'gu')
  const stops:Stop[]=[]
  const masked=text.replace(label,(name:string,start:number)=>{
    stops.push({v:names.indexOf(name),start,end:start+name.length})
    return '@'.repeat(name.length)
  })
  if(stops.length<3||stops.length>160||/[←↔]|→[^@,;。\n]*→/.test(masked))return
  const parsed=paths(g,text,stops)
  if(!parsed)return
  const {runs,legValues}=parsed
  const main=runs[0]!
  const costs=weights(main),totals=runs.map(r=>sum(weights(r)))
  if(main.arcs.length>8||new Set(main.arcs.map(a=>a.edge.id)).size!==main.arcs.length)return
  if(/最少|最省|最短|最快/.test(text)){
    const statedBest=new RegExp(String.raw`(?:最少|最省|最短|最快)(?:时间|用时|耗时)?(?:只?需(?:要)?|只?要|用|的?是|为|:)?\s*(${num})\s*${routeUnit}`,'giu')
    for(const m of masked.matchAll(statedBest))if(!equal(Number(m[1]),sum(costs)))return
    const start=main.arcs[0]!.from,target=main.arcs.at(-1)!.to
    const last=frames({...g,algorithm:'dijkstra',start,target},true).at(-1)
    if(!last?.order.includes(target)||!equal(sum(traversalPath(last,target).map(a=>a.edge.weight)),sum(costs)))return
  }
  const unit=new RegExp(String.raw`${num}\s*(${routeUnit})`,'giu')
  for(const m of masked.matchAll(unit))if(m[1]!.toLowerCase()!==g.unit.toLowerCase())return
  let confirmed=false
  const compared:number[]=[]
  const ledger=masked.replace(new RegExp(String.raw`(${num}\s*${routeUnit})(?:的)?(?:那条路|这条路|的路|那一段|这一段)?\s*,\s*再?加(?:上)?\s*(?=\d)`,'giu'),(m:string,c:string)=>(c+'+').padEnd(m.length))
  for(const m of ledger.matchAll(arithmetic)){
    const amounts=numbers(m[1]!),total=Number(m[2])
    if(!equal(sum(amounts),total))return
    const preceding=runs.findLast(r=>r.end<=m.index)
    if(preceding&&/^[\s:=,。]*$/u.test(ledger.slice(preceding.end,m.index))&&!fits(amounts,weights(preceding)))return
    const nearby=stops.filter(v=>v.start>=(preceding?.end??0)&&v.end<=m.index&&
      v.v!==main.arcs[0]!.from&&v.v!==main.arcs.at(-1)!.to)
    const match=runs.find(r=>fits(amounts,weights(r))&&nearby.every(v=>r.arcs.some(a=>a.to===v.v)))
    if(match){
      if(fits(amounts,costs))confirmed=true
    }else{
      if(new Set(nearby.map(s=>s.v)).size!==1||!via(g,main,nearby,amounts))return
      compared.push(...amounts,total)
    }
  }
  const remaining=ledger.replace(arithmetic,' ')
    .replace(/\((?:原来|原先|之前|以前)[^()@]{1,40}\)/gu,' ')
  if(/(?:[+\-]|加(?:上)?)\s*\d/.test(remaining))return
  for(const amount of numbers(remaining)){
    if(equal(amount,sum(costs)))confirmed=true
    else if(![...totals,...legValues,...compared].some(x=>equal(x,amount)))return
  }
  if(!confirmed&&!fits(legValues,costs))return
  return {type:'revise',target:scene.id,focus:main.arcs.map(a=>a.edge.id)}
}

// A heading such as “remove X → Y” can introduce a before/after ledger.
// Only the spoken past plus the actual deletion makes this a recap. Keep
// new instructions on the regular editing path, even in a second clause.
const deletion='(?:删(?:掉|除|去)?|封(?:掉|闭)?|去掉|移除|断开|切断)'
const subject='(?:[一1这那]条)?(?:有向)?(?:边|弧|路)?§(?:这条边|的边)?'
const completed=deletion+'(?:'+subject+'|它|这条边)?(?:之?后|以后|了|过)'
function lookingBack(body:string){
  if(/[?？]|如果|假如|假设|要是|是否|怎么|还没|没有|并未|尚未|猜|请|试试|再|另|接着|接下来|下一步|现在把|重新|恢复|还原|加回|补回|多一条|无向|准备|还要|打算/.test(body))return false
  const spoken=body.split('\n')[0]!
  if(!/原先|原来|原本|之前|刚刚|刚才|已经|记过|少了|过后|之后|以后/.test(spoken)&&!new RegExp(completed,'u').test(spoken))return false
  const rest=body
    .replace(new RegExp('\n'+deletion+subject+':','u'),'')
    .replace(new RegExp(completed,'gu'),'')
    .replace(new RegExp('(?:它|这条边|§)一'+deletion,'gu'),'')
    .replace(new RegExp(deletion+'(?:它|这条边)(?=也?(?:两边|两列|两栏|两端)各?少)','gu'),'')
  return !modifying(rest)&&!/封|改|添|补|换|连上|重连|多了|加(?!起来|在一起|和|法)/.test(rest)
}

/** false means the stated edge or a count contradicts this board. An
 * ambiguous instruction is left to the normal graph editor instead. */
export function degreeRecap(original:Chalk,scene:Chalk,history:readonly Step[],say:string,note:string):Revise|false|undefined{
  if(original.id!==scene.id||scene.guess||original.guess||say.length+note.length>2500)return
  if(history.some(s=>s.do?.type==='chalk'||s.beside?.type==='chalk'))return
  const g=network(scene)
  const last=removedEdge(scene.id,g,[{say:'',do:original},...history])
  if(!last||!last.edge.directed||last.before.edges.length!==network(original).edges.length)return
  const {u,v}=last.edge
  if(u===v||g.edges.some(e=>e.u===u&&e.v===v))return
  const before=directedDegrees(last.before),after=directedDegrees(g)
  if(!before||!after)return
  const from=g.vertices[u]!,to=g.vertices[v]!
  const endpoint=(axis:string)=>axis==='出度'?from:to
  const choice=g.vertices.map(x=>x.name).sort((a,b)=>b.length-a.length).map(escaped).join('|')
  const pair=new RegExp('(?<![A-Za-z0-9_])('+choice+')\\s*(→|←|指向|连到)\\s*('+choice+')(?![A-Za-z0-9_])','gu')
  const words=(say+'\n'+note).replace(/[*$`]/gu,'').replace(/：/gu,':')
    .replace(/->|\\(?:to|rightarrow)\b/gu,'→').replace(/<-|\\leftarrow\b/gu,'←')
  if(words.includes('§')||!words.includes('入度')||!words.includes('出度'))return
  let conflict=false,confirmed=false
  // Numeric vertex names can coincide with both numbers of a degree
  // transition. Keep an arrow attached to a count out of the edge parser.
  const claims=words.replace(/[^\S\n]/gu,'')
    .replace(/((?:总和|之和|合计|边数|入度和?|出度和?)(?:都|均)?(?:[:=从由]|是|为|等于)?\d+)→(?=\d)/gu,'$1变成')
  const line=claims.replace(pair,(_,a:string,arrow:string,b:string)=>{
    const [x,y]=arrow==='←'?[b,a]:[a,b]
    if(x!==from.name||y!==to.name)conflict=true
    return '§'
  })
  if(!line.includes('§')||!lookingBack(line.replace(/\d+(?:变成|变为)\d+/gu,'')))return

  // A numeric transition is not a second directed edge. Check both
  // endpoints of the transition before consuming it, including the name
  // in a marginal note like “少在 X 身上”.
  const total=/(?:(入度|出度)(?:总和|之和|和|合计)|(?:两个|两列|两栏)?总和|边数|(?:只|还)?剩(?:下)?)(?:各自|都|均)?(?:是|为|等于|=|:|有|从|由)?(?:(\d+)(?:→|变成|变为|降到|减到|到))?(\d+)(?:[（(]少在([^()（）\n]+?)身上[)）])?/gu
  const role=new RegExp('(?<![A-Za-z0-9_])('+choice+')(?:的)?(出度|入度)(?:(?:从|由)?(\\d+)(?:→|变成|变为|降到|减到|到)(\\d+))?','gu')
  const rest=line.replace(total,(_,axis:string,old:string,value:string,where:string)=>{
    if(Number(value)!==g.edges.length||old&&Number(old)!==last.before.edges.length)conflict=true
    if(where&&(!axis||where!==endpoint(axis).name))conflict=true
    confirmed=true
    return ''
  }).replace(role,(_,name:string,axis:string,old:string,value:string)=>{
    if(name!==endpoint(axis).name)conflict=true
    if(old){
      const [i,key]=axis==='出度'?[u,'out'] as const:[v,'into'] as const
      if(Number(old)!==before[i]![key]||Number(value)!==after[i]![key])conflict=true
      confirmed=true
    }
    return ''
  }).replace(/(少|减少|记|贡献)(?:过|了)?(\d+|[一二两三四五六七八九十])(?:次)?/gu,(_,verb:string,n:string)=>{
    if(n!=='1'&&n!=='一')conflict=true
    if(verb.endsWith('少'))confirmed=true
    return ''
  }).replace(/→(?=删它|删这条边)/gu,'')
  if(conflict||/[→←↔]|指向|连到/.test(rest))return false
  if(!confirmed||/\d|少在|[A-Za-z]/.test(rest))return
  return {type:'revise',target:scene.id,focus:[from.id,to.id]}
}
