import type { Chalk, Change, Draft, Inquiry, Part, Proposal, Revise } from './types.js'
import { checkGraph, isVertex, nameOf, network, uniqueId, type Network } from './graph-data.js'
import { cleanText, type Link } from './graph-read.js'
import { direction, endpoints, parseQuestion, task, wantsBfs, wantsDfs } from './graph-ask.js'
import { explainTrace, fail, unitNames, vertex } from './graph-lesson.js'

import { propertyOf } from './graph-property.js'
type Op='add'|'drop'|'reverse'|'weight'|'change'|'look'
const add=/增加|添加|补上|加(?:一条|一条新|入|上|一个|个|边|顶点|节点|连)?|补一条|新增|多一条|再连|添|新建|add\b|insert\b|create\b|include\b/i
const drop=/移除|删(?:去|除|掉)?|去掉|移走|断开|拿掉|取消|去除|remove\b|delete\b|drop\b|disconnect\b/i
const reverse=/反向|反转|反过来|调转|翻转|翻个方向|颠倒|倒过来|reverse\b|flip\b/i
const change=/改(?:为|成|到|一下|掉)?|换(?:为|成)?|调(?:到|为|成)|变(?:为|成|到)|change\b|replace\b|update\b|set\b|make\b/i
const cost=/权重|权值|代价|距离|边权|的权|weight|cost/i
const price=/[+\-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/g
const explicitNode=/(?:顶点|节点|结点|孤立点|孤立顶点|vertex|node)\s*(?:"([^"]+)"|([A-Za-z_\d\u0370-\u03FF]+|[甲乙丙丁戊己庚辛壬癸]))/i

export function substitute(scene:Chalk):Chalk{
  const parts=scene.parts.map(item=>{
    const p={...item}
    if(typeof p.weight==='string'&&p.weight.startsWith('$')){
      const key=p.weight.slice(1)
      const knob=scene.vars?.find(v=>v.name===key)
      if(knob)p.weight=knob.value
    }
    return p
  })
  return {...scene,parts}
}

function operation(head:string,tail:string,weight?:number):Op{
  const ops:[RegExp,Op][]=[[drop,'drop'],[add,'add'],[reverse,'reverse'],[change,'change']]
  const before=head.split(/[,;。！？]/).at(-1)??''
  const after=tail.split(/[,;。！？]/)[0]??''
  if(add.test(after)&&!/附加|加权/.test(after))return 'add'
  if(reverse.test(after))return 'reverse'
  if(drop.test(after))return 'drop'
  if(change.test(after)&&cost.test(before+after))return 'weight'
  if(change.test(after)&&weight!==undefined)return 'weight'
  for(const [re,kind] of ops)if(re.test(before))return kind==='change'&&cost.test(before+after)?'weight':kind
  if(cost.test(before+after)&&weight!==undefined)return 'weight'
  return 'look'
}

function updates(previous:Chalk,next:Chalk,focus:string[],compare:boolean):Revise {
  const add:Part[]=[],set:Change[]=[],drop=previous.parts.filter(p=>!next.parts.some(n=>p.id===n.id)).map(p=>p.id)
  for(const p of next.parts){
    const prior=previous.parts.find(old=>old.id===p.id)
    if(!prior)add.push(p)
    else{
      const diff:Change={id:p.id}
      for(const [k,v] of Object.entries(p))if(v!==prior[k])diff[k]=v
      if(Object.keys(diff).length>1)set.push(diff)
    }
  }
  return {type:'revise',target:previous.id,at:0,focus, ...(add.length?{add}:{}),...(drop.length?{drop}:{}),
    ...(set.length?{set}:{}),...(compare?{compare:true}:{}),...(next.vars!==previous.vars?{vars:next.vars}:{})}
}

function matching(g:Network,link:Link){
  return g.edges.filter(e=>{
    const a=g.vertices[e.u]!.name,b=g.vertices[e.v]!.name
    return a===link.a&&b===link.b||!e.directed&&a===link.b&&b===link.a
  })
}

/** Resolve an edit of a named pair before looking for a traversal start. "From
 * the park add an edge to the library" must change topology, not the BFS root. */
