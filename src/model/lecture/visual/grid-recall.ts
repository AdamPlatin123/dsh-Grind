/** A voltage belongs to a pair of terminals. A sentence about a whole path
 * or several parallel resistors cannot be checked as a single resistor cue. */
import { checkDCWords, checkDrawing, rewired } from '../../circuit/lesson.js'
import { netlist, type Circuit, type Part, type Schematic } from '../../circuit/plan.js'
import { solveDC, type Solved } from '../../circuit/solve.js'
import { evidence } from '../chalk/circuit-grid-check.js'
import { clean, givens } from '../chalk/circuit-values.js'
import { inviteOf } from '../guess.js'
import { stepActions, type Step } from '../types.js'
import { held } from './sketch-common.js'

const change=/换(?:成|为|个|一|到)|改(?:为|成|接|到|变|动|线)|重新|新(?:的)?(?:题|图|电路|例)|另(?:一|接|加|画)|如果|假设|假如|断开|闭合|短接|短路|开路|跨接|反接|并上|并入|串入|再接|再串|再并|去掉|拿掉|拆|移到|加一|接入|调(?:高|低|到|大|小)|变(?:成|为)|升至|降到|翻倍|减半|电感|电容|电表|电压表|电流表|交流|运放|二极管|开关|内阻|\b(?:replace|change|another|suppose|new|remove|switch|instead|add|rewire|disconnect|shorted|what if)\b/i
const voltage=/电源|电池|两端|电压|压降|端点|电位|分压|供电|voltage|drop|battery|across|terminal|supply/i
const parallel=/并联|并接|分(?:成|为|流|两|开)|支路|∥|parallel|branches|splits?/i
const series=/串联|串过|串在|先(?:经|过|通|流|走)|\+|series|first|before/i
const near=(x:number,y:number)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-9*Math.max(Math.abs(x),Math.abs(y))
const names=(s:string)=>[...new Set(s.toUpperCase().match(/(?<![A-Z\d])R\d{1,2}(?![A-Z\d])|(?<=[UV])R\d{1,2}(?![A-Z\d])/g)??[])]
const plain=(s:string)=>clean(s.replace(/^\s*[-*]\s+/gm,'').replace(/\\(?:d?frac)\s*\{([^{}]{1,60})\}\s*\{([^{}]{1,60})\}/g,'($1)/($2)'))

/** Collapse only wires. Walk each complete bundle from positive to negative.
 * Equal numerical voltages in different bundles do not prove parallel wiring. */
function bundles(d:Circuit,s:Solved){
  const left=d.parts.filter(p=>p!==s.source)
  if(!left.length||left.some(p=>p.kind!=='resistor'))return
  let at=s.group[s.source.a]!
  const out:{from:string;to:string;ids:string[]}[]=[]
  while(left.length){
    const group=left.filter(p=>s.group[p.a]===at||s.group[p.b]===at)
    if(!group.length)return
    const other=(p:Part)=>s.group[p.a]===at?s.group[p.b]!:s.group[p.a]!
    const to=other(group[0]!)
    if(to===at||group.some(p=>other(p)!==to)||out.some(b=>b.from===to))return
    out.push({from:at,to,ids:group.map(p=>p.id)})
    for(const p of group)left.splice(left.indexOf(p),1)
    at=to
  }
  if(at===s.group[s.source.b])return out
}
type Bundles=NonNullable<ReturnType<typeof bundles>>
const groupOf=(b:Bundles,id:string)=>b.find(p=>p.ids.includes(id))

