import { otherExample } from '../labs/topic-limits.js'
import { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

// Spellings are converted only next to a pole or pole-pair label. A clock
// tick, a phase number, or a speed in revolutions is never a pole count.
const zhNumbers = '零一二三四五六七八九十'.split('').concat(['十一', '十二', '十三', '十四', '十五', '十六'])
const enNumbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(' ')
const zhCount = /(?<![第零一二三四五六七八九十两])(?:十[一二三四五六]|[一二三四五六七八九十两])(?= *(?:对(?:磁)?极|(?:磁)?极(?!性|管|限)))/g
const enCount = new RegExp(`\\b(?:${enNumbers.join('|')})(?=[ -]+poles?\\b)`, 'gi')

export function motorConditions(input: string, key: 'rotatingfield' | 'slipmotor' | 'vectorfoc') {
  const text = input.replace(zhCount, n => String(n === '两' ? 2 : zhNumbers.indexOf(n)))
    .replace(enCount, n => String(enNumbers.indexOf(n.toLowerCase())))
    .replace(/(\d)-(?=pole\b)/gi, '$1 ')
    .replace(/(Hz) *· *(?=A(?:BC|CB)\b)/gi, '$1, ')
  const c = new Conditions(text)
  c.reject(/\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ]\w+)?[- ]poles?\b|\d *(?:或|至|到|or|to|~|、) *\d+ *(?:对?(?:磁)?极|poles?\b)/i,
    '请指定唯一极数', 'Specify one pole count')
  c.reject(otherExample[key]!, '电机类型或工况与实验不符', 'Incompatible machine or operating regime')
  c.reject(/不(?:平衡|对称)|非对称|缺相|负序分量|(?:方波|谐波)供电|unbalanced|asymmetric|phase loss/i,
    '要求对称三相正弦基波', 'Requires balanced sinusoidal fundamentals')
  for (const q of c.facts) {
    // In “磁极数 2p = 4”, the 2 is a coefficient, not the pole count.
    if (/第$/.test(q.label) || q.digits === '2' && /^p *(?:[=:]|为|是|等于)/.test(q.right)) continue
    if (/(?:^|[^\d.])2 *p$/.test(q.label)) c.take('pairs', '', q, .5)
    else if (/^对(?:磁)?极|^pole[ -]pair/i.test(q.right) || /(?:极对数|磁极对数|\bpole pairs?)$/i.test(q.label) ||
       (q.symbol === 'p' && /(?:极对数 *[pP]|\bp)$/.test(q.label))) {
      c.take('pairs', '', q)
    } else if (/^(?:(?:个)?(?:磁)?极(?!对|管|性|限)|poles?\b)/i.test(q.right) ||
      /(?:(?<!对)极数|(?:number of )?poles)$/i.test(q.label)) {
      c.take('pairs', '', q, .5)
    }
  }
  return c
}

function supply(c: Conditions) {
  for (const q of c.facts) {
    const label = q.label.split(/[,;。!?\n]/).at(-1)!.trim()
    if (/^(?:转差频率|滑差频率|开关频率|机械频率|(?:slip|switching|shaft) frequency)/i.test(q.right)) continue
    if (/(?<!电)角频率$|\bangular frequency$/i.test(label)) {
      c.fail('请输入以 Hz 表示的供电频率', 'Specify supply frequency in Hz, not angular frequency')
      continue
    }
    if (/(?:转子|机械|转差|滑差|载波|开关|采样|脉冲|输出|谐波|\b(?:rotor|shaft|slip|carrier|switching|sample|output|harmonic))[^,。;]{0,14}$/i.test(label)) continue
    const named = q.symbol === 'f' || /(?:频率|定子供电|电源|工频|供电|\bfrequency|\bsupply)$/i.test(label)
    const motor = !label || /(?:相序的?|绕组|电机|定子|极|极对|电动机|电机接|电动机接|[·:、]|\b(?:poles?|pairs?|motor|at|a|an))$/i.test(label) ||
      /^(?:的?(?:电源|电机|三相|定子|交流电)|(?:induction|three.phase|supply|motor|electrical)\b)/i.test(q.right)
    if (named || motor && q.dimension === 'Hz') c.take('hz', 'Hz', q)
  }
}

function sequence(c: Conditions) {
  c.reject(/默认(?:的)?相序|默认(?:用|采用)? *A(?:BC|CB)|default (?:phase )?sequence|相序(?:不明|未知|未给|任意)|相序(?:不是|非)|只交换|再(?:调换|对调|交换)|swap (?:phases? )?[ABC] and [ABC] only/i,
    '请指定当前唯一的相序', 'Specify one current phase sequence')
  if (/(?:正相序|正序(?!分量)|positive (?:phase )?sequence)/i.test(c.text)) c.add('reverse', 0)
  if (/(?:负相序|逆相序|反相序|(?:负|逆)序(?!分量)|(?:negative|reverse) (?:phase )?sequence)/i.test(c.text)) c.add('reverse', 1)
  for (const m of c.text.matchAll(/\b([ABC]) *[-→、,]? *([ABC]) *[-→、,]? *([ABC])\b/gi)) {
    const before = c.text.slice(Math.max(0, m.index - 42), m.index).split('\n').at(-1)!.trimEnd()
    const after = c.text.slice(m.index + m[0].length).split('\n', 1)[0]!.trimStart()
    const label = /(?:相序|顺序|采用|依次|或|和|(?:phase )?(?:order|sequence)) *(?:为|是|:|改为|=|is|of)?$/i.test(before) ||
      /^(?:相序|顺序|或|和|(?:phase )?(?:order|sequence))/i.test(after)
    // A, B and C also name the fixed axes. Only a standalone order or a
    // labelled sequence specifies their timing.
    const standalone = !/[、,]/.test(m[0]) && /(?:^|[,、·;。:\n])$/.test(before) && /^(?:$|[,、·;。.!?\n])/.test(after)
    if (!label && !standalone) continue
    const order = m[1]! + m[2]! + m[3]!
    if (/^(?:abc|acb)$/i.test(order)) c.add('reverse', Number(/^acb$/i.test(order)))
    else if (new Set(order.toUpperCase()).size === 3) c.fail('请以 A 相为起点给出相序', 'Specify sequence starting with phase A')
  }
}

