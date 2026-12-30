/** 题给量与导师动作之间只做可逆的单位换算。缺一项时不能把教具的开场值当成题设。 */
import { modelOf, checkModel, settings, stopTime } from '../physics/registry.js'
import { keyOf, valueOf } from '../physics/controls.js'
import type { PhysicsAction } from '../types.js'
import type { Control } from '../physics/types.js'
import { hasFilter } from './analog.js'
import { bindVisual } from './bind.js'
import type { Binding } from './bind-core.js'
import type { Demand } from './demand.js'

const exact = (a:number,b:number) => a === b || Math.abs(a-b) <= 8*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b))
export function paramsAgree(a: PhysicsAction, b: Binding): boolean {
  const spec = modelOf(a.model)
  if (!spec || b.status === 'conflict') return false
  const actual = settings(spec,a)
  if (a.model==='invamp' && b.params.some(p=>p.key==='limit') && !b.params.some(p=>p.key==='neg') &&
    actual.neg && actual.neg!==actual.limit) return false
  // 没有第二股力时，第二个拖动点的位置既不参与计算，也不是题目条件。
  return b.params.every(p=>a.model==='simplebeam' && p.key==='b' && actual.second===0 || exact(actual[keyOf(p.key)]!, valueOf(p)))
}
const clean = (s:string) => s.normalize('NFKC').replace(/[−–]/g,'-').replace(/µ/g,'μ')
const esc = (s:string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const named = (c:Control) => {
  // 只识别完整标签与明确给出的标识符，不能把另一个物理量或某个算式中的 x 当参数。
  const names=[c.label,c.en,...(c.key.length>=3?[c.key]:[])].map(clean).filter(n=>n.length>1)
  if (!names.length) return
  const unit=esc(clean(c.unit))
  return new RegExp('(?<![a-zA-Z\\d_])(?:'+names.map(esc).join('|')+')\\s*(?:=|为|是|取|:|is)\\s*'+
    '([+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[Ee][+-]?\\d+)?)\\s*'+unit+'(?![a-zA-Z0-9.Ω°μ%/])','g')
}
/** 没有专用绑定器的学科也能照原标签回填。枚举必须有明确语义，不把它当连续数。 */
function byLabel(model:string,text:string): Binding {
  const spec = modelOf(model)
  const params: Binding['params']=[]
  if (!spec?.controls.length || !/[\d０-９]/.test(text)) return {status:'none',params}
  const original = clean(text)
  for (const c of spec.controls) {
    if (c.choices) continue
    const pattern=named(c)
    if(!pattern)continue
    const values = new Set([...original.matchAll(pattern)].map(hit => {
      // 控件的 Q 位序写在标签中。三位初值 011 表示高位在前的二进制数。
      const digits=hit[1]!
      return /Q\dQ\dQ\d/.test(clean(c.label)) && /^[01]{3}$/.test(digits) ? Number.parseInt(digits,2) : Number(digits)
    }))
    if (values.size>1) return {status:'conflict',params,reason:'multiple different values for '+c.key}
    const [value]=values
    if (value !== undefined) params.push({key:c.key,value})
  }
  if (!params.length) return {status:'none',params}
  const status=spec.controls.every(c=>c.windowFor||params.some(p=>p.key===c.key))?'ready':'partial'
  return {status,params}
}

const dedicated = new Set(['simplebeam','acphasor','secant','bjtload','cescope','diodeload','rectcap','opamp','invamp','halfrect',
  'ceequiv','emfollower','diffpair','motion','buoyancy','projectile','spring',
  'rotatingfield','slipmotor','vectorfoc','pwm','riemann','sine',
  'aminocharge','bufferpair','oxybind','enzrate','packettrain','iicwrite','atpcoupling','citriccycle','respchain','atprotor','glycolysis','polarcell','foldsum','jointtruss'])
export function bind(model:string, conditions:string):Binding {
  if (dedicated.has(model)) return bindVisual(model,conditions)
  if (model === 'bjtguide' || model === 'signalguide') return {status:'none',params:[]}
  return byLabel(model,conditions)
}

const numbers = /(?:[βΒ]|I_?[bce]|V_?(?:CC|CE|in|out)|R_?(?:in|[fce]))\s*[=:]\s*[+-]?[\d.]|(?:\d|\.)\s*(?:[mμµukM]?(?:V|A|Ω|F|Hz)|(?:毫|微|千|兆)?(?:伏|安|欧|法拉|赫兹))(?![a-z])/i
const result = /标出.{0,5}(?:电压|电流|数值)|(?:算|读|求|量|标|得到|测|画|找)出|是多少|读数|峰值|限幅|饱和压降|增益.{0,4}[=为]|坐标|交点|落在|达到|[=为约]\s*[-+−]?\d|read (?:off|the)|calculate|measure|numerical|how (?:high|much)|peak|(?:output|gain) (?:is|of)/i
const topology = /(?:接线|接法|通路|流向|哪[边里端]|从哪|接(?:在|到|地)|画出.{0,10}(?:电路图|原理图)|电路怎[么样]|串联|并联|怎么接|拓扑|方向|示意|定性|示意图|schematic|topology|wiring|connected|where does|current path|which terminal)/i
export function qualitative(d:Demand):boolean {
  const a=d.analog
  if (!a || a.blocked || (a.guide==='signalguide' && a.mode===0 && a.kind==='bias')) return false
  const s=d.conditions
  if (a.guide==='signalguide' && (a.mode===1||a.mode===5) &&
    (hasFilter(s) || /压降.{0,5}[1-9]|非理想|硅二极管|non[- ]ideal|voltage drop/i.test(s))) return false
  if (a.guide==='signalguide' && [2,4].includes(a.mode) && /限幅|饱和|削顶|clip|saturat/i.test(d.line)) return false
  if (a.guide==='bjtguide' && a.mode===1 && /截止区|饱和区|已饱和|进入饱和|saturation region|cut.?off/i.test(d.line)) return false
  // 理想半波图的负半周本来就是零，不需要把“输出为 0 V”反推成输入幅值。
  if (a.guide==='signalguide' && a.mode===1 && /负半周|negative half/i.test(d.line) &&
    !numbers.test(s.replace(/(?:输出|负载)(?:端)?(?:电压)?(?:为|是|等于|=)\s*0(?:\.0+)?\s*(?:V|伏)/gi,'')))return true
  if (!numbers.test(s)) return true
  return topology.test(d.line) && !result.test(d.line.replace(/画出.{0,12}(?:接线图|电路图|原理图)/g,''))
}

/** 取物理事件，不能把“最高点”停到落地或用任意一秒代替事件。 */
export function when(model:string,d:Demand): number | string | undefined {
  const {line,goal}=d
  if (goal?.with === model && goal.at!==undefined) return goal.at
  if ((model==='rotatingfield'||model==='vectorfoc') &&
      /四分之一(?:个)?电?周期|1\s*\/\s*4\s*(?:个)?电?周期|quarter (?:of an? )?(?:electrical )?cycle/i.test(line)) return 'quarter'
  if (model==='slipmotor' && /磁场.{0,8}(?:一|1)(?:机械)?圈|one mechanical turn/i.test(line)) return 'turn'
  if (model==='pwm' && /下降沿|相等时|刚好等于|falling edge|at the match/i.test(line)) return 'edge'
  if (model==='signalguide') return /负半周|反偏|反向电压|负输入|负向扰动|negative (?:input|half)|reverse.bias/i.test(line) && !/正半周|positive half/i.test(line) ? 'negative':'positive'
  if (model==='bjtguide') {
    const mode=d.analog?.mode
    if (mode===11 || mode===12 || mode===13) {
      if (mode!==11 && /C_?[μµ]|C_?mu|集电结电容|反馈电容|collector.base capacitance/i.test(line))return 'reverse'
      if (/C_?π|C_?pi|r_?π|输入支路|B[-–]E|input branch/i.test(line))return 'drive'
      if (/受控(?:电流)?源|g_?m|dependent source/i.test(line))return 'middle'
      if (mode===11 && /反馈|未旁路|unbypassed/i.test(line))return 'reverse'
      if (/交流地|电源短路|ac ground/i.test(line))return 'start'
      return 'end'
    }
    if (mode===1 && !/饱和|截止/.test(line)) return 'middle'
    if (mode===9) return /输入.{0,3}正峰|positive (?:input )?peak/i.test(line)?'drive':'reverse'
    if (mode===2||mode===8||mode===10) return /输入.{0,5}(?:负峰|负谷|降低)|负差|负峰|负谷|上沿|截止失真|negative peak|negative input|cut.?off clipping/i.test(line)?'reverse':'drive'
    if (mode===5) {
      if (/(?:左右|两[边管支端]|输入).{0,8}(?:一样高|一样大|相等|等高|同高|相同|平分|均分)|equal inputs|split equally/i.test(line) && !/原来|本来|不再|变成|改成|现在.*更|不相等/.test(line))return 'middle'
      if (/左(?:边|管|支路)?.{0,7}(?:多|强|升|增|高)|右(?:管|支路)?.{0,7}(?:少|降|减)|left.{0,7}(?:more|strong)/i.test(line)) return 'reverse'
      if (/右(?:边|管|支路)?.{0,7}(?:多|强|升|增|高)|左(?:管|支路)?.{0,7}(?:少|降|减)|right.{0,7}(?:more|strong)/i.test(line)) return 'drive'
      return 'middle'
    }
    return 'end'
  }
  if (model==='cescope') return /输入.{0,3}负(?:峰|谷)|截止失真|上沿削平|negative (?:input )?peak/i.test(line)? 'trough':
    /输入.{0,3}正峰|饱和失真|下沿削平|positive (?:input )?peak/i.test(line)?'crest':undefined
  if (model==='halfrect') return /负峰|negative peak/i.test(line)?'negative': /负半周|negative half/i.test(line) && !/正半周|峰值|positive half|peak/i.test(line)? 'negative':
    /峰值|正峰|peak/i.test(line)?'peak':'end'
  if (model==='projectile') return /落点|落地|着地|landing|touchdown/i.test(line)?'landing':
    /最高点|顶点|apex|highest/i.test(line)?'apex':undefined
  if (model==='spring') return /最大压缩|反向|压到最短|compressed|first revers/i.test(line)?'compressed':
    /平衡位置|最快|equilibrium|fastest/i.test(line)?'equilibrium':undefined
  if (model==='motion' && /停下|刹停|停车|到停|停止|刹车(?:距离|时间|后)|速度(?:变|降)?(?:为|到|等于)\s*[0零]|to rest|braking distance|stops?/i.test(line)) return 'turn'
  if (model==='buoyancy' && /刚松手的瞬间|刚放开的瞬间|at release/i.test(line) && !/最后|最终|稳定|settle|finally/i.test(line)) return 0
  return undefined
}

/** 只有本句要求停在某个时刻时才改游标，不能把说到的另一个时刻当作移动命令。 */
export function requestedStop(a:PhysicsAction,d:Demand):string|number|undefined {
  if(a.guess)return
  const {model}=a,{line,analog}=d
  if(d.goal?.with===model && d.goal.at!==undefined)return d.goal.at
  if (model==='bjtguide') {
    if (analog && analog.mode>=11 && /C_?[πμµ]|C_?(?:mu|pi)\b|r_?π|g_?m|受控(?:电流)?源|输入支路|集电结电容|输出支路|反馈电容|dependent source/i.test(line))return when(model,d)
    if (analog?.mode===5 && /更[高低]|左(?:管|边)|右(?:管|边)|左右相等|两边相等|均分|stronger|balanced/i.test(line))return when(model,d)
    if (analog && (analog.mode===2||analog.mode>=8&&analog.mode<=10) &&
      /正峰|负峰|负谷|削平|截止失真|饱和失真|positive peak|negative peak|clipping/i.test(line) &&
      !/正峰.{0,15}负峰|负峰.{0,15}正峰|两侧|上下沿|整个周期|whole cycle/i.test(line)) return when(model,d)
    return
  }
  if (model==='signalguide') {
    const positive=/正半周|正偏|正向偏置|正输入|正向扰动|positive half|forward.bias/i.test(line)
    const negative=/负半周|反偏|反向电压|反向偏置|负输入|负向扰动|negative half|reverse.bias/i.test(line)
    return positive===negative?undefined:negative?'negative':'positive'
  }
  if (model==='halfrect' && !/正峰处|负峰|负半周|停在.{0,4}峰|at (?:the )?(?:negative|positive) peak/i.test(line))return
  if (/从.{0,8}到.{0,8}(?:时|为止)|整个过程|全过程|先后|after passing|whole motion/i.test(line))return
  return when(model,d)
}

export function atRequestedStop(a:PhysicsAction,d:Demand):boolean {
  const at=requestedStop(a,d),spec=modelOf(a.model)
  if(at===undefined)return true
  if(!spec)return false
  const p=settings(spec,a)
  const actual=stopTime(a,p,spec), wanted=stopTime({...a,at},p,spec)
  if (a.model==='bjtguide' && d.analog?.mode===5 && d.goal?.at===undefined)
    return Math.sign(actual-spec.duration(p)/2)===Math.sign(wanted-spec.duration(p)/2)
  return Math.abs(actual-wanted)<=1e-9
}

export function sameSettings(a:PhysicsAction,b:PhysicsAction):boolean {
  if (a.model!==b.model) return false
  const spec=modelOf(a.model)
  if (!spec) return false
  const x=settings(spec,a),y=settings(spec,b)
  return spec.controls.every(c=>exact(x[c.key]!,y[c.key]!))
}

export interface Supply { action?: PhysicsAction; reason?: string }
export function exactExperiment(d:Demand,id:string):Supply {
  if (d.analog?.blocked) return {reason:d.analog.blocked}
  let reason:string|undefined
  for (const model of d.models) {
    const b=bind(model,d.conditions)
    if (b.status!=='ready') {
      reason=b.reason??reason
      continue
    }
    // 符号说明中只给拓扑，不代填任何一个数。
    if (d.analog?.mode===5 && d.analog.guide==='signalguide' && !hasFilter(d.conditions)) continue
    const action:PhysicsAction = {type:'physics',id,model,params:b.params,at:when(model,d)}
    if (model==='atpcoupling') action.at ??= /磷酸基转移|phosphoryl transfer/i.test(d.line)&&!/净|总|net|overall/i.test(d.line)?'align':'net'
    if (model==='atprotor') action.at ??= 'finish'
    if (model==='respchain') action.at ??= b.params.some(p=>p.key==='back' && p.value>0)?'return':'water'
    if (model==='citriccycle') action.at ??= /进入循环前|入环前|before entry/i.test(d.line)&&!/也算|合计|一共|总共|结束|including|in total|after one turn/i.test(d.line)?'entry':'return'
    if (model==='jointtruss') action.at ??= /顶点|节点\s*C|joint C/i.test(d.line)&&!/底杆|底边|水平杆|bottom|base member/i.test(d.line)?'c':'a'
    if (model==='glycolysis' && action.at===undefined) {
      // 只叙述碳架分叉时，不能把后半程的 ATP 结算也提前亮出来。
      action.at=/净[赚得产]|收支|丙酮酸|最后|net (?:gain|ATP)|pyruvate|final/i.test(d.line)?'finish':
        /分[叉成]|拆[成开]|裂解|三碳|两条支路|split|three.carbon/i.test(d.line)?'split':
        /投入|先用|前期|invest/i.test(d.line)?'invest':'finish'
    }
    // 没指定暂停点时，选择能区分两个量的位置。恒高和恒低的 PWM 没有下降沿。
    if (model==='pwm') {
      const top=b.params.find(p=>p.key==='top')?.value, compare=b.params.find(p=>p.key==='compare')?.value
      if (top!==undefined && compare!==undefined && compare>0 && compare<=top) action.at ??= 'edge'
      action.focus=/占空比|duty/i.test(d.line)?'duty':'level'
    }
    if (model==='simplebeam') {
      action.at ??= /跨中|midspan/i.test(d.line)?'middle':'load'
      action.focus=/弯矩|moment/i.test(d.line)?'moment':/剪力|shear/i.test(d.line)?'before':/右端|B 支|right support/i.test(d.line)?'right':'left'
    }
    if (model==='acphasor') {
      action.at ??= /电压正峰|voltage crest/i.test(d.line)?'peak': /四分之一|quarter/i.test(d.line)?'quarter':'start'
      action.focus=/相位|超前|滞后|phase|leads|lags/i.test(d.line)?'phase':'rms'
    }
    if (model==='rotatingfield') {
      action.focus=/机械角|mechanical/i.test(d.line)?'mechanical':/转速|speed/i.test(d.line)?'speed':'electrical'
    }
    if (model==='slipmotor') { action.at ??= 'turn'; action.focus=/转速|rpm|speed/i.test(d.line)?'rpm':'slip' }
    if (model==='vectorfoc') { action.at ??= 'quarter'; action.focus=/转矩|torque/i.test(d.line)?'torque':'current' }
    const invalid=checkModel(action)
    if(!invalid.length)return {action}
    reason=invalid.join('. ')
  }
  if (d.analog && qualitative(d) && modelOf(d.analog.guide)) {
    const model=d.analog.guide
    const action:PhysicsAction = {type:'physics',id,model,params:[{key:'mode',value:d.analog.mode}],at:when(model,d)}
    if(!checkModel(action).length)return {action}
  }
  return { ...(reason?{reason}:{}) }
}