function original(source:string,d:Circuit,s:Solved,b:Bundles){
  if(!source.trim()||source.length>2400||change.test(source)||held.test(source))return false
  // Ambiguous references (for example two identical resistors) may require
  // clarification in the authoring parser. They cannot authorize a recall.
  try{if(evidence({text:source,context:'',zh:true,id:''},d,s))return false}catch{return false}
  const text=plain(source),values=givens(text),rs=values.filter(v=>v.unit==='Ω')
  const supply=values.filter(v=>v.unit==='V')
  if(supply.length!==1||!near(supply[0]!.value,s.source.value!)||rs.length!==d.parts.length-1||
    names(text).some(id=>!groupOf(b,id)))return false
  const order:string[]=[]
  for(const v of rs){
    const named=v.id??v.right.match(/^(?:的|电阻|为|是|\s)*(R\d+)\b/i)?.[1]
    const matches=d.parts.filter(p=>p.kind==='resistor'&&near(p.value!,v.value)&&(!named||p.id===named.toUpperCase()))
    if(matches.length!==1||order.includes(matches[0]!.id))return false
    order.push(matches[0]!.id)
  }
  const branches=b.filter(g=>g.ids.length>1)
  if(!branches.length)return rs.length===1||series.test(text)&&!parallel.test(text)
  if(!parallel.test(text)||branches.length>1)return false
  if(b.length===1)return !series.test(text)
  // A split named after a series run must be downstream of that run.
  const fork=text.search(parallel)
  const before=text.slice(0,fork)
  const up=names(before)
  const split=branches[0]!,first=b[0]!
  if(series.test(before)&&up.length===1)
    return first.ids.length===1&&first.ids[0]===up[0]&&split===b.at(-1)&&b.length===2
  if(/先(?:经|过|通|流|走)|first/i.test(before)&&!up.length)
    return first.ids.length===1&&first.ids[0]===order[0]&&split===b.at(-1)&&b.length===2
  const pair=text.match(/(R\d+)\s*(?:和|与|、|and|,)\s*(R\d+)\s*(?:相互|彼此|接成|in)?\s*(?:并联|并接|parallel)/i)||
    text.match(/(R\d+)\s*(?:并联?|∥)\s*(R\d+)/i)
  return !!pair&&split.ids.length===2&&pair.slice(1).every(id=>split.ids.includes(id.toUpperCase()))
}

/** A loop sum must visit each bundle exactly once, and an equality between
 * two branch drops must refer to the same wire groups. */
function sum(ids:string[],b:Bundles){
  return ids.length===b.length&&b.every(g=>ids.some(id=>g.ids.includes(id)))
}
function drops(text:string,b:Bundles){
  const flat=text.replace(/\s/g,'').toUpperCase()
  for(const m of flat.matchAll(/[UV]R(\d+)=[UV]R(\d+)(?!\d|\+)/g))
    if(groupOf(b,'R'+m[1])!==groupOf(b,'R'+m[2]))return false
  for(const m of flat.matchAll(/([UV]R\d+(?:\+[UV]R\d+)+)=(?:\d+(?:\.\d+)?V|电源电压|总电压|U(?![A-Z]))/g))
    if(!sum(m[1]!.match(/R\d+/g)!,b))return false
  for(const m of flat.matchAll(/(?:\dV|电源电压|总电压|U)=([UV]R\d+(?:\+[UV]R\d+)*)/g))
    if(!sum(m[1]!.match(/R\d+/g)!,b))return false
  for(const m of flat.matchAll(/(?:\dV|电源电压|总电压)(?:等于|是|为)(R\d+)[^,。;=]{0,15}?(?:加上?|之和|\+)(R\d+)/g))
    if(!sum([m[1]!,m[2]!],b))return false
  for(const m of flat.matchAll(/(R\d+)(?:两端)?(?:和|、|与|,|AND)(R\d+)[^,。;=]{0,14}(?:同一对|并联|上端都|两端都|电压相同|PARALLEL)/g))
    if(groupOf(b,m[1]!)!==groupOf(b,m[2]!))return false
  return true
}

/** Top and bottom refer to the actual grid, not the polarity of a
 * resistor pin. Reversing a load's pin order does not move a wire. */
function labelsMatch(text:string,g:Bundles[number],d:Circuit,s:Solved){
  for(const m of text.matchAll(/(上|下)端(?:都|同|接|连|在|到|是|节点|结点|\s)*([A-Z]\d{0,2})(?!\w)/g)){
    const n=d.nodes?.find(node=>node.name===m[2])
    if(!n)return false
    for(const p of d.parts.filter(p=>g.ids.includes(p.id))){
      if(p.a[1]===p.b[1])return false
      const at=(p.a[1]!<p.b[1]!)===(m[1]==='上')?p.a:p.b
      if(s.group[at]!==s.group[n.at])return false
    }
  }
  return true
}

