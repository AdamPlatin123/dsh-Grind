/** A single inverting amplifier is a circuit, not a signal block. Repair
 * shorthand only after independently deriving every value from the question. */
import { amplifierPlan, inverseOf, type Loop } from '../chalk/circuit-amplifier.js'
import { boardSpec, checkModel, settings } from '../physics/registry.js'
import { ampText, inputChange, role, wrongPins } from '../chalk/circuit-amplifier-text.js'
import { discrepancy } from '../chalk/circuit-compare.js'
import { finite } from '../chalk/circuit-net.js'
import { preview, resolve } from '../chalk/circuit-revise.js'
import { givens } from '../chalk/circuit-values.js'
import { inspect, revise } from '../chalk/state.js'
import type { Chalk, Inquiry, Revise } from '../chalk/types.js'
import { inviteOf } from '../guess.js'
import type { Step } from '../types.js'
import { held } from './sketch-common.js'

const same=(a:unknown,b:number)=>finite(a)&&Math.abs(a-b)<=1e-10*Math.max(Math.abs(a),Math.abs(b))
const mismatch=(zh:boolean)=>zh?'请沿用原题的输入、输入电阻、反馈电阻和输出范围。同相端接地，反馈接回反相端。':
  'Keep the given input, resistors and output limits. Ground + and feed the output back to −.'
const subject=/运放|放大器|反相|同相|电阻|限幅|饱和|虚短|虚地|反馈|输入端|输出|[UV][+-]|R(?:in|f)\b|op[- ]?amp|inverting|amplifier|feedback|output|virtual ground/i
const different=/另(?:一|接)|换(?:题|一|个)|新(?:的)?(?:题|电路|例)|改接|电容|交流|传递函数|波特|波形|时序|正弦|方波|频率|\b(?:another|frequency|waveform|transient|instead)\b/i

function lines(step:Step){
  const a=step.do
  return [step.say,a?.type==='write'?a.text:a?.type==='fill'?a.values.join(' '):
    a?.type==='derive'?a.lines.map(l=>l.tex).join('\n'):a?.type==='term'?a.word:''].join('\n')
}

/** In Vout = V− − I Rf the first number is the node voltage. Check the
 * operands and their signed result instead of calling it the output. */
function viaFeedback(loop:Loop,base:number,suffix:string){
  if(!/^[+-]/.test(suffix))return
  const [x,y]=givens(suffix)
  if(!x||!y||x.start||x.symmetric||y.symmetric||!/^([*×·]|\\cdot)$/.test(suffix.slice(x.end,y.start).trim()))return
  const [i,r]=x.unit==='A'?[x,y]:[y,x]
  if(i.unit!=='A'||r.unit!=='Ω'||!/^(?:$|[=,。;]|[.!?]$)/.test(y.right))return
  const {s,rf,amp}=loop
  const actual=s.branch.get(amp.id)!.v
  if(!same(base,s.potential.get(amp.minus)!)||!same(Math.abs(r.value),rf.value)||
    !same(Math.abs(i.value),Math.abs(s.branch.get(rf.id)!.i))||!same(base+i.value*r.value,actual))return false
  if(!y.right.startsWith('='))return true
  const last=givens(y.right)[0]
  return !!last&&!last.symmetric&&last.unit==='V'&&last.left==='='&&same(last.value,actual)
}

/** Check the stated terminal, not whether a number happens to appear
 * somewhere else in this circuit. A trial linear solution is not a reading. */
function explains(loop:Loop,raw:string,zh:boolean):string|undefined{
  const {s,amp,input,rin,rf}=loop
  const text=ampText(raw),linear=s.amplifier!.rail==='linear'
  if(wrongPins(text))return mismatch(zh)
  for(const clause of text.split(/[。;；\n]/)){
    const equal=/虚短|虚地|同(?:一)?电位|电位相等|[VU]\s*[-+]\s*=\s*[VU]\s*[-+]|virtual (?:short|ground)|same potential/i.test(clause)
    if(!linear&&equal&&!/(?:不能|不再|不是|不相|不成立|失效|不满足|没有|未限幅|假设|如果|若|试算|线性区|[?？]|no longer|not |cannot|would|assuming|if )/i.test(clause))
      return zh?'输出已限幅，必须按实际输出重新求反相端电位，不能再用虚短。':
        'The output clips. Recalculate the − pin at the actual output instead of assuming equal input potentials.'
    for(const x of givens(clause)){
      if(x.unit==='Ω'){
        const r=role(x)
        if(r==='conflict'||(r==='input'?!same(x.value,rin.value):r==='feedback'?!same(x.value,rf.value):
          !same(x.value,rin.value)&&!same(x.value,rf.value)))return mismatch(zh)
      }
      if(x.unit!=='V')continue
      if(x.symmetric){
        if(!same(x.value,amp.high)||!same(-x.value,amp.low))return mismatch(zh)
        continue
      }
      const left=x.left.replace(/\s/g,'').replace(/(?:电压|电位|压降|现在|还是|是|为|取|等于|=|改为|改成|升至|变成|到|is|at|:)+$/i,'')
      const trial=/理论|若|如果|按线性|假设|试算|本应|需要|would|ideal linear/i.test(x.left)
      if(/(?:输出|[VU]o(?:ut)?|output)$/i.test(left)){
        const verified=viaFeedback(loop,x.value,x.right)
        if(verified===false)return mismatch(zh)
        if(verified)continue
      }
      const want=/(?:同相端|[VU]\+)$/.test(left)?s.potential.get(amp.plus):
        /(?:反相端|[VU]-)$/.test(left)?s.potential.get(amp.minus):
        /(?:输入|[VU]in|input)$/i.test(left)||/^(?:的)?(?:输入|input\b)/i.test(x.right)?input.value:
        /(?:输出|[VU]o(?:ut)?|output)$/i.test(left)?s.branch.get(amp.id)!.v:undefined
      if(want!==undefined&&!same(x.value,want)&&!(trial&&same(x.value,s.amplifier!.ideal)))return mismatch(zh)
    }
  }
}

