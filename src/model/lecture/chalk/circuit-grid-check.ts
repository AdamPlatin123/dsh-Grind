import { meter, resistive, type Circuit, type Part as Original } from '../../circuit/plan.js'
import type { Solved } from '../../circuit/solve.js'
import { conditionsOnly } from '../visual/bind-quantity.js'
import { engine } from './circuit.js'
import { markQuestion } from './circuit-assign.js'
import { net, nodeName } from './circuit-net.js'
import { preview, resolve } from './circuit-revise.js'
import { clean, givens, withoutReferences, type Given } from './circuit-values.js'
import { changedShape, requestedShape, sameValues, wireRoot } from './circuit-grid-shape.js'
import type { Inquiry, Part } from './types.js'

/** An uncertain comparison keeps the old diagram but gives no error. */
interface Flag {why?:string}
const uncertain:Flag={}
const same=(a:number,b:number)=>Math.abs(a-b)<=1e-10*Math.max(Math.abs(a),Math.abs(b))
const say=(q:Inquiry)=>(cn:string,en:string):Flag=>({why:q.zh?cn:en})
const different=(q:Inquiry,p:Original)=>say(q)(`请核对 ${p.id} 的数值和单位，图里与题设不同。`,
  `The value or unit of ${p.id} differs from the question.`)
const wiring=(q:Inquiry,p?:Original)=>p?say(q)(`请核对 ${p.id} 两端接到的节点和极性。`,
  `Check the terminal connections and polarity of ${p.id}.`):
  say(q)('电阻的串并联分组与题设不同，请检查分支接在哪两个节点。','The series or parallel groups differ from the question. Check the branch endpoints.')
const state=(q:Inquiry,p:Original)=>say(q)(`开关 ${p.id} 的通断状态与题设不同。`,
  `Switch ${p.id} is in the wrong state.`)
const words=(t:string)=>clean(t).replace(/[；]/g,';')
const load=(p:Original)=>resistive(p)||p.kind==='source'
const opposite=/不是|并非|而非|误以为|误写|不要用|纠错|错误的|假装|\b(?:wrong|not|instead of)\b/i
const changed=/更改|换成|换为|换到|改变|改(?:为|成|接|至|到|动)|调到|调为|升至|降至|翻倍|减半|拿掉|拆掉|反接|反过来|掉头|变成|变为|换一个|调大|调小|新加|加一|调成|降到|升到|\b(?:double|halve|replace|rewire|change|reverse|instead|now add)\b/i
const switching=/断开|闭合|合上|接通|打开|(?:open|clos)(?:e|d|ed)?\b/i

/** Queries for a branch are neither additional givens nor supply voltages. */
function setup(text:string){
  const t=words(conditionsOnly(text))
  const i=t.search(/(?:求|看|计算|问|读出|找出|算一下|算一算|(?:\bfind|\bcalculate|\bwhat is|\bdetermine)\b)/i)
  if(i>0&&givens(t.slice(0,i)).length&&!/串|并|[∥+]|series|parallel|[=]/i.test(t.slice(i)))return t.slice(0,i)
  return t
}

const voltageSource=/(?:电源|电压源|电动势|电池|供电|直流源|battery|source|supply|emf)(?:的|电压|输入|输出|大小|两端|端|数值|\s|[EVU]\d{0,2}|is|of|at|直流|取|为|是|等于|[:=])*$/i
const asSource=/^(?:的|理想|直流|\s|ideal|dc|voltage)*(?:供电|电源|电压源|电池|电动势|battery|source|supply)/i
// "R1 and R2 are 3 and 8 Ω" does not set R2 to 3 Ω. Only an explicit
// ordered list pins individual values; otherwise compare just the multiset.
function assignments(t:string){
  const values=withoutReferences(givens(t))
  for(const [i,v] of values.entries()){
    if(v.unit!=='Ω')continue
    const lead=v.left.match(/((?:R\d+\s*(?:[,、]|和|与|及|and)\s*){1,15}R\d+)\s*(?:的|电阻|阻值|\s)*(分别|依次)?\s*(?:是|为|=|:|are|is)?\s*$/i)
    if(!lead)continue
    const ids=lead[1]!.match(/R\d+/gi)!
    const row=values.slice(i,i+ids.length)
    if(ids.length!==row.length||!row.every((x,k)=>x.unit==='Ω'&&(!k||
      /^\s*(?:[,、]|和|及|与|and)\s*$/i.test(t.slice(row[k-1]!.end,x.start)))))continue
    row.forEach((x,k)=>{x.id=lead[2]?ids[k]:undefined})
  }
  return values
}

