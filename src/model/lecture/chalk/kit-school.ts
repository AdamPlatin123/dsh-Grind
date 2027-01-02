/** 中学数学第二批：函数的图象、直线和圆、几种曲线、图形的搬动、三角形、数数。 */
import { fnOf, neat, num, p, range, rowOf, said, through } from './kit-parts.js'
import { material, NONE, type Material } from './kit-types.js'
import type { Part } from './types.js'

const TONES = ['blue', 'hot', 'green', 'violet'] as const, RAD = Math.PI / 180
/** 分数次幂：奇数次根在负半边也有值。 */
export const powerOf = (text: string): { y: string; from: number } | undefined => {
  const m = /^\s*([-−]?\d+(?:\.\d+)?)\s*(?:\/\s*(\d+))?\s*$/.exec(text)
  if (!m) return undefined
  const top = Number(m[1]!.replace('−', '-')), low = Number(m[2] ?? 1), n = `(${top}/${low})`
  if (!Number.isInteger(top) || low === 0) return { y: `x^(${top})`, from: 1e-4 }
  return low % 2 === 0 ? { y: `x^${n}`, from: top < 0 ? 1e-4 : 0 } : { y: top % 2 === 0 ? `abs(x)^${n}` : `sign(x)*abs(x)^${n}`, from: -3 }
}
/** x 的几次方，写给人看。分数放括号里。 */
const raised = (one: string): string => { const n = said(one.trim()); return n === '1' ? 'x' : /^[−\d]+$/.test(n) ? `x^{{${one.trim()}}}`.replace('{{', '{').replace('}}', '}') : `x^(${n})` }
const two = (text: string): [number, number] => rowOf(text) as [number, number]
/** `"x+2 on [-3,0)"` 读成一段。 */
export const pieceOf = (text: string): { f: string; a: number; b: number; left: boolean; right: boolean } | undefined => {
  const m = /^(.+?)\s+on\s+([[(（])\s*([^,，]+)[,，]\s*([^)\]）]+)([\])）])\s*$/.exec(text)
  if (!m) return undefined
  const [a, b] = [Number(m[3]!.replace('−', '-')), Number(m[4]!.replace('−', '-'))]
  return Number.isFinite(a) && Number.isFinite(b) && a < b ? { f: m[1]!, a, b, left: m[2] === '[', right: m[5] === ']' } : undefined
}
/** 三个条件解一个三角形。两边和其中一边的对角可能有两个。 */
export const solveTriangle = (v: Record<'a' | 'b' | 'c' | 'A' | 'B' | 'C', number>): { a: number; b: number; c: number; A: number; B: number; C: number }[] => {
  const S = ['a', 'b', 'c'] as const, T = ['A', 'B', 'C'] as const, has = (x: number): boolean => Number.isFinite(x), sides = S.filter((k) => has(v[k])), turns = T.filter((k) => has(v[k]))
  const from = (a: number, b: number, c: number): ReturnType<typeof solveTriangle> => {
    if (!(a > 0 && b > 0 && c > 0 && a + b > c + 1e-9 && a + c > b + 1e-9 && b + c > a + 1e-9)) return []
    const turn = (x: number, y: number, w: number): number => Math.acos(Math.max(-1, Math.min(1, (y * y + w * w - x * x) / (2 * y * w)))) / RAD
    return [{ a, b, c, A: turn(a, b, c), B: turn(b, a, c), C: turn(c, a, b) }]
  }
  if (sides.length === 3) return from(v.a, v.b, v.c)
  if (turns.length >= 2 && sides.length >= 1) {
    const t = { ...v }, left = T.find((k) => !has(t[k])); if (left) t[left] = 180 - turns.reduce((s, k) => s + v[k], 0)
    const k = S.indexOf(sides[0]!), r = v[sides[0]!] / Math.sin(t[T[k]!] * RAD)
    return T.every((one) => t[one] > 0) ? from(r * Math.sin(t.A * RAD), r * Math.sin(t.B * RAD), r * Math.sin(t.C * RAD)) : []
  }
  if (sides.length === 2 && turns.length === 1) {
    const i = T.indexOf(turns[0]!), known = sides.map((k) => S.indexOf(k)), W = v[turns[0]!], third = [0, 1, 2].find((k) => !known.includes(k))!
    const build = (w: number): ReturnType<typeof solveTriangle> => { const s = [v.a, v.b, v.c]; s[third] = w; return from(s[0]!, s[1]!, s[2]!) }
    if (!known.includes(i)) { const [m, n] = known.map((k) => v[S[k]!]) as [number, number]; return build(Math.sqrt(m * m + n * n - 2 * m * n * Math.cos(W * RAD))) }
    // 一边是已知角的对边，另一边是邻边
    const near = v[S[known.find((k) => k !== i)!]!], far = v[S[i]!], d = far * far - (near * Math.sin(W * RAD)) ** 2
    if (d < -1e-9) return []
    return [...new Set([1, -1].map((s) => neat(near * Math.cos(W * RAD) + s * Math.sqrt(Math.max(0, d)))))].filter((w) => w > 1e-6).flatMap(build)
  }
  return []
}

