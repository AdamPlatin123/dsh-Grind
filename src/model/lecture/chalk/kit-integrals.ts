/** 积分、级数、方程第二批：换元、分部、反常积分、极坐标面积、弧长、收敛区间、一族解、沿着曲线做功。 */
import { fnOf, line, neat, num, p, range, said, swap, through } from './kit-parts.js'
import { at3 } from './kit-surface.js'
import { material, NONE, type Material } from './kit-types.js'
import type { Part } from './types.js'

const sum = (f: (x: number) => number, a: number, b: number, n = 2000): number => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3 }
const tidy = (v: number, n = 6): number => { const t = Number(v.toFixed(n)); return t === 0 ? 0 : neat(t) }
const short = (v: number): string => said(v !== 0 && (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-4) ? v.toExponential(2).replace('e+', 'e').replace('e-', 'e−') : String(Number(v.toPrecision(4))))
const fine = (f: (x: number) => number, a: number, b: number): boolean => range(61).every((i) => Number.isFinite(f(a + (b - a) * i / 60)))
const reach = (ys: readonly number[], pad = 0.15): [number, number] => { const lo = Math.min(0, ...ys), hi = Math.max(0, ...ys), h = Math.max(hi - lo, 1e-6); return [neat(lo - (lo < 0 ? h * pad : 0)), neat(hi + h * pad)] }
/** 四阶龙格库塔，往两边走，跑出框就停。 */
export const solve = (f: (x: number, y: number) => number, x0: number, y0: number, [a, b]: readonly [number, number], [lo, hi]: readonly [number, number], n = 120): [number, number][] => {
  const go = (to: number): [number, number][] => { const h = (to - x0) / n, out: [number, number][] = []; let [x, y] = [x0, y0]; for (let i = 0; i < n; i += 1) { const k1 = f(x, y), k2 = f(x + h / 2, y + h / 2 * k1), k3 = f(x + h / 2, y + h / 2 * k2), k4 = f(x + h, y + h * k3); y += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); x += h; if (!Number.isFinite(y) || y < lo || y > hi) break; out.push([x, y]) } return out }
  return [...go(a).reverse(), [x0, y0], ...go(b)]
}