function supplyVoltage(x:Given,s:Solved,group:Given[]){
  if(x.unit!=='V'||x.symmetric)return false
  if(voltageSource.test(x.left)||asSource.test(x.right))return true
  if(/(?:串联|并联|串联后|并联后|整个回路|整个电路|总)(?:的|电压|两端|再|接|上|加|在|是|为|=|\s)*$/i.test(x.left))return true
  if(/^(?:U|E|V)\s*=\s*$/i.test(x.left)&&group.filter(v=>v.unit==='V').length===1&&
    group.some(v=>v.unit==='Ω')&&/串联|并联|series|parallel|[∥]/i.test(x.right))return true
  if(x.id?.toUpperCase()===s.source.id&&/[=:为是]\s*$/.test(x.left))return true
  return !x.left&&group.some(v=>v.unit==='Ω')&&group.filter(v=>v.unit==='V').length===1&&
    /^(?:[,;。]|[串并]|两(?:只|支|个)|(?:串联|并联)?电阻|[Rr]\d+\s*=)/.test(x.right)
}

const terminal=/(?<![a-z\d])([A-Z]\d{0,2})\s*\(\s*([a-z]\d{0,2}|0|地|gnd)\s*(?:,|→|->|-)\s*([a-z]\d{0,2}|0|地|gnd)\s*\)\s*(?:=|:|为|是)?\s*$/i
/** Named ground is the original negative post. An auto-generated pin name is
 * never evidence that the question supplied that label. */
function aliases(d:Circuit,s:Solved){
  const root=wireRoot(s)
  const map=new Map(d.nodes?.map(n=>[n.name,root(n.at)]))
  map.set('0',root(s.source.b))
  return {root,find:(pin:string)=>map.get(nodeName(pin.toUpperCase()))}
}
function terminals(q:Inquiry,p:Original,active:ReturnType<typeof aliases>,first:string,second:string){
  const a=active.find(first),b=active.find(second)
  const x=active.root(p.a),y=active.root(p.b)
  if(a===undefined||b===undefined)return uncertain
  if(x===a&&y===b||!meter(p)&&p.kind!=='source'&&x===b&&y===a)return
  return wiring(q,p)
}

function polarity(q:Inquiry,t:string,d:Circuit,s:Solved):Flag|undefined{
  const pin=aliases(d,s)
  // Only a specifically named post is evidence. "Current leaves the positive
  // terminal" or "are the posts reversed?" describes no connection.
  for(const m of t.matchAll(/(?:电源|电池|电压源|电压表|电流表)\s*([A-Z]\d{0,2})?\s*(?:的)?(正|负)(?:极|端|接线柱|极端)\s*(?:接在|接到|接|连到|连|为|是|在|=|:)\s*(?:节点|点)?([A-Z]\d{0,2}|0|地)(?![a-z\d])/gi)){
    const list=d.parts.filter(p=>p.kind===(m[0].startsWith('电压表')?'voltmeter':m[0].startsWith('电流表')?'ammeter':'source'))
    const p=m[1]?list.find(x=>x.id===m[1]!.toUpperCase()):list.length===1?list[0]:undefined
    const actual=pin.find(m[3]!)
    if(p&&actual&&actual!==pin.root(m[2]==='正'?p.a:p.b))return wiring(q,p)
  }
  return
}

