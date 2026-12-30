import { metric,ohmic } from '../../../model/lecture/chalk/circuit-net.js'
import { solve } from '../../../model/lecture/chalk/circuit-solve.js'
import type { Result } from '../../../model/lecture/chalk/circuit-solve.js'
import type { Chalk } from '../../../model/lecture/chalk/types.js'
import type { AskAction } from '../../../model/lecture/types.js'
import { clean,givens } from '../../../model/lecture/chalk/circuit-values.js'
import { revise } from '../../../model/lecture/chalk/state.js'

// "Total" is unambiguous only for a passive load with one source.
export function singleSupply(s:Result) {
  const active=s.net.edges.filter(p=>!ohmic(p)&&!['wire','switch','ammeter','voltmeter','diode'].includes(p.kind))
  if(active.length===1&&active[0]!.kind==='source')return active[0]!
}

/** On a phone only one circuit is visible. Keep the same branch in view even
 * when the teacher switches the target quantity between the two conditions. */
export function currentChange(before:Chalk,after:Chalk,zh:boolean) {
  if(after.domain!=='circuit'||before.domain!=='circuit'||!after.focus?.length||after.focus.length>2)return
  const left=solve(before),right=solve(after)
  const a=singleSupply(left),b=singleSupply(right)
  if(!a||!b||a.id!==b.id||right.net.quantity!=='current')return
  const parts:string[]=[]
  for(const id of after.focus) {
    const p=left.net.edges.find(e=>e.id===id),q=right.net.edges.find(e=>e.id===id)
    if(!p||!q||p.kind!==q.kind||(!ohmic(p)&&id!==a.id))return
    const source=id===b.id
    const name=source?(zh?'干路':'Total'):id
    const value=(s:Result)=>source?-s.branch.get(id)!.i:Math.abs(s.branch.get(id)!.i)
    const x=value(left),y=value(right)
    if(Math.abs(x-y)<=1e-10*Math.max(Math.abs(x),Math.abs(y))){
      parts.push(name+(zh?' 电流不变':' unchanged'))
      continue
    }
    const [u,unit]=metric(x,'A',7).split(' '),v=metric(y,'A',7)
    if(v===metric(x,'A',7))return
    parts.push(name+' '+(v.endsWith(' '+unit)?u:metric(x,'A',7))+' → '+v)
  }
  return parts.join(' · ')
}

export const questionSplit=(s:string)=>/分流|支路.{0,24}(?:电流|多少|哪条)|(?:电流|安|分成).{0,28}(?:分到|各分|怎么分|一半|哪条|各是)|current split|branch currents?|split (?:the )?current/i.test(s)

/** A single bank of resistors in a series chain. Never infer that a local
 * parallel pair carries the full supply current solely from its endpoints. */
export function splitLoad(s:Result) {
  const src=singleSupply(s)
  const edges=s.net.edges.filter(p=>p!==src)
  if(!src||!edges.every(e=>e.kind==='resistor'))return
  const groups=new Map<string,typeof edges>()
  for(const p of edges){
    const key=JSON.stringify([p.a,p.b].sort())
    groups.set(key,[...(groups.get(key)??[]),p])
  }
  const forks=[...groups.values()].filter(v=>v.length>=2)
  const pair=forks[0]
  if(!pair||forks.length!==1)return
  const value=(id:string)=>Math.abs(s.branch.get(id)!.i)
  const total=value(src.id)
  const equal=(n:number)=>Math.abs(n-total)<=1e-8*total
  if(!(total>0)||!equal(pair.reduce((v,p)=>v+value(p.id),0))||
     edges.some(e=>!pair.includes(e)&&!equal(value(e.id))))return
  return {src,branches:pair.map(p=>p.id),total}
}

export function totalMentioned(scene:Chalk,spoken:string) {
  if(scene.domain!=='circuit'||scene.guess)return false
  const fork=splitLoad(solve(scene))
  if(!fork)return false
  return spoken.split(/(?<=[。！？!?;\n])/u).some(line=>{
    const t=line.replace(/[$\\,\s]/g,'')
    if(/(?:[？?]|吗|是否|如果|假如|是不是|猜|suppose|whatif|mightbe|couldbe)/i.test(t))return false
    const current='(\\d+(?:\\.\\d+)?)(毫安|安培?|mA|A)'
    const m=t.match(new RegExp('(?:总电流|干路(?:上)?(?:的)?电流|totalcurrent)(?:为|是|=|is|有)?'+current,'i'))??
      t.match(new RegExp('(?<![.\\d+−-])'+current+'(?:的)?(?:电流)?(?:全部)?(?:从电源|到[了达]?(?:岔|分|节|结)|流到岔)'))
    return !!m&&Math.abs(Number(m[1])*(/^(?:mA|毫安)$/i.test(m[2]!)?.001:1)-fork.total)<1e-8*fork.total
  })
}