/** Circuit words after a worked example can contain a deliberately rejected
 * calculation. Treat only a clearly marked quotation as a quotation. */
function focus(step:Step,shown:Schematic,s:Solved,b:Bundles){
  const d=shown.circuit,source=s.source
  const board=step.do?.type==='write'?step.do.text:step.do?.type==='derive'?step.do.lines.map(l=>l.tex).join('\n'):''
  const line=plain(step.say)
  const text=line+'\n'+plain(board)
  if(!voltage.test(text)||change.test(text)||held.test(text)||/猜|预测|先想|你认为|你觉得|your turn|estimate/i.test(line)||!drops(text,b))return
  const ids=names(text)
  if(ids.some(id=>!groupOf(b,id)))return
  const locate=/(?:加在|跨在|量在|两端|电源|电池|across|terminals|source|supply)/i.test(line)
  const quotation=locate&&/你(?:心里|写|原来)|试算|误区|错误的?算式|原算式|your (?:calculation|attempt)/i.test(board)
  // A wrong trial may quote I = Vsource / R. Keep checking other
  // statements in the same note, especially the actual branch voltage.
  const measured=quotation?line+'\n'+plain(board.split('\n').filter(s=>!/(?:\\(?:d?frac)|÷|\/)\s*/.test(s)).join('\n')):text
  if(checkDCWords(shown,measured))return
  const values=givens(measured)
  const total=source.value!
  let hasSupply=false
  for(const v of values){
    if(v.symmetric)return
    if(v.unit==='Ω'){
      const explicit=v.id??v.right.match(/^(?:的|电阻|\s)*(R\d+)\b/i)?.[1]
      const candidates=d.parts.filter(p=>p.kind==='resistor'&&near(p.value!,v.value)&&(!explicit||explicit.toUpperCase()===p.id))
      if(candidates.length!==1||ids.length===1&&candidates[0]!.id!==ids[0])return
      continue
    }
    if(v.unit!=='V'&&v.unit!=='A')return
    const loop=v.left.match(/([UV]R\d+(?:\s*\+\s*[UV]R\d+)+)\s*=$/i)
    if(loop){
      if(v.unit!=='V'||!near(total,v.value)||!sum(names(loop[1]!),b))return
      hasSupply=true
      continue
    }
    const key=v.left.match(/(?:[UVIR]?R|[UI])(\d+)(?:的|两端|电压|压降|电流|为|是|等于|分到|获得|有|得到|了|全部|占|承受|=|上|:|\s)*$/i)
    const reverse=v.right.match(/^(?:全部|全都|都|全|就|正好)?(?:是|为|加在|跨在|落在|across)\s*(?:电阻\s*)?(R\d+)(?!\d)/i)
    const id=key?'R'+key[1]:reverse&&!/再加|加上|之和|\+|加\s*R\d/i.test(v.right.slice(reverse[0].length).split(/[,。;\n]/)[0]!)?reverse[1]!.toUpperCase():undefined
    if(id){
      const p=s.part[id]
      if(!p||!near(Math.abs(v.unit==='V'?p.volts:p.amps),v.value))return
    }else if(v.unit==='V'&&near(total,v.value))hasSupply=true
    else return
  }
  const pins=[...measured.matchAll(/(?:节点|结点|node)\s*([A-Z]\d{0,2})(?!\w)|(?<!\w)([A-Z]\d{0,2})\s*点/g)]
  const nodes=pins.map(m=>d.nodes?.find(n=>n.name===(m[1]??m[2])))
  const selected=ids.map(id=>groupOf(b,id)!)
  if(nodes.some(n=>!n||!selected.some(g=>s.group[n.at]===g.from||s.group[n.at]===g.to)))return
  const asksSupply=/谁|哪(?:个|一|两)|which|whose/i.test(line)
  const labelsSource=/电源|电池|电动势|source|battery|supply/i.test(text)
  if(hasSupply&&locate&&(asksSupply||!ids.length&&labelsSource))return source.id
  if(ids.length===1){
    if(!labelsMatch(text,selected[0]!,d,s))return
    if(b.length>1&&(hasSupply||labelsSource))return
    return ids[0]
  }
  if(!ids.length)return
  if(hasSupply&&sum(ids,b)&&/(?:[UV]R\d+\s*\+\s*[UV]R\d+|压降之和|电压之和|两端.{0,8}加上)/i.test(text))
    return source.id
  const branch=selected.find(g=>g.ids.length>1)
  if(!branch||!parallel.test(text)&&!/同一对|同一个数|电压相同|[UV]R\d+\s*=\s*[UV]R\d+/.test(text))return
  // A comparison of endpoints must name at least two branches there.
  // The supply-to-branch explanation, by contrast, may name one path.
  if(selected.some(g=>g!==branch)&&(!hasSupply||!sum([...new Set(selected)].map(g=>g.ids[0]!),b)))return
  const ends=d.nodes?.filter(n=>[branch.from,branch.to].includes(s.group[n.at]!))??[]
  if(nodes.some(n=>n&&!ends.includes(n)))return
  if(!labelsMatch(text,branch,d,s))return
  if(ends.length===2&&d.nodes!.length===2&&s.group[ends[0]!.at]!==s.group[ends[1]!.at])return 'nodes'
  if(nodes[0])return nodes[0].name
  const singles=branch.ids.filter(id=>ids.includes(id))
  if(singles.length===1)return singles[0]
  if(hasSupply&&sum(ids.filter(id=>!branch.ids.includes(id)).concat(singles.slice(0,1)),b))return source.id
}