function expand(raw:Chalk,expected:Chalk,loop:Loop,zh:boolean):Chalk|string{
  const p=raw.parts[0]!
  const {amp,input,rin,rf}=loop
  const fields=['id','kind','vin','rin','rf','limit','focus']
  if(raw.parts.length!==1||raw.vars?.length||raw.track||raw.example||raw.at!==undefined&&raw.at!==0||
    Object.keys(p).some(k=>!fields.includes(k))||
    !same(p.vin,input.value)||!same(p.rin,rin.value)||!same(p.rf,rf.value)||
    (Number.isFinite(amp.high)?!same(p.limit,amp.high)||!same(amp.high,-amp.low):p.limit!==undefined))
    return mismatch(zh)
  if(raw.guess&&/电流|电阻|反相端|输入电压|current|resistor|input voltage/i.test(raw.guess))return mismatch(zh)
  const focus=p.focus===undefined||p.focus==='output'||p.focus==='out'?p.id:
    p.focus==='input'||p.focus==='vin'?input.id:p.focus==='rin'?rin.id:p.focus==='feedback'||p.focus==='rf'?rf.id:undefined
  if(!focus||raw.focus?.some(k=>k!==p.id&&k!=='output'))return mismatch(zh)
  const parts=expected.parts.map(x=>x.id===amp.id?{...x,id:p.id}:x)
  const scene:Chalk={type:'chalk',id:raw.id,domain:'circuit',parts,focus:[focus],
    ...(raw.at===0?{at:0}:{}),...(raw.guess?{guess:raw.guess}:{}),
    ...(raw.title&&!raw.guess?{title:raw.title}:{})}
  const check=inspect(scene,zh)
  return check.ok?scene:check.issues.join(' ')
}

function accompany(step:Step,action:Chalk|Revise):Step{
  return step.do?{...step,beside:action}:{...step,do:action}
}

/** Called after the no-visual and hand-edit guards, before dispatch by
 * the teacher's proposed domain. Preserve the teacher's text and step IDs. */
