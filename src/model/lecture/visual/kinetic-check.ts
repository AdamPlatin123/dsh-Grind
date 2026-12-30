/** Check only closed two-state first-order statements that this drawing can
 * establish. Never use a later frame or another reaction as a data source. */
import { close, domain, intervalChange, resolve, solve, times, type Scene, type Unit } from '../chalk/catalyst-state.js'
import { num, percent, timeLabel } from '../chalk/catalyst-reading.js'
import type { Chalk } from '../chalk/types.js'
import type { AskAction, Step } from '../types.js'

type Repair={step:Step}|{why:string}|undefined
const fixed=(step:Step,say:string):Repair=>({step:{...step,say}})
const stalled=/(?:停(?:下|住|在|了|止|到)|不(?:再)?动了|不再有反应|反应结束|不会再变|不再变化|stopp?ed|stops?\b|no longer (?:react|chang))/i
const pause=/(?:暂停|停一下|停一停|先停在|把(?:时间|画面|时钟|曲线).{0,6}停|停在.{0,6}(?:这一帧|这一步|这里|图上|秒看|秒钟看)|pause|stop (?:here|the clock|the animation))/i
const dynamic=/没有停|没停|从未停|并未停|并不(?:表示|代表|意味)?(?:反应)?停|(?:不代表|不表示|不是|不意味).{0,8}停|仍(?:然)?在(?:反应|转化)|还在(?:反应|转化)|continues?|not stop|never stop|doesn.t stop/i
const asProbability=/(?:每(?:一)?(?:秒|分钟|小时).{0,28}(?:机会|可能性|概率|几率)|(?:机会|可能性|概率|几率).{0,18}每(?:秒|分钟|小时)|(?:probability|chance).{0,20}per (?:second|minute|hour)|per (?:second|minute|hour).{0,20}(?:probability|chance))/i
const delta=/百分[点點]|percentage points?|\bpp\b/i
const simpleShare=/(?:\d+(?:\.\d+)?\s*[%％]|百分之|分数(?:是|为|约|等于)\s*0?\.\d+)/i
const clockWord=/(?:\d+(?:\.\d+)?\s*(?:毫秒|秒|分(?:钟)?|小时|ms\b|s\b|min\b|h\b|seconds?|minutes?|hours?)|[tT]\s*=)/i
const outside=/非一级|二级反应|抽走|流出|移走|移除产物|拿走|取走|移入|外加|补充原料|升温|降温|温度变化|开放体系|连续移|通入|支路|串联|irreversible|open system|withdraw|remove product/i
const unitOf=(u:string):Unit=>/毫|^ms|^milli/i.test(u)?'ms':/分|^min/i.test(u)?'min':/时|^h/i.test(u)?'h':'s'
const word=String.raw`(\d+(?:\.\d+)?)\s*(毫秒|秒|分钟|小时|milliseconds?\b|seconds?\b|minutes?\b|hours?\b|ms\b|s\b|min\b|h\b)`
const endTime=new RegExp(String.raw`(?:到第?|第|时刻|t\s*=|\bat\s+)\s*`+word,'ig')
const spanTime=new RegExp(String.raw`(?:再过|再走|再往后走|又过|前|这|后|(?:next|first|last)\s+)\s*`+word,'ig')

function marks(s:Scene,text:string,which:RegExp){
  const result:number[]=[]
  for(const m of text.matchAll(which)){
    if(!s.clock)return [NaN]
    result.push(Number(m[1])*times[unitOf(m[2]!)]/times[s.clock])
  }
  return result
}
function priorTimes(s:Scene,id:string,earlier:readonly Chalk[]){
  const prior:number[]=[]
  if(!s.now)return prior
  for(let i=earlier.length-1;i>=0&&prior.length<2;i--){
    const x=earlier[i]!
    if(x.domain!==domain||x.id!==id)continue
    const p=solve(resolve(x))
    if(p.cat||p.r.id!==s.r.id||p.from!==s.from||p.to!==s.to||s.unit!==p.unit||
      p.clock!==s.clock||p.kf!==s.kf||p.kr!==s.kr||p.initial!==s.initial||!p.now)break
    const prev=prior.at(-1)??s.now.time
    if(p.now.time>prev)break
    if(p.now.time<prev)prior.push(p.now.time)
  }
  return prior
}

/** Endpoint is the asymptotic fraction. A finite frame that rounds to that
 * number does not establish that the process stopped. */
