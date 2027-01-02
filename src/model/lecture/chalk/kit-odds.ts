/** 概率统计第二批：几何概型、几种离散分布、标准化、函数的分布、三种检验用的分布、最大似然、功效、两颗骰子、列联表。 */
import { fnOf, line, neat, num, p, range, rowOf, said, through } from './kit-parts.js'
import { material, NONE, type Material } from './kit-types.js'

const tidy = (v: number, n = 5): number => { const t = Number(v.toFixed(n)); return t === 0 ? 0 : neat(t) }
const short = (v: number): string => said(v !== 0 && Math.abs(v) < 1e-4 ? v.toExponential(2).replace('e-', 'e−') : String(Number(v.toPrecision(4))))
/** ln Γ。 */
const logGamma = (x: number): number => { if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x); const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let [y, s] = [x, 1.000000000190015]; const t = x + 5.5; for (const one of c) { y += 1; s += one / y } return -(t - (x + 0.5) * Math.log(t)) + Math.log(2.5066282746310005 * s / x) }
/** 不完全贝塔函数，连分式。 */
const beta = (x: number, a: number, b: number): number => {
  if (x <= 0) return 0; if (x >= 1) return 1
  if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a)
  const tiny = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < tiny) d = tiny; d = 1 / d; let h = d
  for (let m = 1; m < 300; m += 1) { let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-13) break }
  return Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) * h / a
}
/** 不完全伽马函数。 */
const gamma = (a: number, x: number): number => {
  if (x <= 0) return 0
  if (x < a + 1) { let [n, s, t] = [a, 1 / a, 1 / a]; for (let i = 0; i < 2000; i += 1) { n += 1; t *= x / n; s += t; if (Math.abs(t) < Math.abs(s) * 1e-14) break } return s * Math.exp(-x + a * Math.log(x) - logGamma(a)) }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 2000; i += 1) { const k = -i * (i - a); b += 2; d = 1 / (k * d + b || 1e-300); c = b + k / c || 1e-300; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-14) break }
  return 1 - Math.exp(-x + a * Math.log(x) - logGamma(a)) * h
}
type Shape = 'chi-square' | 't' | 'F'
export const below = (how: Shape, x: number, m: number, n: number): number => how === 'chi-square' ? gamma(m / 2, x / 2) : how === 't' ? (x < 0 ? 1 - below('t', -x, m, n) : 1 - beta(m / (m + x * x), m / 2, 0.5) / 2) : x <= 0 ? 0 : beta(m * x / (m * x + n), m / 2, n / 2)
export const dense = (how: Shape, x: number, m: number, n: number): number => how === 'chi-square' ? (x <= 0 ? 0 : Math.exp((m / 2 - 1) * Math.log(x) - x / 2 - m / 2 * Math.LN2 - logGamma(m / 2))) : how === 't' ? Math.exp(logGamma((m + 1) / 2) - logGamma(m / 2) - (m + 1) / 2 * Math.log(1 + x * x / m)) / Math.sqrt(m * Math.PI) : x <= 0 ? 0 : Math.exp(logGamma((m + n) / 2) - logGamma(m / 2) - logGamma(n / 2) + m / 2 * Math.log(m / n) + (m / 2 - 1) * Math.log(x) - (m + n) / 2 * Math.log(1 + m * x / n))
/** 左边占 q 的那个点。 */
export const cutAt = (run: (x: number) => number, q: number, lo: number, hi: number): number => { let [a, b] = [lo, hi]; while (run(b) < q && b < 1e6) b *= 2; for (let i = 0; i < 100; i += 1) { const m = (a + b) / 2; if (run(m) < q) a = m; else b = m } return (a + b) / 2 }
export const bell = (x: number): number => (x < 0 ? gamma(0.5, x * x / 2) * -0.5 + 0.5 : gamma(0.5, x * x / 2) * 0.5 + 0.5)
const pick = (n: number, k: number): number => (k < 0 || k > n ? 0 : Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1)))
type Spread = 'list' | 'poisson' | 'geometric' | 'hypergeometric'

