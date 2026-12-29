import { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

const ideal = /(?<!非)理想(?:的)?(?:二极管|管)|(?:二极管|管)(?:看作|视为|按|是|为)?理想(?!因子|系数)|(?<!non[- ])\bideal diode\b|忽略(?:二极管|管)(?:的)?(?:正向)?压降|neglect (?:the )?diode drop/i

export function diodeLoad(c: Conditions) {
  c.reject(ideal, '本实验采用肖克利模型', 'This experiment uses the Shockley model')
  c.reject(/反向偏置|反接|稳压管|发光二极管|恒(?:定)?压降|固定压降|(?:设|令|已知)(?:二极管)?(?:的)?(?:导通|正向)?压降(?:为|是)|(?:正向)?压降(?:取|固定为)|\b(?:led|zener|reverse.biased|constant drop|fixed drop)\b/i,
    '只支持正向串联电阻的肖克利模型', 'Requires a forward Shockley diode with a series resistor')
  for (const q of c.facts) {
    if (/^(?:[vu]s|vcc|vdd)$/.test(q.symbol) || /(?:电源(?:电压|终值)?|直流源|\bsupply(?: voltage)?)$/i.test(q.label) ||
      /^(?:的?电源|supply\b)/i.test(q.right)) c.take('supply', 'V', q)
    else if (/(?:动态|微分|等效|结|小信号|二极管)(?:的)?电阻(?: *r)?$/i.test(q.label)) continue
    else if (q.symbol === 'r' || /(?:串联(?:电阻)?|串接|电阻|\bdouble (?:the )?resistance|\bseries resist(?:or|ance))$/i.test(q.label) ||
      /^(?:的?(?:串联)?电阻|resistor\b|in series\b)/i.test(q.right)) c.take('r', 'kΩ', q)
    else if (/^(?:is|isat)$/.test(q.symbol) || /(?:饱和电流|\bsaturation current)$/i.test(q.label) ||
      /^(?:的?(?:反向)?饱和电流|saturation current\b)/i.test(q.right)) c.take('isat', 'pA', q)
    else if (/^(?:n|η)$/.test(q.symbol) || /(?:理想因子|理想系数|ideality(?: factor)?)$/i.test(q.label)) c.fixed('n', '', q, 1)
    else if (q.dimension === '°C') c.fixed('T', '°C', q, 26.85)
    else if (q.dimension === 'K' || /\bT\s*[=:≈]$/.test(q.left) || /(?:温度|\btemperature)$/i.test(q.label)) c.fixed('T', 'K', q, 300)
    else if (/^(?:vt|ut)$/.test(q.symbol) || /(?:热电压|thermal voltage)$/i.test(q.label)) {
      const mv = c.number('VT', 'mV', q)
      if (mv !== undefined && Math.abs(mv - 25.852) > .01) {
        c.fail('热电压由 300 K 决定', 'Thermal voltage is fixed at 300 K')
      }
    }
  }
  return c.finish({ supply: [0, 8], r: [.2, 5], isat: [1, 100, true] })
}

const out = /(?:输出|纹波|负载|整流后|反向|耐压|脉动|电容(?:器)?(?:两端|电压|端电压)|\b(?:output|ripple|load|rectified|reverse|capacitor voltage)\b)[^,;。.!?\n]{0,16}$/i
const source = /(?:输入(?:电压)?|交流(?:源|电压)?|(?:电压|信号|正弦)源|正弦(?:波|电压)?|次级(?:电压)?|\b(?:input|source|sine|secondary))$/i
const peak = /(?:峰值(?:电压)?|幅值|振幅|\b(?:peak(?:s| voltage)?|amplitude))$/i
const rms = /(?:有效值|均方根值?|\brms(?: voltage)?)$/i
const pp = /(?:峰峰值|峰-峰值|\bpeak.to.peak(?: voltage)?|\bvpp)$/i
const diode = /(?:(?:每只|每(?:只|个)?(?:桥臂)?(?:二极)?管|单(?:只|个)?(?:二极)?管|二极管)(?:的)?(?:正向|导通)?(?:压降|电压降)|(?:each (?:bridge )?diode drops?|diode (?:voltage )?drop|drop per diode))$/i

/** Convert only named input peaks, not the peak of the load, the ripple or
 * the measured voltage on a diode. The source of both models is sinusoidal. */
function voltage(q: Quantity) {
  if (out.test(q.label) || /^(?:[vu]o|[vu]out)/.test(q.symbol) || /^(?:ripple|output|纹波|输出)/i.test(q.right)) return
  const input = source.test(q.label) || /^[uv](?:i|in|s)$/.test(q.symbol)
  if (pp.test(q.label) || /^(?:[uv](?:i|in|s)?pp)$/.test(q.symbol) ||
    (input && /^\(?(?:峰峰值|p-?p\b)/i.test(q.right))) return .5
  if (rms.test(q.label) || /^[uv](?:i|in|s)?rms$/.test(q.symbol) ||
    (input && /^\(?(?:有效值|rms\b)/i.test(q.right))) return Math.SQRT2
  if (/^[uv](?:s|in|i)?(?:p|pk|m|max)$/.test(q.symbol) || peak.test(q.label) ||
    /^(?:的?输入峰值|(?:sine |input )?peak\b)/i.test(q.right)) return 1
  return undefined
}

function frequency(q: Quantity) {
  if (out.test(q.label) || /^(?:的?纹波|ripple\b|output\b)/i.test(q.right)) return false
  if (/^(?:f|fin|hz)$/.test(q.symbol) || /(?:频率|\bfrequency)$/i.test(q.label)) return true
  return q.dimension === 'Hz' && (/(?:^|[,、;。]|\b(?:a|an|at))$/i.test(q.label) ||
    /^(?:的?(?:正弦|交流|电源)|(?:ideal )?(?:sine|source|input|ac)\b)/i.test(q.right))
}

function load(q: Quantity) {
  return /^(?:r|rl)$/.test(q.symbol) ||
    /(?:负载(?:电阻)?|\bload(?: resist(?:or|ance))?)$/i.test(q.label) ||
    /^(?:的?(?:负载|电阻)|(?:load|resistor)\b)/i.test(q.right)
}

function capacitor(q: Quantity) {
  return /^(?:c|cf)$/.test(q.symbol) ||
    /(?:电容(?:量)?|\bcapacit(?:or|ance))$/i.test(q.label) ||
    /^(?:的?(?:滤波)?电容|(?:filter )?capacitor\b)/i.test(q.right)
}

function drop(q: Quantity, half: boolean) {
  if (/(?:电阻|负载|电源|内阻|输出)(?:上|两端|的)?(?:电压降|压降)$/i.test(q.label)) return false
  if (/(?:两只|两个|总压降|合计|total|both)/i.test(q.label.slice(-18))) return false
  return /^(?:[vu](?:d|f|on|don)|drop)$/.test(q.symbol) || diode.test(q.label) ||
    /[uv]d(?:,?on|\(on\))$/i.test(q.label) ||
    (half && /\bdiode with (?:a )?fixed$/i.test(q.label) && /^drop\b/i.test(q.right)) ||
    /^(?:的?管压降|per diode\b|(?:forward |diode )drop\b)/i.test(q.right) ||
    (half && /(?:正向压降|导通压降|管压降|压降|forward drop)$/i.test(q.label))
}

function sine(c: Conditions) {
  const formula = /\b[uv](?:i|s|in)(?:\(t\))?\s*=\s*([.\d]+)\s*(m?[vV]|毫?伏)?\s*[×·*]?\s*sin\s*\(([^()\n]+)\)\s*(m?[vV]|毫?伏)?/gi
  for (const match of c.text.matchAll(formula)) {
    const [, n, unit1, phase, unit2] = match
    if (/^\s*[+*/×·-]/.test(c.text.slice(match.index + match[0].length))) {
      c.fail('只支持无直流偏移的正弦源', 'Requires a sinusoid without DC offset')
      continue
    }
    const first = new Conditions(n! + (unit1 ?? unit2 ?? '')).facts[0]
    if (first) c.take('vp', 'V', first)
    const arg = phase!.replace(/[\s×*·]/g, '')
    const hz = /^([\d.]+)πt$/.exec(arg)
    const line = /^2π([\d.]+)t$/.exec(arg)
    if (hz) c.add('hz', Number(hz[1]) / 2)
    else if (line) c.add('hz', Number(line[1]))
    else if (!/^(?:ω|2πf)t$/.test(arg)) c.incomplete('hz')
  }
}

export function rectifier(c: Conditions, half: boolean) {
  c.reject(/中心抽头|负半波整流|负向整流|方波|三角波|直流(?:电压)?源|启动瞬间|刚(?:接通|上电)|\b(?:center.tap|negative half.wave|square wave|dc source|start.up)\b/i,
    '需要正弦输入、正向整流与周期稳态', 'Needs positive rectification of a sinusoid in periodic operation')
  c.reject(half ? /桥式|全波|整流桥|桥堆|\b(?:bridge|full.wave)\b/i : /(?:单管)?半波整流|\bhalf.wave\b/i,
    '整流电路与模型不符', 'Incompatible rectifier topology')
  const removed = /(?:无|不接|去掉|移除|不加|没有)(?:并联|滤波)?(?:电容|滤波)|(?:把|将)(?:并联|滤波)?电容(?:移除|拆掉|去掉|断开)|\bremove (?:the )?(?:filter )?capacitor\b|\b(?:no|without) (?:a )?(?:filter|capacitor)|\bunfiltered\b/i
  if (half && !removed.test(c.text)) c.reject(/滤波|并联电容|有电容|filter(?:ed|ing)?\b|capacitor/i,
    '半波模型没有滤波电容', 'The half-wave model has no filter capacitor')
  if (!half && removed.test(c.text)) c.add('c', 0)
  if (ideal.test(c.text)) c.add('drop', 0)
  sine(c)
  for (const q of c.facts) {
    if (/^(?:rs|rsource)$/.test(q.symbol) || /(?:电源内阻|信号源内阻|\bsource resistance)$/i.test(q.label)) c.fixed('Rs', 'kΩ', q, 0)
    else if (drop(q, half)) c.take('drop', 'V', q)
    else if (frequency(q)) c.take('hz', 'Hz', q)
    else if (load(q)) c.take('rl', 'kΩ', q)
    else if (capacitor(q) || (q.dimension === 'F' && /(?:换成|\buse)$/i.test(q.left) && c.value('c') !== undefined)) {
      if (half) c.fixed('C', 'μF', q, 0)
      else c.take('c', 'μF', q)
    } else {
      const factor = voltage(q)
      if (factor === undefined) continue
      const rmsValue = /^\(?(?:rms\b|有效值)/i.test(q.right)
      const peakToPeak = /^\(?(?:p-?p\b|峰峰值)/i.test(q.right)
      if ((rmsValue && factor !== Math.SQRT2) || (peakToPeak && factor !== .5)) {
        c.fail('正弦源的幅值标注冲突', 'Inconsistent source amplitude notation')
      } else c.take('vp', 'V', q, factor)
    }
  }
  if (half) {
    // 0 is the model's marker for "unspecified", never a physical short or DC.
    if (c.value('rl') === 0 || c.value('hz') === 0) c.fail('不能将短路或直流当成未给', 'Zero load or frequency is not an omission')
    c.convention('rl', 0)
    c.convention('hz', 0)
    return c.finish({ vp: [.001, 400], drop: [0, 5], rl: [0, 1000], hz: [0, 1e6] })
  }
  return c.finish({ vp: [5, 15], hz: [40, 80], drop: [.2, 1], rl: [.5, 4], c: [0, 100] })
}