export function opampStage(q:Inquiry,steps:readonly Step[],index:number,id:()=>string):Step|string|undefined{
  const step=steps[index],a=step?.do
  if(!step||step.beside||step.accent||a?.type==='ask'||a?.type==='cross'||held.test(q.text))return
  // A transfer sweep is a second view of this same live loop. A fully
  // specified, matching sweep must not be rebound to the old input.
  if(index>0&&a?.type==='physics'&&a.model==='invamp'&&!a.guess){
    const loop=inverseOf(q.previous),change=inputChange(q.text),spec=boardSpec(a)
    if(!loop||!change||!spec||checkModel(a).length||!same(loop.input.value,change.value))return
    if(!steps.slice(0,index).some(s=>[s.do,s.beside].some(edit=>edit?.type==='revise'&&
      edit.target===q.previous?.id&&edit.set?.some(p=>p.id===loop.input.id&&same(p.value,change.value)))))return
    const p=settings(spec,a),assigned=new Set(a.params?.map(m=>m.key.toLowerCase()))
    const limited=Number.isFinite(loop.amp.high)
    const hi=limited?loop.amp.high:0,lo=limited?-loop.amp.low:0
    if(!['vin','rin','rf',...(limited?['limit']:[])].every(name=>assigned.has(name))||
        !same(p.vin,loop.input.value)||!same(p.rin,loop.rin.value/1000)||!same(p.rf,loop.rf.value/1000)||
        !same(p.limit,hi)||!same(p.neg||p.limit,lo))return mismatch(q.zh)
    return explains(loop,step.say,q.zh)??step
  }
  const shorthand=a?.type==='chalk'&&(a.domain==='signal'||a.domain==='circuit')&&a.parts.some(p=>p.kind==='invamp')
  const plain=!a||['write','term','table','fill','derive','light'].includes(a.type)
  const line=lines(step)
  if(!shorthand&&!plain&&!(a?.type==='chalk'&&a.domain==='circuit')&&a?.type!=='revise')return
  if(plain&&(held.test(line)||different.test(line)||steps.slice(index+1).some(s=>inviteOf(s.do)!==undefined)))return
  const proposal=amplifierPlan(q),first=proposal?.steps[0]?.do
  if(!first){
    if(shorthand)return proposal?.why??mismatch(q.zh)
    if(plain&&index===0&&subject.test(line)&&proposal?.why)return proposal.why
    return
  }
  const old=q.previous
  const expected=first.type==='chalk'?first:old&&preview(old,first)
  const target=inverseOf(expected)
  if(!target||!expected)return
  if(shorthand&&a?.type==='chalk'){
    const mapped=expand(a,expected,target,q.zh)
    if(typeof mapped==='string')return mapped
    const issue=explains(target,line+'\n'+(a.title??''),q.zh)
    if(issue)return issue
    return {...step,do:mapped}
  }
  if(!plain){
    if(a?.type==='revise'&&first.type==='revise'&&old&&index===0&&a.target===old.id){
      const p=a.set?.[0]
      if(p?.vin!==undefined){
        if(!first.set?.some(c=>c.id===target.input.id)||p.id!==target.amp.id||a.set?.length!==1||Object.keys(p).some(k=>k!=='id'&&k!=='vin')||
          !same(p.vin,target.input.value)||a.vars||a.add||a.drop||a.track)return mismatch(q.zh)
        return explains(target,line,q.zh)??{...step,do:first}
      }
      const actual=revise(old,a,q.zh)
      if(actual.ok)return discrepancy(q,expected,actual.resolved)??explains(target,line,q.zh)
    }
    // Keep official circuit actions on the normal validation path.
    if(a?.type==='chalk'&&a.domain==='circuit'&&a.parts.some(p=>p.kind==='opamp')&&index===0){
      const {low,high}=target.amp
      const op=a.parts.find(p=>p.kind==='opamp')!
      // A stated power supply also constrains a later input change. Restore
      // absent limits only on this exact verified loop. Never replace a limit.
      if(!q.previous&&!a.example&&op.low===undefined&&op.high===undefined&&finite(low)&&finite(high)){
        const restored={...a,parts:a.parts.map(p=>p===op?{...p,low,high}:p)}
        const live=inspect(restored,q.zh)
        if(live.ok&&inverseOf(live.resolved)){
          return discrepancy(q,expected,live.resolved)??explains(target,line,q.zh)??{...step,do:restored}
        }
      }
      const live=inspect(a,q.zh)
      if(live.ok)return discrepancy(q,expected,live.resolved)??explains(target,line,q.zh)
    }
    return
  }
  if(index>0&&!subject.test(line))return
  const why=explains(target,line,q.zh)
  if(why)return why
  if(first.type==='revise'&&index===0){
    if(!old||!revise(old,first,q.zh).ok)return
    return accompany(step,first)
  }
  const current=inverseOf(old)
  if(!old||!current||index===0){
    if(index>0||first.type!=='chalk'||first.guess&&a)return
    const scene={...first,id:id()}
    if(!inspect(scene,q.zh).ok)return
    return accompany(step,scene)
  }
  if(discrepancy(q,expected,resolve(old)))return
  // Negative feedback alone does not establish a virtual short.
  const equal=/同(?:一)?电位|电位相等|虚短|虚地|V_?-\s*=\s*V_?\+/
  const trial=(s:string)=>/若|假[设定]|先按|线性|没有?限幅|未限幅|没饱和|尚未|不饱和|不能|如果|[?？]/.test(s)
  if(q.zh&&current.s.amplifier?.rail==='linear'&&equal.test(step.say)&&!trial(step.say)){
    const say='先按输出没有限幅来算。'+step.say
    const action=a?.type==='fill'?{...a,values:a.values.map(s=>s.includes('负反馈')&&equal.test(s)&&!trial(s)?'线性区 · '+s:s)}:a
    const during={...step,say,do:action}
    return {...during,beside:{type:'show',target:old.id}}
  }
  const ref=/反馈|R_?f\b|feedback/i.test(line)&&!/同一电位|虚地|虚短|V_?[-+]|饱和|限幅|输出电压/.test(line)?
    current.rf.id:current.amp.id
  if(old.focus?.[0]===ref)return {...step,beside:{type:'show',target:old.id}}
  const cue:Revise={type:'revise',target:old.id,focus:[ref]}
  if(revise(old,cue,q.zh).ok)return accompany(step,cue)
}
