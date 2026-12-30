/** Restore a missing A → mA conversion in a teacher's numeric equality.
 * Do not suppress arithmetic checks or edit the question, choices or key. */
import { inverseOf } from '../../model/lecture/chalk/circuit-amplifier.js'
import { ampText, bindAmp, inverseTopic } from '../../model/lecture/chalk/circuit-amplifier-text.js'
import { resolve } from '../../model/lecture/chalk/circuit-revise.js'
import { solve } from '../../model/lecture/chalk/circuit-solve.js'
import { givens } from '../../model/lecture/chalk/circuit-values.js'
import type { Chalk } from '../../model/lecture/chalk/types.js'
import { stepActions, type Step } from '../../model/lecture/types.js'

const milli=/毫安|\bmA\b/
const same=(x:number,y:number)=>Math.abs(x-y)<=1e-10*Math.max(Math.abs(x),Math.abs(y))
type Reading={v:number;r:number;mA:number;old:number;id:string}
const assigned=/(?:改|换|变|调)(?:成|为|作|到)\s*$|\b(?:to|with)\s*$/i

/** Only a lone load or the input resistor of a grounded inverting loop.
 * A series resistor cannot inherit the full supply voltage. */
function measured(raw:Chalk,topic:string,change?:number):Reading|undefined {
  try{
    const base=resolve(raw)
    const loop=inverseOf(base)
    const {net}=loop?.s??solve(base)
    const input=net.edges.find(e=>e.kind==='source')
    const r=loop?.rin??net.edges.find(e=>e.kind==='resistor')
    if(!r||!input||input.value<=0)return
    const scene=change===undefined?base:{...base,parts:base.parts.map(p=>p.id===r.id?{...p,value:change}:p)}
    const result=solve(scene)
    if(loop){
      if(!inverseTopic(topic)||result.amplifier?.rail!=='linear'||loop.rf.value===r.value)return
      const {vin,rin,rf,low,high}=bindAmp(topic,true)
      if(vin.value!==input.value||rin.value!==r.value||rf.value!==loop.rf.value)return
      const {amp}=loop
      if(low!==undefined&&high!==undefined){
        if(Number.isFinite(amp.high)&&(amp.high!==high||amp.low!==low))return
        if(!(result.amplifier.ideal>low&&result.amplifier.ideal<high))return
      }
    }else{
      if(net.edges.length!==2||/串联|并联|运放|放大器|分压|交流|电容|电感|op.?amp|series|parallel/i.test(topic))return
      const g=givens(ampText(topic))
      if(g.length!==2||g.some(x=>x.symmetric)||!g.some(x=>x.unit==='V'&&x.value===input.value)||
        !g.some(x=>x.unit==='Ω'&&x.value===r.value))return
    }
    const b=result.branch.get(r.id)!
    if(!same(Math.abs(b.v),input.value))return
    return {v:input.value,r:change??r.value,mA:1000*Math.abs(b.i),old:r.value,id:r.id}
  }catch{return}
}

// A hypothetical change in a quiz belongs to its prepared replies only.
function variant(scene:Chalk,topic:string,base:Reading,question:string){
  const q=ampText(question)
  if(/反馈|串联|并联|改接|另接|同相|接地|拆|翻倍|减半|不要|不换|不改|feedback|parallel|series|instead|\bRf\b/i.test(q))return
  if((q.match(/\bR\d+\b/gi)??[]).some(id=>id.toLowerCase()!==base.id.toLowerCase()))return
  const g=givens(q)
  const change=/(?:改|换|变|调)(?:成|为|作|到)|replace|change/i.test(q)
  if(!change)return g.length?undefined:base
  if(g.some(x=>x.unit!=='Ω'||x.symmetric||!(x.value>0)))return
  const to=g.at(-1)
  if(!to||!assigned.test(to.left))return
  if(g.length===2){
    if(g[0]!.value!==base.r)return
  }else if(g.length!==1||!/(?:输入电阻|Rin|input resistor)/i.test(q))return
  return measured(scene,topic,to.value)
}

// Match the complete numeric expression only. A factor already present,
// a compound expression, or an unlabelled unit stays with the usual checks.
const equation=/(?<!\$)\$\s*((\d+(?:\.\d+)?)\s*(?:\\div|÷|\/)\s*(\d+(?:\.\d+)?))\s*=\s*(\d+(?:\.\d+)?|\.\d+)\s*\$(?=\s*(?:毫安(?:培)?|mA\b))/g
function corrected(text:string,m:Reading){
  if(!milli.test(text)||/[“”「」『』"`]|你(?:说|写|算|填|选)|同学|学生|错例|错误示范|纠错|写错|算错|[?？]|you (?:said|wrote)|student/i.test(text))return text
  return text.replace(equation,(whole:string,work:string,v:string,r:string,answer:string,at:number)=>{
    if(Number(v)!==m.v||Number(r)!==m.r||!same(Number(answer),m.mA))return whole
    if(Math.abs(Number(answer)-m.v/m.r*1000)>Number.EPSILON*4*m.mA)return whole
    const lead=ampText(text.slice(0,at))
    if(/反馈电阻|反馈支路|输出电阻|总电流|feedback resistor|\bRf\b/i.test(lead))return whole
    if((lead.match(/\bR\d+\b/gi)??[]).some(id=>id.toLowerCase()!==m.id.toLowerCase()))return whole
    const given=givens(lead)
    if(given.some(x=>x.unit==='V'&&x.value!==0&&x.value!==m.v))return whole
    const rs=given.filter(x=>x.unit==='Ω')
    if(rs.length&&rs[0]!.value!==m.r||rs.slice(1).some(x=>x.value!==m.r&&x.value!==m.old))return whole
    if(/^(?:的)?(?:反馈电阻|反馈支路)/.test(rs[0]?.right??''))return whole
    return '$('+work+') \\times 1000 = '+answer+'$'
  })
}

export function currentUnits(steps:Step[],topic:string):Step[] {
  if(!steps.some(s=>milli.test(s.say)||s.do?.type==='ask'&&s.do.replies?.some(t=>milli.test(t))))return steps
  const diagrams=steps.flatMap(stepActions).filter(a=>a.type==='chalk'&&a.domain==='circuit')
  const scene=diagrams[0]
  if(diagrams.length!==1||scene?.type!=='chalk'||scene.guess||scene.example)return steps
  const base=measured(scene,topic)
  if(!base)return steps
  let active=false,changed=false
  const result=steps.map(step=>{
    for(const action of stepActions(step)){
      if(action===scene)active=true
      if('target' in action&&action.target===scene.id&&(action.type==='cross'||action.type==='revise'&&
        (action.set||action.vars||action.add||action.drop)))active=false
    }
    if(!active)return step
    const ask=step.do
    if(ask?.type==='ask'){
      if(!ask.replies)return step
      const reading=variant(scene,topic,base,ask.question)
      if(!reading||givens(ampText(step.say)).some(x=>assigned.test(x.left)&&(x.unit!=='Ω'||x.value!==reading.r)))return step
      const replies=ask.replies.map(line=>corrected(line,reading))
      if(replies.every((s,i)=>s===ask.replies![i]))return step
      changed=true
      return {...step,do:{...ask,replies}}
    }
    const say=corrected(step.say,base)
    if(say===step.say)return step
    changed=true
    return {...step,say}
  })
  return changed?result:steps
}