function meterIssue(q:Inquiry,t:string,d:Circuit,s:Solved):Flag|undefined{
  if(/怎么|是否|能否|还是|应该|应当|吗|如果|how|should|could|\bor\b/i.test(t))return
  const links=/(电压表|电流表|开关|voltmeter|ammeter|switch)\s*([A-Z]\d{0,2})?\s*(?:与|和|接在|连在|is|connected|\s)*(并联在?|并接在?|并在|跨接在?|串联在?|串入|串在|across|in series with|in parallel with)\s*(?:电阻|支路|resistor)?\s*([RL]\d{0,2})(?![a-z\d])/gi
  for(const m of t.matchAll(links)){
    const kind=/电压表|voltmeter/i.test(m[1]!)?'voltmeter':/电流表|ammeter/i.test(m[1]!)?'ammeter':'switch'
    const list=d.parts.filter(p=>p.kind===kind)
    const p=m[2]?list.find(p=>p.id===m[2]!.toUpperCase()):list.length===1?list[0]:undefined
    const load=d.parts.find(p=>p.id===m[4]!.toUpperCase()&&resistive(p))
    if(!p||!load)return uncertain
    const parallel=/并|跨|parallel|across/i.test(m[3]!)
    if(parallel){
      const a=s.group[p.a],b=s.group[p.b],x=s.group[load.a],y=s.group[load.b]
      if(!(a===x&&b===y||a===y&&b===x))return wiring(q,p)
    }else{
      // Unequal magnitudes disprove a series path. Equality alone does not
      // prove one, especially for a balanced bridge or an open switch.
      const a=Math.abs(s.part[p.id]!.amps),b=Math.abs(s.part[load.id]!.amps)
      if(Math.abs(a-b)>1e-8*Math.max(a,b)+1e-12*s.total)return wiring(q,p)
    }
  }
  return
}

function switchingIssue(q:Inquiry,t:string,d:Circuit):Flag|undefined{
  const switches=d.parts.filter(p=>p.kind==='switch')
  if(!switches.length||!switching.test(t))return
  if(/原先|原来|刚才|之前|先.*再|还是|是否|判断|开了吗|合了吗|断开吗|闭合吗|如果.*会|先后|断开前|闭合前|开或关|when|before|previous|\bor\b/i.test(t))return
  if(switches.length!==1)return
  const p=switches[0]!
  const tagged=t.match(/(?:开关|\bswitch)\s*([a-z]\d{0,2})(?![a-z0-9])/i)?.[1]
  if(tagged&&tagged.toUpperCase()!==p.id)return
  if(!/开关|\bswitch\b/i.test(t)&&!t.match(/[a-z]\d*/gi)?.some(v=>v.toUpperCase()===p.id))return
  const off=/断开|打开|\bopen(?:ed)?\b/i.test(t),on=/闭合|合上|接通|\bclose[d]?\b/i.test(t)
  if(on!==off&&p.closed!==on)return state(q,p)
  return
}

