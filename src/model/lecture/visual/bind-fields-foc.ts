import { type Conditions } from './bind-core.js'
import { normalise, quantities, type Quantity } from './bind-quantity.js'
import { motorConditions } from './bind-fields.js'

// The command is in the estimated frame. A bare id/iq, phase current,
// magnet flux or measured torque cannot substitute for a current command.
const numeric = String.raw`[+-]? *(?:\d+(?:\.\d+)?|\.\d+)`
const amp = String.raw`(?:mA|μA|uA|A|毫安|安培?|amps?|amperes?)`
const vector = new RegExp(String.raw`(?:给定|指令|参考(?:值)?|commands?) *(?:电流)? *([dq]) *(?:轴)? *[、,和与] *([dq]) *(?:轴)? *(?:电流)? *(?:分别)? *(?:为|是|=|:|are)? *(${numeric}) *(${amp})? *(?:[、,和与]|and) *(${numeric}) *(${amp})(?![a-z])`, 'gi')

function vectorCommand(c: Conditions) {
  for (const m of c.text.matchAll(vector)) {
    const [, first, last, a, u, b, both] = m
    const tail = c.text.slice(m.index + m[0].length).trimStart()
    if (first!.toLowerCase() === last!.toLowerCase() || /^(?:或|or\b|[±~*/×÷]|[,、] *[-+]?\d)/i.test(tail)) {
      c.fail('需要唯一一对 d、q 轴电流给定', 'Specify a single d,q command pair')
      continue
    }
    const [d, q] = quantities(`${a}${u ?? both}\n${b}${both}`)
    if (d && q) {
      c.take(`i${first!.toLowerCase()}ref`, 'A', d)
      c.take(`i${last!.toLowerCase()}ref`, 'A', q)
    }
  }
}

function command(q: Quantity) {
  const sentence = q.label.split(/[。;!?\n]|\. +/).at(-1)!
  if (/(?:实际|真实|测得|响应|\b(?:actual|measured|true))[^。;]*$/i.test(sentence)) return
  const ref = /(?<![a-z])i([dq]) *(?:ref|cmd|\^? *(?:\*|∗|⋆|\\ast|\\star))$/i.exec(sentence)
  if (ref) return ref[1]!.toLowerCase()
  if (!/(?:给定|指令|参考(?:值)?|commands?|references?|setpoint)/i.test(sentence) && !/给定(?:为)?$/.test(q.left)) return
  if (/[dq] *(?:轴)? *[、,和与] *[dq] *(?:轴)? *(?:电流)? *(?:分别)?$/i.test(sentence)) return
  const axis = /(?<![a-z])([dq]) *(?:轴(?:电流)?(?:给定|指令|参考值)?|[- ]axis (?:current )?(?:command|reference))$/i.exec(sentence)
    ?? /^on (?:axis )?([dq])\b/i.exec(q.right)
  return axis?.[1]!.toLowerCase()
}

function errorAngle(c: Conditions, q: Quantity) {
  const name = q.label.split(/[,;。!?\n]/).at(-1)!
  const direction = /估计(?:电角|角度?|轴)?(?:比|相对)?(?:实际|真实)?(?:电角|角度?|轴)?(超前|领先|滞后|落后)(?:(?:真实|实际)(?:角度?|电角|轴))?$|\bestimat(?:e|ed angle) (leads?|lags?)(?: by)?$/i.exec(name)
  if (direction) {
    const n = c.number('error', '°', q)
    if (n === undefined) return
    if (n < 0) return c.fail('超前或滞后的幅值不能为负', 'Use a positive lead or lag magnitude')
    c.add('error', /滞后|落后|lags?/i.test(direction[0]) ? -n : n)
  } else if (/(?:(?:估计(?:电角|角度?)|(?:电角|角度?)估计|电角)(?:偏差|误差)|估计电角减(?:去)?真实电角|(?:electrical )?angle error)$/i.test(name) ||
     /^(?:error|ε)$/.test(q.symbol)) c.take('error', '°', q)
}

