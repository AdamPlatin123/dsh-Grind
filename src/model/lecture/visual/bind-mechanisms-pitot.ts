import {Conditions,none,type Binding} from './bind-core.js'
import {quantities,Quantity} from './bind-quantity.js'
import {fixedSetup,statements} from './bind-mechanisms-setup.js'

// Only the forward problem for two taps at the same elevation. A level
// pair of interfaces says nothing about the elevation of the taps.
const probe=/[皮毕比]托(?:静压)?管|总静压管|迎流口.{0,20}静压孔|静压孔.{0,20}迎流口|\bpitot\b/i
const gauge=/U *[形型] *(?:管|差压计|压差计|差压管|测压管)|\bU[ -]?(?:tube|shaped manometer)\b/i
const ports=/两(?:个)?(?:取压|测压)?(?:孔|口)|两测点|\b(?:taps|ports)\b/i
const nose=/迎流口|[皮毕比]托管|\bpitot\b/i
const wall=/静压孔|\b(?:wall|static) (?:tap|port)\b/i
const level=/同高|等高|同一(?:高度|水平面)|高度相同|\b(?:(?:same|equal) (?:elevation|height|level)|level (?:wall|taps|ports)|(?:taps|ports) are level)\b/i
function checkSetup(c:Conditions,t:string){
  fixedSetup(c)
  c.reject(/(?:不|非)(?:等高|同高|在同一(?:高度|水平面))|高度不同|倒置|未(?:正对|对准)|不等粗|不等截面|倾斜|文丘里|\b(?:different (?:elevations|heights)|not (?:level|at (?:the )?(?:same|equal) (?:elevation|height|level))|misaligned|inverted|unequal|inclined|venturi)\b/i,
    '只接同高的迎流口与静压孔，使用等截面正置 U 形管','Requires level taps and an upright U-tube with equal limbs')
  c.reject(/(?<!不)可压缩|超声速|马赫数|激波|非稳态|非定常|脉动|(?<!不)(?:考虑|计入|不能忽略|不可忽略)(?:(?:黏性|粘性|压力)?损失|毛细作用)|绝对压|绝压|\b(?:compressible|supersonic|mach|shock|unsteady|pulsating|include losses|absolute pressure)\b/i,
    '需要不可压的无损稳流，压力用表压','Requires steady, incompressible, lossless flow and gauge pressure')
  if(!gauge.test(t))c.incomplete('U-tube')
  const clauses=t.split(/[,;。!?\n]|\.(?=\s|$)/)
  const aligned=clauses.some(s=>level.test(s)&&!/液面|界面|interfaces?/i.test(s)&&
    (ports.test(s)||nose.test(s)&&wall.test(s)))
  if(!aligned)c.incomplete('level taps')
}

const inlet=/(?:^(?:流速|速度|speed|velocity)|(?:来流|入口|上游|水流|气流)(?:的)?(?:流速|速度)?|(?:水|油|空气|流体|来流)(?:在(?:水平)?管(?:道)?(?:内|中))?以|\b(?:inlet|stream|flow|upstream) (?:speed|velocity)|\b(?:water|oil|air|flow|stream) (?:flows|enters))(?: *v)?$/i
const elsewhere=/出口|迎流口|测压液|液面|\b(?:outlet|exit|nose|interface|manometer)\b/i
const stream=/(?:来流|流体|入口|水流|气流)(?:的)?密度(?: *ρ)?$|\b(?:stream|flow|inlet) density$|^(?:ρ|rho)$/i
const heavy=/(?:测压液|压差计液|重液)(?:的)?密度(?: *ρm)?$|\b(?:gauge|manometer) (?:liquid|fluid) density$|^(?:ρm|rhom)$/i
const paired=/(?:来流|水|气流|流体)(?:与|和|、)(?:测压液|重液)(?:的)?密度(?:分别)?$|\b(?:stream|water|flow) and (?:gauge|manometer) (?:liquid|fluid) densities$/i

