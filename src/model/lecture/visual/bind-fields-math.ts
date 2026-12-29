import { Conditions, none } from './bind-core.js'

const number = String.raw`[+-]? *(?:\d+(?:\.\d+)?|\.\d+)`
const value = (n: string) => Number(n.replaceAll(' ', ''))
const texIntegral = new RegExp(String.raw`\\int *_ *\{?(${number})\}? *\^ *\{?(${number})\}? *x *\^ *\{?2\}? *(?:\\, *)?d *x\b`, 'g')
const interval = new RegExp(String.raw`\[ *(${number}) *, *(${number}) *\]`, 'gi')
const bounds = new RegExp(String.raw`(?:从|\bfrom) *(?:x *= *)?(${number}) *(?:到|至|\bto\b) *(?:x *= *)?(${number})(?![\d.a-zπ]|\s*[+*/−-])`, 'gi')
const inequalities = new RegExp(String.raw`(?<![\d.])(${number}) *(?:≤|<=) *x *(?:≤|<=) *(${number})(?![\d.])`, 'gi')

// The native animation is hard-wired to x², including the exact integral.
// A square used as one term of a different function is not sufficient.
function square(c: Conditions) {
  const text = c.text.replace(/\bf (?:of )?x(?= *(?:等于|equals))/gi, 'f(x)')
    .replace(/(?<![a-z\d])x *(?:的?平方(?!根)|squared\b)/gi, 'x^2')
  const head = /^x *\^ *2(?![\da-z_]|\.\d)/i
  const more = /^(?:[+*/×÷·±^|(−-]|加|减|乘|除|的(?:平方|立方)|(?:plus|minus|times|over|divided|sin|cos)\b)/i
  let known = /平方函数|\bsquare function\b/i.test(text)
  for (const m of text.matchAll(/(?<![a-z\d])(?:y|[fgh] *\( *x *\)) *(?:=|等于|equals\b) */gi)) {
    const rhs = text.slice(m.index + m[0].length)
    const term = head.exec(rhs)?.[0]
    if (!term || more.test(rhs.slice(term.length).trimStart())) {
      c.fail('此实验只适用于 y=x²', 'The integrand must be x²')
    } else known = true
  }
  for (const m of text.matchAll(/(?:^|[,;。:\n]|函数|曲线|在|对|求|计算|画出|积分|\bsum of|\barea under) *x *\^ *2(?![\da-z_]|\.\d)/gi)) {
    if (!more.test(text.slice(m.index + m[0].length).trimStart())) known = true
  }
  c.reject(/不是平方函数|非平方函数|平方根函数|立方函数|\bx *\^ *3|\bcubic\b|square root/i,
    '曲线与平方函数不符', 'This is not the square function')
  return known
}

const splits = [
  /(?:等分[成为]?|均分[成为]?|平均分[成为]?|等宽分[成为]?) *([+-]? *\d+(?:\.\d+)?) *(?:份|个|段|块|小区间)/gi,
  /(?<![\da-z.+*/×÷-])([+-]?\d+(?:\.\d+)?) *(?:等分|个? *(?:等宽|等长|相等)的? *(?:矩形|区间|小区间|条带|部分)|(?:equal(?:[- ](?:width|length))?|uniform) (?:subintervals?|strips?|rectangles?|parts?))/gi,
]
function sampling(c: Conditions) {
  const zh = /(?:选取?|采用|选用|用|取|按|使用|取样点为|挪到) *(?:各|每个)?(?:小?区间的?)?(左端点?|右端点?|中点)/g
  const method = /(左端点?|右端点?|中点)(?:取样|采样|作高|做高|为高|近似|的高度|(?:的)?黎曼和|矩形法|法)/g
  for (const re of [zh, method]) {
    for (const m of c.text.matchAll(re)) c.add('sample', m[1] === '中点' ? .5 : m[1]!.startsWith('左') ? 0 : 1)
  }
  for (const m of c.text.matchAll(/\b(left|right)(?:[ -]hand)?(?:[ -]endpoints?)? (?:riemann|sum|rectangle|heights?|rule)|\b(?:at|using|take|use|sample at) (?:the )?(left|right)[ -]endpoints?\b/gi)) {
    c.add('sample', /^left$/i.test((m[1] ?? m[2])!) ? 0 : 1)
  }
  if (/\bmidpoint(?:s| (?:riemann|rule|sum|method))?\b/i.test(c.text)) c.add('sample', .5)
  for (const q of c.facts) {
    if (/(?:取样位置|采样位置|sample fraction)(?: *s)?$/i.test(q.label)) c.take('sample', '', q)
    if (q.symbol === 'n' && /(?:等分|均分|等宽|等长|equal subintervals|uniform partition)/i.test(c.text)) c.take('parts', '', q)
  }
}

function chineseCount(raw: string) {
  // Match the whole numeral. In particular, 十六等分 means 16, not 6.
  const digits = '零一二三四五六七八九'
  const n = raw.replace('两', '二')
  if (n.length === 1 && digits.includes(n)) return String(digits.indexOf(n))
  const match = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(n)
  if (!match) return raw
  return String(10 * digits.indexOf(match[1] || '一') + digits.indexOf(match[2] || '零'))
}

export function riemannSum(input: string) {
  const c = new Conditions(input.replace(texIntegral, 'y=x^2 [$1,$2]')
    .replace(/[零一二三四五六七八九十百千万两]+(?= *(?:等分|份|个等|段等))/g, chineseCount))
  const known = square(c)
  c.reject(/不等(?:分|宽|长)|非均匀|非等距|随机取样|左右端点|[左右]端点? *(?:和|与|还是|或|、) *[左右]端|左[、和或]右端|梯形法|辛普森|non.uniform|unequal|trapezoid|simpson/i,
    '只支持等宽切分和一个取样位置', 'Use equal strips and one sampling rule')
  c.reject(/(?:默认|预设|任选|default|preset).{0,16}(?:份|等分|端点|中点|strips?|endpoint)|\d+ *(?:或|、|至|~|or) *\d+ *(?:等分|份|个等|equal)/i,
    '切分和取样方式必须唯一且已知', 'A specified partition and sampling rule are required')
  for (const re of [interval, bounds, inequalities]) {
    for (const m of c.text.matchAll(re)) {
      if (value(m[1]!) !== 0) c.fail('积分下限必须为 0', 'The lower bound must be zero')
      c.add('endX', value(m[2]!))
    }
  }
  for (const re of splits) for (const m of c.text.matchAll(re)) c.add('parts', value(m[1]!))
  sampling(c)
  if (known && c.value('endX') === undefined) c.incomplete('endX')
  if (!known && ['sample', 'parts', 'endX'].some(k => c.value(k) !== undefined)) c.incomplete('y=x²')
  return c.finish({ parts: [1, 10000, true], endX: [.01, 100], sample: [0, 1] })
}

function angleText(input: string) {
  // Keep the sign and all turns; π multiples are radians, not degrees.
  return input.replace(/\\(?:d|t)?frac *\{ *([+-]? *\d*) *(?:\\pi|π) *\} *\{ *(\d+) *\}/g, '$1π/$2')
    .replace(/\\pi(?![a-z])/gi, 'π')
    .replace(/(?<![\d.])(?:(\d+(?:\.\d+)?) *)?π(?: *\/ *(\d+(?:\.\d+)?))?(?: *(?:弧度|rad(?:ians?)?\b))?/gi,
      (_, n?: string, d?: string) => Number(d) === 0 ? 'NaN°' : `${180 * Number(n ?? 1) / Number(d ?? 1)}°`)
}

export function unitSine(input: string) {
  const c = new Conditions(angleText(input))
  if (!/单位圆|正弦|最右端|\b(?:unit circle|sine|sin|(?:from|start at) the right(?:most)?)\b/i.test(c.text)) return none()
  const start = new RegExp(String.raw`(?:从|起点(?:为|是)|from|start at) *(?:点|point)? *\( *(${number}) *, *(${number}) *\)`, 'gi')
  for (const m of c.text.matchAll(start)) {
    if (value(m[1]!) !== 1 || value(m[2]!) !== 0) c.fail('本实验从 (1,0) 开始', 'The initial point is (1,0)')
  }
  c.reject(/斜面|抛射|入射角|正弦(?:信号|电压|电流|电源)|角频率|继续转|再转|正上方出发|rotate again|\b(?:projectile|inclined plane|sinusoidal signal)\b/i,
    '需要单位圆上的单一目标角', 'Specify a single target on the unit circle')
  c.reject(/从(?:圆的?)?(?:最高点|最低点|最左端|负 *x *轴|正负? *y *轴)|(?:半径|radius) *(?:为|是|=|is)? *(?!1(?:[^\d.]|$))\d|(?<!逆)顺时针为正|逆时针为负|三角形|triangle|rotate from (?:the )?(?:top|bottom|left)|NaN°/i,
    '须从单位圆的正 x 轴出发，逆时针为正', 'Start at (1,0) on the unit circle, counterclockwise positive')
  c.reject(/(?:\d|[+*/-]) *sin|sin *\(? *\d+ *[*×]? *[xθ]|sin *\(? *[xθ] *\)? *[+*/-]|sin *\^|平移|振幅为|\b(?:cos|tan)\b|cosine curve|余弦曲线/i,
    '只演示未平移或缩放的正弦', 'Only the unscaled sine is supported')
  for (const q of c.facts) {
    const label = q.label.split(/[,;。!?\n]/).at(-1)!.trim()
    if (q.dimension === '°' && /(?:从|起始角|初始角|\bfrom|\bstarting angle)$/i.test(label)) {
      c.fixed('start', '°', q, 0)
      continue
    }
    const target = q.symbol === 'θ' || /(?:转(?:到|至|过|了)?|旋转(?:到|过)?|转角|终点角度|角度|正弦|sin *\(?|\b(?:turn|rotate|turn through|rotate through|angle|theta))$/i.test(label)
    const change = c.value('angle') !== undefined && /(?:改为|换成|调到|change to)$/i.test(q.left)
    if (!target && !change) continue
    if (/^(?:°|度|degrees?\b|弧度|rad(?:ians?)?\b|\.\d)/i.test(q.right)) c.fail('角度单位冲突', 'Conflicting angle units')
    const n = c.number('angle', '°', q)
    if (n === undefined) continue
    const directions = label + ' ' + (/^(?:(?:counter[- ]?)?clockwise|顺时针|逆时针)/i.exec(q.right)?.[0] ?? '')
    const positive = /逆时针|counter[- ]?clockwise/i.test(directions)
    const negative = /顺时针|(?<!counter|counter[- ])clockwise/i.test(directions)
    if ((positive && negative) || (positive && n < 0) || (negative && q.digits.startsWith('+'))) {
      c.fail('转角符号和方向不一致', 'Angle sign disagrees with direction')
    } else c.add('angle', negative ? -Math.abs(n) : n)
  }
  return c.finish({ angle: [-1440, 1440] })
}
