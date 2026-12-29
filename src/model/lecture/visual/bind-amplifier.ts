import { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

function feedback(q: Quantity) {
  return /^(?:rf|rfb)$/.test(q.symbol) ||
    /(?:反馈电阻|\bfeedback resist(?:or|ance))(?:\s*r\d+)?$/i.test(q.label) ||
    /^(?:的?反馈电阻|feedback resistor\b)/i.test(q.right) ||
    (/输出(?:端)?(?:经|通过)$/.test(q.label) && /^(?:电阻)?反馈(?:至|到|回)/.test(q.right)) ||
    /^from (?:the )?output (?:back )?to (?:-|(?:the )?inverting input)/i.test(q.right)
}

function source(q: Quantity) {
  if (/(?:等效输入电阻|输入等效电阻|equivalent input resistance|effective input resistance)(?: *rin)?$/i.test(q.label)) return false
  return /^(?:ri|rin)$/.test(q.symbol) ||
    /(?:输入(?:侧)?电阻|\binput resist(?:or|ance))(?:\s*r\d+)?$/i.test(q.label) ||
    /^(?:的?输入电阻|input resistor\b)/i.test(q.right) ||
    (/输入(?:电压|信号)?(?:\s*(?:为|是|=)?\s*[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s*(?:[mμ]?V|[毫微]?伏))?\s*(?:经|通过)$/i.test(q.label) &&
      /^(?:电阻)?(?:接|连|送|加|至|到)(?:到|入|至)?(?:反相|负端|负输入)/.test(q.right)) ||
    (/\bthrough$/i.test(q.label) && /^to (?:the )?(?:-|inverting) input/i.test(q.right))
}

function ground(q: Quantity) {
  return q.symbol === 'rg' ||
    /(?:接地电阻|对地电阻|下臂电阻|\bground(?:ed|ing| leg)? resist(?:or|ance))(?:\s*r\d+)?$/i.test(q.label) ||
    /^(?:的?接地电阻|ground(?:ing| leg)? resistor\b)/i.test(q.right)
}

function input(q: Quantity) {
  return /^(?:[vu]i|[vu]in)$/.test(q.symbol) ||
    /(?<!反相端|反相|同相端|负端|正端)(?:输入(?:电压|终值|信号)?|\binput(?: voltage)?)$/i.test(q.label) ||
    /^(?:的?输入(?:电压|经|通过)|input voltage\b)/i.test(q.right) ||
    (/\bfeed$/i.test(q.label) && /^through .{1,22} to (?:the )?(?:-|inverting) input/i.test(q.right))
}

function outputLimit(q: Quantity) {
  return /^(?:limit|[vu]sat|[vu]om|[vu]lim)$/.test(q.symbol) ||
    /(?:输出(?:电压)?(?:限于|限制在|限值|限幅|范围|摆幅|饱和|边界|极限)?|限幅(?:在|至|电压)?|饱和(?:输出)?电压|输出上下限|\b(?:output (?:limits?|limited|swings?|range|saturation)|saturation (?:voltage|limits?)|clipping limits?|clips?|limited))$/i.test(q.label) ||
    /^(?:的?输出(?:限值|限幅|范围)|output limits?\b)/i.test(q.right)
}

/** A named output range may be written with two rails. Equal magnitudes
 * matter; the power supply alone says nothing about output headroom. */
function rails(c: Conditions) {
  const range = /(?:输出(?:电压)?(?:范围|限于|限制在|电压范围|摆幅|限幅)?|output (?:range|limited|limits?))(?:\s*(?:在|为|是|从|=|:|between|from|of|to))?\s*([+-]?\s*[\d.]+\s*(?:m?[vV]|毫?伏)?)\s*(?:到|至|~|—|–|and|to)\s*([+-]?\s*[\d.]+\s*(?:m?[vV]|毫?伏))/gi
  for (const match of c.text.matchAll(range)) {
    const [, a, b] = match
    const unit = /m?[vV]|毫?伏/.exec(b!)![0]
    const pair = new Conditions(`${a}${/\d$/.test(a!.trim()) ? unit : ''}, ${b}`)
    const [lo, hi] = pair.facts.map(q => q.as('V'))
    if (lo === undefined || hi === undefined || lo >= 0 || -lo !== hi) {
      c.fail('需对称输出限幅', 'Output limits must be symmetric')
    } else c.add('limit', hi)
  }
}

export function amplifier(c: Conditions, invert: boolean) {
  const nonInverting = /(?:同相|非反相)(?:比例|运放|放大|电路|接法)|\bnon[- ]?inverting\b(?! (?:input|terminal|pin))/i
  const inverting = /(?<!非)反相(?:比例|运放|放大|电路|接法)|(?<!non[- ])\binverting (?:op[- ]?amp|amplifier|stage|circuit)/i
  c.reject(invert ? nonInverting : inverting, '运放接法与模型不符', 'Incompatible op-amp topology')
  if (!invert) c.reject(/(?:同相|非反相)(?:输入)?端接地|ground (?:the )?\+ input/i,
    '同相端接地不适用同相比例模型', 'The non-inverting input is grounded')
  c.reject(/求和|加法器|积分器|微分器|比较器|正反馈|正弦|频率响应|非对称限幅|\b(?:summing|integrator|differentiator|comparator|positive feedback|sinusoid|frequency response|asymmetric)\b/i,
    '只支持静态比例负反馈', 'Only static proportional negative feedback is supported')

  rails(c)
  for (const q of c.facts) {
    if (feedback(q)) c.take('rf', 'kΩ', q)
    else if (invert && source(q)) c.take('rin', 'kΩ', q)
    else if (!invert && ground(q)) c.take('rg', 'kΩ', q)
    else if (q.symbol === 'vref' || /(?:参考电压|基准电压|reference voltage)$/i.test(q.label) ||
      (invert && /(?:(?:同相|非反相)(?:输入)?端(?:接|电压)?|\bnon[- ]?inverting (?:terminal|input))$/i.test(q.label))) {
      c.fixed('Vref', 'V', q, 0)
    } else if (q.dimension === 'V' && /^in(?:[.,;!?]|$| (?:gives|produces|yields)\b)/i.test(q.right)) {
      if (/\bgo back$/i.test(q.label) || c.value('vin') !== undefined) c.take('vin', 'V', q)
    } else if (input(q)) {
      if (/^\(?(?:rms\b|p-?p\b|有效值|峰峰值)/i.test(q.right)) c.fail('需输入终值', 'The static model needs the final input voltage')
      else c.take('vin', 'V', q)
    } else if (outputLimit(q)) {
      if (q.symmetric) {
        const n = c.number('limit', 'V', q, true)
        if (n !== undefined && n > 0) c.add('limit', n)
        else c.fail('限幅幅值必须大于零', 'Output limit must be positive')
      } else if (/幅值$|对称限幅$/i.test(q.label) || /^(?:limit|[vu]om)$/.test(q.symbol)) {
        c.take('limit', 'V', q)
      } else if (!/(?:输出|输出电压|output)$/i.test(q.label) && c.value('limit') === undefined) c.incomplete('limit')
    }
  }
  if (invert) {
    const constrained = /(?:电源|供电|限幅)|\b(?:vcc|vdd|supplies|supply|power rails?)\b|输出(?:限于|范围|摆幅|限值)|饱和电压|\b(?:output (?:limits?|range)|limited to|saturation voltage|clips? at)\b/i
    if (constrained.test(c.text) && !/(?:不设限幅|忽略限幅|无限幅|理想线性|no output limit|ideal linear)/i.test(c.text) && c.value('limit') === undefined) {
      c.incomplete('limit')
    }
    c.convention('limit', 0)
    return c.finish({ vin: [-100, 100], rin: [.001, 1000], rf: [.001, 1000], limit: [0, 100] })
  }
  return c.finish({ vin: [-4, 4], rf: [1, 40], rg: [5, 20], limit: [2, 12] })
}
