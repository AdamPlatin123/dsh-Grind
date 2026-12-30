import type { Conditions } from './bind-core.js'
import { quantities, type Quantity } from './bind-quantity.js'

export function gain(q: Quantity) {
  if (/(?:强迫|强制|饱和时|\bforced\b)[^,;。\n]{0,14}$/i.test(q.label)) return false
  return /^(?:β|beta|hfe)$/.test(q.symbol) ||
    /(?:直流电流放大系数|电流放大倍数|电流增益|\bcurrent gain|\bchange (?:only )?(?:the )?active gain)$/i.test(q.label)
}

export function collector(q: Quantity) {
  return q.symbol === 'rc' ||
    /(?:集电极(?:的)?(?:电阻|负载电阻|经|通过|串联)|\bcollector resist(?:or|ance))$/i.test(q.label) ||
    /^(?:的?集电极电阻|collector resistor\b|resistor connects the collector\b)/i.test(q.right)
}

function supply(q: Quantity) {
  return /^(?:vcc|ucc)$/.test(q.symbol) ||
    /(?<!基极|偏置)(?:电源(?:电压)?|供电(?:电压)?|\b(?:supply(?: voltage)?|resistor connects the collector))$/i.test(q.label) ||
    /^(?:的?电源|供电|supply\b)/i.test(q.right)
}

function saturation(q: Quantity) {
  return /^[vu]ce(?:s|sat)$/.test(q.symbol) ||
    /(?:[vu]ce\s*(?:\(\s*sat\s*\)|,\s*sat)|饱和(?:时)?\s*(?:压降|[vu]ce)|saturated [vu]ce|saturation (?:floor|voltage))$/i.test(q.label) ||
    /^(?:的?饱和压降|saturation (?:voltage|floor))/i.test(q.right)
}

function base(q: Quantity) {
  return /^(?:ib|ibq|ib0)$/.test(q.symbol) ||
    /(?:基极(?:直流)?电流(?:终值)?|给基极|\bbase current|\bdrive (?:the )?base with)$/i.test(q.label) ||
    /^(?:的?基极电流|base current\b)/i.test(q.right)
}

function bias(q: Quantity) {
  return /^(?:ib0|ibq|ibdc|ibias|bias)$/.test(q.symbol) ||
    /(?:偏置(?:电流)?|静态基极电流|(?:偏置|静态|直流|dc) *(?:ib|基极电流)|\bbase bias(?: current)?)$/i.test(q.label) ||
    /^(?:的?(?:基极)?偏置|base bias\b)/i.test(q.right)
}

function amplitude(q: Quantity) {
  return /^(?:ibm|ibp|ibamp|amp)$/.test(q.symbol) || /\\hat *ib$/i.test(q.label) ||
    /(?:幅值|振幅|交流(?:峰值|分量)|\b(?:sine )?amplitude)$/i.test(q.label) ||
    /^(?:的?(?:正弦)?幅值|(?:sine )?amplitude\b)/i.test(q.right)
}

// "I set IB to …, then let it swing … either side" gives the centre
// and the single-sided amplitude. Never infer it from an output or a span.
function centredDrive(c:Conditions){
  for(let i=1;i<c.facts.length;i++){
    const centre=c.facts[i-1]!,delta=c.facts[i]!
    if(!base(centre)&&!bias(centre)&&!/(?:基极电流|偏置)(?:设在|调至|调整到)$/.test(centre.label))continue
    if(/瞬时|峰值|输出|峰顶|波谷|极值|peak|crest|instantaneous/i.test(centre.label.split(/[,;。\n]/).at(-1)!))continue
    const between=centre.right.split(/[\d.]/,1)[0]!.trim()
    const eitherWay=/^,?\s*(?:and\s+)?(?:let\s+it\s+)?(?:swing(?:s|ing)?|var(?:y|ies))\s*(?:by)?$/i.test(between)&&
      /^(?:either way|on either side|each way|above and below)\b/i.test(delta.right)
    if(!eitherWay&&!/^,?\s*(?:(?:然后|再|并|又|让|使|它|给它|电流|基极电流|在此基础上)\s*){0,5}上下(?:各)?\s*(?:波动|摆动|变化|浮动|振荡|摆幅)$/i.test(between))continue
    if(/^(?:之[间内]|(?:到|至|~|–)\s*\d|(?:的)?(?:范围|峰峰值)|(?:peak.to.peak|rms)\b)/i.test(delta.right))continue
    c.take('bias','μA',centre)
    c.take('amp','μA',delta)
  }
}

