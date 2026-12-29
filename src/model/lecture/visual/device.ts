/**
 * 从端子或局部关系就能说清的题，不为接通实验去猜电源、器件工艺和负载。
 * 局部图不代替整机、带参数的读数、跨工作区仿真或实物管脚排列。
 */
import type { Demand } from './demand.js'
import type { SceneAction, ScenePart } from '../scene.js'
import { phasors, supports } from './sketch-directions.js'
import { dot, held, pointer, scene, segment, tag, type Sketch } from './sketch-common.js'

type ObjectName = 'supports'|'phase'|'npn'|'pnp'|'npn-flow'|'pnp-flow'|'terminals'|'feedback-leg'|'common-base'|'inverter'|'channel'|'discharge'
export type DeviceView = { name:ObjectName;kind:'wiring'|'function'|'process'|'force'|'wave';models:string[] }
const identify=/画|看|沿|标|哪|观察|对照|箭头|接法|结构|连在|接(?:在|到|地)|terminal|draw|identify|connect|look at|sketch|show|diagram/i
const supply=/分压|负载线|静态工作点|偏置|波形|电流增益|微变|等效电路|模型|频率|极限|反馈|load.line|bias|operating point|dynamic|equivalent|gain/i

export function deviceView(line:string,context:readonly string[]):DeviceView|undefined {
  if (held.test(line)||/稍后|定义为|接下来要|下节|翻译|vocabulary|later we|next lesson/i.test(line))return
  const scope=[line,...context.slice(0,3)].join(' ')
  const show=identify.test(line)
  if (/简支梁|铰支座|铰支承|滚动支座|滚动支承|滚支座|simply supported|pin and roller|roller support/i.test(scope) &&
      /支反力|支座反力|反力|受力图|支座.{0,10}(?:未知|分量)|reactions?|free.body/i.test(line) &&
      !/仅定义|如何读|怎么读|名称|怎么翻译|definition|meaning/i.test(line))
    return {name:'supports',kind:'force',models:['simplebeam']}
  if (/相量|相位(?:差|关系)?|电流.{0,5}(?:滞后|超前|同相)|电压.{0,5}(?:滞后|超前|同相)|phasors?|phase (?:lead|lag|difference)/i.test(line) &&
      /交流|正弦稳态|电压|电流|纯电[阻感容]|串联RLC|voltage|current|AC circuit|\bRLC\b/i.test(scope) &&
      (show||/超前|滞后|同相|领先|电压相量|相量图|leads?|lags?|in phase/i.test(line)) &&
      !/运放|放大器|共射|三极管|光学|滤波器|频率响应|移相器|相位裕度|相位噪声|反馈|信号源的内阻|三相|电机|并联|amplifier|phase margin|feedback|three.phase|parallel/i.test(scope))
    return {name:'phase',kind:'wave',models:['acphasor']}
  // 只问回授支路时两个输入端的外接方式仍然未知。不要替信号源接地，也别把路径箭头当成电流。
  if (/输出端?|output/i.test(line) && /反馈电阻|R_?f\b|feedback resistor/i.test(line) &&
      /反相(?:输入)?端|负输入端|负端|inverting input|minus input/i.test(line) &&
      /回到|接到|连到|返回|接在|连接|回送|fed back|connect|through|back to/i.test(line) &&
      !/同相端|正端|正输入|输入(?:端|电阻|信号)|信号源|接地|电源|差分|比较器|电容|正反馈|(?:反相|同相)(?:比例|放大|运算)|完整|全图|增益|求|算|ground|non.inverting|inverting (?:amplifier|gain)|input signal|gain|comparator/i.test(scope.replace(/反相输入端|负输入端/g,'')))
    return {name:'feedback-leg',kind:'wiring',models:[]}
  if (/(?:CMOS|互补\s*MOS).{0,10}(?:反相器|非门|inverter|NOT gate)/i.test(scope) &&
      /pMOS|nMOS|上拉|下拉|栅极|漏极|p.channel|n.channel/i.test(line) &&
      !/与非|或非|三态|施密特|传输门|双稳|延时|传输特性|波形|NAND|NOR\b|tri.state|transfer curve/i.test(line))
    return {name:'inverter',kind:'wiring',models:['cmosgate']}
  if (/(?:[nN]\s*MOS|MOSFET|MOS\s*管|场效应管)/i.test(scope) &&
      /输出特性|I[_ ]?[dD].{1,4}V[_ ]?[dD][sS]|漏源电压.{0,18}(?:饱和|漏极电流|夹断)|output characteristic/i.test(line) &&
      !/PMOS|CMOS|耗尽型|短沟道|沟道长度调制|亚阈值|击穿|速度饱和|subthreshold|short.channel|channel.length modulation/i.test(scope))
    return {name:'channel',kind:'function',models:['mostube']}
  if (/整流|滤波电容|rectif|smoothing capacitor/i.test(scope) &&
      /电容.{0,8}(?:负载.{0,6}放电|放电.{0,6}负载)|电容.{0,6}向负载供电|capacitor discharges? (?:through|into) (?:the )?load/i.test(line) &&
      !/恒流|电感|半周.{0,8}导通|完整电路|电路图|波形|纹波系数|constant current|whole circuit|waveform/i.test(line))
    return {name:'discharge',kind:'process',models:[]}
  if (!/三极管|晶体管|NPN|PNP|BJT|transistor|共基|common[- ]base/i.test(scope)||supply.test(line))return
  if (/共基极|共基放大|common[- ]base/i.test(scope) && /发射极|基极|集电极|emitter|base|collector/i.test(line) &&
      /交流接地|输入|输出|公共端|input|output|AC ground/i.test(line) && !/电路图|电阻|电源|schematic|resistor/i.test(line))
    return {name:'common-base',kind:'wiring',models:[]}
  if (/实物|封装|朝向自己|管脚|引脚|脚序|pinout|package|flat side/i.test(scope))return
  const npn=/NPN/i.test(scope),pnp=/PNP/i.test(scope)
  if (/三(?:个)?(?:极|端子|电极).{0,6}(?:怎么接|各是|哪个|哪一个|怎么认)|三极管的?[三3]个(?:极|端子)|(?:NPN.+PNP|PNP.+NPN).{0,16}(?:符号|箭头|symbol|arrow)/i.test(line)
      && npn===pnp && !/电阻|接地|电源|放大电路|偏置|电流方向/.test(line))
    return {name:'terminals',kind:'wiring',models:[]}
  if (npn!==pnp && /电流(?:的)?(?:方向|流向|从|往|如何|怎么)|常规电流|current (?:directions?|flows?)/i.test(line)
      && !/截止|饱和|反向|电子流|开关管|反接|倒置|共(?:射|集|基)|电阻|电源|cut.?off|saturat|rever[st]|electron flow/i.test(scope))
    return {name:npn?'npn-flow':'pnp-flow',kind:'wiring',models:[]}
  if (!(show||/三个端|三只脚|三个极|三端|三极管符号|three terminals/i.test(line)) ||
      !/极管符号|端子|发射极.{0,8}箭头|箭头.{0,8}发射极|三个极|三端|符号上|terminals?|emitter arrow|symbol/i.test(line))return
  if(npn!==pnp)return {name:npn?'npn':'pnp',kind:'wiring',models:[]}
}