// A calculation about one load in a larger circuit must not become a
// second circuit containing only that load. Keep the other branches and
// the source current intact. A trace alone never changes the wiring.
function singleBranch(step:Step,shown:Schematic,s:Solved):Step|string|undefined {
  if(step.do?.type!=='derive'||change.test(step.say)||held.test(step.say)||
    !/电流|电压|端子|两端|current|voltage|across|terminal/i.test(step.say)||
    /总电流|等效|干路|猜|[?？]|假定|误区|算错|net current|equivalent|wrong|if\b/i.test(step.say))return
  const text=plain(step.say).replace(/(?<=\d)\s*安(?![装全])/g,'A')
  const values=givens(text)
  const loads=values.filter(x=>x.unit==='Ω')
  if(!loads.length||loads.some(x=>x.symmetric||!near(loads[0]!.value,x.value)))return
  const items=shown.circuit.parts.filter(p=>p.kind==='resistor'&&near(p.value!,loads[0]!.value))
  const ids=names(text)
  const selected=items.filter(r=>!ids.length||ids.length===1&&r.id===ids[0])
  if(selected.length!==1)return
  const p=selected[0]!,a=s.group[p.a],b=s.group[p.b]
  const ends=[s.group[s.source.a],s.group[s.source.b]]
  if(a===b||!ends.includes(a)||!ends.includes(b))return
  const nums=values.filter(g=>g.unit==='A'||g.unit==='V')
  if(!nums.length||nums.some(q=>q.symmetric||q.value<0))return
  const measurement=s.part[p.id]!
  if(checkDCWords(shown,text)||nums.some(n=>!near(n.value,Math.abs(n.unit==='A'?measurement.amps:measurement.volts))))
    return 'Check the branch voltage and current of '+p.id+' against the original circuit. Keep every branch.'
  const target=shown.id
  const accent={type:'rewire' as const,target,trace:p.id}
  if(checkDrawing(shown,accent).length)return
  return {...step,beside:{type:'show',target},accent}
}

/** Only recall an authored, unchanged, visible grid within this part. A
 * highlight is a trace-only accent. No values, wires or answer are copied. */