function revision(q:Inquiry,d:Circuit,s:Solved):Flag|undefined{
  if(q.previous?.domain!=='circuit')return uncertain
  let scene=q.previous
  const proposal=engine.plan(q)
  if(!proposal?.steps.length)return uncertain
  let edited=false
  for(const step of proposal.steps){
    const a=step.do
    if(a.type!=='revise'||a.target!==scene.id)return uncertain
    if(a.set?.length||a.drop?.length||a.add?.length||a.vars?.length)edited=true
    scene=preview(scene,a)
  }
  if(!edited)return uncertain
  const n=net(resolve(scene))
  if(n.edges.some(p=>!['source','switch','resistor','lamp','ammeter','voltmeter','wire'].includes(p.kind)))return uncertain
  const source=n.edges.filter(p=>p.kind==='source')
  if(source.length!==1)return uncertain
  const requested=n.edges.filter(p=>p.kind!=='wire')
  const active=aliases(d,s)
  const known=new Set<string>()
  let partial=d.parts.length!==requested.length
  let pinMismatch:Flag|undefined
  for(const e of requested){
    const p=d.parts.find(p=>p.id===e.id)
    if(!p||p.kind!==e.kind){partial=true;continue}
    known.add(p.id)
    if(load(p)&&!same(p.value!,e.value))return different(q,p)
    if(p.kind==='switch'&&p.closed!==e.closed)return state(q,p)
    if(active.find(e.a)&&active.find(e.b))pinMismatch??=terminals(q,p,active,e.a,e.b)
  }
  if(partial)return pinMismatch??uncertain
  const roots=new Map(n.nodes.map(id=>[id,id]))
  const root=(at:string)=>roots.get(at)!
  for(const p of n.edges)if(p.kind==='wire'||p.kind==='ammeter'||p.kind==='switch'&&p.closed){
    const a=root(p.a),b=root(p.b)
    for(const at of n.nodes)if(root(at)===b)roots.set(at,a)
  }
  const loads:Part[]=requested.filter(p=>p.kind==='resistor'||p.kind==='lamp')
    .map(({id,a,b,value,kind})=>({id,a,b,value,kind}))
  if(changedShape(d,s,loads,source[0]!,known,root))return wiring(q)
  return pinMismatch
}

/** Check only the current original problem. Context may include a title, a
 * different example or the calculation spoken on the previous turn. */
export function evidence(q:Inquiry,d:Circuit,s:Solved):Flag|undefined{
  const text=q.text.trim()
  if(!text)return
  if(text.length>2400||opposite.test(text)||/是不是|是吗|对吗|对不对|正确吗|有错吗|是否正确|上一(?:次|道)|原先|原本|之前|刚才|本来|(?:Ω|伏|V|欧姆?|ohms?)\s*(?:吗|么|吧|呢)|\b(?:previous|incorrect|guess)\b/i.test(text)||
    /内阻/.test(text.replace(/(?:不计|忽略|没有)(?:电源|电池|电表)?内阻|内阻忽略不计/g,''))||
    /交流|阻抗|电容|电感|运放|三相|二极管|晶体管|正弦|有源放大|非理想|RLC|reactance|impedance|capacitor|inductor|\bac circuit\b/i.test(text))return uncertain
  if(changed.test(text)||q.previous?.domain==='circuit'&&(/再并|再串/.test(text)||switching.test(text))&&!/(?:电源|battery|supply)/i.test(text))
    return revision(q,d,s)
  const t=setup(text)
  const g=assignments(t)
  const supplies=g.filter(x=>supplyVoltage(x,s,g))
  if(supplies.length===1&&!same(supplies[0]!.value,s.source.value!))return different(q,s.source)
  const rows=d.parts.filter(resistive),values=g.filter(x=>x.unit==='Ω'&&!x.symmetric)
  const mapping=aliases(d,s)
  let incomplete=false
  for(const x of g){
    const match=terminal.exec(x.left)
    const id=(match?.[1]??x.id)?.toUpperCase()
    const p=d.parts.find(p=>p.id===id)
    if(match){
      if(!p){incomplete=true;continue}
      const pins=terminals(q,p,mapping,match[2]!,match[3]!)
      if(pins?.why)return pins
      if(pins)incomplete=true
      if(p.kind==='source'&&x.unit==='V'&&!same(p.value!,x.value))return different(q,p)
    }
    if(x.unit!=='Ω'||x.symmetric)continue
    if(id&&!p)incomplete=true
    if(!p||!resistive(p))continue
    if(values.filter(k=>k.id===x.id).length>1&&x.id)continue
    if(!same(p.value!,x.value))return different(q,p)
  }
  const pol=polarity(q,t,d,s)
  if(pol)return pol
  const meterProblem=meterIssue(q,t,d,s)
  if(meterProblem)return meterProblem
  const switchProblem=switchingIssue(q,t,d)
  if(switchProblem)return switchProblem
  if(/等效为|等效成|总电阻(?:是|=|为)|电阻之和|相当于|内阻|等于零|结果|范围|(?:Ω|[0-9])\s*(?:至|到)\s*[-+.\d].*Ω|增大|减小|[∼~]|between .* and|combined resistance|equivalent to|sum of/i.test(t))return uncertain
  if(incomplete||supplies.length>1)return uncertain
  if(values.length===rows.length&&values.length&&
    !sameValues(values.map(x=>x.value),rows.map(p=>p.value!)))
    return say(q)('图中阻值与原题不同，检查每一支的数和单位。','The resistances differ from the question. Check the values and units.')
  if(values.length&&values.length!==rows.length)return uncertain
  if(requestedShape(t,g,d,s))return wiring(q)
  return
}

