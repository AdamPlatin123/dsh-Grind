import { collector, gain } from './bind-bjt.js'
import type { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

function thermal(q: Quantity) {
  return /^(?:[uv]t|vthermal)$/.test(q.symbol) || /(?:热电压|thermal voltage)$/i.test(q.label) ||
    /^(?:的?热电压|thermal voltage\b)/i.test(q.right)
}

function collectorCurrent(q: Quantity) {
  if (/(?:交流|增量|信号峰值|peak|increment|signal)\s*(?:集电极电流|ic|collector current)$/i.test(q.label)) return false
  return /^(?:ic|icq|ic0)$/.test(q.symbol) ||
    /(?:集电极(?:静态|直流|偏置)?电流|\bcollector (?:bias )?current)$/i.test(q.label) ||
    /^(?:的?(?:静态)?集电极电流|(?:quiescent )?collector current\b)/i.test(q.right)
}

function emitter(q: Quantity) {
  return q.symbol === 're' || /(?:射极(?:的)?(?:电阻|负载电阻)|\bemitter resist(?:or|ance))$/i.test(q.label) ||
    /^(?:的?(?:发)?射极电阻|emitter resistor\b)/i.test(q.right)
}

function equivalent(q: Quantity, follower: boolean) {
  const leg = follower ? /(?:\bre\b|射极|\bemitter)/i : /(?:\brc\b|集电极|\bcollector)/i
  return follower ? /(?:re\s*(?:∥|\/\/)\s*rl|rl\s*(?:∥|\/\/)\s*re|re['′]|re,?eff|re,?ac)$/i.test(q.label) ||
    (leg.test(q.label) && /(?:等效|有效|\beffective\b|\bparallel\b)/i.test(q.label.slice(-28)))
    : /(?:rc\s*(?:∥|\/\/)\s*rl|rl\s*(?:∥|\/\/)\s*rc|rc['′]|rc,?eff|rc,?ac)$/i.test(q.label) ||
      (leg.test(q.label) && /(?:等效|有效|\beffective\b|\bparallel\b)/i.test(q.label.slice(-28)))
}

function effects(c: Conditions) {
  c.reject(/\bpnp\b|\bmosfet\b|场效应管|阈值电压|高频等效|考虑(?:厄利|Early)|\b(?:mosfet|threshold voltage|high.frequency model)\b/i,
    '此模型采用低频 NPN 近似', 'Requires the low-frequency NPN model')
}

export function smallSignal(c: Conditions, follower: boolean) {
  effects(c)
  c.reject(follower ? /共射(?:级|极|放大|小信号)|common.emitter\b/i : /射极跟随|共集(?:级|极|放大|小信号)|emitter follower|common.collector\b/i,
    '小信号接法不匹配', 'Different small-signal topology')
  const key = follower ? 're' : 'rc'
  const bypass = /(?:发)?射极(?:电阻)?(?:已|完全)?(?:旁路|交流接地)|\bre\s*(?:已|完全)?旁路|(?:bypassed emitter|emitter at ac ground)/i.test(c.text)
  const parallel = /∥|\/\/|并联|in parallel|parallel (?:load|combination)/i.test(c.text)
  for (const q of c.facts) {
    if (thermal(q)) c.take('vt', 'mV', q)
    else if (gain(q)) c.take('beta', '', q)
    else if (collectorCurrent(q)) c.take('ic', 'mA', q)
    else if (equivalent(q, follower)) c.take(key, 'kΩ', q)
    else if (q.symbol === 'rl' || /(?:外接负载(?:电阻)?|负载电阻|\bload resist(?:or|ance))$/i.test(q.label)) c.take('rl', 'kΩ', q)
    else if (follower ? emitter(q) : collector(q)) c.take('resistor', 'kΩ', q)
    else if (!follower && emitter(q) && !bypass) c.fixed('RE', 'kΩ', q, 0)
    else if (/^(?:ro|r0|rs|rsource|va)$/.test(q.symbol)) {
      c.fail('信号源内阻或晶体管输出电阻未建模', 'Source resistance and finite transistor output resistance are not modelled')
    }
  }
  const r = c.value('resistor'), load = c.value('rl')
  if (load !== undefined && load <= 0) c.fail('负载应为正电阻', 'Load must be positive')
  if (r !== undefined) {
    if (r <= 0) c.fail('电阻必须为正', 'Resistance must be positive')
    if (load === undefined) {
      if (/\brl\b/i.test(c.text) && c.value(key) === undefined) c.incomplete(key)
      else c.add(key, r)
    } else if (parallel) c.add(key, (r * load) / (r + load))
    else c.incomplete(key)
  }
  return c.finish({ ic: [.01, 10], beta: [20, 500], vt: [15, 40], [key]: [.05, 100] })
}

function tail(q: Quantity) {
  return /^(?:iee|itail)$/.test(q.symbol) || (q.symbol === 'it' && !/\bit is$/i.test(q.left)) ||
    /(?:尾(?:部)?(?:电流|流)|\btail current)$/i.test(q.label) ||
    /^(?:的?(?:总)?尾电流|tail current\b)/i.test(q.right)
}

export function differential(c: Conditions) {
  effects(c)
  c.reject(/不匹配|失配|非对称差分|射极(?:负反馈|退化)|\b(?:mismatch|unmatched|degeneration)\b/i,
    '只适用匹配差分对和理想尾电流', 'Needs a matched pair with ideal tail current')
  for (const q of c.facts) {
    if (thermal(q)) c.take('vt', 'mV', q)
    else if (tail(q)) c.take('it', 'mA', q)
    else if (/(?:[vu](?:b|i)1\s*-\s*[vu](?:b|i)2)$/i.test(q.label)) c.take('vd', 'mV', q)
    else if (/(?:[vu](?:b|i)2\s*-\s*[vu](?:b|i)1)$/i.test(q.label)) c.take('vd', 'mV', q, -1)
    else if (/^[vu](?:d|id|diff)$/.test(q.symbol) ||
      /(?:差(?:分|模)(?:输入)?(?:电压)?|\bdifferential (?:input(?: voltage)?|voltage))$/i.test(q.label)) c.take('vd', 'mV', q)
    else if (/^[vu](?:b|i|in)[12]$/.test(q.symbol)) c.take('b' + q.symbol.slice(-1), 'mV', q)
    else if (emitter(q) || /^re[12]$/.test(q.symbol)) c.fixed('RE', 'kΩ', q, 0)
    else if (/^rc[12]$/.test(q.symbol)) c.take('matched RC', 'kΩ', q)
  }
  const a = c.value('b1'), b = c.value('b2')
  if (a !== undefined && b !== undefined) c.add('vd', a - b)
  if (/两(?:个)?输入(?:端)?(?:电压)?相等|纯共模输入|\b(?:equal base voltages|pure common.mode input)\b/i.test(c.text)) c.add('vd', 0)
  return c.finish({ it: [.01, 20], vd: [-200, 200], vt: [15, 40] })
}