export function rotatingField(input: string) {
  const c = motorConditions(input, 'rotatingfield')
  c.reject(/(?<!逆)顺时针为正|逆时针为负|(?:起点|初始|开始时) *A *相?(?:在|从)?(?:过零|负峰)|A *相?初相角|(?<!counter)clockwise is positive|A starts at (?:zero|a negative peak)/i,
    '此实验从 A 相正峰开始，逆时针为正', 'Phase A starts at its positive peak, counterclockwise positive')
  supply(c)
  sequence(c)
  return c.finish({ reverse: [0, 1, true], pairs: [1, 8, true], hz: [.1, 20000] })
}

function slipPercent(c: Conditions, key: 'idle' | 'rated' | 'load', q: Quantity) {
  if (/默认|选项|default|preset/i.test(q.left.slice(-18)) || q.symmetric ||
    /^(?:[~±×*/÷]|到 *\d|至 *\d|(?:或|,|、|or\b|to\b) *[-+]?\d)/i.test(q.right)) {
    c.fail('百分比必须是题设中的唯一值', 'A single specified percentage is required')
  } else if (q.rawUnit === '%' || (!q.rawUnit && +q.digits === 0)) c.add(key, Number(q.digits))
  else if (!q.rawUnit) c.incomplete(key)
  else c.fail('按百分数给出负载和转差率', 'Use percentages for torque and slip')
}

function loadAndSlip(c: Conditions) {
  for (const q of c.facts) {
    const left = q.label.split(/[,;。!?\n]/).at(-1)!.trim()
    const slipLabel = /(?:转差率?|滑差率?|slip)$/i.test(left)
    if (/(?:空载(?:时的?|的)?(?:转差率?|滑差率?)|转差率?从空载|\bno[ -]load slip)$/i.test(left) ||
      /^(?:(?:slip )?at no[ -]load|的空载转差率)/i.test(q.right) || q.symbol === 's0') {
      slipPercent(c, 'idle', q)
    } else if (/(?:额定(?:负载)?|满载)(?:时的?|的)?(?:转差率?|滑差率?)$|到(?:额定|满载)$|\b(?:rated|full[ -]load) slip$/i.test(left) ||
      /^(?:(?:slip )?at (?:rated torque|full load)|的额定转差率)/i.test(q.right) || q.symbol === 'sn') {
      slipPercent(c, 'rated', q)
    } else if (!slipLabel && (/(?:负载(?:转矩|率)?|负载(?:转矩)?(?:占|为|是|等于)额定(?:值|转矩)?的?|\bload(?: torque)?)$/i.test(left) ||
      /^(?:的?(?:额定负载|负载(?:转矩)?)|(?:of (?:the )?(?:rated|full) )?(?:load|torque)\b)/i.test(q.right))) {
      slipPercent(c, 'load', q)
    }
  }
  if (/半载|一半额定转矩|\bhalf[ -](?:load|torque)\b/i.test(c.text)) c.add('load', 50)
  if (/(?:满载|额定负载)(?:运行|工况)|\brunning at full load\b/i.test(c.text)) c.add('load', 100)
  if (/空载(?:运行|工况)|\brunning (?:at no load|unloaded)\b/i.test(c.text)) c.add('load', 0)
  // Proportionality fixes the intercept. A merely linear relationship
  // does not: it requires the no-load slip as a separate input.
  const proportional = /(?:转差率?|滑差率?)[^,;。\n]{0,15}(?:与|随)[^,;。\n]{0,12}转矩成正比|\bslip is proportional to (?:load )?torque\b/i.test(c.text)
  if (proportional || /空载(?:时)?(?:转差率?为零|无转差)/.test(c.text)) c.add('idle', 0)
  const load = c.value('load')
  if (load !== undefined && load > 0 && load < 100 && !proportional && !/线性|直线插值|\blinear(?:ly)?\b/i.test(c.text)) {
    c.incomplete('linear slip')
  }
}

export function slipMotor(input: string) {
  const c = motorConditions(input, 'slipmotor')
  c.reject(/非线性|过载|反转|负相序|逆相序|反相序|负序|\bACB\b|nonlinear|overload|reverse sequence/i,
    '只支持正相序、空载至额定的小转差稳态', 'Requires steady low slip at positive sequence, up to rated torque')
  supply(c)
  sequence(c)
  if (c.value('reverse')) c.fail('此实验固定为正相序', 'Positive sequence is fixed')
  loadAndSlip(c)
  return c.finish({ load: [0, 100], hz: [25, 75], pairs: [1, 4, true], rated: [1, 5], idle: [0, .8] })
}
