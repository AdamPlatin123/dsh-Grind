/** Old diagrams have directed edges. Bring the exact named diagram into graph views, preserving
 * its identity, positions and labels. Never reinterpret descriptive edge captions as numeric costs. */
import type { DiagramAction } from '../types.js'
import type { Chalk, Inquiry, Part, Revise } from '../chalk/types.js'
import { uniqueId,network } from '../chalk/graph-data.js'
import { counts, direction, endpoints, parseQuestion, task, wantsBfs, wantsDfs } from '../chalk/graph-ask.js'
import { seatsOf } from '../chalk/graph-place.js'
import { directionPremise,spokenRoutes } from '../chalk/graph-spoken.js'
import { contacts } from '../chalk/graph-people.js'
import { routeUnit } from '../chalk/graph-stops.js'
import { vertex,makeWalk,unitNames } from '../chalk/graph-lesson.js'

// Only a complete unit used consistently across the picture is a cost.
// “分” can mean minutes or points; the question must disambiguate it.
const price=new RegExp('^([-+]?\\d+(?:\\.\\d+)?)\\s*('+routeUnit+'|分)?$','i')
function costs(edges:DiagramAction['edges'],text:string){
  const labels=edges.map(e=>e.label?.trim().match(price))
  if(labels.some(m=>!m||!Number.isFinite(Number(m[1]))))return
  const question=unitNames(text)
  const units=new Set(labels.map(m=>m![2]))
  if(units.size!==1||question.size>1)return
  let unit=[...units][0]
  if(unit==='分'){
    if(!question.has('分钟'))return
    unit='分钟'
  }
  if(unit&&question.size&&!question.has(unit))return
  return {values:labels.map(m=>Number(m![1])),unit:unit??[...question][0]}
}

export function liftDiagram(raw:DiagramAction,q:Inquiry,line:string):Chalk|undefined {
  const {nodes,edges}=raw
  const names=nodes.map(n=>n.label)
  if(nodes.some(n=>n.value)||new Set(names).size!==nodes.length)return
  const byName=new Map(nodes.map(n=>[n.label,n.id]))
  const seen=new Set(byName.values())
  const text=q.text+'\n'+line
  const weighted=edges.some(e=>e.label)
  const amounts=weighted?costs(edges,text):undefined
  if(weighted&&!amounts)return
  if(!weighted&&/(权重|边权|加权|带权|权值|weighted)/i.test(text))return
  const input=parseQuestion(q.text)
  if(input.links.length&&(input.links.length!==edges.length||input.names.some(k=>!byName.has(k))||
    !weighted&&input.links.some(e=>e.weight!==undefined)))return
  if(direction(q.text)!==undefined&&direction(line)!==undefined&&direction(line)!==direction(q.text))return
  const directed=input.directed??direction(text)??true
  const walk=makeWalk(uniqueId(seen,'walk'),input.query??text,names,byName,weighted,directed,amounts?.unit)
  if(!walk)return
  const axis=(k:'col'|'row')=>{
    const values=nodes.map(n=>n[k]),min=Math.min(...values),span=Math.max(...values)-min
    return (v:number)=>span?(v-min)*100/span:50
  }
  const x=axis('col'),y=axis('row')
  const parts:Part[]=nodes.map(n=>({id:n.id,kind:'vertex',label:n.label,x:x(n.col),y:y(n.row)}))
  for(const [i,e] of edges.entries())parts.push({kind:'edge',id:uniqueId(seen,'edge'),from:e.from,to:e.to,...(amounts?{weight:amounts.values[i]!}:{})})
  return {type:'chalk',id:q.id,domain:'graph',parts:[...parts,walk],at:0,...(input.links.length?{}:{example:true})}
}

