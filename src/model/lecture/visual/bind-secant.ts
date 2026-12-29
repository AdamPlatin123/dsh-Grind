import { Conditions, type Binding } from './bind-core.js'

/** The native secant lab is specifically y=x². Don't reuse its animation
 * for a generic parabola, a translated graph, or a tangent outside the curve. */
const square = /^x\s*\^\s*2(?![\da-z_]|\.\d)/i
const continuation = /^(?:[+\-*/×÷·±^|(]|加|减|乘|除|分之|的(?:平方|立方)|(?:plus|minus|times|over|divided|sin|cos|tan|log|ln)\b)/i
const lineResult = /(?:切线|割线|直线)(?:的)?(?:方程)?(?:是|为|得到)?\s*[:：]?$|(?:tangent|secant)(?: line| equation)?(?: is)?\s*:?$/i
const reading = /(?:此时|当前|读到|读数|后来|现在|最终|已经|缩小后|减半后|趋近后|中间|现在的|图上显示|currently|now|reading|after|at the limit|finally)[^,;。.!?\n]{0,14}$/i

function exactSquare(rhs: string) {
  const expression = square.exec(rhs)?.[0]
  return !!expression && !continuation.test(rhs.slice(expression.length).trimStart())
}

function checkCurve(c: Conditions, text: string) {
  let known = /平方函数|(?:the )?square function\b/i.test(text)
  const definitions = /(?<![a-z\dδΔ])(?:y\s*=\s*)?(?:[fgh]\s*\(\s*x\s*\)|y)\s*=\s*/gi
  for (const m of text.matchAll(definitions)) {
    const before = text.slice(Math.max(0, m.index - 32), m.index).trimEnd()
    if (lineResult.test(before)) continue
    const rhs = text.slice(m.index + m[0].length).trimStart()
    if (!exactSquare(rhs)) {
      c.fail('此实验仅适用 y=x²', 'This experiment requires y=x²')
    } else known = true
  }
  // A standalone square in "differentiate x² at ..." is unambiguous; a
  // square appearing as just one term in an expression is insufficient.
  for (const m of text.matchAll(/(?:^|[,;:。\n]|求|对|函数|曲线|\bdifferentiate\s+|\bderivative of\s+)\s*x\s*\^\s*2(?![a-z\d_]|\.\d)/gi)) {
    if (!continuation.test(text.slice(m.index + m[0].length).trimStart())) known = true
  }
  // A second, different function may be introduced without another "y=".
  const another = /(?:改[用成为]|换[成作]|改看|对比|比较|[与或和及]|\b(?:switch to|compare with|and|or)\b) *(?:函数|曲线)? *(?=[+-]? *\d* *x *(?:\^|的?立方|cubed)|(?:sin|cos) *\()/gi
  for (const m of text.matchAll(another)) {
    if (!exactSquare(text.slice(m.index + m[0].length))) {
      c.fail('含其他曲线，请分别演示', 'Demonstrate each curve separately')
    }
  }
  c.reject(/(?:非平方函数|不是平方函数|圆周|绝对值函数|平移后|立方函数|平方根函数|三次函数|外切线|法线方程)|\b(?:circle|square root|cubic|absolute value)\b/i,
    '曲线或所求直线与平方函数切线不符', 'Incompatible curve or line')
  return known
}

const number = String.raw`[+-]? *(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`
// The host also passes aloudOf(say): equals, exponents and parentheses
// become words or pauses. Restore only labelled pairs, never arbitrary
// adjacent numbers, and verify the resulting point against the curve.
const spokenPoint = new RegExp(String.raw`(点 *(?:[pq]\b)?|(?<![a-z])(?:[pq]|point(?: [pq])?)) *,? *(${number}) *, *(${number})(?! *, *[±+-]? *\d)(?= *(?:[。.,!?;\n]|$|处|的|上|at\b|and\b|with\b))`, 'gi')

function spokenAsFormula(text: string) {
  return text.replace(/\b([fgh]) (?:of )?x(?= *(?:等于|equals\b))/gi, '$1(x)')
    .replace(/(?<![a-z\d])([fgh]\(x\)|[xyh]) *(?:等于|equals\b) */gi, '$1=')
    .replace(/(?<![a-z\d])x *(?:的?平方(?!根)|squared\b)/gi, 'x^2')
    .replace(spokenPoint, '$1($2,$3)')
}

const coordinates = new RegExp(String.raw`\( *(${number}) *, *(${number}) *\)`, 'gi')
const scalar = /(?<![a-z\dδΔ])(x0|xp|xq|x|h0?|Δ *x0?|stepX|初始(?:横向)?间隔|切点横坐标|starting gap|anchor x) *(?:=|:|为|是|先?取|从|改为|改成|is\b|of\b|starts? (?:at|from)\b) */gi
const literal = new RegExp(`^${number}`, 'i')
const alternative = /^(?:、|,|与|或|至|到|和|~|…|–|—|(?:and|or|to)\b)\s*[±+-]?\s*[\d.]/i
const value = (s: string) => Number(s.replaceAll(' ', ''))
const close = (a: number, b: number) => Math.abs(a - b) <= 8 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))