function densityPair(c:Conditions,q:Quantity,next?:Quantity){
  if(!next||!/^(?:、|,|和|与|\band\b) *(?=[+±\d.-])/i.test(q.right)||next.dimension!=='kg/m³'){
    c.incomplete('ordered density pair')
    return
  }
  // In “stream and gauge liquid densities 1000 and 13600 kg/m³” only
  // the unit is shared. Keep the input order, even if it is impossible.
  // Re-read the first literal without the second candidate on its right.
  const first=quantities(`${q.left} ${q.digits} ${q.rawUnit||next.rawUnit}`).at(-1)!
  c.take('density','kg/m³',first)
  c.take('liquid','kg/m³',next)
}

const staticGauge=/(?:静压(?:强)?(?: *p)? *(?:\( *表压 *\)|表压)|静表压|静压孔(?:的)?表压|\bstatic (?:gauge pressure|pressure *\(gauge\))|\bgauge static pressure)$/i
const staticOnly=/(?:静压(?:强)?(?: *p)?|\bstatic pressure)$/i
const otherPressure=/总压|动压|滞止|驻点|压差|差压|液面|界面|Δp|\b(?:dynamic|stagnation|total|differential|difference|head|gap)\b/i
function pressureUnit(q:Quantity){
  // Pa is recognized by the common tokenizer, kPa and MPa are not.
  if(q.rawUnit)return q.rawUnit==='Pa'?'Pa':undefined
  return /^(?:[kM]?Pa|[千兆]?帕(?:斯卡)?)(?![a-zA-Z\d])/.exec(q.right)?.[0]
}
function pressure(c:Conditions,q:Quantity,label:string){
  const unit=pressureUnit(q)
  if(!unit)return false
  const tail=q.rawUnit?q.right:q.right.slice(unit.length).trimStart()
  const prefix=staticGauge.test(label)||staticOnly.test(label)&&/^(?:表压|\( *表压 *\)|gauge\b|\(gauge\))/i.test(tail)
  const suffix=/^(?:static gauge pressure\b|静压表压)/i.test(tail)
  if(otherPressure.test(label)||!prefix&&!suffix){
    c.incomplete('static gauge pressure')
    return true
  }
  const scale=/^[M兆]/.test(unit)?3:/^[k千]/.test(unit)?0:-3
  c.take('static','',new Quantity(q.left,tail,q.digits,unit,['',scale]))
  return true
}

export function bindPitot(text:string):Binding{
  const c=new Conditions(text),t=statements(c.text)
  if(!probe.test(t))return none()
  checkSetup(c,t)
  // A candidate in “Is the static gauge pressure 30 kPa?” is not
  // an input. Keep all clauses for rejecting changes of setup above.
  const facts=quantities(t)
  const measured=(q:Quantity)=>!!q.rawUnit||!!pressureUnit(q)||q.symbol==='g'
  if(c.facts.filter(measured).length>facts.filter(measured).length)c.incomplete('measurement in question')
  for(let i=0;i<facts.length;i++){
    const q=facts[i]!,s=q.label.split(/[,;。!?\n]|\.(?=\s|$)/).at(-1)!.trim()
    if(paired.test(s)){
      densityPair(c,q,facts[++i])
    }else if(stream.test(s))c.take('density','kg/m³',q)
    else if(heavy.test(s))c.take('liquid','kg/m³',q)
    else if(/重力加速度$|\bg$/i.test(s))c.fixed('gravity','m/s²',q,9.81)
    else if(inlet.test(s)&&!elsewhere.test(s))c.take('speed','m/s',q)
    else if(pressure(c,q,s))continue
    else if(q.rawUnit||staticGauge.test(s)||staticOnly.test(s)||otherPressure.test(s))c.incomplete('unassigned measurement')
  }
  const rho=c.value('density'),liquid=c.value('liquid')
  if(rho!==undefined&&liquid!==undefined&&liquid<=rho)
    c.fail('测压液须比来流密度大','The manometer liquid must be denser than the stream')
  return c.finish({speed:[0,80],static:[0,5000],density:[.1,5000],liquid:[1,25000]})
}