// Only a literal, zero-phase positive sine: either each term has its unit or
// one unit applies to the parenthesis. An instant iB(t) is not the bias.
function baseSine(c: Conditions) {
  const formula = /(?:\bib|基极电流)\s*(?:\(t\))?\s*(?:=|为)\s*\(?\s*([.\d]+)\s*([μum]?A|微安|毫安)?\s*\+\s*([.\d]+)\s*([μum]?A|微安|毫安)?\s*[·×*]?\s*sin\s*\(([^()\n]+)\)\s*\)?\s*([μum]?A|微安|毫安)?/gi
  let found = false
  for (const m of c.text.matchAll(formula)) {
    found = true
    const [, dc, u1, amp, u2, phase, both] = m
    const [a, b] = quantities(`${dc}${u1 ?? both ?? ''}\n${amp}${u2 ?? both ?? ''}`)
    if (!a || !b || Boolean(u1) !== Boolean(u2) || (!!both && !!u1)) {
      c.fail('基极电流单位不明确', 'Ambiguous base current units')
      continue
    }
    c.take('bias', 'μA', a)
    c.take('amp', 'μA', b)
    const omega = phase!.replace(/[\s×*·]/g, '')
    if (!/^(?:2π1000|2000π|2πf|ω)t$/.test(omega)) {
      c.fail('只能演示 1 kHz 零初相正弦', 'Needs a zero-phase 1 kHz sine')
    }
  }
  return found
}

export function grounded(c: Conditions, scope: boolean) {
  c.reject(/\bpnp\b|分压(?:式)?偏置|射极跟随|共集(?:电极)?放大|共基极|基极分压|emitter follower|voltage.divider bias/i,
    '需发射极接地的 NPN 电流驱动', 'Needs a grounded-emitter NPN with current drive')
  c.reject(/(?:方波|三角波|锯齿波|square wave|triangular wave|sawtooth)/i,
    '不支持这种基极波形', 'Unsupported base waveform')
  if (!scope && /断开基极(?:电流|驱动)|\bremove (?:the )?base drive\b/i.test(c.text)) c.add('ib', 0)
  if(scope)centredDrive(c)
  const sine = scope && baseSine(c)
  if (!scope) c.reject(/(?:\bib\s*\(t\)|(?:基极|偏置)[^,。\n]{0,16}(?:叠加|正弦)|\bsine\b|\bsinusoidal\b)/i,
    '直流工作点不能代替交流波形', 'This DC model cannot reproduce AC drive')
  if (scope) c.reject(/峰峰值|有效值|\b(?:rms|peak.to.peak)\b/i,
    '需基极正弦的单边幅值', 'Needs peak base-current amplitude')
  for (const q of c.facts) {
    const clause = q.label.split(/[,;。.!?]/).at(-1)!
    const output = /(?:集电极|发射极|输出|\b(?:collector|emitter|output))[^,;。]{0,18}$/i.test(clause)
    if (saturation(q)) c.fixed('VCE(sat)', 'V', q, .2)
    else if (gain(q)) c.take('beta', '', q)
    else if (collector(q)) c.take('rc', 'kΩ', q)
    else if (c.value('rc') !== undefined && /(?:把电阻|将电阻|\bdouble (?:the )?resistor)$/i.test(q.label)) c.take('rc', 'kΩ', q)
    else if (supply(q)) c.take('vcc', 'V', q)
    else if (q.symbol === 're' || /射极电阻|emitter resistor/i.test(q.label)) c.fixed('RE', 'kΩ', q, 0)
    else if (/^(?:rb|vbb|rl)$/.test(q.symbol) || /(?:基极电阻|基极电源|base resistor)$/i.test(q.label)) {
      c.fail('额外的偏置或负载支路未建模', 'Additional bias or load branches are not modelled')
    } else if (scope && (q.dimension === 'Hz' || q.symbol === 'f' || /频率$|frequency$/i.test(clause)) && !/(?:采样|sampling)/i.test(clause)) c.fixed('f', 'Hz', q, 1000)
    else if (scope && !output && bias(q)) c.take('bias', 'μA', q)
    else if (scope && !output && amplitude(q)) c.take('amp', 'μA', q)
    else if (base(q) && !/(?:峰值|正峰|负峰|波峰|波谷|瞬时|peak|instantaneous)[^,;。\n]{0,12}$/i.test(q.label)) {
      if (sine && q.right.startsWith('+')) continue
      // An instantaneous or crest IB in an explanation is not the DC bias.
      if (!scope) c.take('ib', 'μA', q)
      else if (/^,?\s*(?:叠加|上叠加|dc bias)/i.test(q.right)) c.take('bias', 'μA', q)
    }
  }
  return scope
    ? c.finish({ bias: [0, 64], amp: [0, 48], vcc: [3, 24], rc: [.5, 10], beta: [20, 200] })
    : c.finish({ ib: [0, 100], rc: [.5, 10], vcc: [3, 24], beta: [20, 200] })
}