function trend(s:Scene,zh:boolean){
  const equal=s.initial!==undefined&&s.eq!==undefined&&close(s.initial,s.eq)
  const level=s.eq!==undefined?percent(s.eq):undefined
  const ratio=level?(zh?(equal?'起初就在平衡点，':'平衡时，')+s.to+' 约占 '+level+'。':
    (equal?'Already at equilibrium, ':'At equilibrium, ')+s.to+' is about '+level+'. '):''
  return ratio+(zh?'两个方向都还在反应，每单位时间生成和消耗的量相等，所以比例保持不变。':
    'Both reactions continue. Equal forward and reverse fluxes keep the fractions constant.')
}
function share(b:number){
  const rounded=Number((b*100).toFixed(2))
  return rounded>0&&rounded<100?rounded+'%':percent(b)
}
function current(s:Scene,zh:boolean){
  if(!s.now)return ''
  const t=timeLabel(s,s.now.time,zh),b=share(s.now.regular.b)
  if(s.now.time===0&&s.initial===0)return zh?'起初全是 '+s.from+'，'+s.to+' 还没有。':'Initially all '+s.from+' and no '+s.to+'. '
  return zh?t+' 时，'+s.to+' 约占 '+b+'。':'At '+t+', '+s.to+' accounts for about '+b+'. '
}
function correctedQuestion(step:Step,a:AskAction,s:Scene,zh:boolean):Repair{
  const why=zh?'请只问平衡时两个方向为什么相互抵消，不要把有限时刻当成反应停止。':
    'Ask about equal opposing fluxes at equilibrium, without assuming either direction stops.'
  if(!/为什么|为何|原因|怎么|why|how/i.test(step.say+a.question)||a.answer==='none')return {why}
  const question=zh?'达到平衡后，为什么 '+s.to+' 的比例不再改变？':
    'Why does the '+s.to+' fraction remain constant at equilibrium?'
  const say=current(s,zh)+(zh?'把现在这一刻和平衡状态分开看。':'Distinguish this instant from the equilibrium limit.')
  if(!a.options?.length){
    if(a.answer||a.replies)return {why}
    return {step:{...step,say,do:{...a,question}}}
  }
  const at=a.options.indexOf(a.answer??'')
  const answer=a.options[at]??''
  if(at<0||!/一样快|相等|相同|抵消|赶上|等速|equal|match|balance|same rate/i.test(answer)||
    !/正逆|正向|逆向|反应|速率|速度|变回|转化|快|flux|forward|reverse|rate|reaction/i.test(answer))return {why}
  const wrong=zh?[
    [s.from+' 全部用完了','反向转化还在生成 '+s.from+'，平衡时两种物质都存在。'],
    ['两个方向都不再反应','两边都在反应，只是变化量互相抵消。'],
    ['不管速率常数如何，两种物质都必须各占一半','相等的是正逆反应速率，物质的量要看两个速率常数的比。']
  ]:[
    ['All '+s.from+' was used up','The reverse reaction keeps producing '+s.from+'. Both states remain.'],
    ['Both reactions cease','Both reactions continue and cancel in the net change.'],
    ['Each amount must be half the total for all rate constants','Equal fluxes do not require equal amounts. The rate constants set the ratio.']
  ]
  const yes=zh?'正逆反应速率相等，两个方向都在反应':'Both reactions continue at equal rates'
  const explain=trend(s,zh)
  const pairs=wrong.slice(0,a.options.length-1)
  pairs.splice(at,0,[yes,explain])
  const options=pairs.map(([choice])=>choice!)
  const replies=pairs.map(([,reply])=>reply!)
  if(a.replies&&a.replies.length>a.options.length)replies.push(explain)
  return {step:{...step,say,do:{...a,question,options,answer:yes,replies}}}
}