export function gridRecall(source:string,steps:readonly Step[],index:number,shown:Schematic):Step|undefined
export function gridRecall(source:string,steps:readonly Step[],index:number,shown:Schematic,branch:true):Step|string|undefined
export function gridRecall(source:string,steps:readonly Step[],index:number,shown:Schematic,branch=false):Step|string|undefined{
  const step=steps[index]
  if(!step||index<1||step.accent||step.beside||step.do&&step.do.type!=='write'&&step.do.type!=='derive'||
    shown.guess!==undefined||shown.circuit.hide!==undefined||checkDrawing(shown).length)return
  const before=steps.slice(0,index).flatMap(stepActions)
  const drawn=before.find(a=>a.type==='schematic'&&a.id===shown.id)
  if(drawn?.type!=='schematic'||drawn.guess!==undefined||drawn.circuit.hide!==undefined||
    netlist(drawn.circuit)!==netlist(shown.circuit)||drawn.circuit.find?.id!==shown.circuit.find?.id||
    drawn.circuit.find?.quantity!==shown.circuit.find?.quantity)return
  if(before.some(a=>a.type==='schematic'&&a.id!==shown.id||a.type==='cross'&&a.target===shown.id||
    a.type==='rewire'&&a.target===shown.id&&(a.change||a.circuit)))return
  const solved=solveDC(shown.circuit)
  if(!solved.ok)return
  if(branch&&!steps.slice(index+1).some(s=>inviteOf(s.do)!==undefined)){
    const load=singleBranch(step,shown,solved)
    if(load)return load
  }
  if(steps.slice(index+1).some(s=>inviteOf(s.do)!==undefined||
    s.do?.type==='ask'&&(!/错|毛病|问题出|为什么|mistake|what(?:'s| is) wrong|why/i.test(s.do.question)||
      /几伏|几安|多少|多大|读数|示数|what (?:is|current|voltage)|how (?:many|much)/i.test(s.do.question))))return
  const groups=bundles(shown.circuit,solved)
  if(!groups||!original(source,shown.circuit,solved,groups))return
  const trace=focus(step,shown,solved,groups)
  if(!trace)return
  const target=shown.id
  const accent={type:'rewire' as const,target,trace}
  if(checkDrawing(shown,accent).length)return
  return {...step,beside:{type:'show',target},...(shown.trace===trace?{}:{accent})}
}

/** A hand raise may change a value on an earlier drawing. Only accept a
 * single named replacement. Neither a spoken number nor a similar-looking
 * second drawing is evidence that the change was made on screen. */
function replayEdit(source:string,steps:readonly Step[],index:number,shown:Schematic,prior:Schematic){
  if(source.length>2400||held.test(source)||prior.id!==shown.id||
    [prior,shown].some(d=>d.guess!==undefined||d.circuit.hide!==undefined||checkDrawing(d).length))return
  const text=plain(source),values=givens(text),v=values[0]
  if(values.length!==1||!v||v.symmetric||v.unit!=='Ω'||!v.id||!/^R\d{1,2}$/i.test(v.id))return
  const id=v.id.toUpperCase()
  const request=v.left.match(/(?:change|replace|set)?\s*R\d{1,2}\s*(?:的?阻值\s*)?(?:换成|改成|改为|换为|调到|调为|变成|变为|升至|降至|to|with)\s*$/i)
  if(!request)return
  const rest=v.left.slice(0,request.index).replace(/(?:如果|假如|假设|what if|suppose)\s*/gi,'')+v.right
  if(change.test(rest)||/串联|并上|并到|改|换|再加|接到|接在|翻转|断掉|取下|不(?:能|要|许|把|将)|别|instead|reverse|connect|\bnot\b/i.test(rest))return
  const part=prior.circuit.parts.find(p=>p.id===id)
  if(!part||part.kind!=='resistor'||near(part.value!,v.value))return
  let replay=prior,changed=false
  for(const [i,step] of steps.entries()){
    for(const a of stepActions(step)){
      if(inviteOf(a)!==undefined||a.type==='ask')return
      if(i>=index)continue
      if(a.type==='schematic'||a.type==='cross'&&a.target===shown.id)return
      if(a.type!=='rewire')continue
      if(a.target!==prior.id||a.circuit||checkDrawing(replay,a).length)return
      if(a.change){
        if(changed||a.change.id!==id||a.change.value===undefined||!near(a.change.value,v.value))return
        const spoken=givens(plain(step.say))
        if(held.test(step.say)||spoken.some(x=>x.unit==='Ω'&&/(?:改成|换成|改为|换为|调到|调为|变成|变为|升至|降至|\bto)$/i.test(x.left)&&
          (x.id&&x.id.toUpperCase()!==id||!near(x.value,v.value))))return
        changed=true
      }
      replay=rewired(replay,a)
    }
  }
  const d=shown.circuit,r=replay.circuit
  if(!changed||netlist(d)!==netlist(r)||d.find?.id!==r.find?.id||d.find?.quantity!==r.find?.quantity)return
  return {id,requested:names(text).filter(n=>n!==id)}
}

const symbols=(s:string)=>clean(s.replace(/\\(?:mathrm|text)\s*\{([^{}]+)\}/g,'$1')
  .replace(/([UIVR])_\{([^{}]+)\}/gi,'$1_$2')
  .replace(/\\(?:d?frac)\s*\{([^{}]{1,60})\}\s*\{([^{}]{1,60})\}/g,'$1/$2'))
  .replace(/\\(?:colon|div|ratio)\b|∶/g,':').replace(/([UIV])R(?=\d)/gi,'$1').replace(/[ \t]/g,'').toUpperCase()

/** Compare each link of the ratio, including symbolic links: equal
 * resistances alone cannot justify teaching a direct rather than inverse law. */
function branchMath(text:string,pair:string[],s:Solved){
  const member=(n:string)=>pair.includes('R'+n)
  const current=(n:string)=>Math.abs(s.part['R'+n]!.amps)
  const ratio=(m:string,n:string)=>current(m)/current(n)
  for(const m of text.matchAll(/[UVI](\d+)/g))if(!member(m[1]!))return false
  if(/电流(?:大小)?(?:也|都|就|完全)?(?:相同|相等|一样)|equalcurrents|samecurrent/i.test(text)&&!near(current(pair[0]!.slice(1)),current(pair[1]!.slice(1))))return false
  for(const m of text.matchAll(/([UIV])(\d+)=([UIV])(\d+)(?![\d/])/g)){
    if(!member(m[2]!)||!member(m[4]!)||(m[1]==='I')!==(m[3]==='I'))return false
    if(m[1]==='I'&&!near(current(m[2]!),current(m[4]!)))return false
  }
  for(const m of text.matchAll(/I(\d+)=[UV](\d+|并|[A-Z]*|并联)\/R(\d+)/g)){
    if(!member(m[1]!)||m[1]!==m[3]||/^\d/.test(m[2]!)&&!member(m[2]!))return false
  }
  for(const m of text.matchAll(/I(\d+)[:/]I(\d+)=([^,，。；;、！？!?\n]+)/gi)){
    const a=m[1]!,b=m[2]!
    if(!member(a)||!member(b)||a===b)return false
    for(const term of m[3]!.split('=')){
      const r=term.match(/^R(\d+)[:/]R(\d+)$/i)
      if(r){if(r[1]!==b||r[2]!==a)return false;continue}
      const n=term.match(/^(\d+(?:\.\d+)?)(?:[:/](\d+(?:\.\d+)?))?$/)
      if(!n||!near(ratio(a,b),Number(n[1])/Number(n[2]??1)))return false
    }
  }
  for(const m of text.matchAll(/电流(?:大小)?(?:之比|比例|比)(?:仍然|依旧|还是|仍|为|是|=|:)*(\d+(?:\.\d+)?)[:比/](\d+(?:\.\d+)?)/g)){
    // The order in the spoken comparison, not the order on the schematic,
    // determines the numerator. An isolated numeric ratio is ambiguous.
    const left=text.slice(Math.max(0,m.index-42),m.index)
    const order=left.match(/R(\d+)(?:和|跟|与|、|及)R(\d+)[^R。！？\n]*$/)
    if(!order||order[1]===order[2]||!member(order[1]!)||!member(order[2]!)||
      !near(ratio(order[1]!,order[2]!),Number(m[1])/Number(m[2])))return false
  }
  return true
}

/** Reuse the *edited* board for an unchanged parallel pair. Solve both
 * snapshots. The common voltage may change while the current ratio holds.
 * Pin order may be reversed, so compare branch-current magnitudes. */
export function editedGrid(source:string,steps:readonly Step[],index:number,shown:Schematic,prior:Schematic):Step|undefined{
  const step=steps[index]
  if(!step||index<1||step.accent||step.beside||step.do&&step.do.type!=='write'&&step.do.type!=='derive')return
  const edit=replayEdit(source,steps,index,shown,prior)
  if(!edit)return
  const board=step.do?.type==='write'?step.do.text:step.do?.type==='derive'?step.do.lines.map(l=>l.tex+'\n'+(l.why??'')).join('\n'):''
  const raw=step.say+'\n'+board
  if(raw.length>2400||held.test(raw)||change.test(raw)||/先想|你认为|你觉得|猜|预测|电压不同|电压不一样|不相等|不相同|成正比|different voltages|directly proportional/i.test(raw))return
  const text=symbols(raw)
  if(!/同一对|并联|并接|电压相同|电压一样|[UV]\d+=[UV]\d+|I\d+[:/]I\d+|端点|两端|电流比|parallel|same (?:voltage|nodes|terminals)/i.test(text))return
  const d=shown.circuit,s=solveDC(d),old=solveDC(prior.circuit)
  if(!s.ok||!old.ok)return
  const groups=bundles(d,s)
  if(!groups||!drops(text.replace(/跟|及/g,'和'),groups)||checkDCWords(shown,raw))return
  const ids=[...new Set([...names(text),...Array.from(text.matchAll(/[UVI](\d+)(?!\d)/gi),m=>'R'+m[1])])]
  const active=ids.filter(n=>n!==edit.id)
  const pair=[...new Set([...edit.requested,...active])]
  if(pair.length!==2||!active.length)return
  const [a,b]=pair as [string,string]
  const g=groupOf(groups,a)
  if(!g||!g.ids.includes(b)||g.ids.includes(edit.id)||!labelsMatch(plain(raw),g,d,s))return
  const amps=(t:Solved,id:string)=>Math.abs(t.part[id]!.amps)
  if(/电压(?:没变|不变|保持不变|还是原来)/.test(text)&&!near(s.part[a]!.volts,old.part[a]!.volts))return
  if(!near(Math.abs(s.part[a]!.volts),Math.abs(s.part[b]!.volts))||
    !near(amps(s,a)/amps(s,b),amps(old,a)/amps(old,b))||!branchMath(text,pair,s))return
  for(const v of givens(plain(raw))){
    if(v.symmetric)return
    const name=v.left.match(/([RUIV])R?(\d+)(?:的|两端|电压|压降|电流|为|是|等于|=|上|:|\s)*$/i)
    if(!name)return
    if(/^I$/i.test(name[1]!)&&v.unit!=='A'||/^[UV]$/i.test(name[1]!)&&v.unit!=='V'||
      /电压|压降/.test(name[0])&&v.unit!=='V'||/电流/.test(name[0])&&v.unit!=='A')return
    const id='R'+name[2],p=d.parts.find(p=>p.id===id)
    if(!p||p.kind!=='resistor')return
    const amount=v.unit==='Ω'?p.value:v.unit==='A'?amps(s,id):v.unit==='V'?Math.abs(s.part[id]!.volts):undefined
    if(amount===undefined||!near(amount,v.value))return
  }
  const ends=d.nodes?.filter(n=>s.group[n.at]===g.from||s.group[n.at]===g.to)??[]
  for(const m of plain(raw).matchAll(/(?:节点|结点|node)\s*([A-Z]\d{0,2})(?!\w)|(?<!\w)([A-Z]\d{0,2})\s*点/g))
    if(!ends.some(n=>n.name===(m[1]??m[2])))return
  const both=ends.length===2&&d.nodes!.length===2&&s.group[ends[0]!.at]!==s.group[ends[1]!.at]
  const trace=active.length===2&&both?'nodes':active[0]!
  const target=shown.id,accent={type:'rewire' as const,target,trace}
  if(checkDrawing(shown,accent).length)return
  return {...step,beside:{type:'show',target},...(shown.trace===trace?{}:{accent})}
}