/** A declared find wins. Only infer one from a clear request when the grid
 * has none. Never make a second resistor out of a branch reference. */
export function target(q:Inquiry,d:Circuit):Circuit['find']{
  const text=words(q.text)
  const clauses=text.split(/[;。?？,]|\b(?:what is|find|calculate|determine)\b|求|计算/i).map(v=>v.trim()).filter(Boolean)
  const tail=clauses.at(-1)??''
  const prior=clauses.at(-2)??''
  const last=/^(?:我|如果|能不能|为什么|是不是|直接).{0,32}(?:错|对|行|可以)/.test(tail)&&
    /(?:算|求|通过|流过|看|检查|比较).*(?:电流|电压|压降|功率)/.test(prior)?prior:tail
  const names=last.match(/(?<![a-z0-9])[a-z]\d{0,2}(?![a-z0-9])/gi)?.map(id=>id.toUpperCase())??[]
  const meters=d.parts.filter(p=>meter(p)&&names.includes(p.id))
  const kind=/电压表|voltmeter/i.test(last)?'voltmeter':/电流表|ammeter/i.test(last)?'ammeter':undefined
  const candidates=meters.length?meters:d.parts.filter(p=>p.kind===kind)
  if(candidates.length===1&&/读数|示数|显示|测得|reads?|reading|电流表|电压表|voltmeter|ammeter/i.test(last)){
    const p=candidates[0]!
    return {id:p.id,quantity:p.kind==='ammeter'?'current':'voltage'}
  }
  if(!/电流|电压|功率|压降|电位差|current|voltage|power|drop/i.test(last))return
  if(!/求|计算|多少|多大|几[伏安瓦]|[?？]|what|find|calculate|determine|through|across/i.test(text))return
  if(/谁|哪个|比较|分别|each|compare|which/i.test(last))return
  const quantity=/功率|power/i.test(last)?'power':/电压|压降|电位差|voltage|drop/i.test(last)?'voltage':'current'
  if(/总电流|干路电流|total current/i.test(last))return {id:d.parts.find(p=>p.kind==='source')!.id,quantity:'current'}
  const explicit=d.parts.filter(p=>names.includes(p.id))
  if(explicit.length===1)return {id:explicit[0]!.id,quantity}
  if(explicit.length>1)return
  const values=givens(last).filter(v=>v.unit==='Ω')
  if(values.length===1&&/电阻|支路|通过|流过|resistor|through|across/i.test(last)){
    const byValue=d.parts.filter(p=>resistive(p)&&same(p.value!,values[0]!.value))
    if(byValue.length===1)return {id:byValue[0]!.id,quantity}
  }
  const selection=d.parts.map<Part>(p=>({id:p.id,kind:p.kind,...(p.value!==undefined?{value:p.value}:{})}))
  markQuestion(text,selection)
  const selected=selection.find(p=>p.find)
  if(selected&&(selected.find==='current'||selected.find==='voltage'||selected.find==='power'))
    return {id:selected.id,quantity:selected.find}
  return
}
