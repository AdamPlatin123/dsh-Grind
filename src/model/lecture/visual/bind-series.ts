/** 不把峰值当有效值，不把亨利、法拉当成欧姆；没有方向和距离的力不拿来算支反力。 */
import type { Binding, Conditions } from './bind-core.js'

export function seriesAC(c:Conditions): Binding {
  c.reject(/并联|三相|互感|parallel|three.phase|mutual inductance/i,
    '需单相串联电路','The phasors require a single series loop')
  const t=c.text
  for (const item of c.facts) {
    const s=item.label
    if (item.as('Hz')!==undefined) {
      if(/开关频率|采样|谐振频率|resonant|sampling|switching/i.test(s.slice(-14)))c.incomplete('hertz')
      else c.take('hertz','Hz',item)
    } else if (item.as('Ω')!==undefined) {
      if (/(?:感抗|\bXL|inductive reactance)$/i.test(s))c.take('xl','Ω',item)
      else if (/(?:容抗|\bXC|capacitive reactance)$/i.test(s))c.take('xc','Ω',item)
      else if (/(?:电阻|电阻值|(?<![a-z])R|resistance)$/i.test(s))c.take('r','Ω',item)
      else if(!/(?:阻抗(?:模|大小)?|\bZ|impedance)$/i.test(s))c.incomplete('R/XL/XC')
    } else if (item.as('A')!==undefined) {
      if(/(?:电流(?:的)?有效值|有效(?:值)?电流|I(?:rms|有效)|rms current|current rms)$/i.test(s) ||
        /^\s*(?:\(?RMS|的?有效值)/i.test(item.right))c.take('amps','A',item)
      else if(/(?:电流峰值|峰值电流|Imax|peak current)$/i.test(s))c.take('amps','A',item,1/Math.SQRT2)
      else c.incomplete('amps')
    }
  }
  if (!/串联|series/i.test(t))c.incomplete('series')
  if (/串联\s*RL(?!C)|\bRL\s*串联|\bseries RL\b/i.test(t))c.add('xc',0)
  if (/串联\s*RC(?!L)|\bRC\s*串联|\bseries RC\b/i.test(t))c.add('xl',0)
  if (/串联\s*LC|\d\s*(?:m?H|[μnp]?F|亨|法拉)(?![a-z])/i.test(t))c.incomplete('reactance')
  return c.finish({r:[1,100],xl:[0,100],xc:[0,100],amps:[.1,5],hertz:[25,100]})
}

export function loadBeam(c:Conditions):Binding {
  const t=c.text
  c.reject(/均布|分布力|三角形载荷|悬臂|集中(?:弯矩|力偶)|左(?:端|侧)?(?:为|是)?滚|右(?:端|侧)?(?:为|是)?(?:铰|固定)|向上(?:的)?(?:集中|力|荷载|载荷)|计入自重|考虑自重|斜(?:向|力)|distributed|upward load|cantilever|applied couple|roller on the left/i,
    '此处只能算左铰右滚、不计自重且集中力向下的简支梁','This requires a pin on the left, a roller on the right, downward point loads and no self-weight')
  if (!/简支|左铰右滚|铰支.{0,15}滚|simply supported|pin(?:ned)?.{0,20}roller/i.test(t))c.incomplete('supports')
  if (!/向下|下压|downward|downwards|↓/i.test(t))c.incomplete('direction')
  if (/两个|两处|双集中|两(?:个|道)?集中|两点加载|第二个|另一个|two (?:point |concentrated )?loads/i.test(t))c.incomplete('second')
  const loads=[],arms=[]
  for (const item of c.facts) {
    const s=item.label
    if (item.as('m')!==undefined) {
      if (/(?:跨度|梁长|跨长|跨径|(?:简支)?梁.{0,3}长|\bL|span|long beam)$/i.test(s))c.take('span','m',item)
      else if (/(?:距(?:离)?(?:左(?:端|支座|侧)|A)(?:点|端|支座)?|\ba|from support A)$/i.test(s) ||
          /^\s*from (?:the )?(?:left|A\b)/i.test(item.right))arms.push(item)
      else c.incomplete('a')
    } else if (item.as('kN')!==undefined && !/反力|[RV][AB]|reaction|shear/i.test(s.slice(-6)))loads.push(item)
  }
  if (loads.length===1)c.take('load','kN',loads[0]!)
  else if (loads.length>1)c.incomplete('second')
  if(arms.length===1)c.take('a','m',arms[0]!)
  else if(!arms.length&&c.value('span')!==undefined&&/跨中(?:有|承受|作用|施加|受|放)|载荷在跨中|at midspan/i.test(t))c.add('a',c.value('span')!/2)
  else if(arms.length>1)c.incomplete('a')
  const a=c.value('a')
  if(a!==undefined&&a>(c.value('span')??Infinity))c.fail('载荷位置在梁外','The load must be on the beam')
  // 0 表示不存在第二股力。它的隐藏手柄不参与力矩。
  c.convention('second',0)
  c.convention('b',a??0)
  return c.finish({a:[0,1000],load:[.001,10000],span:[.01,1000],second:[0,10000],b:[0,1000]})
}