function increments(step:Step,s:Scene,history:number[],zh:boolean):Repair{
  const why=zh?'请给出相邻时刻和同一初始条件，再用两次占比相减算百分点。':
    'Supply adjacent times under identical conditions before subtracting the fractions.'
  if(!s.now||s.initial===undefined||!s.now.time)return {why}
  const t=s.now.time
  const spans=marks(s,step.say,spanTime)
  const mid=history[0]??(spans.length===1&&close(spans[0]!,t)?0:undefined)
  if(mid===undefined||spans.some(d=>!Number.isFinite(d)||d<=0))return {why}
  const start=history[1]??0
  if(mid===0&&spans.length>1||spans.some(d=>!close(d,t-mid)&&!close(d,mid-start)))return {why}
  const first=marks(s,step.say,new RegExp('(?:前|first)\\s*'+word,'ig'))
  const last=marks(s,step.say,new RegExp('(?:再过|又过|这|后|last|next)\\s*'+word,'ig'))
  if(first.some(d=>!close(d,mid||t))||last.some(d=>!close(d,t-mid)))return {why}
  const interval=(l:number,r:number)=>{
    const change=intervalChange(s,l,r)*100
    if(!change&&s.eq!==undefined&&!close(s.eq,s.initial!))
      return num(l)+'–'+timeLabel(s,r,zh)+(zh?' 的变化小到此精度无法分辨':' change below numerical resolution')
    const size=num(Math.abs(change),4)
    const direction=zh?change>0?'增加约 ':change<0?'减少约 ':'变化约 ':change>0?' up about ':change<0?' down about ':' change about '
    const label=num(l)+'–'+timeLabel(s,r,zh)
    return label+(zh?' ':'')+direction+size+(zh?' 个百分点':' percentage points')
  }
  const values=mid>start?[interval(start,mid),interval(mid,t)]:[interval(mid,t)]
  return fixed(step,current(s,zh)+values.join(zh?'，':', ')+(zh?'。':'.'))
}

/** Call after resolving a chalk/revise, or on a question immediately about
 * that same board. Undefined leaves other explanations untouched. */
export function kineticStep(step:Step,actual:Chalk,earlier:readonly Chalk[]=[],zh=true):Repair{
  const d=step.do
  if(actual.domain!==domain||!d||!(d.type==='chalk'&&d.id===actual.id||d.type==='revise'&&d.target===actual.id||d.type==='ask'))return
  const text=step.say+(d.type==='ask'?d.question:'')
  const prob=asProbability.test(text)&&!/不是|并非|不能当|不能把|is not|not a |isn.t/i.test(text)
  const stops=stalled.test(text)&&!dynamic.test(text)&&!pause.test(text)
  const increase=delta.test(text)
  const fraction=simpleShare.test(text)&&clockWord.test(text)
  if(!prob&&!stops&&!increase&&!fraction)return
  const why=zh?'请把这一步限定在同温封闭的双向一级模型，核对时刻、初始占比和两个速率常数。':
    'Check the time, initial fraction and both rates of the same closed reversible first-order pair.'
  try{
    const s=solve(resolve(actual))
    if(d.type==='ask'&&!text.includes(s.to)&&!/反应|组成|分子|平衡|产物|速率|flux|reaction|fraction|product|equilibrium/i.test(text))return
    if(actual.guess&&fraction&&!/初始|一开始|起初|initial/i.test(text))return {why}
    if(s.cat||outside.test(text)||actual.guess)return prob||stops||increase?{why}:undefined
    if(marks(s,text,endTime).some(t=>!s.now||!close(t,s.now.time)))return {why}
    if(d.type==='ask')return stops?correctedQuestion(step,d,s,zh):prob||increase?{why}:undefined
    if(prob){
      if(!s.kf||!s.kr||!s.unit||increase||stops)return {why}
      const rates=num(s.kf)+' '+s.unit+'⁻¹'+(zh?' 和 ':' and ')+num(s.kr)+' '+s.unit+'⁻¹'
      return fixed(step,current(s,zh)+(zh?rates+' 分别是正逆速率常数。不能把它们直接当作每秒的转化概率。取很短一段时间，'+s.from+' 中转成 '+s.to+' 的比例才近似等于正向速率常数乘这段时间。':
        rates+' are forward and reverse rate constants. Only over a short interval is the conversion fraction approximately the rate constant times the interval.'))
    }
    if(increase)return stops?{why}:increments(step,s,priorTimes(s,actual.id,earlier),zh)
    if(!s.now&&fraction)return {why}
    if(stops){
      const approaching=s.now&&s.eq!==undefined&&s.initial!==undefined&&!close(s.initial,s.eq)
      const lead=approaching?(zh?'此刻的比例还在向平衡值靠近。':'The fraction is still approaching its limit. '):''
      return fixed(step,current(s,zh)+lead+trend(s,zh))
    }
    if(fraction&&s.now&&s.mix&&d.type!=='chalk'&&!pause.test(text)&&text.includes(s.to)&&
      !/初始|起初|一开始|平衡|预计|预测|如果|假设|猜|initial|equilibrium|predict|hypoth/i.test(text))
      return fixed(step,current(s,zh))
  }catch{return {why}}
}
