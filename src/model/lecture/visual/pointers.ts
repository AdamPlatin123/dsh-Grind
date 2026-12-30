/** A table's next cells are the only source of edges. A route in the lesson,
 * a neighboring row, or a plausible continuation is not a pointer assignment. */
import { stepActions, type DiagramAction, type DiagramNode, type FillAction, type Step, type TableAction } from '../types.js'

const key=/^[A-Za-z][A-Za-z0-9_-]{0,31}$/
const empty=/^(?:空|空值|空指针|无|无后继|null|nullptr|nil|none|∅)$/iu
const uncertain=/^(?:未知|待定|未给出?|不确定|不明|无效|还没填|没写|不详|未填|未指定|任意|空白|unknown|missing|tbd|undefined|n\/a)$/iu
const literal=/^(?:[\p{Script=Han}]{1,12}|[A-Za-z][A-Za-z\d_-]{0,23})$/u
const clean=(s:string)=>s.trim().replace(/^(?:`([^`]+)`|\*\*([^*]+)\*\*|\$([^$]+)\$)$/,'$1$2$3').trim()
const header=(s:string)=>clean(s).toLowerCase().replace(/[\s:：_()（）-]/g,'')
const identity=/^(?:[节结]点(?:id|名|编号|地址|标识|标识符)?|编号|地址|标识符|node(?:id|name|address)?|id|address)$/
const payload=/^(?:(?:存的|存放的|保存的|存储的|[节结]点)?(?:名称|名字|内容|数据|数据域|值|城市|元素)|data|payload|value|label|name|city)$/
const successor=/^(?:next(?:指向(?:谁|的?[节结]点)?|指针|后继|下一个?[节结]点|域|地址|链接|node|pointer|ptr|id|link|pointsto)?|后继(?:指针|[节结]点)?|后继next|下一个?[节结]点|指针next)$/

interface TableState { rows:string[][]; touched:Set<string>; linked:boolean }

/** Rows are numbered from 1 excluding the header. A fill writes a contiguous
 * run of cells from a one-based column. Replay copies so rewind is lossless. */
function put(state:TableState,a:FillAction):boolean{
  const row=state.rows[a.row],left=(a.col??1)-1
  if(!row||!Number.isInteger(a.row)||a.row<1||!Number.isInteger(left)||left<0||
    !a.values.length||left+a.values.length>row.length)return false
  for(const [offset,value] of a.values.entries()){
    row[left+offset]=clean(value)
    state.touched.add(a.row+':'+(left+offset))
  }
  return true
}

function snapshot(step:Step,visible:readonly Step[]):TableState|undefined{
  const current=step.do
  if(current?.type!=='table'&&current?.type!=='fill'&&current?.type!=='light')return
  const id=current.type==='table'?current.id:current.target
  let table:TableState|undefined
  function begin(a:TableAction){
    if(a.style&&a.style!=='table'||a.rows.length<4||a.rows.length>7)return
    const width=a.rows[0]!.length
    if(width<2||width>3||a.rows.some(row=>row.length!==width))return
    return {rows:a.rows.map(row=>row.map(clean)),touched:new Set<string>(),linked:/链表|\blinked\s+list\b/i.test(a.label??'')}
  }
  if(current.type==='table')return begin(current)
  for(const before of visible){
    if(before===step)break
    for(const a of stepActions(before)){
      if('id' in a&&a.id===id)table=a.type==='table'?begin(a):undefined
      if('target' in a&&a.target===id){
        if(a.type==='cross')table=undefined
        if(a.type==='fill'&&table&&!put(table,a))table=undefined
      }
    }
  }
  if(!table)return
  if(current.type==='fill'&&!put(table,current))return
  if(current.type==='light'&&(current.row!==undefined&&(current.row<=0||current.row>=table.rows.length)||
    current.col!==undefined&&(current.col<=0||current.col>table.rows[0]!.length)))return
  return table
}

interface Entry { ref:string; name:string; label:string; next:string; changed:boolean }
function named(text:string){
  const match=text.match(/^([A-Za-z][A-Za-z0-9_-]{0,31}|\d{1,12})(?:(?:\s+|\s*[:：·]\s*)([^，,;；()（）]+)|\s*[（(]([^()（）]+)[）)])$/u)
  return match?{ref:match[1]!,name:(match[2]??match[3]!).trim()}:undefined
}
function records(table:TableState):Entry[]|undefined{
  const headings=table.rows[0]!.map(header)
  const node=headings.findIndex(s=>identity.test(s))
  const data=headings.findIndex(s=>payload.test(s))
  const next=headings.findIndex(s=>successor.test(s))
  if(node<0||next<0||headings.length===3&&data<0)return
  // Ordinary graph successors and scheduling tables need not be pointers.
  if(!table.linked&&!/next|后继指针/.test(headings[next]!))return
  const entries:Entry[]=[]
  for(const [i,row] of table.rows.slice(1).entries()){
    const joined=data<0?named(row[node]!):undefined
    const ref=joined?.ref??row[node]!,name=joined?.name??(data<0?'':row[data]!)
    if(!/^[\p{L}\d][\p{L}\d_-]{0,31}$/u.test(ref)||empty.test(ref)||uncertain.test(ref)||
      entries.some(e=>e.ref===ref))return
    const label=name&&name!==ref?ref+' '+name:ref
    if(label.length>40)return
    entries.push({ref,name,label,next:row[next]!,changed:table.touched.has((i+1)+':'+next)})
  }
  return entries
}

/** Parentheses can identify a node or explain an overwritten cell. Discard
 * the latter only for a real edit, never for an alternative or an extra link. */
function reference(s:string,changed:boolean){
  const value=s.replace(/^(?:指向|→|->|next\s*[:=：])\s*/iu,'')
  const note=value.match(/^([^()（）]+)[(（]([^()（）]+)[)）]$/u)
  if(changed&&note&&/(?:没了|断开|断了|被替换|被覆盖|被挤掉|被换掉|不再指向|原为|原来是|原先是|原指向|原本指向|原来指向|replaced|was |instead of )/i.test(note[2]!)&&
    !/[?？、→]|或者|可能/.test(note[2]!))return note[1]!.trim()
  return value
}

// A plain name can denote a newly referenced node. Keep it terminal with an
// unknown next, never with a made-up null or a copy of the old link.
function newTarget(token:string,items:Entry[]){
  const pair=named(token)
  const ref=pair?.ref??token,name=pair?.name??token
  if(pair&&(!/\d/.test(ref)||items.some(e=>e.ref===ref||e.name===ref)))return
  if(!literal.test(name)||empty.test(name)||uncertain.test(name))return
  if(/可能|还是|指向|并且|或|以及|未知|缺失|不确定|新[节结]点|另一个|没有|断开|断了|丢失|删除|不明|保留|尚未|无效/u.test(name)||
    /^(?:无|待|未|不知|新名字|其他|其余|指针|下一个)|^.+(?:和|与).+$/u.test(name)||
    /^(?:maybe|later|pending|other|unresolved|unassigned|new|TBA)$/iu.test(name))return
  const label=pair?ref+' '+name:name
  if(label.length>40)return
  return {ref,label}
}

function position(nodes:DiagramNode[],edges:DiagramAction['edges']){
  // Walk each surviving chain in a separate lane. Keep detached nodes and
  // their outgoing pointers. Cycles and joined tails are laid out only once.
  const next=new Map(edges.map(e=>[e.from,e.to]))
  const incoming=new Set(next.values()),used=new Set<string>()
  const lanes:[number,number]=[0,0]
  for(const first of [...nodes.filter(p=>!incoming.has(p.id)),...nodes]){
    if(used.has(first.id))continue
    const col=lanes[0]<=lanes[1]?0:1
    let point:DiagramNode|undefined=first
    while(point&&!used.has(point.id)){
      point.row=lanes[col]++
      point.col=col
      used.add(point.id)
      const id:string|undefined=next.get(point.id)
      point=nodes.find(p=>p.id===id)
    }
  }
}

/** Pass only earlier steps still visible on the current board. The caller
 * supplies a free diagram id. Never inspect future steps or infer from speech. */
export function pointerDiagram(step:Step,visible:readonly Step[],id:string,zh=true):DiagramAction|undefined{
  if(!key.test(id))return
  const table=snapshot(step,visible)
  const items=table&&records(table)
  if(!items)return
  const ids=new Set(items.map(e=>e.ref))
  let uid=0
  function fresh(){
    while(ids.has('ptr'+uid))uid++
    const chosen='ptr'+uid++
    ids.add(chosen)
    return chosen
  }
  const nodes:DiagramNode[]=items.map(e=>({id:key.test(e.ref)?e.ref:fresh(),label:e.label,row:0,col:0}))
  const edges:DiagramAction['edges']=[]
  const outside=new Map<string,DiagramNode>()
  const unknown=zh?'next 未给出':'next unknown'
  for(const [i,e] of items.entries()){
    const from=nodes[i]!,token=reference(e.next,e.changed)
    if(empty.test(token)){from.value='next = NULL';continue}
    const namedRef=named(token)
    const candidates=items.flatMap((t,j)=>token===t.ref||t.name&&token===t.name||
      namedRef&&namedRef.ref===t.ref&&namedRef.name===t.name?[nodes[j]!]:[])
    let to=candidates.length===1?candidates[0]:undefined
    const target=e.changed&&!candidates.length?newTarget(token,items):undefined
    if(target){
      to=outside.get(target.ref)
      if(to&&to.label!==target.label)to=undefined
      if(!outside.has(target.ref)&&nodes.length<6){
        const real=key.test(target.ref)&&/\d/.test(target.ref)&&!ids.has(target.ref)
        to={id:real?target.ref:fresh(),label:target.label,value:unknown,row:0,col:0}
        ids.add(to.id)
        nodes.push(to)
        outside.set(target.ref,to)
      }
    }
    if(to)edges.push({from:from.id,to:to.id,label:'next'})
    else from.value=token?(zh?'next 待确认':'next unresolved'):unknown
  }
  if(!edges.length&&!items.some(e=>empty.test(e.next)))return
  position(nodes,edges)
  return {type:'diagram',id,nodes,edges}
}