function leads(q:Sketch,mode:ObjectName) {
  const {zh}=q
  if(mode==='common-base')return scene(q,zh?'共基极 · 交流端口':'Common base · AC ports',[
    tag('type',50,7,zh?'共基极 · Common base':'Common base'),
    segment('top',32,18,68,18),segment('right',68,18,68,40),segment('bottom',68,40,32,40),segment('left',32,40,32,18),
    tag('e',38,29,'E'),tag('c',62,29,'C'),tag('b',50,35,'B'),
    segment('input',10,29,32,29,{thick:true}),segment('output',68,29,90,29,{thick:true}),
    tag('vin',18,21,zh?'输入':'Input'),tag('vo',82,21,zh?'输出':'Output'),
    dot('in',10,29),dot('out',90,29),
    segment('base',50,40,50,50,{thick:true,tone:'mine'}),
    segment('g1',43,50,57,50),segment('g2',45,52,55,52),segment('g3',47,54,53,54),
    tag('ground',50,62,zh?'B 为交流公共端':'B at AC ground'),
  ])
  const pnp=mode.startsWith('pnp')
  const flow=mode.endsWith('-flow')
  const arrows=flow?[
    pnp?pointer('ib',40,32,22,32):pointer('ib',22,32,40,32),
    pnp?pointer('ic',62,15,62,4):pointer('ic',62,4,62,15),
    pnp?pointer('ie',62,61,62,49):pointer('ie',62,49,62,61),
  ]:[]
  return scene(q,flow?(zh?'正向放大 · 常规电流方向':'Forward active · conventional current'):zh?'晶体管符号 · 不代表封装引脚顺序':'Transistor symbol · not the package pinout',[
    tag('type',25,12,pnp?'PNP':'NPN'),
    segment('base',44,18,44,46,{thick:true}),segment('toBase',20,32,44,32),
    segment('collector',44,26,62,15,{thick:true}),segment('c',62,15,62,8),
    pnp?pointer('arrow',62,49,44,38):pointer('arrow',44,38,62,49),segment('e',62,49,62,56),
    tag('lb',20,25,zh?'B 基极':'B Base'),tag('lc',79,9,zh?'C 集电极':'C Collector'),tag('le',79,55,zh?'E 发射极':'E Emitter'),
    ...arrows,
    tag('tip',flow?27:32,60,flow?(zh?'正向放大 · 常规电流':'Conventional current'):pnp?(zh?'E 箭头向内':'E points inward'):(zh?'E 箭头向外':'E points outward')),
  ])
}