export const INTEGRALS: readonly Material[] = [
  material<{ f: string; u: string; a: number; b: number }>({
    name: 'change-variable', title: ['换元：把横着的尺子拉一拉', 'Substitution: stretching the ruler'], course: 'calculus',
    cue: /换元(?:积分|法)?|凑微分|第一类换元|第二类换元|du\s*=|(?:令|设)\s*[ut]\s*=|u[- ]substitution|substitution (?:rule|method)|change of variables?/i,
    shows: 'the same area drawn twice: over x, and over u = g(x). A strip gets wider or narrower by g′(x) and its height changes to match, so its area stays',
    inputs: { f: { value: 'cos(u)', is: 'the outside, formula in u' }, u: { value: 'x^2', is: 'u as a formula in x, rising or falling all the way' }, a: num(0, -100, 100, ['x 从', 'x from'], { step: 0.1 }), b: num(1.2, -100, 100, ['x 到', 'x to'], { step: 0.1 }) }, end: 2,
    check: ({ f, u, a, b }) => { const g = fnOf(u), h = fnOf(f, 'u'), v = range(41).map((i) => g(a + (b - a) * i / 40)); return a >= b ? 'a has to be less than b' : !v.every(Number.isFinite) || !v.every((w) => Number.isFinite(h(w))) ? 'no value somewhere on this stretch' : v.slice(1).every((w, i) => w > v[i]! - 1e-12) || v.slice(1).every((w, i) => w < v[i]! + 1e-12) ? undefined : 'u turns round on this stretch: split it there first' },
    parts: ({ f, u, a, b }, z) => {
      const g = fnOf(u), h = fnOf(f, 'u'), d = (x: number): number => { const e = 1e-5; return x <= a ? (g(a + e) - g(a)) / e : (g(x + e) - g(x - e)) / (2 * e) }, top = (x: number): number => h(g(x)) * d(x), [c, e] = [g(a), g(b)], xs = range(81).map((i) => a + (b - a) * i / 80), us = range(81).map((i) => c + (e - c) * i / 80), s = a + (b - a) * 0.62, w = (b - a) * 0.09, [u1, u2] = [g(s), g(s + w)], lo = Math.min(c, e), hi = Math.max(c, e), low = swap(f, 'x', 'u')
      const strip = (from: number, to: number, run: (x: number) => number): string[] => through([[from, 0], [to, 0], ...range(7).map((i) => { const x = to + (from - to) * i / 6; return [x, run(x)] as const })])
      return [
        p('axes', 'one', { x: [neat(a - (b - a) * 0.08), neat(b + (b - a) * 0.08)], y: reach(xs.map(top)), xLabel: 'x', yLabel: '' }), p('poly', 'area1', { points: through([[a, 0], ...xs.map((x) => [x, top(x)] as const), [b, 0]]), fill: true, in: 'one' }), p('poly', 'strip1', { points: strip(s, s + w, top), fill: true, tone: 'hot', in: 'one', show: 1 }), p('text', 'n1', { x: neat(a + (b - a) * 0.3), y: neat(Math.max(0, ...xs.map(top)) * 1.02), text: z('高：f(u)·u′', 'height f(u)·u′'), tone: 'blue', in: 'one' }),
        p('axes', 'two', { x: [neat(lo - (hi - lo) * 0.08), neat(hi + (hi - lo) * 0.08)], y: reach(us.map(h)), xLabel: 'u', yLabel: '', show: 1 }), p('area', 'area2', { y: low, y2: '0', from: neat(lo), to: neat(hi), in: 'two', tone: 'green', show: 1 }), p('curve', 'c2', { y: low, from: neat(lo), to: neat(hi), in: 'two', tone: 'green', thick: true, show: 1 }), p('poly', 'strip2', { points: strip(Math.min(u1, u2), Math.max(u1, u2), h), fill: true, tone: 'hot', in: 'two', show: 1 }),
        p('read', 'lim', { is: 0, text: z('上下限', 'limits'), options: [`x: ${short(a)} → ${short(b)}${z('，', ', ')}u: ${short(c)} → ${short(e)}`], show: 1 }), p('read', 'I', { is: tidy(sum(h, c, e)), text: z('两块都是', 'both areas'), show: 2, ask: true }), p('read', 'wide', { is: 0, text: z('橙条宽', 'strip width'), options: [`${short(w)} → ${short(Math.abs(u2 - u1))}`], show: 1 }),
      ]
    },
  }),
  material<{ u: string; v: string; a: number; b: number }>({
    name: 'parts-area', title: ['分部积分：长方形拆成两块', 'Integration by parts: a rectangle in two pieces'], course: 'calculus',
    cue: /分部积分|\\int\s*u\s*\\?,?\s*dv|∫\s*u\s*dv|integration by parts/i,
    shows: 'u across and v up: the curve cuts the big rectangle into the area under it and the area beside it, so knowing one gives the other',
    inputs: { u: { value: 'x', is: 'u as a formula in x, rising' }, v: { value: 'e^x', is: 'v as a formula in x, rising' }, a: num(0, -50, 50, ['x 从', 'x from'], { step: 0.1 }), b: num(1, -50, 50, ['x 到', 'x to'], { step: 0.1 }) }, end: 2,
    check: ({ u, v, a, b }) => { const [f, g] = [fnOf(u), fnOf(v)], up = (h: (x: number) => number): boolean => range(40).every((i) => h(a + (b - a) * (i + 1) / 40) >= h(a + (b - a) * i / 40) - 1e-12); return a >= b ? 'a has to be less than b' : fine(f, a, b) && fine(g, a, b) && up(f) && up(g) && f(a) >= -1e-12 && g(a) >= -1e-12 ? undefined : 'for the picture u and v both have to rise and stay positive here' },
    parts: ({ u, v, a, b }, z) => {
      const [f, g] = [fnOf(u), fnOf(v)], pts = range(61).map((i) => { const x = a + (b - a) * i / 60; return [f(x), g(x)] as const }), [u1, v1] = pts[0]!, [u2, v2] = pts.at(-1)!, diff = (h: (x: number) => number, x: number): number => { const e = 1e-5 * Math.max(1, Math.abs(x)); return (h(x + e) - h(x - e)) / (2 * e) }, vdu = sum((x) => g(x) * diff(f, x), a, b), udv = u2 * v2 - u1 * v1 - vdu
      return [
        p('axes', 'plane', { x: [0, neat(u2 * 1.16)], y: [0, neat(v2 * 1.16)], xLabel: 'u', yLabel: 'v' }), p('poly', 'under', { points: through([[u1, 0], ...pts, [u2, 0]]), fill: true, tone: 'blue', show: 1 }), p('poly', 'beside', { points: through([[0, v1], ...pts, [0, v2]]), fill: true, tone: 'hot' }), p('poly', 'path', { points: through(pts), open: true, thick: true, tone: 'ink' }), p('poly', 'big', { points: through([[0, 0], [u2, 0], [u2, v2], [0, v2]]), dash: true, tone: 'muted' }), ...(u1 > 1e-9 && v1 > 1e-9 ? [p('poly', 'small', { points: through([[0, 0], [u1, 0], [u1, v1], [0, v1]]), tone: 'muted', dash: true })] : []),
        p('text', 'n1', { x: neat(u1 + (u2 - u1) * 0.62), y: neat(v1 * 0.5 + (v2 - v1) * 0.12), text: '∫ v du', tone: 'blue', show: 1 }), p('text', 'n2', { x: neat(u1 * 0.5 + (u2 - u1) * 0.26), y: neat(v1 + (v2 - v1) * 0.74), text: '∫ u dv', tone: 'hot' }),
        p('read', 'big', { is: tidy(u2 * v2), text: z('大长方形 uv', 'the large uv') }), ...(u1 * v1 > 1e-9 ? [p('read', 'small', { is: tidy(u1 * v1), text: z('左下小块', 'the small corner') })] : []), p('read', 'vdu', { is: tidy(vdu), text: '∫ v du', show: 1 }), p('read', 'udv', { is: tidy(udv), text: '∫ u dv', show: 2, ask: true }),
      ]
    },
  }),
  material<{ p: number; from: number; to: number }>({
    name: 'tail-area', title: ['反常积分：拖到无穷远，面积还有限吗', 'Improper integrals: does the long tail add up?'], course: 'calculus',
    cue: /反常积分|广义积分|无穷(?:限)?积分|瑕积分|p\s*[-–]?\s*(?:积分|级数)|积分.{0,8}(?:收敛|发散)|\\int_\{?\d?\}?\^\{?\\infty|improper integral|integral (?:converges|diverges)|p[- ](?:series|integral)/i,
    shows: 'the area under 1/x^p from 1 out to b, with the running total drawn below as b moves on: for p above 1 it levels off, otherwise it keeps climbing',
    inputs: { p: num(2, 0.2, 5, ['p', 'p'], { step: 0.1 }), from: num(1, 0.1, 10, ['从', 'from'], { step: 0.1, opt: true, unsaid: 1 }), to: num(6, 0.2, 1000, ['加到 b', 'up to b'], { step: 0.5, opt: true, unsaid: (v) => (v.from as number) * 6 }) },
    check: ({ from, to }) => (to <= from ? 'b has to be larger than the start' : undefined),
    parts: ({ p: k, from, to }, z) => {
      const F = (b: number): number => (Math.abs(k - 1) < 1e-9 ? Math.log(b / from) : (b ** (1 - k) - from ** (1 - k)) / (1 - k)), all = k > 1 ? from ** (1 - k) / (k - 1) : NONE, X = to * 1.25, top = from ** -k, high = Math.max(F(X), Number.isFinite(all) ? all : 0) * 1.18
      return [
        p('axes', 'up', { x: [0, neat(X)], y: [0, neat(top * 1.15)], xLabel: 'x', yLabel: '' }), p('area', 'tail', { y: `x^(-(${k}))`, y2: '0', from, to, in: 'up' }), p('curve', 'curve', { y: `x^(-(${k}))`, from: neat(Math.max(X * 1e-3, from * 0.9)), to: neat(X), thick: true, in: 'up' }), p('line', 'b', { x: to, y: 0, x2: to, y2: neat(top * 0.6), dash: true, tone: 'hot', in: 'up' }), p('text', 'nb', { x: to, y: neat(top * 0.6), text: 'b = {' + String(to) + '}', side: 'above', tone: 'hot', in: 'up' }),
        p('axes', 'low', { x: [0, neat(X)], y: [0, neat(high)], xLabel: 'b', yLabel: '' }), p('poly', 'total', { points: through(range(81).map((i) => { const b = from + (X - from) * i / 80; return [b, F(b)] as const })), open: true, thick: true, tone: 'green', in: 'low' }), ...(Number.isFinite(all) ? [p('line', 'limit', { x: 0, y: neat(all), x2: neat(X), y2: neat(all), dash: true, tone: 'ink', in: 'low' })] : []), p('dot', 'now', { x: to, y: neat(F(to)), tone: 'hot', in: 'low' }),
        p('read', 'now', { is: tidy(F(to)), text: z('到 b 为止', 'up to b') }), p('read', 'far', { is: tidy(F(1000 * from)), text: z(`到 ${short(1000 * from)}`, `up to ${short(1000 * from)}`) }), p('read', 'so', { is: k > 1 ? 0 : 1, text: z('一直加下去', 'for ever'), options: [Number.isFinite(all) ? z(`收敛到 ${short(all)}`, `it settles at ${short(all)}`) : '—', z('发散，没有头', 'it grows without end')], ask: true }),
      ]
    },
  }),
  material<{ r: string; from: number; to: number }>({
    name: 'polar-area', title: ['极坐标：一片一片的面积', 'Area in polar coordinates'], course: 'calculus',
    cue: /极坐标|心形线|玫瑰线|双纽线|阿基米德螺线|r\s*=\s*.{0,10}(?:\\cos|\\sin|cos|sin|θ|\\theta)|polar (?:coordinates?|curve|area)|cardioid|lemniscate|rose curve|archimedean spiral/i,
    shows: 'the curve drawn by a turning arm of length r(θ), and its inside cut into thin slices, each nearly a slice of a circle',
    inputs: { r: { value: '1+cos(t)', is: 'r as a formula in t, the angle in radians' }, from: num(0, -20, 50, ['角从', 'angle from'], { step: 0.1 }), to: num(2 * Math.PI, -20, 50, ['角到', 'angle to'], { step: 0.1, is: 'radians, may be "2pi"' }) }, end: 1,
    check: ({ r, from, to }) => (from >= to ? 'from has to be less than to' : to - from > 12.6 ? 'two full turns at most' : fine(fnOf(r, 't'), from, to) ? undefined : 'r has no value somewhere on this stretch'),
    parts: ({ r, from, to }, z) => {
      const f = fnOf(r, 't'), at = (t: number): [number, number] => [f(t) * Math.cos(t), f(t) * Math.sin(t)], all = range(241).map((i) => at(from + (to - from) * i / 240)), R = Math.max(...all.flat().map(Math.abs), 1e-6), n = 14, slices = range(n).map((i) => { const a = from + (to - from) * i / n, b = a + (to - from) / n, m = (a + b) / 2; return { a, b, m, r: f(m) } }), box = (k: 0 | 1): [number, number] => { const v = all.map((q) => q[k]); return [neat(Math.min(0, ...v) - R * 0.16), neat(Math.max(0, ...v) + R * 0.16)] }, pick = slices.find((one) => Math.abs(one.r) > R * 0.5) ?? slices[1]!
      const wedge = (one: (typeof slices)[number]): string[] => through([[0, 0], ...range(7).map((i) => { const t = one.a + (one.b - one.a) * i / 6; return [one.r * Math.cos(t), one.r * Math.sin(t)] as const })]), area = sum((t) => f(t) ** 2 / 2, from, to), guess = slices.reduce((s, one) => s + one.r ** 2 / 2 * (one.b - one.a), 0)
      return [
        p('axes', 'plane', { x: box(0), y: box(1), equal: true, bare: true }), ...slices.filter((one) => one !== pick && Math.abs(one.r) > R * 0.01).map((one, i) => p('poly', `s${i}`, { points: wedge(one), fill: true, tone: 'green', show: 1 })), p('poly', 'pick', { points: wedge(pick), fill: true, tone: 'hot' }), p('poly', 'path', { points: through(all), open: true, thick: true }), p('line', 'arm', { x: 0, y: 0, x2: neat(at(pick.m)[0]), y2: neat(at(pick.m)[1]), tone: 'hot', thick: true }), p('dot', 'O', { x: 0, y: 0, tone: 'ink' }),
        p('read', 'one', { is: 0, text: z('一小片', 'one slice'), options: ['½ r² dθ'] }), p('read', 'guess', { is: tidy(guess, 4), text: z(`${n} 片加起来`, `${n} slices`), show: 1 }), p('read', 'area', { is: tidy(area), text: z('面积', 'area'), show: 1, ask: true }), p('read', 'r', { is: tidy(f(from)), text: z('开头 r', 'r at the start') }),
      ]
    },
  }),
  material<{ f: string; a: number; b: number; n: number }>({
    name: 'arc-length', title: ['弧长：拿一段段直线去量', 'Arc length by short straight steps'], course: 'calculus',
    cue: /弧长(?!公式.{0,6}(?:圆|扇)|.{0,4}(?:与|和)圆心角)|曲线(?:的)?长度|弧微分|ds\s*=|第一类曲线积分|对弧长的曲线积分|arc length|length of (?:a|the) curve|line integral (?:with respect to|over) (?:arc )?length/i,
    shows: 'the curve with a chain of straight steps along it: the more steps, the closer their total gets to the true length',
    inputs: { f: { value: 'x^2/2', is: 'formula in x' }, a: num(0, -100, 100, ['从 x', 'from x'], { step: 0.5 }), b: num(3, -100, 100, ['到 x', 'to x'], { step: 0.5 }), n: num(4, 1, 24, ['几段', 'steps'], { step: 1, opt: true }) },
    check: ({ f, a, b }) => (a >= b ? 'a has to be less than b' : fine(fnOf(f), a, b) ? undefined : 'the function has no value somewhere on this stretch'),
    parts: ({ f, a, b, n }, z) => {
      const g = fnOf(f), on = (k: number): [number, number][] => range(k + 1).map((i) => { const x = a + (b - a) * i / k; return [x, g(x)] }), far = (q: readonly [number, number][]): number => q.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - q[i]![0], y - q[i]![1]), 0), steps = on(n), ys = on(60).map((q) => q[1]), h = Math.max(...ys) - Math.min(...ys), w = b - a
      return [
        p('axes', 'plane', { x: [neat(a - w * 0.08), neat(b + w * 0.1)], y: [neat(Math.min(...ys) - Math.max(h, w * 0.2) * 0.15), neat(Math.max(...ys) + Math.max(h, w * 0.2) * 0.15)], xLabel: 'x', yLabel: 'y' }), p('curve', 'graph', { y: f, from: a, to: b, thick: true }), p('poly', 'chain', { points: through(steps), open: true, tone: 'hot', thick: true }), ...(n <= 12 ? steps.map(([x, y], i) => p('dot', `d${i}`, { x: neat(x), y: neat(y), tone: 'hot' })) : []),
        p('read', 'guess', { is: tidy(far(steps), 5), text: z(`${n} 段加起来`, `${n} steps`) }), p('read', 'more', { is: tidy(far(on(n * 4)), 5), text: z(`${n * 4} 段`, `${n * 4} steps`) }), p('read', 'len', { is: tidy(far(on(4000)), 5), text: z('弧长', 'length'), ask: true }), p('read', 'ds', { is: 0, text: 'ds', options: ['√(1 + y′²) dx'] }),
      ]
    },
  }),
  material<{ term: string; R: number; c: number; x: number }>({
    name: 'series-interval', title: ['幂级数：在哪一段里加得起来', 'Where a power series adds up'], course: 'calculus',
    cue: /收敛(?:半径|区间|域)|(?<!用)幂级数|阿贝尔定理|和函数|radius of convergence|interval of convergence|power series/i,
    shows: 'the sums of the first few terms as curves: inside the interval they settle onto one curve, outside it they fly apart',
    inputs: { term: { value: 'x^n/n', is: 'the n-th term, formula in n and x' }, R: num(1, 0.01, 100, ['收敛半径', 'radius'], { step: 0.5 }), c: num(0, -100, 100, ['中心', 'centre'], { step: 0.5, opt: true, unsaid: 0 }), x: num(0.5, -100, 100, ['x', 'x'], { step: 0.05, opt: true, unsaid: (v) => (v.c as number) + (v.R as number) / 2 }) },
    parts: ({ term, R, c, x }, z) => {
      const f = at3(term.replace(/[A-Za-z_]+/g, (w) => (w === 'n' ? 'y' : w))), part = (k: number) => (s: number): number => range(k, 1).reduce((t, n) => t + f(s, n), 0), ks = [2, 5, 10, 20], X = [c - 1.45 * R, c + 1.45 * R] as const, mid = range(21).map((i) => part(20)(c - 0.85 * R + 1.7 * R * i / 20)).filter(Number.isFinite), lo = Math.min(...mid, 0), hi = Math.max(...mid, 0), h = Math.max(hi - lo, 1e-3) * 0.55, Y = [lo - h, hi + h] as const, tones = ['green', 'blue', 'violet', 'hot'] as const, runs = ks.map((k) => range(161).map((i) => { const s = X[0] + (X[1] - X[0]) * i / 160; return [s, part(k)(s)] as const }).filter(([, y]) => Number.isFinite(y) && y > Y[0] - h && y < Y[1] + h))
      const split = (q: (readonly [number, number])[]): (readonly [number, number])[][] => q.reduce<(readonly [number, number])[][]>((all, one) => { const last = all.at(-1); if (last && one[0] - last.at(-1)![0] < (X[1] - X[0]) / 100) last.push(one); else all.push([one]); return all }, [])
      return [
        p('axes', 'plane', { x: [neat(X[0]), neat(X[1])], y: [neat(Y[0]), neat(Y[1])], xLabel: 'x', yLabel: '' }), p('area', 'good', { y: String(neat(Y[1])), y2: String(neat(Y[0])), from: neat(c - R), to: neat(c + R), tone: 'green' }), ...runs.flatMap((q, i) => split(q).filter((one) => one.length > 1).map((one, j) => p('poly', `c${i}_${j}`, { points: through(one), open: true, tone: tones[i]!, ...(i === 3 ? { thick: true } : {}) }))), ...ks.map((k, i) => p('text', `n${i}`, { x: neat(X[0] + R * 0.06), y: neat(Y[1] - (Y[1] - Y[0]) * (0.06 + i * 0.09)), side: 'right', text: z(`前 ${k} 项`, `${k} terms`), tone: tones[i]! })),
        ...(x > X[0] && x < X[1] ? [p('line', 'x', { x: neat(x), y: neat(Y[0]), x2: neat(x), y2: neat(Y[1]), dash: true, tone: 'ink' })] : []), ...ks.map((k, i) => p('read', `s${i}`, { is: 0, text: z(`前 ${k} 项`, `${k} terms`), options: [short(part(k)(x))] })), p('read', 'so', { is: Math.abs(x - c) < R - 1e-9 ? 0 : Math.abs(x - c) > R + 1e-9 ? 1 : 2, text: z(`x 取 ${short(x)}`, `at x ${short(x)}`), options: z('收敛|发散|正好在端点，要单独看', 'it converges|it diverges|an end point: check it separately').split('|'), ask: true }),
      ]
    },
  }),
  material<{ f: string; starts: string[]; size: number }>({
    name: 'solution-family', title: ['微分方程：一片箭头，一族曲线', 'A differential equation: slopes and its family of solutions'], course: 'calculus',
    cue: /(?:一阶)?(?:线性)?微分方程.{0,10}(?:解|通解|特解|方向|积分曲线)|一阶线性方程|方向场|斜率场|积分曲线|(?:通解|初值条件|初始条件).{0,8}(?:微分|曲线)|可分离变量|分离变量|slope field|direction field|(?:first[- ]order|separable|linear) differential equation|general solution|initial value problem|integral curves?/i,
    shows: 'a short line at every spot for the slope the equation asks for there, and the curves that follow them: one equation, many curves, and the starting point picks one',
    inputs: { f: { value: 'x-y', is: "y′ as a formula in x and y" }, starts: { value: ['0 1', '0 -1', '0 3', '0 -2.5'], most: 6, is: 'starting points "x y"; the first one is the one asked for' }, size: num(4, 0.5, 100, ['画多大', 'how far to draw'], { step: 0.5, opt: true, unsaid: (v) => Math.max(3, ...(v.starts as string[]).flatMap((one) => one.trim().split(/\s+/).map((n) => Math.abs(Number(n)) * 1.3))) }) }, end: 1,
    check: ({ starts }) => (starts.every((one) => { const v = one.trim().split(/[,，\s]+/).map(Number); return v.length === 2 && v.every(Number.isFinite) }) ? undefined : 'write each starting point as "x y"'),
    parts: ({ f, starts, size }, z) => {
      const g = at3(f), list = starts.map((one) => one.trim().split(/[,，\s]+/).map(Number) as [number, number]), S = Math.max(size, ...list[0]!.map((v) => Math.abs(v) * 1.1)), n = 11, d = 2 * S / n, path = list.map(([x, y]) => solve(g, x, y, [-S, S], [-S, S])), marks = range(n).flatMap((i) => range(n).map((j) => { const [x, y] = [-S + (i + 0.5) * d, -S + (j + 0.5) * d], k = g(x, y), L = d * 0.36 / Math.hypot(1, k); return Number.isFinite(k) ? [x - L, y - L * k, x + L, y + L * k] as const : undefined })).filter((q) => q !== undefined), [x0, y0] = list[0]!, to = x0 + S / 2
      return [
        p('axes', 'plane', { x: [neat(-S), neat(S)], y: [neat(-S), neat(S)], xLabel: 'x', yLabel: 'y', equal: true }), ...marks.map(([x, y, x2, y2], i) => p('line', `m${i}`, { x: neat(x), y: neat(y), x2: neat(x2), y2: neat(y2), tone: 'muted', thin: true })), ...path.flatMap((q, i) => (q.length > 1 ? [p('poly', `c${i}`, { points: through(q), open: true, tone: i ? 'blue' : 'hot', thick: i === 0, show: 1 })] : [])), p('dot', 'P', { x: x0, y: y0, text: `(${short(x0)}, ${short(y0)})`, tone: 'ink' }),
        p('read', 'k', { is: tidy(g(x0, y0)), text: z('起点那里的斜率', 'slope at the start') }), p('read', 'far', { is: 0, text: z(`走到 x 是 ${short(to)}，y`, `y where x is ${short(to)}`), options: [short(tidy(solve(g, x0, y0, [x0, to], [-1e9, 1e9], 400).at(-1)![1], 5))], show: 1, ask: true }),
      ]
    },
  }),
  material<{ P: string; Q: string; xt: string; yt: string; from: number; to: number }>({
    name: 'field-along', title: ['沿着曲线做功：第二类曲线积分', 'Work along a path'], course: 'calculus',
    cue: /第二类曲线积分|对坐标的曲线积分|曲线积分.{0,10}(?:做功|路径|无关)|(?:变力|力场).{0,8}沿.{0,6}(?:曲线|路径)|P\s*dx\s*\+\s*Q\s*dy|(?:work|line integral).{0,16}(?:along|path|field)|path independen|conservative (?:vector )?field/i,
    shows: 'a field of arrows and a path through it: where the arrows push along the path the step counts for, where they push back it counts against, and the steps add up',
    inputs: { P: { value: 'y', is: 'x part of the field, formula in x and y' }, Q: { value: 'x/2', is: 'y part' }, xt: { value: '2cos(t)', is: 'x along the path, formula in t' }, yt: { value: '2sin(t)', is: 'y along the path' }, from: num(0, -50, 50, ['t 从', 't from'], { step: 0.1 }), to: num(Math.PI, -50, 50, ['t 到', 't to'], { step: 0.1, is: 'may be "pi"' }) }, end: 1,
    check: ({ xt, yt, from, to }) => (from >= to ? 'from has to be less than to' : fine(fnOf(xt, 't'), from, to) && fine(fnOf(yt, 't'), from, to) ? undefined : 'the path has no value somewhere on this range of t'),
    parts: ({ P, Q, xt, yt, from, to }, z) => {
      const [f, g, X, Y] = [at3(P), at3(Q), fnOf(xt, 't'), fnOf(yt, 't')], path = range(121).map((i) => { const t = from + (to - from) * i / 120; return [X(t), Y(t)] as const }), xs = path.map((q) => q[0]), ys = path.map((q) => q[1]), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, S = span * 0.72, n = 8, d = 2 * S / n, grid = range(n).flatMap((i) => range(n).map((j) => { const x = cx - S + (i + 0.5) * d, y = cy - S + (j + 0.5) * d; return [x, y, f(x, y), g(x, y)] as const })).filter(([, , u, v]) => Number.isFinite(u) && Number.isFinite(v)), most = Math.max(...grid.map(([, , u, v]) => Math.hypot(u, v)), 1e-9), m = 8
      const e = (to - from) * 1e-5, along = (t: number): number => f(X(t), Y(t)) * (X(t + e) - X(t - e)) / (2 * e) + g(X(t), Y(t)) * (Y(t + e) - Y(t - e)) / (2 * e), bits = range(m).map((i) => { const w = sum(along, from + (to - from) * i / m, from + (to - from) * (i + 1) / m, 200); return { pts: path.slice(Math.round(i * 120 / m), Math.round((i + 1) * 120 / m) + 1), w } }), work = sum(along, from, to), end = path.at(-1)!, back = path.at(-6)!, plus = bits.reduce((s, b) => s + Math.max(0, b.w), 0)
      const arrow = (id: string, a: readonly [number, number], b: readonly [number, number], tone: string): Part => p('arrow', id, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone, thick: true })
      return [
        p('axes', 'plane', { x: [neat(cx - S), neat(cx + S)], y: [neat(cy - S * 1.15), neat(cy + S)], xLabel: 'x', yLabel: 'y', equal: true }), ...grid.filter(([, , u, v]) => Math.hypot(u, v) > most * 0.02).map(([x, y, u, v], i) => { const k = d * 0.82 * Math.max(0.35, Math.hypot(u, v) / most) / Math.hypot(u, v); return p('arrow', `a${i}`, { x: neat(x - u * k / 2), y: neat(y - v * k / 2), x2: neat(x + u * k / 2), y2: neat(y + v * k / 2), tone: 'muted', thin: true }) }),
        p('poly', 'path', { points: through(path), open: true, thick: true, tone: 'ink' }), ...bits.map((b, i) => p('poly', `b${i}`, { points: through(b.pts), open: true, thick: true, tone: b.w >= 0 ? 'green' : 'hot', show: 1 })), arrow('way', back, end, 'ink'), p('dot', 'A', { x: neat(path[0]![0]), y: neat(path[0]![1]), tone: 'ink' }),
        line(1, cx, neat(cy - S * 1.08), z('绿的顺着推，橙的顶着推', 'green: pushed along, orange: pushed back'), true), p('read', 'plus', { is: tidy(plus, 3), text: z('顺着的', 'along'), show: 1 }), p('read', 'minus', { is: tidy(bits.reduce((s, b) => s + Math.min(0, b.w), 0), 3), text: z('顶着的', 'against'), show: 1 }), p('read', 'W', { is: tidy(work, 5), text: z('总的功', 'total work'), show: 1, ask: true }),
      ]
    },
  }),
]