export const ODDS: readonly Material[] = [
  material<{ T: number; a: number; b: number }>({
    name: 'meet-square', title: ['约好见面：概率就是面积', 'Meeting up: a chance as an area'], course: 'probability',
    cue: /几何概型|(?:会面|约会|相遇|见面)问题|(?:等|等候).{0,8}分钟.{0,10}(?:概率|见|碰)|geometric probability|meeting problem|romeo and juliet problem/i,
    shows: 'every pair of arrival times is a point of a square, the pairs that do meet fill a band along the diagonal, and the chance is that band over the whole square',
    inputs: { T: num(60, 1, 1440, ['一共多长时间', 'the whole time'], { step: 5, unit: 'min' }), a: num(15, 0, 1440, ['甲等多久', 'A waits'], { step: 5, unit: 'min' }), b: num(15, 0, 1440, ['乙等多久', 'B waits'], { step: 5, unit: 'min', opt: true, unsaid: (v) => v.a as number }) },
    check: ({ T, a, b }) => (a > T || b > T ? 'nobody waits longer than the whole time' : undefined),
    parts: ({ T, a, b }, z) => [
      p('axes', 'plane', { x: [0, neat(T * 1.1)], y: [0, neat(T * 1.1)], xLabel: z('甲到的时刻', 'A arrives'), yLabel: z('乙到的时刻', 'B arrives'), equal: true }), p('poly', 'all', { points: through([[0, 0], [T, 0], [T, T], [0, T]]), tone: 'muted' }), p('poly', 'meet', { points: through([[0, 0], [b, 0], [T, T - b], [T, T], [T - a, T], [0, a]]), fill: true, tone: 'green' }), p('line', 'same', { x: 0, y: 0, x2: 'T', y2: 'T', dash: true, tone: 'ink' }),
      p('text', 'n1', { x: neat(T * 0.5), y: neat(T * 0.5 + (a - b) / 2), text: z('见得到', 'they meet'), tone: 'green' }), ...(T - a > T * 0.35 ? [p('text', 'n2', { x: neat((T - a) * 0.3), y: neat(T - (T - a) * 0.28), text: z('甲先走了', 'A has left'), tone: 'muted' })] : []), ...(T - b > T * 0.35 ? [p('text', 'n3', { x: neat(T - (T - b) * 0.3), y: neat((T - b) * 0.22), text: z('乙先走了', 'B has left'), tone: 'muted' })] : []),
      p('read', 'P', { is: '1-((T-a)^2+(T-b)^2)/(2*T^2)', text: z('见到的概率', 'chance to meet'), ask: true }), p('read', 'part', { is: 0, text: z('面积', 'areas'), options: [`${short(T * T - ((T - a) ** 2 + (T - b) ** 2) / 2)} / ${short(T * T)}`] }),
    ],
  }),
  material<{ how: Spread; values: number[]; chances: number[]; rate: number; p: number; N: number; good: number; n: number; k: number }>({
    name: 'discrete-bars', title: ['离散分布：一根根柱子', 'A discrete distribution as bars'], course: 'probability',
    cue: /泊松(?!比|方程|括号|白噪)|几何分布|超几何|分布(?:列|律)|离散(?:型)?(?:随机变量|分布)|(?:数学)?期望.{0,8}(?:离散|分布列|怎么算)|poisson distribution|geometric distribution|hypergeometric|discrete (?:random variable|distribution)|probability mass function/i,
    shows: 'a bar for every value with its chance written on it, the balance point under them, and the bars that answer the question picked out',
    inputs: { how: { value: 'poisson', pick: ['list', 'poisson', 'geometric', 'hypergeometric'] }, values: { value: [0, 1, 2, 3], most: 12, opt: true, unsaid: [], need: ({ how }) => how === 'list', is: 'the values, for a list' }, chances: { value: [0.1, 0.3, 0.4, 0.2], most: 12, opt: true, unsaid: [], need: ({ how }) => how === 'list', is: 'their chances, adding up to 1' }, rate: num(3, 0.05, 30, ['平均几次 λ', 'average λ'], { step: 0.1, opt: true, need: ({ how }) => how === 'poisson' }), p: num(0.3, 0.01, 0.99, ['每次成功的概率 p', 'chance p each time'], { step: 0.05, opt: true, need: ({ how }) => how === 'geometric' }), N: num(20, 2, 500, ['一共多少个 N', 'how many in all N'], { step: 1, opt: true, need: ({ how }) => how === 'hypergeometric' }), good: num(5, 1, 500, ['其中合要求的', 'of these, good'], { step: 1, opt: true, need: ({ how }) => how === 'hypergeometric' }), n: num(4, 1, 30, ['抽几个 n', 'drawn n'], { step: 1, opt: true, need: ({ how }) => how === 'hypergeometric' }), k: num(2, 0, 200, ['问的是几', 'the value asked'], { step: 1, opt: true, unsaid: NONE }) },
    check: ({ how, values, chances, N, good, n }) => (how === 'list' ? (values.length !== chances.length || !values.length ? 'give as many chances as values' : Math.abs(chances.reduce((s, v) => s + v, 0) - 1) > 0.005 ? `the chances add up to ${neat(chances.reduce((s, v) => s + v, 0))}, not 1` : undefined) : how === 'hypergeometric' && (good > N || n > N) ? 'you cannot draw or mark more than there are' : undefined),
    parts: ({ how, values, chances, rate, p: q, N, good, n, k }, z) => {
      const mass = (x: number): number => how === 'poisson' ? Math.exp(x * Math.log(rate) - rate - logGamma(x + 1)) : how === 'geometric' ? (x < 1 ? 0 : q * (1 - q) ** (x - 1)) : pick(good, x) * pick(N - good, n - x) / pick(N, n), most = how === 'poisson' ? Math.ceil(rate + 3.2 * Math.sqrt(rate) + 1) : how === 'geometric' ? Math.min(24, Math.ceil(Math.log(0.03) / Math.log(1 - q)) + 1) : Math.min(good, n), least = how === 'hypergeometric' ? Math.max(0, n - (N - good)) : how === 'geometric' ? 1 : 0
      const all: (readonly [number, number])[] = how === 'list' ? values.map((v, i) => [v, chances[i]!] as const) : range(Math.max(1, most - least + 1), least).map((x) => [x, mass(x)] as const), mean = how === 'poisson' ? rate : how === 'geometric' ? 1 / q : how === 'hypergeometric' ? n * good / N : all.reduce((s, [v, c]) => s + v * c, 0), spread = how === 'poisson' ? rate : how === 'geometric' ? (1 - q) / q ** 2 : how === 'hypergeometric' ? (N > 1 ? n * good / N * (1 - good / N) * (N - n) / (N - 1) : 0) : all.reduce((s, [v, c]) => s + (v - mean) ** 2 * c, 0)
      const xs = all.map((one) => one[0]), lo = Math.min(...xs), hi = Math.max(...xs), step = Math.min(...[...xs].sort((a, b) => a - b).slice(1).map((v, i) => v - [...xs].sort((a, b) => a - b)[i]!), hi > lo ? hi - lo : 1), w = Math.max((hi - lo) / 60, step * 0.34), top = Math.max(...all.map((one) => one[1])), asked = Number.isFinite(k), at = asked ? (how === 'list' ? all.find(([v]) => v === k)?.[1] ?? 0 : mass(k)) : 0, upto = asked ? (how === 'list' ? all.filter(([v]) => v <= k).reduce((s, [, c]) => s + c, 0) : range(Math.floor(k) + 1).reduce((s, x) => s + mass(x), 0)) : 0
      return [
        p('axes', 'plane', { x: [neat(lo - step * 0.8), neat(hi + step * 0.8)], y: [neat(-top * 0.16), neat(top * 1.22)], xLabel: 'x', yLabel: 'P' }), ...all.map(([v, c], i) => p('poly', `b${i}`, { points: through([[v - w, 0], [v + w, 0], [v + w, c], [v - w, c]]), fill: true, tone: asked && v === k ? 'hot' : 'blue' })), ...(all.length <= 7 ? all.map(([v, c], i) => p('text', `t${i}`, { x: v, y: neat(c), side: 'above', text: short(Number(c.toFixed(3))), tone: asked && v === k ? 'hot' : 'ink' })) : []),
        p('poly', 'mid', { points: through([[mean, -top * 0.015], [mean - (hi - lo + step) * 0.022, -top * 0.085], [mean + (hi - lo + step) * 0.022, -top * 0.085]]), fill: true, tone: 'green' }), p('read', 'mean', { is: tidy(mean), text: z('平均 E', 'mean E'), ask: !asked }), p('read', 'var', { is: tidy(spread), text: z('方差', 'variance') }), ...(asked ? [p('read', 'at', { is: tidy(at), text: `P(X = ${said(k)})`, ask: true }), p('read', 'upto', { is: tidy(upto), text: `P(X ≤ ${said(k)})` })] : []),
      ]
    },
  }),
  material<{ mean: number; sd: number; x: number }>({
    name: 'z-score', title: ['标准化：离平均几个标准差', 'Standardizing: how many deviations from the mean'], course: 'probability',
    cue: /标准化(?!考试|测验|接口|组织|生产|流程)|标准正态|查(?:标准)?正态(?:分布)?表|z\s*(?:分数|值)|\(\s*x\s*[-−]\s*(?:μ|\\mu)\s*\)|z[- ]?scores?|standard normal|standardi[sz](?:e|ing) a (?:value|normal)/i,
    shows: 'one bell drawn twice: with its own numbers above, and with "how many deviations from the middle" below. The same point and the same area in both',
    inputs: { mean: num(170, -1e5, 1e5, ['平均 μ', 'mean μ'], { step: 1 }), sd: num(6, 0.001, 1e5, ['标准差 σ', 'deviation σ'], { step: 0.5 }), x: num(179, -1e5, 1e5, ['x', 'x'], { step: 1 }) }, end: 1,
    parts: ({ mean, sd, x }, z) => {
      const t = (x - mean) / sd, far = Math.max(3.4, Math.min(8, Math.abs(t) * 1.15)), s = Math.max(-far, Math.min(far, t))
      return [
        p('axes', 'own', { x: [neat(mean - far * sd), neat(mean + far * sd)], y: [0, neat(0.47 / sd)], xLabel: 'x', yLabel: '' }), p('area', 'left', { y: `exp(-((x-(${mean}))/${sd})^2/2)/(${sd}*sqrt(2*pi))`, y2: '0', from: neat(mean - far * sd), to: neat(mean + s * sd), in: 'own' }), p('curve', 'bell', { y: `exp(-((x-(${mean}))/${sd})^2/2)/(${sd}*sqrt(2*pi))`, thick: true, in: 'own' }), p('line', 'x', { x, y: 0, x2: x, y2: neat(0.42 / sd), tone: 'hot', dash: true, in: 'own' }), p('text', 'nx', { x, y: neat(0.42 / sd), text: `x = {${x}}`, side: 'above', tone: 'hot', in: 'own' }),
        p('axes', 'std', { x: [neat(-far), neat(far)], y: [0, 0.47], xLabel: 'z', yLabel: '', show: 1 }), p('area', 'left2', { y: 'exp(-x^2/2)/sqrt(2*pi)', y2: '0', from: neat(-far), to: neat(s), tone: 'green', in: 'std', show: 1 }), p('curve', 'bell2', { y: 'exp(-x^2/2)/sqrt(2*pi)', thick: true, tone: 'green', in: 'std', show: 1 }), p('line', 'z', { x: neat(s), y: 0, x2: neat(s), y2: 0.42, tone: 'hot', dash: true, in: 'std', show: 1 }), p('text', 'nz', { x: neat(s), y: 0.42, text: 'z = {' + String(tidy(t, 4)) + '}', side: 'above', tone: 'hot', in: 'std', show: 1 }),
        p('read', 'z', { is: tidy(t), text: 'z = (x − μ) / σ', show: 1, ask: true }), p('read', 'P', { is: tidy(bell(t)), text: z('左边占', 'share below'), show: 1 }), p('read', 'up', { is: tidy(1 - bell(t)), text: z('右边占', 'share above'), show: 1 }),
      ]
    },
  }),
  material<{ g: string; how: string; a: number; b: number }>({
    name: 'through-curve', title: ['随机变量过一个函数，分布变成什么样', 'What a function does to a distribution'], course: 'probability',
    cue: /随机变量(?:的)?函数(?:的)?分布|Y\s*=\s*g\s*\(\s*X\s*\)|Y\s*=\s*X\s*(?:\^|²)|(?:分布函数法|变量变换法).{0,8}(?:密度|分布)?|(?:function|transformation) of (?:a|one) random variable|density of Y|change of variable formula.{0,10}densit/i,
    shows: 'the density of X cut into ten equal shares, and where each share lands on Y: shares pressed together make the new density tall, shares stretched out make it low',
    inputs: { g: { value: 'x^2', is: 'Y as a formula in x' }, how: { value: 'uniform', pick: ['uniform', 'normal'] }, a: num(0, -100, 100, ['从（或平均 μ）', 'from (or mean μ)'], { step: 0.5 }), b: num(1, 0.01, 100, ['到（或标准差 σ）', 'to (or deviation σ)'], { step: 0.5 }) }, end: 1,
    check: ({ g, how, a, b }) => { const f = fnOf(g); return how === 'uniform' && a >= b ? 'from has to be less than to' : range(41).every((i) => Number.isFinite(f(how === 'uniform' ? a + (b - a) * (i + 0.5) / 41 : a + b * (i - 20) / 7))) ? undefined : 'the function has no value somewhere in this range' },
    parts: ({ g, how, a, b }, z) => {
      const f = fnOf(g), flat = how === 'uniform', inv = (q: number): number => flat ? a + (b - a) * q : a + b * (q < 0.5 ? -1 : 1) * cutAt((x) => bell(x), q < 0.5 ? 1 - q : q, 0, 8), lo = flat ? a : a - 3 * b, hi = flat ? b : a + 3 * b, d = (x: number): number => flat ? 1 / (b - a) : Math.exp(-(((x - a) / b) ** 2) / 2) / (b * Math.sqrt(2 * Math.PI)), cuts = [lo, ...range(9, 1).map((i) => inv(i / 10)), hi], ys = range(4000).map((i) => { const x = lo + (hi - lo) * (i + 0.5) / 4000; return [f(x), d(x) * (hi - lo) / 4000] as const }), y0 = Math.min(...ys.map((q) => q[0])), y1 = Math.max(...ys.map((q) => q[0])), W = Math.max(y1 - y0, 1e-9), m = 30, bins = range(m).map(() => 0)
      for (const [y, w] of ys) bins[Math.min(m - 1, Math.floor((y - y0) / W * m))]! += w
      const bars = bins.map((w) => w * m / W), sorted = [...bars].sort((u, v) => v - u), top = Math.min(sorted[0]!, (sorted[2] ?? sorted[0]!) * 1.5), up = d(flat ? (a + b) / 2 : a), ends = flat ? [lo, hi] as const : [a - 8 * b, a + 8 * b] as const, whole = range(8000).map((i) => { const x = ends[0] + (ends[1] - ends[0]) * (i + 0.5) / 8000; return [f(x), d(x)] as const }).filter(([y]) => Number.isFinite(y)), mean = whole.reduce((s, [y, w]) => s + y * w, 0), total = whole.reduce((s, [, w]) => s + w, 0)
      return [
        p('axes', 'X', { x: [neat(lo - (hi - lo) * 0.06), neat(hi + (hi - lo) * 0.08)], y: [0, neat(up * 1.3)], xLabel: 'x', yLabel: '' }), ...range(10).map((i) => p('poly', `s${i}`, { points: through([[cuts[i]!, 0], ...range(7).map((k) => { const x = cuts[i]! + (cuts[i + 1]! - cuts[i]!) * k / 6; return [x, d(x)] as const }), [cuts[i + 1]!, 0]]), fill: true, tone: i % 2 ? 'blue' : 'hot', in: 'X' })),
        p('axes', 'Y', { x: [neat(y0 - W * 0.06), neat(y1 + W * 0.08)], y: [0, neat(top * 1.3)], xLabel: 'y', yLabel: '', show: 1 }), ...bars.map((h, i) => (h > 1e-9 ? p('poly', `b${i}`, { points: through([[y0 + W * i / m, 0], [y0 + W * (i + 1) / m, 0], [y0 + W * (i + 1) / m, Math.min(h, top * 1.25)], [y0 + W * i / m, Math.min(h, top * 1.25)]]), fill: true, tone: 'green', in: 'Y', show: 1 }) : undefined)).filter((one) => one !== undefined),
        ...range(11).map((i) => p('dot', `c${i}`, { x: neat(f(i === 0 && !Number.isFinite(f(lo)) ? lo + (hi - lo) * 1e-6 : cuts[i]!)), y: 0, tone: i % 2 ? 'hot' : 'blue', in: 'Y', show: 1 })),
        p('read', 'share', { is: 0, text: z('两点之间都是', 'between two dots'), options: [z('一成的概率', 'a tenth of the chance')], show: 1 }), p('read', 'E', { is: tidy(mean / total, 4), text: z('Y 的平均', 'mean of Y'), show: 1, ask: true }), p('read', 'gE', { is: tidy(f(flat ? (a + b) / 2 : a), 4), text: z('平均代进去 g(E X)', 'g at the mean of X'), show: 1 }),
      ]
    },
  }),
  material<{ how: Shape; m: number; n: number; alpha: number; stat: number; tail: string }>({
    name: 'test-curves', title: ['t、卡方、F：检验用的三条曲线', 'The t, chi-square and F curves'], course: 'probability',
    cue: /卡方(?:分布|检验)|χ\s*(?:²|\^2)|\\chi|(?:^|[^a-z])t\s*(?:分布|检验)|(?:^|[^a-z])F\s*(?:分布|检验)|自由度.{0,10}(?:临界|检验|分布)|临界值|chi[- ]?squared? (?:distribution|test|curve)|t[- ](?:distribution|test)|F[- ](?:distribution|test)|critical value/i,
    shows: 'the curve for these degrees of freedom with the rejection tail shaded from the critical value on, and where your own number falls',
    inputs: { how: { value: 't', pick: ['t', 'chi-square', 'F'] }, m: num(9, 1, 200, ['自由度', 'degrees of freedom'], { step: 1 }), n: num(10, 1, 200, ['第二个自由度（F 才有）', 'second degrees of freedom (F only)'], { step: 1, opt: true, unsaid: 10, need: ({ how }) => how === 'F' }), alpha: num(5, 0.1, 50, ['显著性水平（%）', 'level (%)'], { step: 0.5, opt: true, unsaid: 5 }), stat: num(2.6, -100, 1000, ['算出来的统计量', 'your statistic'], { step: 0.1, opt: true, unsaid: NONE }), tail: { value: 'both tails', pick: ['right tail', 'both tails'], opt: true, unsaid: ({ how }) => (how === 't' ? 'both tails' : 'right tail') } },
    parts: ({ how, m, n, alpha, stat, tail }, z) => {
      const two = tail === 'both tails', a = alpha / 100, run = (x: number): number => below(how, x, m, n), hi = how === 't' ? cutAt(run, 1 - (two ? a / 2 : a), 0, 4) : cutAt(run, 1 - (two ? a / 2 : a), 0, 4), lo = two ? (how === 't' ? -hi : cutAt(run, a / 2, 0, 4)) : NONE, own = Number.isFinite(stat), near = own && Math.abs(stat) < hi * 3.5 ? Math.abs(stat) * 1.14 : 0, edge = Math.max(near, how === 't' ? Math.max(3.6, hi * 1.35) : Math.max(hi * 1.5, cutAt(run, 0.985, 0, 4))), X = [how === 't' ? -edge : 0, edge] as const, xs = range(161).map((i) => X[0] + (X[1] - X[0]) * (i + (how === 't' ? 0 : 0.5)) / 160), peak = Math.max(...xs.map((x) => dense(how, x, m, n))), top = how !== 't' && m < 3 ? Math.min(peak, 3 * dense(how, xs[16]!, m, n) + 0.05) : peak, area = (from: number, to: number): string[] => through([[from, 0], ...range(31).map((i) => { const x = from + (to - from) * i / 30; return [x, Math.min(top * 1.1, dense(how, x, m, n))] as const }), [to, 0]]), pv = own ? (how === 't' ? (two ? 2 * (1 - run(Math.abs(stat))) : 1 - run(stat)) : two ? 2 * Math.min(run(stat), 1 - run(stat)) : 1 - run(stat)) : NONE, out = own && (stat > hi || (two && stat < lo)), s = own ? Math.max(X[0], Math.min(X[1], stat)) : 0
      return [
        p('axes', 'plane', { x: [neat(X[0]), neat(X[1])], y: [0, neat(top * 1.25)], xLabel: how === 't' ? 't' : how === 'F' ? 'F' : 'χ²', yLabel: '' }), p('poly', 'right', { points: area(hi, X[1]), fill: true, tone: 'hot' }), ...(two && lo > X[0] + 1e-6 ? [p('poly', 'left', { points: area(Math.max(X[0], how === 't' ? X[0] : 1e-4), lo), fill: true, tone: 'hot' })] : []), p('poly', 'curve', { points: through(xs.map((x) => [x, dense(how, x, m, n)] as const).filter(([, y]) => y <= top * 1.2)), open: true, thick: true }),
        ...(own ? [p('line', 'own', { x: neat(s), y: 0, x2: neat(s), y2: neat(top * 0.5), tone: 'green', thick: true }), p('text', 'nown', { x: neat(s), y: neat(top * 0.5), side: 'above', text: z('算出来 ', 'yours ') + short(stat), tone: 'green' })] : []),
        p('read', 'cut', { is: tidy(hi, 4), text: two ? z('右边临界值', 'upper critical value') : z('临界值', 'critical value'), ask: !own }), ...(two ? [p('read', 'cut2', { is: tidy(lo, 4), text: z('左边临界值', 'lower critical value') })] : []), ...(own ? [p('read', 'pv', { is: tidy(pv), text: z('p 值', 'p-value'), ask: true }), p('read', 'so', { is: out ? 0 : 1, text: z('所以', 'so'), options: z('拒绝原假设|不能拒绝原假设', 'reject H₀|cannot reject H₀').split('|') })] : []),
      ]
    },
  }),
  material<{ how: string; data: number[]; guess: number; sd: number }>({
    name: 'likelihood', title: ['最大似然：哪个参数最说得通', 'Maximum likelihood'], course: 'probability',
    cue: /最大似然|极大似然|似然(?:函数|估计)|矩估计|点估计|maximum likelihood|likelihood function|method of moments|\bMLE\b/i,
    shows: 'the data, and a curve of how well every possible parameter explains them: its top is the estimate, and a guess can be slid along to compare',
    inputs: { how: { value: 'waiting time', pick: ['yes or no', 'count', 'waiting time', 'normal mean'] }, data: { value: [1.2, 0.5, 2.1, 0.9, 1.8], most: 20, is: 'the data; 1 and 0 for yes and no' }, guess: num(1.4, 0.001, 1e4, ['猜的参数', 'a guess'], { step: 0.05, opt: true, unsaid: NONE }), sd: num(1, 0.001, 1e4, ['标准差（正态才用）', 'deviation (normal only)'], { step: 0.5, opt: true, unsaid: 1, need: ({ how }) => how === 'normal mean' }) },
    check: ({ how, data }) => (how === 'yes or no' && !data.every((v) => v === 0 || v === 1) ? 'for yes or no every item has to be 1 or 0' : how === 'yes or no' && new Set(data).size < 2 ? 'with only one kind of answer the top sits at the very end' : how !== 'normal mean' && data.some((v) => v < 0) ? 'these data cannot be negative' : how !== 'normal mean' && data.every((v) => v === 0) ? 'all zeros: the estimate would be 0' : how === 'count' && !data.every(Number.isInteger) ? 'counts are whole numbers' : undefined),
    parts: ({ how, data, guess, sd }, z) => {
      const n = data.length, sum = data.reduce((s, v) => s + v, 0), m = sum / n, best = how === 'waiting time' ? 1 / m : m, log = (t: number): number => how === 'yes or no' ? (t <= 0 || t >= 1 ? -1e9 : sum * Math.log(t) + (n - sum) * Math.log(1 - t)) : how === 'count' ? (t <= 0 ? -1e9 : sum * Math.log(t) - n * t) : how === 'waiting time' ? (t <= 0 ? -1e9 : n * Math.log(t) - t * sum) : -data.reduce((s, v) => s + (v - t) ** 2, 0) / (2 * sd * sd), rel = (t: number): number => Math.exp(log(t) - log(best)), wide = how === 'normal mean' ? 3.4 * sd / Math.sqrt(n) : 0, X = how === 'yes or no' ? [0, 1] : how === 'normal mean' ? [best - wide, best + wide] : [0, best * (1 + 3.4 / Math.sqrt(Math.max(1, how === 'count' ? sum : n)))], name = { 'yes or no': 'p', count: 'λ', 'waiting time': 'λ', 'normal mean': 'μ' }[how]!, has = Number.isFinite(guess), g = Math.min(X[1]!, Math.max(X[0]!, guess))
      return [
        p('axes', 'plane', { x: X.map(neat), y: [0, 1.22], xLabel: name, yLabel: z('多说得通', 'how likely') }), p('poly', 'curve', { points: through(range(121).map((i) => { const t = X[0]! + (X[1]! - X[0]!) * i / 120; return [t, rel(t)] as const })), open: true, thick: true }), p('line', 'top', { x: neat(best), y: 0, x2: neat(best), y2: 1, dash: true, tone: 'hot' }), p('dot', 'peak', { x: neat(best), y: 1, tone: 'hot' }), ...(has ? [p('dot', 'guess', { x: neat(g), y: neat(rel(g)), tone: 'green', move: ['guess'] }), p('line', 'gl', { x: neat(g), y: 0, x2: neat(g), y2: neat(Math.max(1e-6, rel(g))), dash: true, tone: 'green' })] : []),
        p('read', 'data', { is: 0, text: z('数据', 'data'), options: [`${data.slice(0, 8).map((v) => short(v)).join(z('、', ', '))}${n > 8 ? '…' : ''}`] }), p('read', 'best', { is: tidy(best), text: z(`最说得通的 ${name}`, `best ${name}`), ask: true }), p('read', 'rule', { is: 0, text: z('也就是', 'that is'), options: [how === 'waiting time' ? z('1 ÷ 平均', '1 ÷ the mean') : how === 'yes or no' ? z('成功次数 ÷ 总数', 'successes ÷ total') : z('数据的平均', 'the mean of the data')] }), ...(has ? [p('read', 'rel', { is: tidy(rel(g)), text: z(`猜 ${short(g)} 有最高的几成`, `at ${short(g)}, share of the top`) })] : []),
      ]
    },
  }),
  material<{ mean0: number; mean1: number; sd: number; n: number; alpha: number }>({
    name: 'power-overlap', title: ['两类错误和功效', 'Two kinds of error, and power'], course: 'probability',
    cue: /(?:两类|第一类|第二类|一类|二类)错误|(?:检验(?:的)?)?功效(?!成分|性)|样本量.{0,10}(?:多大|怎么定|计算|功效|检验)|弃真|取伪|type (?:I|II|1|2) errors?|statistical power|power of (?:a|the) test|sample size (?:calculation|needed)/i,
    shows: 'the two bells for "nothing happened" and "it did", a cut between them, and the slivers on the wrong side of it: a bigger sample narrows both bells and pulls them apart',
    inputs: { mean0: num(50, -1e5, 1e5, ['原假设的平均', 'mean if nothing happened'], { step: 1 }), mean1: num(53, -1e5, 1e5, ['真的平均', 'real mean'], { step: 1 }), sd: num(10, 0.001, 1e5, ['标准差', 'deviation'], { step: 1 }), n: num(36, 1, 1e5, ['样本量 n', 'sample size n'], { step: 1 }), alpha: num(5, 0.1, 50, ['α（%，单侧）', 'α (%, one side)'], { step: 0.5, opt: true, unsaid: 5 }) },
    check: ({ mean0, mean1 }) => (mean0 === mean1 ? 'the two means are the same: there is nothing to find' : undefined),
    parts: ({ mean0, mean1, sd, n, alpha }, z) => {
      const se = sd / Math.sqrt(n), up = mean1 > mean0 ? 1 : -1, za = cutAt(bell, 1 - alpha / 100, 0, 4), cut = mean0 + up * za * se, gap = Math.abs(mean1 - mean0) / se, power = bell(gap - za), X = [Math.min(mean0, mean1) - 3.5 * se, Math.max(mean0, mean1) + 3.5 * se] as const, f = (c: number) => (x: number): number => Math.exp(-(((x - c) / se) ** 2) / 2), area = (c: number, from: number, to: number): string[] => through([[from, 0], ...range(41).map((i) => { const x = from + (to - from) * i / 40; return [x, f(c)(x)] as const }), [to, 0]]), apart = Math.max(0, (3.5 - gap) / 2), need = Math.ceil(((za + 0.8416212) * sd / Math.abs(mean1 - mean0)) ** 2)
      return [
        p('axes', 'plane', { x: [neat(X[0]), neat(X[1])], y: [0, 1.35], xLabel: z('样本平均', 'sample mean'), yLabel: '' }), p('poly', 'beta', { points: up > 0 ? area(mean1, X[0], Math.max(X[0], Math.min(X[1], cut))) : area(mean1, Math.max(X[0], Math.min(X[1], cut)), X[1]), fill: true, tone: 'violet' }), p('poly', 'alpha', { points: up > 0 ? area(mean0, Math.min(X[1], cut), X[1]) : area(mean0, X[0], Math.max(X[0], cut)), fill: true, tone: 'hot' }),
        p('poly', 'c0', { points: through(range(121).map((i) => { const x = X[0] + (X[1] - X[0]) * i / 120; return [x, f(mean0)(x)] as const })), open: true, thick: true }), p('poly', 'c1', { points: through(range(121).map((i) => { const x = X[0] + (X[1] - X[0]) * i / 120; return [x, f(mean1)(x)] as const })), open: true, thick: true, tone: 'green' }), p('line', 'cut', { x: neat(cut), y: 0, x2: neat(cut), y2: 1.18, dash: true, tone: 'ink' }),
        p('text', 'n0', { x: neat(mean0 - up * se * apart), y: 1.02, side: 'above', text: z('没变', 'no change'), tone: 'blue' }), p('text', 'n1', { x: neat(mean1 + up * se * apart), y: 1.02, side: 'above', text: z('真变了', 'it did change'), tone: 'green' }),
        p('read', 'a', { is: 'alpha', text: z('橙：冤枉它 α（%）', 'orange: false alarm α (%)') }), p('read', 'b', { is: tidy(100 * (1 - power), 3), text: z('紫：漏掉 β（%）', 'violet: missed β (%)') }), p('read', 'power', { is: tidy(100 * power, 3), text: z('功效（%）', 'power (%)'), ask: true }), p('read', 'need', { is: need, text: z('功效到 80% 要 n', 'n for 80% power') }),
      ]
    },
  }),
  material<{ how: string; k: number }>({
    name: 'two-dice', title: ['两颗骰子的 36 格', 'The 36 cells of two dice'], course: 'probability',
    cue: /(?:两|2)\s*(?:颗|个|枚)?(?:均匀的?)?骰子|骰子.{0,10}(?:两次|点数之?和|点数和)|古典概型|等可能(?:事件|的格子)?|two dice|pair of dice|(?:sum|total) of (?:the )?dice|equally likely outcomes/i,
    shows: 'all 36 equally likely pairs in a square, the sum in each cell, and the cells that fit the question coloured in: the chance is a count over 36',
    inputs: { how: { value: 'sum is', pick: ['sum is', 'sum at least', 'both the same', 'at least one is', 'differ by'] }, k: num(7, 0, 12, ['几', 'number'], { step: 1, opt: true, unsaid: 0, need: ({ how }) => how !== 'both the same' }) }, end: 1,
    parts: ({ how, k }, z) => {
      const fits = (a: number, b: number): boolean => how === 'sum is' ? a + b === k : how === 'sum at least' ? a + b >= k : how === 'both the same' ? a === b : how === 'at least one is' ? a === k || b === k : Math.abs(a - b) === k, count = range(36).filter((i) => fits(1 + (i % 6), 1 + Math.floor(i / 6))).length, diff = how === 'differ by', g = ((a: number, b: number): number => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x })(count, 36)
      return [
        p('space', 'sheet', { x: [-0.9, 6.6], y: [-0.7, 6.7] }), ...range(6, 1).flatMap((a) => [p('text', `r${a}`, { x: a - 0.5 + 0.1, y: 6.35, text: String(a), tone: 'blue' }), p('text', `c${a}`, { x: -0.3, y: 6.5 - a, text: String(a), tone: 'green' })]), p('text', 'nA', { x: -0.3, y: 6.35, text: '+', tone: 'muted' }),
        ...range(36).flatMap((i) => { const a = 1 + (i % 6), b = 1 + Math.floor(i / 6), hit = fits(a, b), at = { x: neat(a - 0.4), y: 6.5 - b, w: 0.96, h: 0.96, square: true, text: String(diff ? Math.abs(a - b) : a + b) }; return hit ? [p('box', `p${i}`, { ...at, tone: 'muted', hide: 1 }), p('box', `q${i}`, { ...at, tone: 'hot', fill: true, show: 1 })] : [p('box', `p${i}`, { ...at, tone: 'muted' })] }),
        line(0, 3.1, -0.4, z('横竖各一颗，36 格一样可能', 'one die each way, 36 equal cells')), p('text', 'say1', { x: 3.1, y: -0.4, text: z(`合要求的有 ${count} 格`, `${count} cells fit`), tone: 'ink', show: 1 }), p('read', 'P', { is: neat(count / 36), text: z('概率', 'chance'), show: 1, ask: true }), p('read', 'frac', { is: 0, text: z('也就是', 'that is'), options: [count ? `${count}/36${g > 1 ? ` = ${count / g}/${36 / g}` : ''}` : '0'], show: 1 }),
      ]
    },
  }),
  material<{ rows: string[]; names: string[]; cols: string[] }>({
    name: 'count-table', title: ['列联表：两件事有没有关系', 'A contingency table: are the two things related?'], course: 'probability',
    cue: /列联表|独立性检验|2\s*[×x]\s*2\s*(?:列联)?表|(?:期望|理论)频数|contingency table|test of independence|expected counts?|two[- ]way table/i,
    shows: 'the counts, then what they would be if the two things had nothing to do with each other, and how far apart the two tables are',
    inputs: { rows: { value: ['60 40', '30 70'], most: 4, is: 'one row of counts each, such as "60 40"' }, names: { value: ['吃药', '没吃'], en: ['treated', 'control'], most: 4, opt: true, unsaid: [], is: 'row names' }, cols: { value: ['好了', '没好'], en: ['better', 'not'], most: 4, opt: true, unsaid: [], is: 'column names' } }, end: 2,
    check: ({ rows }) => { const t = rows.map(rowOf), w = t[0]?.length ?? 0; return rows.length < 2 || w < 2 || w > 4 || t.some((r) => r.length !== w || r.some((v) => !(v >= 0))) ? 'give two to four rows with the same number of counts (two to four)' : t.some((r) => r.every((v) => v === 0)) || range(w).some((j) => t.every((r) => r[j] === 0)) ? 'a row or column is all zeros' : undefined },
    parts: ({ rows, names, cols }, z) => {
      const t = rows.map(rowOf), R = t.length, C = t[0]!.length, rs = t.map((r) => r.reduce((s, v) => s + v, 0)), cs = range(C).map((j) => t.reduce((s, r) => s + r[j]!, 0)), N = rs.reduce((s, v) => s + v, 0), ex = t.map((_, i) => range(C).map((j) => rs[i]! * cs[j]! / N)), chi = t.reduce((s, r, i) => s + r.reduce((u, v, j) => u + (v - ex[i]![j]!) ** 2 / ex[i]![j]!, 0), 0), df = (R - 1) * (C - 1), pv = 1 - below('chi-square', chi, df, 1), w = Math.min(2, 7.6 / (C + 1)), x = (j: number): number => neat(1.5 + w * (j + 0.5)), y = (i: number): number => -1.15 * i, far = (i: number, j: number): boolean => (t[i]![j]! - ex[i]![j]!) ** 2 / ex[i]![j]! > chi / (R * C)
      return [
        p('space', 'sheet', { x: [-0.3, neat(1.6 + w * (C + 1))], y: [neat(-1.15 * R - 0.95), 1.2] }), ...range(C).map((j) => p('text', `h${j}`, { x: x(j), y: 0.85, text: cols[j] ?? z(`第 ${j + 1} 列`, `col ${j + 1}`), tone: 'muted' })), p('text', 'hs', { x: x(C), y: 0.85, text: z('合计', 'total'), tone: 'muted' }), ...range(R).map((i) => p('text', `r${i}`, { x: 0.65, y: y(i), text: names[i] ?? z(`第 ${i + 1} 行`, `row ${i + 1}`), tone: 'muted' })),
        ...t.flatMap((r, i) => r.flatMap((v, j) => [p('box', `c${i}_${j}`, { x: x(j), y: y(i), w: neat(w * 0.96), h: 1.1, square: true, tone: 'muted' }), p('text', `v${i}_${j}`, { x: x(j), y: neat(y(i) + 0.24), text: String(v), tone: 'ink' }), p('text', `e${i}_${j}`, { x: x(j), y: neat(y(i) - 0.27), text: short(Number(ex[i]![j]!.toFixed(1))), tone: far(i, j) ? 'hot' : 'green', show: 1 })])), ...rs.map((v, i) => p('text', `rs${i}`, { x: x(C), y: y(i), text: String(v), tone: 'blue' })), ...cs.map((v, j) => p('text', `cs${j}`, { x: x(j), y: neat(y(R) + 0.1), text: String(v), tone: 'blue' })), p('text', 'N', { x: x(C), y: neat(y(R) + 0.1), text: String(N), tone: 'blue' }),
        p('text', 'say1', { x: neat(0.7 + w * (C + 1) / 2), y: neat(y(R) - 0.6), text: z('下面那个：没关系时该有多少', 'lower number: if they were unrelated'), tone: 'ink', show: 1 }), p('read', 'chi', { is: tidy(chi, 4), text: 'χ²', show: 2, ask: true }), p('read', 'df', { is: df, text: z('自由度', 'degrees of freedom'), show: 2 }), p('read', 'p', { is: tidy(pv), text: z('p 值', 'p-value'), show: 2 }),
      ]
    },
  }),
]