function points(c: Conditions, text: string) {
  if (/(?:[pq]|点) *(?:=|:|在|为|是)? *\( *[^\n()]{0,32}±/i.test(text)) c.incomplete('point')
  for (const m of text.matchAll(coordinates)) {
    const before = text.slice(Math.max(0, m.index - 42), m.index).trimEnd()
    const after = text.slice(m.index + m[0].length).trimStart()
    if (reading.test(before)) continue
    const moving = /(?:动点|第二点|另一点|(?<![a-z])q)(?: *点)? *(?:(?:横坐标)?(?:是|为|从|在|初始|=|:)|(?:starts? )?at|starts? from|is at)?$/i.test(before)
    const fixed = /(?:(?<![a-z])p(?: *点)?|点(?: *[a-z])?|坐标|取|在|过|标出|标记|给定|\bat|\bpoint|\bthrough) *(?:是|为|在|=|:|is at|at|is)?$/i.test(before)
    if (!moving && !fixed && !/^(?:处|的切线|上的切线)/.test(after)) {
      if (/(?:和|与|及|、|,|或|\band|\bor)$/i.test(before) && c.value('point') !== undefined) c.incomplete('point')
      continue
    }
    const x = value(m[1]!), y = value(m[2]!)
    if (!close(x * x, y)) c.fail('给出的点不在 y=x² 上', 'The given point is off y=x²')
    else c.add(moving ? 'qx' : 'point', x)
  }
}

function assignments(c: Conditions, text: string) {
  if (/(?:Δ *x|h|stepX) *(?:≈|约为|大约|∈)/i.test(text)) c.incomplete('stepX')
  for (const m of text.matchAll(scalar)) {
    const before = text.slice(Math.max(0, m.index - 42), m.index).trimEnd()
    if (reading.test(before) || /(?:斜率|导数|纵坐标|slope|derivative)\s*[:=]$/i.test(before)) continue
    const name = m[1]!
    const gap = /^(?:h|Δ|stepX|初始|starting)/i.test(name)
    const rhs = text.slice(m.index + m[0].length)
    const digits = literal.exec(rhs)?.[0]
    if (!digits) {
      c.incomplete(gap ? 'stepX' : 'point')
      continue
    }
    const tail = rhs.slice(digits.length).trimStart()
    if (gap && /(?:极限|当|when|as)$/i.test(before) && value(digits) === 0) continue
    const q = /^xq/i.test(name) || /(?:动点|(?<![a-z])q) *(?:的)?(?:横坐标|处|在|位于|从|起始于|(?:starts? )?(?:at|from))?$/i.test(before)
    if (continuation.test(tail) || alternative.test(tail) || /^[a-zA-Z\d]/.test(tail) &&
      !/^(?:at|from|on|is|for|and|with|as|where|to|in|find|draw|towards?)\b/i.test(tail)) {
      c.fail('请指定唯一数值的切点或初始间隔', 'Specify a unique anchor and starting gap')
      continue
    }
    c.add(gap ? 'stepX' : q ? 'qx' : 'point', value(digits))
  }
  for (const m of text.matchAll(new RegExp(String.raw`(?:求|计算|find|evaluate)\s*[fg]['′]\( *(${number}) *\)`, 'gi'))) {
    c.add('point', value(m[1]!))
  }
}

function gapFor(c: Conditions, text: string, x: number) {
  const q = c.value('qx'), specified = c.value('stepX')
  if (q !== undefined) {
    if (specified === undefined) c.add('stepX', q - x)
    else if (!close(x + specified, q)) c.fail('Q 与初始横向间隔不一致', 'Q conflicts with the starting gap')
  }
  const left = /从左(?:边|侧)?|左侧靠近|位于 *P *的?左|from the left|(?:h|Δ *x) *(?:(?:→|\\to) *0 *\^?[-⁻]|< *0\b)/i.test(text)
  const right = /从右(?:边|侧)?|右侧靠近|位于 *P *的?右|from the right|(?:h|Δ *x) *(?:(?:→|\\to) *0 *\^?[+⁺]|> *0\b)/i.test(text)
  const gap = c.value('stepX')
  if (left && right || /(?:左右两侧|从两侧|both sides)/i.test(text)) {
    c.fail('一次演示只能选择一个趋近方向', 'One approach direction is required')
  } else if (gap !== undefined) {
    if (x + gap === x || (left && gap > 0) || (right && gap < 0)) {
      c.fail('割线起点须与切点不同且方向一致', 'The starting gap must be nonzero with the specified sign')
    }
  } else {
    // Initial gap only stages the animation. All nonzero gaps have the same
    // limit 2x. Start one unit away, scaled for visibility at large anchors.
    c.convention('stepX', (left ? -1 : 1) * Math.max(1, Math.abs(x) / 2))
  }
}

export function secant(input: string): Binding {
  const c = new Conditions(input)
  const text = spokenAsFormula(c.text)
  if (checkCurve(c, text)) {
    points(c, text)
    assignments(c, text)
    const x = c.value('point')
    if (x === undefined) c.incomplete('point')
    else gapFor(c, text, x)
  } else if (/(?:切线|割线|导数|secant|tangent|derivative)/i.test(text) && /\d/.test(text)) {
    c.incomplete('y=x²')
  }
  return c.finish({ point: [-100, 100], stepX: [-100, 100] })
}