export const SCHOOL: readonly Material[] = [
  material<{ powers: string[]; x: number }>({
    name: 'power-curves', title: ['几条幂函数放在一起比', 'Power functions side by side'], course: 'school math',
    cue: /幂函数|y\s*=\s*x\s*\^\s*\{?(?:n|a|\\alpha|α)|power functions?|x to the power/i,
    shows: 'several powers of x on one pair of axes, all through (1, 1), and a line to slide: left of 1 the order is turned round',
    inputs: { powers: { value: ['1/2', '1', '2', '3'], most: 4, is: 'the powers, such as "2", "1/3", "-1"' }, x: num(1.4, 0.1, 3, ['x', 'x'], { step: 0.1, opt: true }) },
    check: ({ powers }) => (powers.every(powerOf) ? undefined : 'write each power as a number or a fraction, such as "1/2"'),
    parts: ({ powers, x }, z) => [
      p('axes', 'plane', { x: [-3, 3.4], y: [-3, 4], xLabel: 'x', yLabel: 'y', equal: true }),
      ...powers.map((one, i) => { const { y, from } = powerOf(one)!; return p('curve', `c${i}`, { y, from, to: 3.4, thick: true, tone: TONES[i % 4] }) }),
      ...powers.map((one, i) => p('text', `n${i}`, { x: 1.35, y: -0.55 - i * 0.62, side: 'right', text: `y = ${raised(one)}`, tone: TONES[i % 4] })),
      p('dot', 'one', { x: 1, y: 1, text: '(1, 1)', tone: 'ink', side: 'right' }), p('line', 'cut', { x: 'x', y: -3, x2: 'x', y2: 4, dash: true, tone: 'muted' }),
      ...powers.flatMap((one, i) => { const { y } = powerOf(one)!; return fnOf(y)(x) <= 4 ? [p('dot', `d${i}`, { x: 'x', y, tone: TONES[i % 4], ...(i ? {} : { move: ['x'] }) })] : [] }),
      ...powers.map((one, i) => p('read', `v${i}`, { is: powerOf(one)!.y, text: raised(one), ...(i ? {} : { ask: true }) })), p('read', 'order', { is: x > 1 ? 0 : x < 1 ? 1 : 2, text: z('这里', 'here'), options: z('次数越高越大|次数越高越小|都等于 1', 'a higher power is larger|a higher power is smaller|all equal 1').split('|') }),
    ],
  }),
  material<{ f: string; a: number }>({
    name: 'odd-even', title: ['奇函数和偶函数', 'Odd and even functions'], course: 'school math',
    cue: /奇偶性|(?:奇|偶)函数|关于(?:原点|\s*y\s*轴)对称|f\(-x\)|(?:odd|even) functions?|symmetric about the (?:origin|y[- ]axis)/i,
    shows: 'the curve with the two points at a and −a joined: a level line across the y axis means even, a line through the origin means odd',
    inputs: { f: { value: 'x^3-2x', is: 'formula in x' }, a: num(1.5, 0.1, 20, ['a', 'a'], { step: 0.1, opt: true }) },
    check: ({ f, a }) => { const run = fnOf(f); return [a, -a].every((x) => Number.isFinite(run(x))) ? undefined : 'the function has no value at a or at −a: then it is neither' },
    parts: ({ f, a }, z) => {
      const run = fnOf(f), R = Math.max(2.5, a * 1.35), xs = range(41).map((i) => 0.07 + R * 0.95 * i / 40), close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-6 * Math.max(1, Math.abs(u)), good = xs.filter((x) => Number.isFinite(run(x)) || Number.isFinite(run(-x)))
      const even = good.every((x) => close(run(-x), run(x))), odd = good.every((x) => close(run(-x), -run(x))), H = Math.max(1, Math.abs(run(a)), Math.abs(run(-a)), ...[...xs, ...xs.map((x) => -x)].map((x) => Math.abs(run(x))).filter((y) => y < Math.abs(run(a)) * 4 + 4)) * 1.15
      return [
        p('axes', 'plane', { x: [-R, R], y: [neat(-H), neat(H)], xLabel: 'x', yLabel: 'y' }), p('curve', 'graph', { y: f, thick: true }), p('line', 'join', { x: '-a', y: neat(run(-a)), x2: 'a', y2: neat(run(a)), dash: true, tone: 'green' }),
        p('dot', 'P', { x: 'a', y: neat(run(a)), text: 'f(a) = {' + String(neat(run(a))) + '}', tone: 'hot', move: ['a'] }), p('dot', 'Q', { x: '-a', y: neat(run(-a)), text: 'f(−a) = {' + String(neat(run(-a))) + '}', tone: 'violet' }),
        p('read', 'type', { is: even && odd ? 2 : even ? 0 : odd ? 1 : 3, text: z('它是', 'it is'), options: z('偶函数|奇函数|又奇又偶|都不是', 'even|odd|both|neither').split('|'), ask: true }),
      ]
    },
  }),
  material<{ f: string; T: number; x: number }>({
    name: 'repeat-shift', title: ['周期：挪一段就和自己重合', 'A period: shift it and it lands on itself'], course: 'school math',
    cue: /(?:最小正)?周期(?:性|函数)|f\(x\s*\+\s*T\)|periodic functions?|\bperiod of (?:a|the) (?:function|sine|cosine|tangent)/i,
    shows: 'one period drawn heavy, the rest of the curve light, and two points one period apart that have the same height',
    inputs: { f: { value: 'sin(2x)+cos(4x)/2', is: 'formula in x' }, T: num(Math.PI, 0.1, 50, ['周期 T', 'period T'], { step: 0.01, is: 'may be "pi"' }), x: num(0.5, -50, 50, ['x', 'x'], { step: 0.1, opt: true }) },
    check: ({ f, T }) => { const run = fnOf(f); return range(60).every((i) => { const x = 0.0131 + T * i / 60, [u, v] = [run(x), run(x + T)]; return !Number.isFinite(u) || !Number.isFinite(v) || Math.abs(u - v) < 1e-3 * Math.max(1, Math.abs(u)) }) ? undefined : 'the function does not repeat after this T' },
    parts: ({ f, T, x }, z) => {
      const run = fnOf(f), s = Number.isFinite(run(x)) ? ((x % T) + T) % T : T * 0.2, ys = range(200).map((i) => run(0.01 + T * i / 200)).filter((y) => Math.abs(y) < 20), H = Math.max(0.5, ...ys.map(Math.abs)) * 1.3, small = range(5, 2).find((k) => range(40).every((i) => { const a = 0.013 + T * i / 40; return Math.abs(run(a) - run(a + T / k)) < 1e-6 }))
      return [
        p('axes', 'plane', { x: [neat(-0.6 * T), neat(2.25 * T)], y: [neat(-H * 1.3), neat(H)], xLabel: 'x', yLabel: 'y' }), p('curve', 'all', { y: f, tone: 'muted' }), p('curve', 'once', { y: f, from: 0, to: neat(T), thick: true }),
        p('dot', 'P', { x: neat(s), y: neat(run(s)), tone: 'hot' }), p('dot', 'Q', { x: neat(s + T), y: neat(run(s + T)), tone: 'hot' }), p('line', 'join', { x: neat(s), y: neat(run(s)), x2: neat(s + T), y2: neat(run(s + T)), dash: true, tone: 'hot' }),
        p('dim', 'T', { x: 0, y: neat(-H * 1.12), x2: neat(T), y2: neat(-H * 1.12), text: 'T = {T}' }),
        p('read', 'least', { is: neat(T / (small ?? 1)), text: z('最小正周期', 'smallest period'), ask: true }), p('read', 'times', { is: '2*pi/T', text: z('2π ÷ T', '2π ÷ T') }),
      ]
    },
  }),
  material<{ angle: number; other: string }>({
    name: 'unit-circle', title: ['单位圆上的正弦、余弦、正切', 'Sine, cosine and tangent on the unit circle'], course: 'school math',
    cue: /单位圆|三角函数线|诱导公式|终边|象限角|任意角|(?:正弦|余弦|正切)线|unit circle|reference angle|(?:sine|cosine) of (?:a|an|any) (?:obtuse|negative|general) angle|cofunction/i,
    shows: 'the point an angle reaches on a circle of radius 1: its height is the sine, its run the cosine, the cut on the tangent line the tangent, and a second related angle beside it',
    inputs: { angle: num(40, -360, 360, ['角（度）', 'angle (deg)'], { step: 5 }), other: { value: 'none', pick: ['none', '180-a', '180+a', '-a', '90-a', '90+a'], opt: true } },
    parts: ({ angle, other }, z) => {
      const b = { none: NONE, '180-a': 180 - angle, '180+a': 180 + angle, '-a': -angle, '90-a': 90 - angle, '90+a': 90 + angle }[other]!, t = Math.tan(angle * RAD), name = other.replace(/(\d+)/, '$1°').replace('a', 'α').replace('-', '−'), same: Readonly<Record<string, readonly [string, string]>> = { '180-a': ['sin α', '−cos α'], '180+a': ['−sin α', '−cos α'], '-a': ['−sin α', 'cos α'], '90-a': ['cos α', 'sin α'], '90+a': ['cos α', '−sin α'] }, far = Math.abs(t) < 1.45 && Math.abs(Math.cos(angle * RAD)) > 1e-6, [cx, sy] = [neat(Math.cos(angle * RAD)), neat(Math.sin(angle * RAD))]
      return [
        p('axes', 'plane', { x: [-1.65, 1.65], y: [-1.6, 1.6], equal: true, bare: true }), p('circle', 'ring', { x: 0, y: 0, r: 1, tone: 'muted' }), p('line', 'ray', { x: 0, y: 0, x2: 'cosd(angle)', y2: 'sind(angle)', tone: 'ink', thick: true }),
        ...(Math.abs(angle) >= 10 ? [p('arc', 'turn', { x: 0, y: 0, r: 0.24, from: 0, to: angle, tone: 'ink', arrow: true })] : []),
        ...(Math.abs(sy) > 0.02 ? [p('line', 'sin', { x: 'cosd(angle)', y: 0, x2: 'cosd(angle)', y2: 'sind(angle)', thick: true, tone: 'hot', ...(Math.abs(sy) > 0.3 ? { text: 'sin α' } : {}) })] : []), ...(Math.abs(cx) > 0.02 ? [p('line', 'cos', { x: 0, y: 0, x2: 'cosd(angle)', y2: 0, thick: true, tone: 'blue', ...(Math.abs(cx) > 0.3 ? { text: 'cos α' } : {}) })] : []),
        ...(far && Math.abs(t) > 0.02 ? [p('line', 'wall', { x: 1, y: -1.5, x2: 1, y2: 1.5, tone: 'muted' }), p('line', 'tan', { x: 1, y: 0, x2: 1, y2: 'tand(angle)', thick: true, tone: 'green', ...(Math.abs(t) > 0.3 ? { text: 'tan α' } : {}) }), p('line', 'on', { x: 0, y: 0, x2: 1, y2: 'tand(angle)', dash: true, tone: 'green' })] : []),
        p('dot', 'P', { x: 'cosd(angle)', y: 'sind(angle)', text: 'P', tone: 'ink' }),
        ...(Number.isFinite(b) ? [p('line', 'ray2', { x: 0, y: 0, x2: neat(Math.cos(b * RAD)), y2: neat(Math.sin(b * RAD)), dash: true, tone: 'violet' }), p('dot', 'Q', { x: neat(Math.cos(b * RAD)), y: neat(Math.sin(b * RAD)), text: 'Q', tone: 'violet' })] : []),
        p('read', 'sin', { is: 'sind(angle)', text: 'sin α', ask: true }), p('read', 'cos', { is: 'cosd(angle)', text: 'cos α' }), ...(Math.abs(cx) > 1e-9 ? [p('read', 'tan', { is: 'tand(angle)', text: 'tan α' })] : []),
        ...(Number.isFinite(b) ? [p('read', 's2', { is: 0, text: `sin(${name})`, options: [`${same[other]![0]} = ${said(neat(Number(Math.sin(b * RAD).toFixed(4))))}`] }), p('read', 'c2', { is: 0, text: `cos(${name})`, options: [`${same[other]![1]} = ${said(neat(Number(Math.cos(b * RAD).toFixed(4))))}`] })] : []),
        ...(Math.abs(cx) > 1e-9 ? [] : [p('read', 'none', { is: 0, text: 'tan α', options: [z('不存在', 'not defined')] })]),
      ]
    },
  }),
  material<{ x1: number; y1: number; x2: number; y2: number }>({
    name: 'slope-angle', title: ['直线的斜率和倾斜角', 'Slope and angle of a line'], course: 'school math',
    cue: /倾斜角|斜率(?:公式|k|与|和|是|的)|过两点.{0,6}(?:直线|斜率)|点斜式|两点式|slope of (?:a|the) line|angle of inclination|slope[- ]intercept|rise over run/i,
    shows: 'a line through two points with the steps across and up between them, and the angle it makes with the x axis',
    inputs: { x1: num(-1, -50, 50, ['x_1', 'x_1'], { step: 0.5 }), y1: num(0, -50, 50, ['y_1', 'y_1'], { step: 0.5 }), x2: num(3, -50, 50, ['x_2', 'x_2'], { step: 0.5 }), y2: num(4, -50, 50, ['y_2', 'y_2'], { step: 0.5 }) },
    check: ({ x1, y1, x2, y2 }) => (x1 === x2 && y1 === y2 ? 'the two points are the same: they do not fix a line' : undefined),
    parts: ({ x1, y1, x2, y2 }, z) => {
      const up = x1 === x2, k = (y2 - y1) / (x2 - x1), turn = up ? 90 : ((Math.atan(k) / RAD) + 180) % 180, w = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 2), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, X = [cx - w * 1.15, cx + w * 1.15] as const, Y = [Math.min(0, cy - w * 0.95), Math.max(0, cy + w * 0.95)] as const, b = y1 - k * x1, cut = -b / k, on = Number.isFinite(cut) && cut > X[0] + w * 0.1 && cut < X[1] - w * 0.3 && k !== 0, x0 = Math.min(0, X[0]), x9 = Math.max(0, X[1])
      const ends = up ? [[x1, Y[0]], [x1, Y[1]]] : [[x0, k * x0 + b], [x9, k * x9 + b]], lo = Math.min(Y[0], y1, y2), hi = Math.max(Y[1], y1, y2)
      return [
        p('axes', 'plane', { x: [neat(x0), neat(x9)], y: [neat(lo), neat(hi)], xLabel: 'x', yLabel: 'y', equal: true }), up ? p('line', 'l', { x: x1, y: neat(lo), x2: x1, y2: neat(hi), thick: true }) : p('curve', 'l', { y: `${neat(k)}*x+${neat(b)}`, thick: true }),
        ...(up || k === 0 ? [] : [p('line', 'run', { x: 'x1', y: 'y1', x2: 'x2', y2: 'y1', dash: true, tone: 'green', text: '{x2-x1}' }), p('line', 'rise', { x: 'x2', y: 'y1', x2: 'x2', y2: 'y2', dash: true, tone: 'hot', text: '{y2-y1}' })]),
        ...(on ? [p('arc', 'turn', { x: neat(cut), y: 0, r: neat(w * 0.16), from: 0, to: neat(turn), tone: 'violet' })] : []),
        p('dot', 'A', { x: 'x1', y: 'y1', text: 'A({x1}, {y1})', move: ['x1', 'y1'] }), p('dot', 'B', { x: 'x2', y: 'y2', text: 'B({x2}, {y2})', move: ['x2', 'y2'] }),
        up ? p('read', 'k', { is: 0, text: z('斜率', 'slope'), options: [z('不存在（竖直）', 'none: the line is upright')] }) : p('read', 'k', { is: '(y2-y1)/(x2-x1)', text: z('斜率 k', 'slope k'), ask: true }), p('read', 'angle', { is: neat(turn), text: z('倾斜角（度）', 'angle (deg)') }),
        ...(ends.length && !up ? [p('read', 'b', { is: neat(b), text: z('和 y 轴交在', 'crosses the y axis at') })] : []),
      ]
    },
  }),
  material<{ r1: number; r2: number; d: number }>({
    name: 'two-circles', title: ['两个圆的位置关系', 'How two circles can lie'], course: 'school math',
    cue: /两(?:个)?圆.{0,10}(?:位置|外切|内切|相交|外离|内含|公切线|公共弦)|圆心距|公共弦|公切线|two circles|common (?:chord|tangent)|circles? (?:intersect|touch)/i,
    shows: 'two circles drawn to scale with the distance between the centres under them: compare it with the sum and the difference of the radii',
    inputs: { r1: num(3, 0.1, 100, ['r_1', 'r_1'], { step: 0.5 }), r2: num(2, 0.1, 100, ['r_2', 'r_2'], { step: 0.5 }), d: num(4, 0, 200, ['圆心距', 'distance'], { step: 0.5 }) },
    parts: ({ r1, r2, d }, z) => {
      const [sum, gap] = [r1 + r2, Math.abs(r1 - r2)], eq = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9, how = eq(d, sum) ? 1 : d > sum ? 0 : eq(d, 0) && eq(gap, 0) ? 5 : eq(d, gap) ? 3 : d < gap ? 4 : 2
      const left = Math.min(-r1, d - r2), right = Math.max(r1, d + r2), R = Math.max(r1, r2), q = (d * d + r1 * r1 - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - q * q)), pad = (right - left) * 0.06
      return [
        p('space', 'sheet', { x: [neat(left - pad), neat(right + pad)], y: [neat(-R - pad * 4), neat(R + pad)], equal: true }), p('circle', 'one', { x: 0, y: 0, r: 'r1', fill: true }), p('circle', 'two', { x: 'd', y: 0, r: 'r2', tone: 'hot', fill: true }),
        ...(how === 2 ? [p('line', 'chord', { x: neat(q), y: neat(h), x2: neat(q), y2: neat(-h), tone: 'green', thick: true }), p('dot', 'A', { x: neat(q), y: neat(h), tone: 'green' }), p('dot', 'B', { x: neat(q), y: neat(-h), tone: 'green' })] : []), ...(how === 1 || how === 3 ? [p('dot', 'T', { x: how === 1 ? 'r1' : r1 > r2 ? 'r1' : '-r1', y: 0, tone: 'green' })] : []),
        p('dot', 'O1', { x: 0, y: 0, text: 'O_1' }), ...(d > 0 ? [p('dot', 'O2', { x: 'd', y: 0, text: 'O_2', tone: 'hot', move: ['d'] }), p('dim', 'gap', { x: 0, y: neat(-R - pad * 1.6), x2: 'd', y2: neat(-R - pad * 1.6), text: 'd = {d}' })] : []),
        p('read', 'how', { is: how, text: z('位置关系', 'they'), options: z('外离|外切|相交|内切|内含|重合', 'lie apart|touch outside|cross|touch inside|one inside the other|are the same').split('|'), ask: true }), p('read', 'sum', { is: 'r1+r2', text: 'r_1 + r_2' }), p('read', 'less', { is: 'abs(r1-r2)', text: '|r_1 − r_2|' }),
        ...(how < 5 ? [p('read', 'lines', { is: [4, 3, 2, 1, 0][how]!, text: z('公切线条数', 'common tangents') })] : []), ...(how === 2 ? [p('read', 'chord', { is: neat(2 * h), text: z('公共弦长', 'common chord') })] : []),
      ]
    },
  }),
  material<{ a: number; b: number; t: number }>({
    name: 'ellipse-string', title: ['椭圆：到两个点的距离加起来不变', 'The ellipse: two distances with a fixed sum'], course: 'school math',
    cue: /椭圆(?!形|曲线|积分)|长(?:半)?轴|短(?:半)?轴|焦半径|ellipses?\b|(?:major|minor) axis|sum of (?:the )?distances/i,
    shows: 'an ellipse with its two foci and a point to slide along it: the two distances change but always add up to 2a',
    inputs: { a: num(5, 0.2, 100, ['a', 'a'], { step: 0.5 }), b: num(3, 0.1, 100, ['b', 'b'], { step: 0.5 }), t: num(55, 0, 360, ['P 的位置', 'where P is'], { step: 5, opt: true }) },
    check: ({ a, b }) => (a <= b ? 'a has to be longer than b: this one has its foci on the x axis' : undefined),
    parts: ({ a, b, t }, z) => {
      const c = Math.sqrt(a * a - b * b)
      return [
        p('axes', 'plane', { x: [neat(-a * 1.18), neat(a * 1.18)], y: [neat(-b * 1.12 - a * 0.14), neat(b * 1.12 + a * 0.14)], equal: true, xLabel: 'x', yLabel: 'y' }), p('let', 'c', { is: 'sqrt(a^2-b^2)' }), p('curve', 'round', { t: [0, 2 * Math.PI], x: 'a*cos(t)', y: 'b*sin(t)', thick: true }),
        p('line', 'd1', { x: '-c', y: 0, x2: 'a*cosd(t)', y2: 'b*sind(t)', tone: 'hot' }), p('line', 'd2', { x: 'c', y: 0, x2: 'a*cosd(t)', y2: 'b*sind(t)', tone: 'green' }),
        p('dot', 'F1', { x: '-c', y: 0, text: 'F_1', side: 'below', tone: 'ink' }), p('dot', 'F2', { x: 'c', y: 0, text: 'F_2', side: 'below', tone: 'ink' }), p('dot', 'P', { x: 'a*cosd(t)', y: 'b*sind(t)', text: 'P', tone: 'violet', move: ['t'] }),
        p('read', 'p1', { is: neat(a + c * Math.cos(t * RAD)), text: '|PF_1|' }), p('read', 'p2', { is: neat(a - c * Math.cos(t * RAD)), text: '|PF_2|' }), p('read', 'sum', { is: '2*a', text: z('加起来 2a', 'together 2a'), ask: true }), p('read', 'c', { is: 'c', text: z('焦点 c', 'focus c') }), p('read', 'ecc', { is: 'c/a', text: z('离心率', 'eccentricity') }),
      ]
    },
  }),
  material<{ a: number; b: number; t: number }>({
    name: 'hyperbola', title: ['双曲线和它的渐近线', 'The hyperbola and its asymptotes'], course: 'school math',
    cue: /双曲线(?!正|余|函数|抛物)|实半轴|虚半轴|(?:双曲|焦点|渐近).{0,24}[实虚]轴|[实虚]轴(?:长|.{0,24}(?:双曲|焦点|渐近))|hyperbola|transverse axis|difference of (?:the )?distances/i,
    shows: 'both branches, the two lines they run along without touching, the box that gives those lines, and a point whose two distances always differ by 2a',
    inputs: { a: num(2, 0.1, 100, ['a', 'a'], { step: 0.5 }), b: num(1.5, 0.1, 100, ['b', 'b'], { step: 0.5 }), t: num(0.8, -1.3, 1.3, ['P 的位置', 'where P is'], { step: 0.1, opt: true }) },
    parts: ({ a, b, t }, z) => {
      const c = Math.hypot(a, b), X = Math.max(c * 1.25, a * 2.15), top = Math.acosh(X / a), T = t * Math.min(1, top / 1.4), px = a * Math.cosh(T), py = b * Math.sinh(T), H = Math.max(b * Math.sinh(top) * 0.92, X * 0.35)
      const branch = (id: string, s: number): Part => p('poly', id, { points: through(range(61).map((i) => { const u = -top + 2 * top * i / 60; return [s * a * Math.cosh(u), b * Math.sinh(u)] as const }).filter(([, y]) => Math.abs(y) <= H)), open: true, thick: true })
      return [
        p('axes', 'plane', { x: [neat(-X), neat(X)], y: [neat(-H), neat(H)], xLabel: 'x', yLabel: 'y', ...(H < X * 1.3 && H > X * 0.5 ? { equal: true } : {}) }), branch('left', -1), branch('right', 1), p('curve', 'up', { y: 'b/a*x', dash: true, tone: 'green' }), p('curve', 'down', { y: '-b/a*x', dash: true, tone: 'green' }),
        p('poly', 'frame', { points: ['-a,-b', 'a,-b', 'a,b', '-a,b'], tone: 'muted' }), p('dot', 'F1', { x: neat(-c), y: 0, text: 'F_1', side: 'below', tone: 'ink' }), p('dot', 'F2', { x: neat(c), y: 0, text: 'F_2', side: 'below', tone: 'ink' }),
        p('line', 'd1', { x: neat(-c), y: 0, x2: neat(px), y2: neat(py), tone: 'hot' }), p('line', 'd2', { x: neat(c), y: 0, x2: neat(px), y2: neat(py), tone: 'hot' }), p('dot', 'P', { x: neat(px), y: neat(py), text: 'P', tone: 'violet' }),
        p('read', 'less', { is: '2*a', text: z('两段相差 2a', 'the two differ by 2a'), ask: true }), p('read', 'c', { is: 'sqrt(a^2+b^2)', text: z('焦点 c', 'focus c') }), p('read', 'ecc', { is: 'sqrt(a^2+b^2)/a', text: z('离心率', 'eccentricity') }), p('read', 'k', { is: 'b/a', text: z('渐近线斜率', 'slope of the asymptotes') }),
      ]
    },
  }),
]
/** 一串点写成 `"x y"`。 */
export const spotsOf = (list: readonly string[]): [number, number][] => list.map(two)