function namedRoute(line:string,graph:Network) {
  const labels=graph.vertices.map(v=>v.name).filter(n=>n&&!/["\n]/.test(n)).sort((a,b)=>b.length-a.length)
  const clauses=line.split(/([,，。；;！？\n])/u)
  return clauses.map(clause=>{
    const prefix=clause.match(/^\s*(?:请|那|假如|如果|再|现在|然后|能否|能不能|那就)*从\s*/u)?.[0]
    if(!prefix)return clause
    const rest=clause.slice(prefix.length)
    for(const from of labels){
      if(!rest.startsWith(from))continue
      const verb=/^\s*(?:再|向|往|先|新|额外|直接|想|多)*(加|连|画|添|接|补|新增|增加|添加|删除|删去|删掉|去掉|移除|断开)\s*(?:上|入|出)?(?:一条|条|一个)?(?:新的?)?(有向|无向|单向|双向)?(?:边|弧|连线|连接|路)?(?:指向|通往|通向|连接到|连到|至|到)\s*/u.exec(rest.slice(from.length))
      if(!verb)continue
      const tail=rest.slice(from.length+verb[0].length)
      const endpoint=labels.find(s=>tail.startsWith(s)&&/^(?:[，,。；;?!？！\s、]|之后|以后|的|再|会|有|权|时|呢|后|$)/u.test(tail.slice(s.length)))
      const explicit=tail.trim().replace(/(?:(?:之)?后|会怎样|会如何|呢|呀)[?？]?$/,'')
      const to=endpoint??(!drop.test(verb[1]!)&&/^[\p{L}\d_]{1,12}$/u.test(explicit)&&
        !/怎么|什么|哪个|哪儿|那里|这里|会|这个|原来|起点|终点|别的|怎样|那边|如果|然后|路径|矩阵|再|有几/.test(explicit)?explicit:undefined)
      if(!to)continue
      const mode=drop.test(verb[1]!)?'删边':'加边'
      const symbol=verb[2]?/无向|双向/.test(verb[2])?'↔':'→':graph.directed?'→':'-'
      return prefix.replace(/从\s*$/,'')+mode+' "'+from+'"'+symbol+'"'+to+'"'+tail.slice(to.length)
    }
    return clause
  }).join('')
}

export function edited(q:Inquiry,previous:Chalk):{next:Chalk;focus:string[];label:string}|string|undefined{
  const zh=q.zh
  // Keep edit verbs attached to their operands. A relationship "between X and Y"
  // is an instruction to edit a pair here, not a declaration of two new vertices.
  const before=network(previous)
  const natural=namedRoute(q.text,before)
    .replace(/([A-Za-z0-9_甲乙丙丁戊己庚辛壬癸]+)\s*(?:和|与|跟|同)\s*([A-Za-z0-9_甲乙丙丁戊己庚辛壬癸]+)\s*(?:之间)?\s*(?:的|那条|这条|的一条|的那条)?\s*(?:边|连线|连接|连边|相连|连起来|连上|加一条边)/gu,
      (s,a,b,i,raw)=>(/(?:连起来|连上|加一条边|连接|相连)/.test(s)&&!drop.test(raw.slice(0,i))?'加边 ':'')+a+'-'+b)
    .replace(/(?:between\s+)([a-zA-Z0-9_]+)\s+and\s+([a-zA-Z0-9_]+)/gi,'$1-$2')
    .replace(/\bconnect\s+([a-zA-Z0-9_]+)\s+(?:to|and|with)\s+([a-zA-Z0-9_]+)/gi,'add $1-$2')
    .replace(/([A-Za-z0-9_甲乙丙丁戊己庚辛壬癸]+)\s*到\s*([A-Za-z0-9_甲乙丙丁戊己庚辛壬癸]+)(?=\s*(?:的)?(?:方向|反向|反过来|翻|反转|改|去掉|删))/gu,'$1-$2')
  const text=cleanText(natural)
  const parsed=parseQuestion(text,before)
  const parts=previous.parts.map(p=>({...p}))
  const next:Chalk={...previous,parts,at:0}
  const ids=new Set(parts.map(p=>p.id))
  const look=(n:string)=>parts.find(p=>isVertex(p)&&nameOf(p)===n)
  const present=(n:string)=>{
    const existing=look(n)
    if(existing)return existing.id
    const created=vertex(n,ids)
    parts.splice(parts.findLastIndex(isVertex)+1,0,created)
    return created.id
  }
  const focus:string[]=[]
  const changes:string[]=[]
  const why=(cn:string,en:string)=>zh?cn:en
  const prices=unitNames(text)
  if(prices.size>1||prices.size&&before.unit&&![...prices].includes(before.unit))return why('新旧边权单位不同，请先换成原单位。','Convert the new weight to the original unit first.')
  const dir=direction(text)
  const links=parsed.links
  if(parsed.error)return parsed.error
  const opAt=(j:number)=>{
    const l=links[j]!
    const head=text.slice(j?links[j-1]!.at:0,l.at)
    const tail=text.slice(l.at,links[j+1]?.at)
    return operation(head,tail,l.weight)
  }
  const replacement=links.length===2&&change.test(text)&&!cost.test(text)&&
    /改成|改为|换成|替换成|换为|\bto\b|\bwith\b/i.test(text.slice(links[0]!.at,links[1]!.at))
  let last:Op='look'
  for(let j=0;j<links.length;j++){
    const link=links[j]!
    let mode=opAt(j)
    if(mode==='look'&&j>0&&/^(?:add|drop)$/.test(last)&&!change.test(text.slice(links[j-1]!.at,link.at)))mode=last
    last=mode
    const g=network(next)
    let matches=matching(g,link)
    if(mode==='drop'&&link.weight!==undefined)matches=matches.filter(e=>e.weight===link.weight)
    const pair=link.a+(link.directed||before.directed?' → ':' — ')+link.b
    if(mode==='add'){
      if(matches.length&&!/平行|再加一条|重边|parallel|another/i.test(text))return why('已有 '+pair+'，新增平行边需要明确说明。',pair+' already exists. Specify a parallel edge explicitly.')
      if(before.weighted&&link.weight===undefined)return why('请给出 '+pair+' 的权重。','Give the weight of '+pair+'.')
      const id=uniqueId(ids,'e')
      const p:Part={kind:'edge',id,from:present(link.a),to:present(link.b)}
      if(link.weight!==undefined)p.weight=link.weight
      if(link.directed!==undefined&&link.directed!==before.directed)p.directed=link.directed
      parts.push(p);focus.push(id)
      changes.push(why('接上 ','Add ')+pair+(link.weight!==undefined?' ('+link.weight+(before.unit||[...prices][0]||'')+')':''))
      continue
    }
    if(matches.length!==1)return matches.length?why(pair+' 有多条边，请指出是哪一条。','Identify which parallel edge '+pair+' to change.'):
      why('原图中没有 '+pair+'，请确认端点和方向。','No '+pair+' in this graph. Check endpoints and direction.')
    const e=matches[0]!,p=parts.find(x=>x.id===e.id)!
    if(mode==='drop'){
      parts.splice(parts.indexOf(p),1)
      focus.push(String(p.from),String(p.to))
      changes.push(why('删去 ','Remove ')+pair)
      continue
    }
    focus.push(e.id)
    if(replacement&&j===0){
      const dest=links[1]!
      p.from=present(dest.a);p.to=present(dest.b)
      if(dest.directed!==undefined)p.directed=dest.directed
      if(dest.weight!==undefined)p.weight=dest.weight
      changes.push(why('把 ','Rewire ')+pair+why(' 改接为 ',' to ')+dest.a+(p.directed??before.directed?' → ':' — ')+dest.b)
      break
    }
    if(mode==='reverse'){
      if(!e.directed)return why('无向边本来就能双向通过。','An undirected edge already works both ways.')
      ;[p.from,p.to]=[p.to,p.from]
      changes.push(why('把 ','Reverse ')+pair+why(' 反过来',''))
    }else if(mode==='weight'||mode==='change'&&(link.weight!==undefined||cost.test(text))){
      const after=text.slice(link.at,links[j+1]?.at)
      const lastNumber=after.match(price)?.at(-1)
      const explicit=/改(?:成|为)|调到|换成|变成|\bto\b/i.test(after)
      const value=explicit&&lastNumber!==undefined?Number(lastNumber):link.weight
      if(value===undefined||!Number.isFinite(value))return why('需要新的边权数值。','Give the new numeric weight.')
      if(typeof p.weight==='string'&&p.weight.startsWith('$')){
        const key=p.weight.slice(1),binding=next.vars?.find(v=>v.name===key)
        if(!binding||value<binding.min||value>binding.max)return why('新数值超过原来的共享变量范围。','The new weight is outside the bound variable range.')
        next.vars=next.vars!.map(v=>v===binding?{...v,value}:v)
      }else p.weight=value
      changes.push(why('把 ','Set ')+pair+why(' 的权重改成 ',' to ')+value+(before.unit||[...prices][0]||''))
    }else if(mode==='change'&&dir!==undefined){
      p.directed=dir
      changes.push(pair+(dir?why(' 改为单向',' becomes directed'):why(' 改为双向',' becomes undirected')))
    }else if(link.weight!==undefined&&e.weight!==link.weight)return why('这条边原来的权重不同，请确认是否要修改。','This differs from the current weight. Confirm a weight change.')
    else if(mode==='change')return why('请说明要改哪一个端点或权重。','Specify the new endpoint or weight.')
  }
  const node=text.match(explicitNode)
  if(!links.length&&node){
    const n=(node[1]??node[2])!
    const old=look(n)
    if(drop.test(text)){
      if(!old)return why('原图中没有顶点 ','No such vertex: ')+n
      for(let i=parts.length-1;i>=0;i--){
        const p=parts[i]!
        if(p===old||p.kind==='edge'&&(p.from===old.id||p.to===old.id))parts.splice(i,1)
      }
      changes.push(why('删去 '+n+' 和与它相接的边','Remove '+n+' and its incident edges'))
    }else if(add.test(text)){
      if(old)return why('这个顶点已经存在。','That vertex already exists.')
      focus.push(present(n));changes.push(why('加入顶点 ','Add vertex ')+n)
    }else if(old)focus.push(old.id)
  }
  if(!links.length&&!node&&(add.test(text)||drop.test(text)||reverse.test(text))&&(/(?:增加?|加|去掉|删[掉除去]?|移除|断开|添加|补)(?:一条)?(?:有向|无向)?边/.test(text)||!/遍历|算法|起点|矩阵|邻接表/.test(text)))
    return why('请指出要改的点或边的两个端点。','Give a vertex or both endpoints for the edit.')
  let walk=parts.find(p=>p.kind==='walk')
  if(!walk){
    walk={kind:'walk',id:uniqueId(ids,'walk')}
    parts.push(walk)
  }
  const names=parts.filter(isVertex).map(nameOf)
  const routeText=links.length?text.replace(/(?:从|\bfrom\s+)\s*[\p{L}\d_]{1,32}\s*(?:到|[→↔-]|\bto\b)\s*[\p{L}\d_]{1,32}(?!\s*的?最短)/giu,''):text
  const taskInfo=task(routeText,names,before.weighted,before)
  const {view,order,start,to}=taskInfo
  const property=propertyOf(text)
  const algorithm=property&&!/BFS|DFS|Dijkstra|遍历/i.test(text)?'none':taskInfo.algorithm
  if(property){walk.property=property;changes.push(why('沿用这张图重新核对','Recheck the same graph'))}
  if(prices.size&&!before.unit)walk.unit=[...prices][0]!
  if(dir!==undefined&&!links.length){
    walk.directed=dir
    for(const p of parts)if(p.kind==='edge'&&p.directed!==undefined)p.directed=dir
    changes.push(dir?why('改为有向图','Orient each edge as listed'):why('改为无向图','Use undirected edges'))
  }
  for(const [prop,n] of [['start',start],['to',to]] as const){
    if(n===undefined)continue
    const v=look(n)
    if(!v)return why('顶点 '+n+' 不在图里，请明确新的起点和终点。','Vertex '+n+' is absent. Check the requested start and goal.')
    walk[prop]=v.id
  }
  walk.algorithm=algorithm;walk.order=order;walk.view=view
  const requested=endpoints(routeText,names)
  if(requested.start)changes.push(why('从 '+requested.start+' 出发','Start at '+requested.start))
  if(algorithm!==before.algorithm&&algorithm!=='none')changes.push(why('改用 ','Use ')+algorithm.toUpperCase())
  if(!changes.length&&!focus.length&&order===before.order&&view===before.view&&!/BFS|DFS|dijkstra|遍历|访问|[广宽深]搜|邻接|矩阵|先后|顺序|出度|入度|起点|边数|路径|最短|reachable|neighbor|adjacency|path/i.test(text))return
  if(!focus.length&&walk.start)focus.push(String(walk.start))
  const errors=checkGraph(substitute(next))
  if(errors.length)return errors.join(' ')
  const label=changes.length?changes.join(zh?'，':', '):why('沿用这张图，接着看相邻的点','Keep this graph and inspect its neighbors')
  return {next,focus:[...new Set(focus)].filter(id=>parts.some(p=>p.id===id)),label}
}

export function changePlan(q:Inquiry,previous:Chalk):Proposal|undefined{
  const result=edited(q,previous)
  if(typeof result==='string')return fail(result)
  if(!result)return
  const {next,focus,label}=result
  const action=updates(previous,next,focus,/比较|对比|区别|compare/i.test(q.text))
  const draft:Draft={say:label+(q.zh?'。':'.'),do:action}
  const steps=[draft]
  explainTrace(substitute(next),q.zh,steps,wantsBfs.test(q.text)&&wantsDfs.test(q.text))
  return {steps}
}