// The teacher can name the vertices now and state the edges in the following sentences.
const listed=String.raw`((?:(?![和与])[\p{L}\d_-]){1,16}(?:\s*(?:[,，、]|和|与|\band\b)\s*(?:(?![和与])[\p{L}\d_-]){1,16}){1,31})`
const declarations=[
  new RegExp(String.raw`(?:^|[，,；;])\s*(?:有|现有|现在有|设有|取)?(?:\d+|[一二三四五六七八九十两]+)个?(?:顶点|车站|站点|站|城市|节点|结点)\s*[，,:：]\s*`+listed+String.raw`\s*[。.!！]?$`,'u'),
  new RegExp(String.raw`(?:先把|先将|先用|把|将|用|让|设|取|先看|标出|摆出|摆上|写下|写出|放上|放下|画出|^)\s*`+listed+String.raw`\s*(?:分别)?(?:看作|看成|作为|当作|当成|表示|代表|是|这|为|做)\s*(?:\d+|[一二三四五六七八九十两]+)?\s*个?\s*(?:顶点|点|站点|城市|节点|结点)`,'u'),
  new RegExp(String.raw`(?:顶点|节点|结点|站点|城市|[Vv]\s*=|\bvertices\b|\bnodes\b)\s*(?:(?:有|分别为|分别是|依次是|为|是|are|include|包括|:|：|=)\s*)?[{【]?\s*`+listed+String.raw`\s*(?=[。！？;；}\]】]|$)`,'iu'),
  new RegExp(String.raw`(?:let|use|take|place)\s+`+listed+String.raw`\s+(?:(?:as|be)\s+)?(?:the\s+)?(?:\w+\s+)?(?:vertices|nodes|stations)\b`,'iu'),
]
const ambiguous=/[?？]|有没有|是否|还没|不(?:是|相|直|连|能|可|应|见|通)|如果|假如|没有|别连|删|断开|应该|可能|下一步|等等|等会|\b(?:not|without|if|maybe|later|delete|remove)\b/i

function namesOf(line:string) {
  for(const pattern of declarations) {
    const seq=pattern.exec(line.replace(/^(?:举个例子|举例来说|比如|例如|先看一个例子|先看|设想|举例)[，,。 ]+/,'').trim())?.[1]
    if(!seq)continue
    const names=seq.replace(/分别$/,'').split(/\s*(?:[,，、]|和|与|\band\b)\s*/i)
    if(names.length>=2&&new Set(names).size===names.length&&
      !names.some(s=>/以上|如下|分别|假设|有向|无向|任意|两个|三个|四个|这|没有|都|各|其他|不同|相同|可以|(?:表示|代表|之间|相连|指向|关系|对应|叫做|称为|构成|意味着|用来|理解为|是指)/.test(s)))return names
  }
}
/** Looking ahead to an example can reserve seats, never its future edges. */
export function declareVertices(q:Inquiry,line:string,preview=false):Chalk|undefined {
  const people=contacts(line)
  if(people?.error||people&&direction(q.text)===true)return
  const route=people?undefined:spokenRoutes(line)
  const spoken=people??route
  if(spoken&&/带权图|加权图|权重|weighted graph/i.test(q.text))return
  if(!spoken&&(ambiguous.test(line)||parseQuestion(line).links.length))return
  const labels=spoken?.names??namesOf(line)
  if(!labels)return
  const original=parseQuestion(q.text)
  if(original.error||original.links.length||original.names.length&&
    (original.names.length!==labels.length||original.names.some(n=>!labels.includes(n))))return
  const ids=new Set<string>()
  const parts=labels.map(label=>vertex(label,ids))
  const directed=route?.directed??direction(q.text)??direction(line)??false
  const {n,m}=counts(q.text)
  if(n!==undefined&&n!==labels.length||spoken&&m!==undefined&&spoken.links.length>m)return
  if(spoken){
    const byName=new Map(labels.map((n,i)=>[n,parts[i]!.id]))
    for(const link of spoken.links)parts.push({id:uniqueId(ids,'edge'),kind:'edge',from:byName.get(link.a)!,to:byName.get(link.b)!,
      ...(link.directed!==undefined&&link.directed!==directed?{directed:link.directed}:{})})
  }
  const scene:Chalk={type:'chalk',domain:'graph',id:q.id,example:!original.names.length,
    parts:[...parts,{id:uniqueId(ids,'walk'),kind:'walk',algorithm:'none',view:'graph',order:'input',directed}]}
  const positions=seatsOf(network(scene))
  // Reserve readable seats for the named example. Its connections stay
  // off the board until the teacher actually states them.
  if(preview)scene.parts=scene.parts.filter(p=>p.kind!=='edge')
  scene.parts=scene.parts.map((p,i)=>({...p,...positions[i]}))
  return scene
}

/** Only the teacher's own example may grow. Questions and negations add
 * nothing. An explicit new acquaintance can introduce a new person while
 * the previous people keep their seats. */