// The diagram states these constants. Check explicit alternatives even
// when the request focuses on a projection, which is independent of L, ψm.
function fixedMachine(c: Conditions, q: Quantity) {
  if (q.dimension === 'Hz' || /(?:电角频率|电频率|\bfrequency)$/i.test(q.label)) {
    c.fixed('electrical f', 'Hz', q, 50)
    if (q.as('Hz') === 50) c.add('frequency', 50)
  } else if (/^(?:rpm\b|r\/min\b|转\/分|转每分钟)/i.test(q.right)) {
    if (q.ambiguous || +q.digits * (c.value('pairs') ?? 0) !== 3000) c.fail('转速与 50 Hz 电角频率不符', 'Shaft speed disagrees with 50 Hz electrical')
    else c.add('frequency', 50)
  } else if (/(?:q *轴超前(?:它| *d *轴)?|\bq leads(?: d)? by)$/i.test(q.label)) {
    c.fixed('q lead', '°', q, 90)
  } else if (/(?:永磁(?:体)?磁链|(?:ψ|\\?psi)_?m|magnet (?:flux )?linkage)$/i.test(q.label)) {
    const k = /^(?:mWb|毫韦伯)/.test(q.right) ? 1 : /^(?:Wb|韦伯)/.test(q.right) ? 1000 : 0
    if (!k || q.ambiguous || Number(q.digits) * k !== 100) c.fail('永磁磁链须为 100 mWb', 'Magnet flux linkage must be 100 mWb')
    else c.add('magnet', 100)
  } else if (/(?:\bL[dq]?|[dq] *轴电感|电感|inductance)$/i.test(q.label)) {
    const k = /^(?:mH|毫亨)/.test(q.right) ? 1 : /^(?:H|亨)/.test(q.right) ? 1000 : 0
    if (!k || q.ambiguous || Number(q.digits) * k !== 10) c.fail('Ld 和 Lq 均固定为 10 mH', 'Ld and Lq are both fixed at 10 mH')
    else c.add('inductance', 10)
  }
}

function selectedPhase(c: Conditions, input: string) {
  c.reject(/(?:选择?|观察|投影到|看|求) *[abc] *相? *(?:和|或|、|与) *[abc] *相|(?:select|probe) [abc] (?:or|and) [abc]/i,
    '只能选定一个投影相', 'Select a single projection phase')
  const select = /(?:选(?:择|中)?|观察|投影(?:到|至)|看|求|测量|计算) *([abc]) *相|\b(?:probe|select|project onto|observe) (?:phase )?([abc])\b/gi
  for (const m of c.text.matchAll(select)) c.add('probe', 'ABC'.indexOf((m[1] ?? m[2])!.toUpperCase()))
  // A question can begin with 此刻, which suppresses ordinary readouts.
  // Only the requested phase name is relevant here, never its numerical value.
  const ask = /([abc]) *相(?:的)?(?:瞬时)?电流(?:值)? *(?:为|是|等于|有)? *(?:多少|多大|几安)|\b(?:what is|what's|find) (?:the )?phase ([abc]) (?:instantaneous )?current\b/gi
  for (const m of normalise(input).matchAll(ask)) c.add('probe', 'ABC'.indexOf((m[1] ?? m[2])!.toUpperCase()))
}

export function vectorFOC(input: string) {
  const c = motorConditions(input, 'vectorfoc')
  c.reject(/功率不变|机械角误差|真实电角减|(?:起点|初始时?) *d *轴沿 *[BC] *相|q *轴(?:落后|滞后)|(?:给定|指令).{0,8}有效值|power[- ]invariant|mechanical angle error|RMS (?:command|current)|默认.{0,8}(?:给定|相|指令)/i,
    '需要幅值不变变换，电角误差为估计值减真实值', 'Use amplitude-invariant transforms and estimated minus true electrical angle')
  vectorCommand(c)
  if (/角度估计准确|准确的角度反馈|估计(?:电角|角度?)无误差|无(?:电角|角度)(?:估计)?误差|exact angle feedback|zero angle error/i.test(c.text)) c.add('error', 0)
  for (const q of c.facts) {
    const axis = command(q)
    if (axis) c.take(`i${axis}ref`, 'A', q)
    else {
      errorAngle(c, q)
      fixedMachine(c, q)
    }
  }
  selectedPhase(c, input)
  if (c.value('idref') !== undefined || c.value('iqref') !== undefined) {
    if (/\d *(?:μs\b|ms\b|s\b|毫秒|微秒|秒)/i.test(input) && c.value('frequency') === undefined) {
      c.incomplete('electrical f')
    }
    if (!/表(?:贴|面安装|面式)(?:式)?永磁|\b(?:SPMSM|surface(?:[- ]mounted)? (?:PM|permanent[- ]magnet))/i.test(c.text)) c.incomplete('surface PM')
    if (/(?:求|计算|预测).{0,10}(?:转矩|扭矩)|(?:find|calculate|what is) (?:the )?torque/i.test(c.text) && c.value('magnet') === undefined) c.incomplete('ψm')
    if (/(?:求|计算).{0,10}磁链|(?:find|calculate) (?:the )?flux/i.test(c.text) &&
       (c.value('magnet') === undefined || c.value('inductance') === undefined)) c.incomplete('Ld, Lq, ψm')
  }
  return c.finish({ error: [-180, 180], idref: [-5, 5], iqref: [-5, 5], probe: [0, 2, true], pairs: [1, 4, true] })
}