/** 互补管按开关对看，只画公共节点，不假定栅压、高低电平或电流。 */
function inverter(q:Sketch) {
  const {zh}=q
  return scene(q,zh?'CMOS 反相器 · 栅极同接，漏极同接':'CMOS inverter · common gates and drains',[
    tag('supply',56,5,'VDD'),segment('sourceP',56,10,56,15),segment('s1',56,15,45,15),
    segment('pMOS',45,15,45,25,{thick:true}),segment('d1',45,25,56,25),
    segment('drains',56,25,56,43),segment('d2',56,43,45,43),
    segment('nMOS',45,43,45,53,{thick:true}),segment('s2',45,53,56,53),
    segment('sourceN',56,53,56,59),tag('gnd',56,63,'GND'),
    segment('pGate',42,15,42,25),segment('nGate',42,43,42,53),
    {id:'bubble',is:'shape',x:40.5,y:20,r:1.5},segment('pg',25,20,39,20),segment('ng',25,48,42,48),
    segment('gates',25,20,25,48,{thick:true}),segment('in',9,34,25,34),
    segment('out',56,34,87,34),dot('od',56,34),
    tag('i',12,27,zh?'输入':'Input'),tag('o',83,27,zh?'输出':'Output'),
    tag('p',77,19,'pMOS'),tag('n',77,49,'nMOS'),
  ])
}

/** 理想长沟道，固定 VGS > VT，忽略沟道长度调制。横纵轴分别按 Vov 和 IDsat 归一化。 */
function channel(q:Sketch){
  const {zh}=q
  const parts:ScenePart[]=[
    tag('law',53,5,zh?'长沟道 nMOS · VGS > VT':'Long-channel nMOS · VGS > VT'),
    pointer('vertical',14,54,14,14),pointer('horizontal',14,54,94,54),tag('id',7,13,'ID'),tag('vds',89,62,'VDS'),
    tag('zero',9,58,'0'),tag('knee',51,62,'VGS − VT'),segment('mark',51,24,51,54,{look:'ghost'}),
    tag('linear',29,17,zh?'线性区':'Linear'),tag('sat',74,16,zh?'饱和区':'Saturation'),
  ]
  for(let i=0;i<11;i++){
    const f=(u:number)=>54-30*u*(2-u)
    parts.push(segment('curve'+i,14+37*i/11,f(i/11),14+37*(i+1)/11,f((i+1)/11),{thick:true}))
  }
  parts.push(segment('plateau',51,24,89,24,{tone:'mine',thick:true}),dot('k',51,24),
    tag('approx',74,44,zh?'理想近似 · λ = 0':'Ideal · λ = 0'))
  return scene(q,zh?'固定 VGS，忽略沟道长度调制 · 相对刻度':'Fixed VGS, no channel-length modulation · relative axes',parts)
}