export function statedEdges(scene:Chalk,line:string):Revise|undefined {
  if(!scene.example||scene.guess)return
  // A final clause can say that one vertex is isolated. It adds no edge,
  // but doesn't negate the preceding, separately stated edges either.
  line=line.replace(/[，,;；。]\s*[\p{L}\d_-]{1,16}(?:没有连边|是孤立点|没有相邻顶点)[。.]?$/u,'')
  const g=network(scene)
  const turn=directionPremise(scene.id,g,line)
  if(turn)return turn
  const people=contacts(line,g.vertices.map(v=>v.name))
  const route=people||g.weighted?undefined:spokenRoutes(line)
  if(people&&(people.error||g.directed||g.weighted||g.edges.some(e=>e.directed)))return
  if(!people&&(ambiguous.test(line)||/路径|可达|绕路|换乘|遍历顺序|最短|path|route|visited|reachable/i.test(line)))return
  if(!people&&!route&&!/[→↔←]|指向|相连|连到|连着|一条边|双向通行|互相直达|直接连接|points?\s+to|connected\s+to/i.test(line))return
  const ids=new Set(scene.parts.map(p=>p.id))
  const byName=new Map(g.vertices.map((v,i)=>[v.name,i]))
  const additions:Part[]=[]
  const linked=new Map(g.vertices.map(v=>[v.name,v.id]))
  if(people&&people.links.length&&people.names.some(n=>!linked.has(n))){
    if(g.algorithm!=='none'||!people.links.some(l=>linked.has(l.a)||linked.has(l.b)))return
    for(const n of people.names){
      if(linked.has(n))continue
      const newcomer=vertex(n,ids)
      linked.set(n,newcomer.id)
      additions.push(newcomer)
    }
    if(linked.size>32)return
  }
  if(people?.absent.some(({a,b})=>g.rows[byName.get(a)??-1]?.some(e=>e.to===byName.get(b))))return
  const parsed=people??route??parseQuestion(line,g)
  if(!parsed.links.length||parsed.error)return
  for (const {a,b,directed,weight} of parsed.links){
    const u=byName.get(a),v=byName.get(b)
    const from=linked.get(a),to=linked.get(b)
    if(!from||!to||g.weighted&&weight===undefined)return
    if(u!==undefined&&g.rows[u]!.some(p=>p.to===v))continue
    if(additions.some(p=>p.from===from&&p.to===to))continue
    additions.push({id:uniqueId(ids,'edge'),kind:'edge',from,to,
      ...(directed===undefined?{}:{directed}),...(weight===undefined?{}:{weight})})
  }
  if(additions.length+scene.parts.length>80)return
  if(linked.size>byName.size){
    const seats=seatsOf(network({...scene,parts:[...scene.parts,...additions]}))
    for(const p of additions)if(p.kind==='vertex')Object.assign(p,seats.find(s=>s.id===p.id))
  }
  return additions.length?{type:'revise',target:scene.id,add:additions,focus:additions.map(p=>p.id).slice(0,4),at:0}:undefined
}

/** A newly announced traversal needs an actual frontier on this graph. A
 * destination alone is not an instruction to connect two vertices. */
export function startWalk(scene:Chalk,line:string):Revise|string|undefined {
  if(ambiguous.test(line)||!/(?:从|起点|起始|出发|源点|start|from)/i.test(line))return
  const bfs=wantsBfs.test(line),dfs=wantsDfs.test(line)
  if(bfs===dfs&&!/dijkstra|迪杰?克?斯特拉/i.test(line))return
  if(bfs&&dfs)return
  const g=network(scene)
  const labels=g.vertices.map(p=>p.name)
  const {start}=endpoints(line,labels)
  if(!start)return
  const v=g.vertices.find(p=>p.name===start||p.id===start)
  if(!v){
    if(/^(?:[A-Z]\d*|[甲乙丙丁戊己庚辛壬癸])$/.test(start))return 'The chosen start vertex '+start+' is not on the visible graph. Give its actual name and edges.'
    return
  }
  if(g.walk?.property||parseQuestion(line,g).links.length)return
  const opt=task(line,labels,g.weighted,g)
  if(opt.algorithm===g.algorithm&&g.vertices[g.start]===v&&opt.order===g.order)return
  const config={algorithm:opt.algorithm,start:v.id,order:opt.order,view:opt.view}
  return {type:'revise',target:scene.id,focus:[v.id],at:0,...(g.walk?
    {set:[{id:g.walk.id,...config}]}:{add:[{id:uniqueId(new Set(scene.parts.map(p=>p.id)),'walk'),kind:'walk',...config}]})}
}

/** Distances written by the teacher are annotations on the original map.
 * Keep that map when comparing two candidate routes, including an old
 * direction which is no longer possible. A route sum is not a new edge. */
export function comparesRoutes(raw:DiagramAction,line:string):boolean{
  if(!raw.edges.length||!raw.nodes.some(n=>n.value)||!costs(raw.edges,line))return false
  if(/改接|删边|加边|换成|方向改|反过来|新增|去掉|断开|连上|重新接|改为|replace|delete|remove|add an edge|reverse/i.test(line))return false
  if(!/(?:原来|以前|之前|绕|经过|途经|走法|算出来|相加|加起|一共|合计|原先|total|via|before|used to)/i.test(line))return false
  return raw.nodes.filter(n=>line.includes(n.label)).length>=2
}
