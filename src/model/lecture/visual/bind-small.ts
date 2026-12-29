import { collector, gain } from './bind-bjt.js'
import type { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

function thermal(q: Quantity) {
  return /^(?:[uv]t|vthermal)$/.test(q.symbol) || /(?:热电压|thermal voltage)$/i.test(q.label) ||
    /^(?:的?热电压|thermal voltage\b)/i.test(q.right)
}

function collectorCurrent(q: Quantity) {
  if (/(?:瞬时|峰值|正峰|负峰|波峰|波谷|\b(?:peak|instantaneous)\b)[^,;。\n]{0,16}$/i.test(q.label)) return false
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
  const symbol = follower ? /(?:\bre\s*(?:∥|\/\/)\s*rl|\brl\s*(?:∥|\/\/)\s*re|\bre(?:['′]|,?eff|,?ac))$/i
    : /(?:\brc\s*(?:∥|\/\/)\s*rl|\brl\s*(?:∥|\/\/)\s*rc|\brc(?:['′]|,?eff|,?ac))$/i
  if (symbol.test(q.label)) return true
  const clause = q.label.split(/[,;。]/).at(-1)!
  const leg = follower ? /(?:\bre\b|射极|\bemitter)/i : /(?:\brc\b|集电极|\bcollector)/i
  if (!leg.test(clause) || !/(?:\br[ec]|电阻|负载|load|resistance)$/i.test(clause)) return false
  return /(?:等效|有效|\beffective\b|\bparallel\b)/i.test(clause) ||
    /^\((?:交流等效|effective AC load)\)/i.test(q.right)
}

function effects(c: Conditions) {
  c.reject(/\bpnp\b|\b(?:mos(?:fet)?|nmos|pmos)\b|场效应管|阈值电压|高频等效|(?:处于|工作在|进入)(?:饱和|截止)(?:区|状态)|(?<!不|未)考虑(?:厄利|Early)|\b(?:threshold voltage|high.frequency model)\b/i,
    '此模型采用低频 NPN 近似', 'Requires the low-frequency NPN model')
}

export function smallSignal(c: Conditions, follower: boolean) {
  effects(c)
  c.reject(follower ? /共射|common.emitter\b/i : /射极跟随|共集|emitter follower|common.collector\b/i,
    '小信号接法不匹配', 'Different small-signal topology')
  const key = follower ? 're' : 'rc'
  const bypass = /(?:发)?射极(?:电阻)?(?:已|完全)?(?:旁路|交流接地)|\bre\s*(?:已|完全)?旁路|(?:bypassed emitter|emitter at ac ground)/i.test(c.text)
  const parallel = /r[ce]\s*(?:∥|\/\/)\s*rl|rl\s*(?:∥|\/\/)\s*r[ce]|(?<!不|未)并联(?!电容|电感)|in parallel|parallel (?:load|combination)/i.test(c.text)
  if (!follower) c.reject(/(?:未|不)旁路|unbypassed|emitter degeneration/i,
    '共射模型要求发射极交流接地', 'Requires an AC-grounded emitter')
  for (const q of c.facts) {
    if (thermal(q)) c.take('vt', 'mV', q)
    else if (gain(q)) c.take('beta', '', q)
    else if (collectorCurrent(q)) c.take('ic', 'mA', q)
    else if (equivalent(q, follower)) c.take(key, 'kΩ', q)
    else if (follower ? emitter(q) : collector(q)) c.take('resistor', 'kΩ', q)
    else if (q.symbol === 'rl' || /(?:外接负载(?:电阻)?|负载电阻|\bload resist(?:or|ance))$/i.test(q.label)) c.take('rl', 'kΩ', q)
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
    } else if (parallel) {
      const eff = r * load / (r + load), given = c.value(key)
      if (given === undefined || Math.abs(eff - given) > 8 * Number.EPSILON * given) c.add(key, eff)
    } else c.incomplete(key)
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
  c.reject(/有限尾阻|尾电阻|尾源内阻|单端(?:绝对)?输出电压|集电极绝对电压|\b(?:tail resist(?:or|ance)|single.ended output voltage)\b/i,
    '只比较理想尾源下的支路电流和电压高低', 'Requires an ideal tail source and does not give absolute voltages')
  c.reject(/不匹配|失配|非对称差分|射极(?:负反馈|退化)|\b(?:mismatch|unmatched|degeneration)\b/i,
    '只适用匹配差分对和理想尾电流', 'Needs a matched pair with ideal tail current')
  c.reject(/\b[uv](?:d|id|diff)\s*=\s*[uv](?:b|i)2\s*-\s*[uv](?:b|i)1/i,
    '模型以第一端减第二端为差模电压', 'The differential input is defined as base 1 minus base 2')
  for (const q of c.facts) {
    if (thermal(q)) c.take('vt', 'mV', q)
    else if (tail(q)) c.take('it', 'mA', q)
    else if (/(?:[vu](?:b|i)1\s*-\s*[vu](?:b|i)2)$/i.test(q.label)) c.take('vd', 'mV', q)
    else if (/(?:[vu](?:b|i)2\s*-\s*[vu](?:b|i)1)$/i.test(q.label)) c.take('vd', 'mV', q, -1)
    else if (/(?:输出|集电极|\b(?:output|collector)\b)[^,;。.!?\n]{0,12}(?:差分|差模|[vu](?:d|id|diff)|differential)[^,;。.!?\n]*$/i.test(q.label)) continue
    else if (/^[vu](?:d|id|diff)$/.test(q.symbol) ||
      /(?:差(?:分|模)(?:输入)?(?:电压)?|\bdifferential (?:input(?: voltage)?|voltage))$/i.test(q.label)) c.take('vd', 'mV', q)
    else if (/^[vu](?:b|i|in)[12]$/.test(q.symbol)) c.take('b' + q.symbol.slice(-1), 'mV', q)
    else if (emitter(q) || /^re[12]$/.test(q.symbol)) c.fixed('RE', 'kΩ', q, 0)
    else if (/^(?:rt|rtail|ree)$/.test(q.symbol)) c.fail('尾源内阻必须为无穷大', 'Needs an ideal tail source')
    else if (/^rc[12]$/.test(q.symbol)) c.take('matched RC', 'kΩ', q)
  }
  const a = c.value('b1'), b = c.value('b2')
  if (a !== undefined && b !== undefined) c.add('vd', a - b)
  if (/两(?:个)?输入(?:端)?(?:电压)?相等|纯共模输入|\b(?:equal base voltages|pure common.mode input)\b/i.test(c.text)) c.add('vd', 0)
  return c.finish({ it: [.01, 20], vd: [-200, 200], vt: [15, 40] })
}
