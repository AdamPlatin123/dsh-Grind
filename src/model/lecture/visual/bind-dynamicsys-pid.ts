import {Conditions,none,type Binding} from './bind-core.js'

const domain={target:[.2,3],limit:[.2,3],kp:[0,6],ki:[0,5],kd:[0,.6],guard:[0,1,true]} as const
const scalar=String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`
const voltage=String.raw`${scalar}\s*(?:mV|V|毫伏|伏特?|(?:milli)?volts?)`
const seconds=String.raw`${scalar}\s*(?:ms|s|毫秒|秒|(?:milli)?seconds?)`
const rate=String.raw`${scalar}\s*(?:(?:s|秒)\s*\^\s*-1|(?:1\s*)?/\s*s|每秒|per second)`
const end=String.raw`(?=\s*(?:$|[,、;。!?\n]|\.(?!\d)|并|且|和|\b(?:and|has|with)\b))`

// 模型只接收 V、s 和 s⁻¹。保留十进制位，在读入数字时移动小数点。
function si(literal:string){
  const m=literal.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))([\s\S]*)$/)
  if(!m)return NaN
  const unit=m[2]!.replace(/\s/g,'')
  if(/^(?:mV|ms|毫伏|毫秒|millivolts?|milliseconds?)$/.test(unit))return Number(m[1]+'e-3')
  if(!/^(?:V|伏特?|volts?|s|秒|seconds?|(?:s|秒)\^-1|1?\/s|每秒|persecond)?$/.test(unit))return NaN
  return Number(m[1])
}

const plant=String.raw`(?:\bG\s*\(\s*s\s*\)\s*=|一阶对象\s*(?:为|是)?|\bplant(?: is)?)\s*(${scalar})\s*\/\s*\(\s*s\s*\+\s*(${scalar})\s*\)`
const namedPeriod=String.raw`(?:采样(?:周期|间隔)|\bsampling (?:period|interval))\s*h\s*=`
const sample=String.raw`(?:${namedPeriod}|采样(?:周期|间隔)\s*(?:为|是|=)?|\bsampl(?:e|ed|ing) every|\bsampling (?:period|interval) (?:is|of))\s*(${seconds})`
const clip=String.raw`(?:执行器(?:输出)?限幅\s*(?:为|到|=)?|\bactuator (?:saturation|saturates|clips) at|\bclip u to)\s*±\s*(${voltage})`

// 只在同一句给定初始目标、归零时刻和终值时识别阶跃，不能拿任意电压作参考值。
const at=String.raw`(?:在|于|\bat)\s*(?:time\s*=\s*)?(?<at>${seconds})`
const from=String.raw`(?:从|由|\bfrom)\s*(?<initial>${voltage})`
const to=String.raw`(?:跳到|跳变为|(?:阶跃|突)?降[为到至]|\bto)\s*(?<last>零|zero|${voltage}|0(?:\.0+)?)`
const ref=String.raw`(?:目标(?:值)?|设定值|参考值)`
const step=String.raw`(?:the )?(?:target|reference|setpoint) (?:steps?(?: down)?|falls?|drops?)`
const steps=[
  String.raw`${ref}\s*${at}\s*(?:时)?\s*${from}\s*${to}`,
  String.raw`${ref}\s*${from}\s*${at}\s*(?:时)?\s*${to}`,
  String.raw`\b${step}\s+${from}\s+${to}\s+${at}`,
  String.raw`${at}\s*,?\s*${step}\s+${from}\s+${to}`,
]

// 局部的否定和算式符号会改变整条题设的含义，不能截取其中看似完整的片段。
function checkContext(c:Conditions,m:RegExpExecArray){
  const line=m.input.slice(Math.max(m.index-35,0),m.index).split('\n').at(-1)!
  const before=line.trimEnd()
  if(/(?:并非|非|不(?:是|用|使用|采用|做)?|未采用|取消|忽略|\b(?:not|no|never|without|avoid)(?: (?:use|using))?(?: (?:a|the))?)$/i.test(before))
    c.fail('题面否定了回路需要的条件','The problem negates a required loop condition')
  if(/[+\-*/×÷^=]$/.test(before)&&!/^\s*[-*]\s+$/.test(line))
    c.fail('请直接给出参数本身','Supply individual parameters, not terms of an expression')
}
function stated(c:Conditions,pattern:RegExp){
  let present=false
  for(const m of c.text.matchAll(new RegExp(pattern.source,'gi'))){
    if(pattern===initial&&/(?:对象|plant)\s*$/i.test(c.text.slice(0,m.index)))continue
    checkContext(c,m)
    present=true
  }
  return present
}

function numbers(c:Conditions,text:string){
  let rest=text
  const take=(source:string,apply:(m:RegExpExecArray)=>void)=>{
    const re=new RegExp(source+end,'gi')
    for(const m of rest.matchAll(re)){
      checkContext(c,m)
      apply(m)
    }
    rest=rest.replace(re,' ')
  }
  let system=false,clock=false
  take(plant,m=>{
    if(Number(m[1])!==1||Number(m[2])!==1)c.fail('对象必须是 1/(s+1)','The plant must be 1/(s+1)')
    system=true
  })
  if(!system)c.incomplete('G(s)')
  const period=(m:RegExpExecArray)=>{
    if(si(m[1]!)!==.1)c.fail('采样间隔必须是 0.1 s','The sampling period must be 0.1 s')
    clock=true
  }
  take(sample,period)
  take(String.raw`每\s*(${seconds})\s*采样(?:一次)?`,period)
  if(!clock)c.incomplete('h')
  for(const [key,unit] of [['kp',scalar],['ki',rate],['kd',seconds]] as const){
    take(String.raw`\b${key}\s*(?:=|为|是|is)\s*(${unit})`,m=>c.add(key,si(m[1]!)))
  }
  take(clip,m=>c.add('limit',si(m[1]!)))
  for(const instruction of steps)take(instruction,m=>{
    const {at,initial,last}=m.groups!
    if(si(at!)!==2||(!/^(?:零|zero)$/i.test(last!)&&si(last!)!==0))
      c.fail('本实验的目标在 2 s 跳到零','The reference must step to zero at 2 s')
    c.add('target',si(initial!))
  })
  // 题目重复问 2 s 当拍读数时，不能把读数本身再当一次阶跃。
  rest=rest.replace(/(?:求|在|\b[Aa]t)\s*(?:time\s*=\s*)?2(?:\.0+)?\s*(?:s\b|秒|seconds?\b)(?=\s*(?:时|的|[?.。]))/g,' ')
  if(/\d|±|≈|\b(?:K[pid]|G\(s\))\s*=/i.test(rest))
    c.incomplete(/[\u3400-\u9fff]/.test(c.text)?'未核对的数值或单位':'extra values or units')
}

const initial=/(?:初始(?:状态|条件)?(?:全为|均为|全)|初始(?:条件|状态)为|所有状态初值为)\s*(?:零|0(?!\d))|\b(?:all states start at zero|all initial states are zero|zero initial conditions)\b/i
const derivative=/(?:\bD|微分项)\s*(?:对|用)\s*(?:测量值?|实测输出|输出\s*y)\s*(?:作|做|取|的)?负后向差分|\bD uses (?:a |the )?negative backward difference of (?:the )?(?:measured output|measurement|y)\b/i
// 仅当 h 明示为采样间隔时，公式中的分母才有确定含义。
const backward=/\bD(?:\[k\])?\s*=\s*-\s*Kd\s*[*·×]?\s*\(\s*y\[k\]\s*-\s*y\[k\s*-\s*1\]\s*\)\s*\/\s*h(?=\s*(?:[,。.!?;\n]|$))/i
const afterCommand=String.raw`(?:先\s*(?:计算\s*u|施加\s*u|发令)\s*,?\s*(?:再|然后)|发令后)`
const errorNow=String.raw`(?:按|用)(?:本拍|当拍|当前)(?:的)?误差(?:更新\s*(?:积分|I)|积分)`
const updateEN=String.raw`\b(?:update (?:I|the integral) (?:from|using) the current error after applying u|apply u before adding the current error to I|integrate the current error after (?:applying u|each command))\b`
const update=new RegExp(String.raw`${afterCommand}\s*${errorNow}|${updateEN}`,'i')
const always=/(?:触限|饱和)(?:时)?(?:也|仍)(?:照常|继续)?积分|每拍都积分|\balways (?:integrate|update (?:I|the integral))\b|\bintegrate (?:the current error after (?:applying u|each command),? )?even (?:at a limit|when saturated)\b/i
const conditional=/(?:仅|只)在(?:触及限位|触限)且误差(?:继续)?(?:外推|向外推?)时暂停积分|\b(?:hold (?:I|the integral) only at a limit when the error pushes (?:farther )?out|conditional integration pauses only at a limit with outward error)\b/i

export function bindPID(input:string):Binding{
  if(!/\bPID\b|积分饱和|\bK_?[pid]\s*=/i.test(input))return none()
  // 保留题设中的 t=... 和 T=...，不能让通用的读数清理忽略另一组时钟。
  const raw=input.replace(/\bt\s*=/g,'time=').replace(/\bT\s*=/g,'period=')
    .replace(/\\(?:d|t)?frac\s*\{1\}\s*\{s\s*\+\s*1\}/g,'1/(s+1)')
  const c=new Conditions(raw),s=c.text
  c.reject(/正反馈|非单位|二阶对象|纯滞后|时延|变化率限制|线性插值|\b(?:positive feedback|non[- ]?unit|second.order plant|delay|rate limit|interpolation)/i,
    '需要一阶对象、单位负反馈与拍间保持','Requires a first-order plant with unity negative feedback and a held input')
  c.reject(/(?:误差|\be)\s*(?:为|=)\s*y\s*-\s*r|初值不为零|非零初值|积分(?:项)?(?:并)?清零|梯形积分|\b(?:reset (?:the )?integral|trapezoidal integration|nonzero initial)/i,
    '初始全零，误差为目标减测量值，触限时不清零','Start from zero, subtract the measurement from the reference and never reset the integral at a limit')
  c.reject(/增量式|串联式|回算|积分分离|先(?:更新)?积分|前向差分|(?:D|微分项)\s*对误差|微分滤波|\b(?:back.calculation|derivative of (?:the )?error|filtered derivative|forward difference|incremental PID)\b/i,
    '需要对测量作负后向差分，发令后更新积分','Use a negative backward measurement difference and update I after applying u')
  c.reject(/(?:改|调|变|换)(?:为|成|到|至|用)|默认|选项|或者|除非|例外|\b(?:switch|default|instead|option|change to|unless|except)\b/i,
    '请确定一组回路参数和积分规则','Specify one set of loop parameters and one integration rule')
  const zh=/[\u3400-\u9fff]/.test(s)
  if(!stated(c,/并联[式型]?\s*PID|\bparallel PID\b/))c.incomplete(zh?'并联 PID':'parallel PID')
  if(!stated(c,/单位负反馈|\bunit(?:y)? negative feedback\b/))c.incomplete(zh?'单位负反馈':'unity negative feedback')
  if(!stated(c,initial))c.incomplete(zh?'全零初值':'initial state')
  if(!stated(c,/拍间保持\s*u|零阶保持|\b(?:hold (?:u|the input) between samples|zero[- ]order hold|ZOH)\b/))c.incomplete('ZOH')
  const formula=new RegExp(namedPeriod,'i').test(s)&&stated(c,backward)
  if(!stated(c,derivative)&&!formula)c.incomplete('D')
  if(!stated(c,update))c.incomplete('I[k+1]')
  if(stated(c,always))c.add('guard',0)
  if(stated(c,conditional))c.add('guard',1)
  // 已读到一条规则后若还有别的停积条件，不沿用第一条。
  const extra=s.replace(conditional,' ')
  if(/(?:暂停|冻结|停止)积分|\b(?:freeze|hold|pause) (?:I|the integral)\b/i.test(extra))c.incomplete('guard')
  const inputs=s.replace(initial,' ')
  numbers(c,formula?inputs.replace(backward,' '):inputs)
  return c.finish(domain)
}