const closing=/闭合|合上|接通|\bclos(?:e[ds]?|ing)\b/i
const opening=/断开|拉开|打开|\bopen(?:s|ing|ed)?\b/i
const amps=/电流|几安|多少安|\b(?:current|amps?|amperes?)\b/i

/** Hide the measured result even if a switch or branch is ambiguous.
 * Ambiguity must never be a reason to reveal the pre-change reading. */
export function switchQuestion(scene:Chalk,q:string){
  return scene.domain==='circuit'&&scene.parts.some(p=>p.kind==='switch')&&
    scene.parts.every(p=>['resistor','source','switch'].includes(p.kind))&&
    (closing.test(q)||opening.test(q))&&(amps.test(q)||questionSplit(q))
}

const normalize=(s:string)=>clean(s.replace(/(\d)\s*(毫|微)?安(?:培)?(?![装全])/g,'$1$2A'))
const same=(x:number,y:number)=>Math.abs(x-y)<=1e-8*Math.max(Math.abs(x),Math.abs(y))

/** Check the answer, never the learner's selection or distractors. Stop at a
 * change of subject: a later reading may belong to another branch or supply. */
function agrees(text:string,old:number,next:number){
  const target=normalize(text).split(/另一(?:条|支|路)|其[他余]支路|总电流|电源一共|the other (?:branch|path)|total current/i)[0]!
  const readings=givens(target).filter(v=>v.unit==='A')
  const relation=/^(?:电流)?(?:变大|增大|上升|增加|increases?|rises?|变小|减小|下降|减少|decreases?|drops?)[.!。！\s]*$/i
  if(relation.test(target.trim())){
    const up=/变大|增大|上升|增加|increases?|rises?/i.test(target)
    return !same(old,next)&&up===(next>old)
  }
  if(readings.some(v=>!same(v.value,next)))return false
  if(/不变|没(?:有)?变|保持原|unchanged|stays? the same/i.test(target)&&!same(old,next))return false
  return true
}

/** A verbal switch operation is not a change of resistance. Resolve the named
 * branch on the actual board, toggle only its one switch in a copy, then ask
 * the same solver used by the interactive drawing. */
export function switchedAnswer(scene:Chalk,resolved:Chalk,ask:AskAction,reply:string){
  const q=normalize(ask.question)
  if(!switchQuestion(resolved,q)||!amps.test(q)||opening.test(q)===closing.test(q))return
  if(!/开关|\bswitch\b|(?:^|[^a-z0-9])(?:sw|s|k)\d+\b/i.test(q))return
  if(/之前|以前|(?:闭合|合上|接通|打开|断开|开关)\s*(?:开关\s*)?(?:[SK]\d+\s*)?前|不(?:再)?(?:闭合|合上|接通|断开)|改接|换[成为掉]|改[成为]|拆|加上|再接|反接|短接|翻倍|减半|总电流|干路|电压|功率|哪[条只]|两条|各自|分别|before|instead|replace|remove|rewire|double|halve|total current|voltage|power|which (?:branch|resistor)|\bnot\b/i.test(q))return
  const parts=resolved.parts,switches=parts.filter(p=>p.kind==='switch'),sw=switches[0]
  if(!sw||switches.length!==1||parts.filter(p=>p.kind==='source').length!==1)return
  const words=q.match(/[A-Za-z][A-Za-z0-9_]*/g)?.map(w=>w.toLowerCase())??[]
  if(words.some(w=>/^(?:(?:sw|s|k)\d*|r\d+)$/.test(w)&&!parts.some(p=>p.id.toLowerCase()===w)))return
  const values=givens(q)
  if(values.some(v=>v.unit!=='Ω'||v.symmetric)||values.length>1)return
  const rs=parts.filter(p=>p.kind==='resistor')
  const named=rs.filter(p=>words.includes(p.id.toLowerCase()))
  const matches=named.length?named:rs.filter(p=>p.value===values[0]?.value)
  const r=matches[0]
  if(!r||matches.length!==1||values.length&&values[0]!.value!==r.value)return
  const marked=parts.filter(p=>p.find&&p.id!==r.id&&p!==sw).map(p=>({id:p.id,find:undefined}))
  const changed=revise(scene,{focus:[r.id],set:[...marked,{id:r.id,find:'current'},{id:sw.id,closed:closing.test(q),...(sw.find?{find:undefined}:{})}]})
  if(!changed.ok||changed.study.prediction?.unit!=='A')return
  const old=Math.abs(solve(resolved).branch.get(r.id)!.i),next=Math.abs(changed.study.prediction.value)
  if(agrees(ask.answer??'',old,next)&&agrees(reply,old,next))return changed.scene
}