function discharge(q:Sketch) {
  const {zh}=q
  return scene(q,zh?'整流管截止期间 · 只看并联的 C 和负载':'Rectifier off · capacitor and load only',[
    tag('off',50,6,zh?'整流管截止 · 放电':'Rectifier off · discharge'),
    pointer('toLoad',26,17,71,17),segment('lead',26,17,26,31),segment('up',19,31,33,31,{thick:true}),
    segment('down',19,36,33,36,{thick:true}),segment('return',26,36,26,53),pointer('toC',71,53,26,53),
    segment('rl',71,17,71,26),segment('out',71,44,71,53),
    segment('top',67,26,75,26),segment('right',75,26,75,44),segment('bottom',75,44,67,44),segment('left',67,44,67,26),
    tag('c',13,34,'C'),tag('r',83,35,'RL'),tag('plus',34,25,'+'),tag('minus',34,42,'−'),
    tag('path',50,62,zh?'电容给负载供电':'C supplies the load'),
  ])
}

function terminals(q:Sketch) {
  const symbol=(x:number,n:boolean):ScenePart[]=>{
    const pre=n?'n':'p'
    return [
      tag(pre+'Type',x,7,n?'NPN':'PNP'),segment(pre+'Base',x-3,16,x-3,44,{thick:true}),
      segment(pre+'B',x-18,30,x-3,30),segment(pre+'C',x-3,24,x+11,15),
      n?pointer('out',x-3,36,x+11,45):pointer('in',x+11,45,x-3,36),
      tag(pre+'bName',x-17,24,'B'),tag(pre+'cName',x+16,15,'C'),tag(pre+'eName',x+16,45,'E'),
    ]
  }
  return scene(q,q.zh?'电路符号 · 接法要看电路，不按图认实物脚序':'Symbols only · actual pinouts vary',[
    ...symbol(26,true),...symbol(74,false),
    tag('keys',50,60,q.zh?'B 基极　 C 集电极　 E 发射极':'B Base    C Collector    E Emitter'),
  ])
}

function feedbackLeg(q:Sketch) {
  const {zh}=q
  return scene(q,zh?'只画反馈支路 · 两个输入端的其余接法未给出':'Feedback branch · other input wiring unspecified',[
    segment('edge',36,20,36,54),segment('top',36,20,65,37),segment('bottom',36,54,65,37),
    tag('minus',41,29,'−'),tag('plus',41,45,'+'),segment('minusWire',13,29,36,29),segment('plusWire',13,45,36,45),
    segment('vo',65,37,89,37),tag('out',89,44,zh?'输出':'Out'),dot('tap',76,37),dot('sum',24,29),
    segment('up',76,37,76,12),segment('down',24,12,24,29),segment('right',76,12,58,12),segment('left',42,12,24,12),
    segment('a',42,9,58,9),segment('b',58,9,58,15),segment('c',58,15,42,15),segment('d',42,15,42,9),
    tag('rf',50,22,'Rf'),tag('from',50,62,zh?'输出经 Rf 接回 − 端':'Output via Rf to − input'),
  ])
}

export function deviceSketch(d:Demand,id:string):SceneAction|undefined {
  if (!d.device||held.test(d.line))return
  const q={id,line:d.line,models:d.models,context:d.context,zh:d.zh}
  if(d.device.name==='phase')return phasors(q,d.conditions)
  if(d.device.name==='supports')return supports(q,d.conditions)
  if (/[\d.]\s*[kμuµnmM]?(?:V|A|F|Hz|Ω|伏|安|欧|法)|计算|读数|求出|数值|是多少|how much|calculate/i.test(d.conditions))return
  switch(d.device.name){
    case 'feedback-leg':return feedbackLeg(q)
    case 'terminals':return terminals(q)
    case 'channel':return channel(q)
    case 'inverter':return inverter(q)
    case 'discharge':return discharge(q)
    default:return leads(q,d.device.name)
  }
}
