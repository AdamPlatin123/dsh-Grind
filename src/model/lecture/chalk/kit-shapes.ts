/** 中学数学第三批：动点、参数方程、分段函数、图形的搬动、几种四边形、解三角形、数数。 */
import { fnOf, line, neat, num, p, range, said, through } from './kit-parts.js'
import { pieceOf, solveTriangle, spotsOf } from './kit-school.js'
import { material, NONE, type Material } from './kit-types.js'
import type { Part } from './types.js'

type XY = readonly [number, number]
const RAD = Math.PI / 180, TONES = ['blue', 'hot', 'green', 'violet'] as const
const pts = (list: readonly XY[]): string[] => through(list)
/** 边上的小短线：几道就是和几道的那条一样长。 */
export const ticks = (id: string, a: XY, b: XY, n: number, more: Record<string, string | number | boolean> = {}): Part[] => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(dx, dy), [ux, uy] = [dx / L, dy / L], [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h = 0.13
  return range(n).map((i) => { const s = (i - (n - 1) / 2) * 0.12, [x, y] = [mx + ux * s, my + uy * s]; return p('line', `${id}${i}`, { x: neat(x - uy * h), y: neat(y + ux * h), x2: neat(x + uy * h), y2: neat(y - ux * h), tone: 'hot', ...more }) })
}
/** 角上的小弧，几道就是和几道的那个一样大。直角画小方块。 */
export const corner = (id: string, at: XY, a: XY, b: XY, n: number, more: Record<string, string | number | boolean> = {}): Part[] => {
  const turn = (q: XY): number => Math.atan2(q[1] - at[1], q[0] - at[0]) / RAD; let [u, v] = [turn(a), turn(b)]; if (((v - u) % 360 + 360) % 360 > 180) [u, v] = [v, u]; v = u + ((v - u) % 360 + 360) % 360
  if (Math.abs(v - u - 90) < 0.01) { const s = 0.24, on = (d: number, k = s): XY => [at[0] + k * Math.cos(d * RAD), at[1] + k * Math.sin(d * RAD)]; return [p('poly', `${id}0`, { points: pts([on(u), on(u + 45, s * Math.SQRT2), on(v)]), open: true, tone: 'hot', ...more })] }
  return range(n).map((i) => p('arc', `${id}${i}`, { x: neat(at[0]), y: neat(at[1]), r: 0.4 + i * 0.1, from: neat(u), to: neat(v), tone: 'hot', ...more }))
}
/** 算式写给人看：平方、立方写成小字，减号用真的。 */
export const pretty = (f: string): string => f.replace(/\*/g, '').replace(/\^(\d)/g, (_, d: string) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!).replace(/-/g, '−')
/** 杨辉三角第 n 行。 */
const rowAt = (n: number): number[] => range(n + 1).reduce<number[]>((row, k) => [...row, k ? Math.round(row[k - 1]! * (n - k + 1) / k) : 1], [])

export const SHAPES: readonly Material[] = [
  material<{ how: string; d: number; k: number }>({
    name: 'moving-point', title: ['动点的轨迹', 'The path of a point that keeps a rule'], course: 'school math',
    cue: /动点(?:的)?(?:方程|问题|轨迹)?|轨迹(?:的)?(?:方程|问题|是什么|图形)|点的(?:集合|轨迹)|阿波罗尼斯|垂直平分线.{0,8}(?:距离|上的点|轨迹)|(?:到|与).{0,10}距离(?:相等|之比|的比)|\blocus\b|loci\b|Apollonius|equidistant/i,
    shows: 'a few points that keep the rule, with their two distances drawn, and then the whole path they lie on: a line, a circle or a parabola',
    inputs: { how: { value: 'same distance from two points', pick: ['same distance from two points', 'distances in a ratio', 'same distance from a point and a line', 'middle of a chord point'] }, d: num(4, 0.5, 50, ['两个定点（点和线）相距', 'distance between the fixed things'], { step: 0.5 }), k: num(2, 0.1, 10, ['比 |PA| : |PB|', 'ratio |PA| : |PB|'], { step: 0.1, opt: true, unsaid: 2, need: (v) => v.how === 'distances in a ratio' }) }, end: 2,
    check: ({ how, k }) => (how === 'distances in a ratio' && Math.abs(k - 1) < 0.05 ? 'with a ratio of 1 it is the line half way between: use "same distance from two points"' : undefined),
    parts: ({ how, d, k }, z) => {
      const u = d / 4, which = ['same distance from two points', 'distances in a ratio', 'same distance from a point and a line', 'middle of a chord point'].indexOf(how), A: XY = [-d / 2, 0], B: XY = [d / 2, 0]
      // 阿波罗尼斯圆：圆心、半径按比例算
      const q = k * k, cx = (d / 2) * (q + 1) / (q - 1), r = Math.abs(k * d / (q - 1)), mid = d * 0.5
      const on = (i: number): XY => which === 0 ? [0, (i - 1.5) * 1.5 * u] : which === 1 ? [cx + r * Math.cos((35 + i * 95) * RAD), r * Math.sin((35 + i * 95) * RAD)] : which === 2 ? [(i - 1.5) * 2.1 * u, ((i - 1.5) * 2.1 * u) ** 2 / (2 * d)] : [d / 2 + mid / 2 * Math.cos((20 + i * 90) * RAD), mid / 2 * Math.sin((20 + i * 90) * RAD)]
      const spots = range(4).map(on), box: readonly [number, number, number, number] = which === 1 ? [Math.min(A[0], cx - r) - u, Math.max(B[0], cx + r) + u, -Math.max(r, u) * 1.25, Math.max(r, u) * 1.25] : which === 2 ? [-4.2 * u, 4.2 * u, -d / 2 - 0.6 * u, 3.1 * u] : which === 3 ? [-d / 2 - 0.5 * u, d + 0.6 * u, -d / 2 - 0.6 * u, d / 2 + 0.6 * u] : [-d / 2 - 1.2 * u, d / 2 + 1.2 * u, -3 * u, 3 * u]
      const foot = (s: XY): XY => which === 2 ? [s[0], -d / 2] : B, path = which === 0 ? p('line', 'path', { x: 0, y: neat(-2.9 * u), x2: 0, y2: neat(2.9 * u), thick: true, tone: 'green', show: 2 }) : which === 1 ? p('circle', 'path', { x: neat(cx), y: 0, r: neat(r), tone: 'green', show: 2 }) : which === 2 ? p('curve', 'path', { y: `x^2/${neat(2 * d)}`, from: neat(-4 * u), to: neat(4 * u), thick: true, tone: 'green', show: 2 }) : p('circle', 'path', { x: neat(d / 2), y: 0, r: neat(mid / 2), tone: 'green', show: 2 })
      return [
        p('space', 'sheet', { x: [neat(box[0]), neat(box[1])], y: [neat(box[2]), neat(box[3])], equal: true }),
        ...(which === 2 ? [p('dot', 'F', { x: 0, y: neat(d / 2), text: 'F', tone: 'ink' }), p('line', 'l', { x: neat(-4 * u), y: neat(-d / 2), x2: neat(4 * u), y2: neat(-d / 2), tone: 'ink' }), p('text', 'nl', { x: neat(3.6 * u), y: neat(-d / 2), text: 'l', side: 'above', tone: 'ink' })] : which === 3 ? [p('circle', 'ring', { x: 0, y: 0, r: neat(mid), tone: 'muted' }), p('dot', 'A', { x: neat(d), y: 0, text: 'A', tone: 'ink' })] : [p('dot', 'A', { x: neat(A[0]), y: 0, text: 'A', tone: 'ink' }), p('dot', 'B', { x: neat(B[0]), y: 0, text: 'B', tone: 'ink' })]),
        ...spots.flatMap((s, i) => { const show = i ? 1 : 0, last = { show, ...(i ? { hide: 2 } : {}) }, to = foot(s), from: XY = which === 2 ? [0, d / 2] : A
          if (which === 3) { const Q: XY = [2 * s[0] - d, 2 * s[1]]; return [p('line', `a${i}`, { x: neat(d), y: 0, x2: neat(Q[0]), y2: neat(Q[1]), tone: 'muted', ...last }), p('dot', `q${i}`, { x: neat(Q[0]), y: neat(Q[1]), tone: 'muted', ...last }), p('dot', `p${i}`, { x: neat(s[0]), y: neat(s[1]), tone: 'hot', show, ...(i ? {} : { text: 'P' }) })] }
          return [p('line', `a${i}`, { x: neat(from[0]), y: neat(from[1]), x2: neat(s[0]), y2: neat(s[1]), tone: 'blue', ...last }), p('line', `b${i}`, { x: neat(s[0]), y: neat(s[1]), x2: neat(to[0]), y2: neat(to[1]), tone: 'violet', ...last }), p('dot', `p${i}`, { x: neat(s[0]), y: neat(s[1]), tone: 'hot', show, ...(i ? {} : { text: 'P' }) })] }),
        path, p('read', 'path', { is: which, text: z('轨迹是', 'the path is'), options: z('线段 AB 的垂直平分线|一个圆|一条抛物线|一个小一半的圆', 'the line half way between|a circle|a parabola|a circle half as large').split('|'), show: 2, ask: true }),
        ...(which === 1 ? [p('read', 'r', { is: neat(r), text: z('圆的半径', 'radius'), show: 2 })] : which === 2 ? [p('read', 'p', { is: 'd', text: 'p', show: 2 })] : []),
      ]
    },
  }),
  material<{ xt: string; yt: string; from: number; to: number; t: number }>({
    name: 'param-curve', title: ['参数方程：t 走到哪，点就在哪', 'A parametric curve, point by point'], course: 'school math',
    cue: /参数方程|参数曲线|摆线|旋轮线|消(?:去)?参(?:数)?|parametric (?:equation|curve)|cycloid|eliminate the parameter/i,
    shows: 'a few values of t in a table, the points they give, then the curve through them with an arrow for the way t runs',
    inputs: { xt: { value: '3cos(t)', is: 'x as a formula in t' }, yt: { value: '2sin(t)', is: 'y as a formula in t' }, from: num(0, -100, 100, ['t 从', 't from'], { step: 0.1 }), to: num(2 * Math.PI, -100, 100, ['t 到', 't to'], { step: 0.1, is: 'may be "2pi"' }), t: num(1, -100, 100, ['t', 't'], { step: 0.05, opt: true, unsaid: NONE }) }, end: 2,
    check: ({ from, to, xt, yt }) => (from >= to ? 'from has to be less than to' : range(9).every((i) => [xt, yt].every((f) => Number.isFinite(fnOf(f, 't')(from + (to - from) * i / 8)))) ? undefined : 'x or y has no value somewhere on this range of t'),
    parts: ({ xt, yt, from, to, t }, z) => {
      const X = fnOf(xt, 't'), Y = fnOf(yt, 't'), now = Number.isFinite(t) ? Math.min(to, Math.max(from, t)) : neat(from + (to - from) * 0.16), all = range(121).map((i) => { const s = from + (to - from) * i / 120; return [X(s), Y(s)] as const }), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6), pad = span * 0.14, some = range(5).map((i) => from + (to - from) * i / 6), short = (v: number): string => said(Number(v.toFixed(2)) + 0), pi = (v: number): string => { const k = v / Math.PI, n = [1, 2, 3, 4, 6].find((m) => Math.abs(k * m - Math.round(k * m)) < 1e-9); if (v === 0 || !n) return short(v); const m = Math.round(k * n); return `${m === 1 ? '' : m === -1 ? '−' : said(m)}π${n > 1 ? '/' + String(n) : ''}` }
      return [
        p('space', 'table', { x: [0, 9], y: [-0.2, 2.9], ratio: 0.3 }), ...['t', 'x', 'y'].flatMap((name, j) => [p('text', `h${j}`, { x: 0.5, y: 2.4 - j, text: name, tone: 'muted', in: 'table' }), ...some.map((s, i) => p('text', `c${j}_${i}`, { x: 1.9 + i * 1.65, y: 2.4 - j, text: j === 0 ? pi(s) : short(j === 1 ? X(s) : Y(s)), tone: j === 0 ? 'hot' : 'ink', in: 'table' }))]),
        p('axes', 'plane', { x: [neat(Math.min(0, ...xs) - pad), neat(Math.max(0, ...xs) + pad)], y: [neat(Math.min(0, ...ys) - pad), neat(Math.max(0, ...ys) + pad)], xLabel: 'x', yLabel: 'y', ...(Math.max(...ys) - Math.min(...ys) > span * 0.35 && Math.max(...xs) - Math.min(...xs) > span * 0.45 ? { equal: true } : {}) }),
        p('curve', 'path', { t: [from, to], x: xt, y: yt, thick: true, show: 2, in: 'plane' }), ...some.map((s, i) => p('dot', `d${i}`, { x: neat(X(s)), y: neat(Y(s)), tone: 'hot', show: 1, in: 'plane' })),
        p('arrow', 'way', { x: neat(X(now)), y: neat(Y(now)), x2: neat(X(now) + (X(now + (to - from) * 1e-4) - X(now)) / Math.max(1e-12, Math.hypot(X(now + (to - from) * 1e-4) - X(now), Y(now + (to - from) * 1e-4) - Y(now))) * span * 0.2), y2: neat(Y(now) + (Y(now + (to - from) * 1e-4) - Y(now)) / Math.max(1e-12, Math.hypot(X(now + (to - from) * 1e-4) - X(now), Y(now + (to - from) * 1e-4) - Y(now))) * span * 0.2), tone: 'green', show: 2, in: 'plane' }), p('dot', 'P', { x: neat(X(now)), y: neat(Y(now)), tone: 'green', show: 2, in: 'plane' }),
        p('read', 't', { is: neat(now), text: 't', show: 2 }), p('read', 'x', { is: neat(X(now)), text: 'x', show: 2, ask: true }), p('read', 'y', { is: neat(Y(now)), text: 'y', show: 2 }),
      ]
    },
  }),
  material<{ pieces: string[]; x: number }>({
    name: 'piecewise', title: ['分段函数：一段一个规矩', 'A function given in pieces'], course: 'school math',
    cue: /分段函数|绝对值函数|\|x[^|]{0,6}\|.{0,8}(?:图[象像]|函数)|取整函数|阶梯函数|(?:在|于).{0,8}(?:间断|断开)|piecewise|absolute value function|step function|jump discontinuity/i,
    shows: 'each piece over its own stretch of x, a full dot where an end belongs to it and an empty one where it does not, and which rule the chosen x uses',
    inputs: { pieces: { value: ['-x on [-3,0)', 'x^2 on [0,2)', '3 on [2,4]'], most: 5, is: 'pieces as "x+2 on [-3,0)": round bracket when the end is left out' }, x: num(1.5, -100, 100, ['x', 'x'], { step: 0.25, opt: true, unsaid: NONE }) },
    check: ({ pieces }) => { const list = pieces.map(pieceOf); if (!list.every(Boolean)) return 'write each piece as "x+2 on [-3,0)"'; return list.every((one, i) => i === 0 || one!.a >= list[i - 1]!.b - 1e-9) ? undefined : 'put the pieces in order from left to right without overlaps' },
    parts: ({ pieces, x }, z) => {
      const list = pieces.map((one) => pieceOf(one)!), run = list.map((one) => fnOf(one.f)), ends = list.flatMap((one, i) => [[one.a, run[i]!(one.a), one.left], [one.b, run[i]!(one.b), one.right]] as [number, number, boolean][]).filter(([, y]) => Number.isFinite(y)), ys = list.flatMap((one, i) => range(41).map((k) => run[i]!(one.a + (one.b - one.a) * k / 40))).filter(Number.isFinite), lo = Math.min(0, ...ys), hi = Math.max(0, ...ys), pad = Math.max(1, hi - lo) * 0.2, [A, B] = [list[0]!.a, list.at(-1)!.b], w = (B - A) * 0.08
      const own = (v: number): number => list.findIndex((one) => (v > one.a || (one.left && v === one.a)) && (v < one.b || (one.right && v === one.b))), here = Number.isFinite(x) ? own(x) : -1, joins = list.slice(1).map((one, i) => [one.a === list[i]!.b, run[i]!(one.a), run[i + 1]!(one.a)] as const), broken = joins.filter(([meet, u, v]) => meet && Math.abs(u - v) > 1e-9).length
      const solid = ends.filter(([a, y, on], i) => !ends.some(([c, y2, on2], j) => j !== i && c === a && Math.abs(y2 - y) < 1e-9 && (on2 && !on))).filter(([a, y], i, all) => all.findIndex(([c, y2]) => c === a && Math.abs(y2 - y) < 1e-9) === i)
      return [
        p('axes', 'plane', { x: [neat(Math.min(0, A) - w), neat(Math.max(0, B) + w)], y: [neat(lo - pad), neat(hi + pad)], xLabel: 'x', yLabel: 'y' }), ...list.map((one, i) => p('curve', `c${i}`, { y: one.f, from: one.a, to: one.b, thick: true, tone: TONES[i % 4] })),
        ...solid.map(([a, y, on], i) => p('dot', `e${i}`, { x: a, y: neat(y), hollow: !on, tone: 'ink' })), ...(here >= 0 ? [p('line', 'cut', { x: 'x', y: 0, x2: 'x', y2: neat(run[here]!(x)), dash: true, tone: 'muted' }), p('dot', 'P', { x: 'x', y: neat(run[here]!(x)), tone: 'hot', move: ['x'] })] : []),
        ...list.map((one, i) => p('read', `r${i}`, { is: 0, text: z('第', 'piece ') + String(i + 1) + z('段', ''), options: [`${pretty(one.f)}${z('，', ', ')}${said(one.a)} ${one.left ? '≤' : '<'} x ${one.right ? '≤' : '<'} ${said(one.b)}`] })), ...(here >= 0 ? [p('read', 'y', { is: neat(run[here]!(x)), text: `f(${said(x)})`, ask: true })] : []), ...(joins.length ? [p('read', 'gaps', { is: broken, text: z('断开', 'jumps') })] : []),
      ]
    },
  }),
  material<{ points: string[]; how: string; dx: number; dy: number; angle: number; axis: string }>({
    name: 'move-shape', title: ['平移、旋转、翻折', 'Shift, turn and flip'], course: 'school math',
    cue: /(?:图形|三角形|(?<![节结顶支交])点)(?!.{0,8}绕.{0,6}轴).{0,8}(?:平移|旋转|翻折|对折)|轴对称|中心对称|对称轴.{0,8}(?:图形|折|翻)|平移(?:变换|、|后)|旋转(?:变换|后|中心|角)|(?:translation|rotation|reflection) of (?:a|the) (?:shape|figure|triangle|point)|line of symmetry|reflect(?:ed)? (?:in|across|over)/i,
    shows: 'a shape on a grid and where it lands after a shift, a turn about a point or a flip over a line, with a line from each corner to its new place',
    inputs: { points: { value: ['1 1', '4 1', '2 3'], most: 6, is: 'corners as "x y"' }, how: { value: 'rotate', pick: ['translate', 'rotate', 'reflect'] }, dx: num(-5, -50, 50, ['右移', 'right by'], { step: 1, opt: true, unsaid: 0, need: (v) => v.how === 'translate' }), dy: num(-2, -50, 50, ['上移', 'up by'], { step: 1, opt: true, unsaid: 0, need: (v) => v.how === 'translate' }), angle: num(90, -360, 360, ['转多少度（逆时针）', 'turn by (deg, anticlockwise)'], { step: 15, opt: true, unsaid: 90, need: (v) => v.how === 'rotate' }), axis: { value: 'y axis', pick: ['x axis', 'y axis', 'y = x', 'y = -x'], opt: true, unsaid: 'y axis', need: (v: Record<string, unknown>) => v.how === 'reflect' } }, end: 1,
    check: ({ points }) => (spotsOf(points).every((q) => q.length === 2 && q.every(Number.isFinite)) && points.length >= 2 ? undefined : 'write each corner as "x y"'),
    parts: ({ points, how, dx, dy, angle, axis }, z) => {
      const from = spotsOf(points), go = ([x, y]: XY): XY => how === 'translate' ? [x + dx, y + dy] : how === 'rotate' ? [x * Math.cos(angle * RAD) - y * Math.sin(angle * RAD), x * Math.sin(angle * RAD) + y * Math.cos(angle * RAD)] : axis === 'x axis' ? [x, -y] : axis === 'y axis' ? [-x, y] : axis === 'y = x' ? [y, x] : [-y, -x], to = from.map(go).map(([x, y]) => [neat(x), neat(y)] as const), every = [...from, ...to, [0, 0] as const], R = Math.max(2, ...every.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) * 1.25
      const names = 'ABCDEF', c = (list: readonly XY[]): XY => [list.reduce((s, q) => s + q[0], 0) / list.length, list.reduce((s, q) => s + q[1], 0) / list.length], out = (list: readonly XY[], i: number): Record<string, number | string> => { const m = c(list), [x, y] = list[i]!; return { x, y, side: Math.abs(x - m[0]) > Math.abs(y - m[1]) * 1.2 ? (x > m[0] ? 'right' : 'left') : y > m[1] ? 'above' : 'below' } }
      const lines: Readonly<Record<string, readonly [XY, XY]>> = { 'x axis': [[-R, 0], [R, 0]], 'y axis': [[0, -R], [0, R]], 'y = x': [[-R, -R], [R, R]], 'y = -x': [[-R, R], [R, -R]] }, mirror = lines[axis]!
      return [
        p('axes', 'plane', { x: [neat(-R), neat(R)], y: [neat(-R), neat(R)], xLabel: 'x', yLabel: 'y', equal: true }), p('poly', 'old', { points: pts(from), fill: true, ...(from.length === 2 ? { open: true } : {}) }), ...from.map((_, i) => p('text', `n${i}`, { ...out(from, i), text: names[i]!, tone: 'blue' })),
        ...(how === 'reflect' ? [p('line', 'mirror', { x: neat(mirror[0][0]), y: neat(mirror[0][1]), x2: neat(mirror[1][0]), y2: neat(mirror[1][1]), thick: true, dash: true, tone: 'green' })] : how === 'rotate' ? [p('dot', 'O', { x: 0, y: 0, text: 'O', tone: 'green', side: 'below' })] : []),
        p('poly', 'new', { points: pts(to), fill: true, tone: 'hot', show: 1, ...(from.length === 2 ? { open: true } : {}) }), ...to.map((_, i) => p('text', `m${i}`, { ...out(to, i), text: `${names[i]!}′`, tone: 'hot', show: 1 })),
        ...(how === 'rotate' ? (Math.abs(angle) >= 1 ? [p('arc', 'way', { x: 0, y: 0, r: neat(Math.hypot(...from[0]!)), from: neat(Math.atan2(from[0]![1], from[0]![0]) / RAD), to: neat(Math.atan2(from[0]![1], from[0]![0]) / RAD + angle), dash: true, arrow: true, tone: 'green', show: 1 })] : []) : from.flatMap((q, i) => (Math.hypot(q[0] - to[i]![0], q[1] - to[i]![1]) < 0.05 ? [] : [p('line', `w${i}`, { x: q[0], y: q[1], x2: to[i]![0], y2: to[i]![1], dash: true, tone: 'muted', show: 1 })]))),
        ...to.slice(0, 3).map((q, i) => p('read', `p${i}`, { is: 0, text: `${names[i]!}(${said(from[i]![0])}, ${said(from[i]![1])}) → ${names[i]!}′`, options: [`(${said(Number(q[0].toFixed(3)))}, ${said(Number(q[1].toFixed(3)))})`], show: 1 })),
      ]
    },
  }),
  material<{ focus: string }>({
    name: 'quad-family', title: ['平行四边形、矩形、菱形、正方形', 'The parallelogram family'], course: 'school math',
    cue: /平行四边形|矩形.{0,8}(?:判定|性质|对角线|是)|菱形|(?:特殊)?四边形.{0,8}(?:关系|判定|性质)|正方形.{0,6}(?:判定|性质)|parallelogram|rhomb(?:us|i)|special quadrilaterals?|properties of (?:a )?(?:rectangle|square)/i,
    shows: 'a parallelogram at the top, a rectangle and a rhombus under it and the square at the bottom, with the one thing you have to add written on every arrow, diagonals drawn in',
    inputs: { focus: { value: 'rhombus', pick: ['parallelogram', 'rectangle', 'rhombus', 'square'] } }, end: 2,
    parts: ({ focus }, z) => {
      const shape: Readonly<Record<string, readonly [XY, readonly XY[], readonly [string, string]]>> = { parallelogram: [[0, 5], [[-1.3, -0.6], [0.8, -0.6], [1.3, 0.6], [-0.8, 0.6]], ['平行四边形', 'parallelogram']], rectangle: [[-2.9, 2.3], [[-1.05, -0.6], [1.05, -0.6], [1.05, 0.6], [-1.05, 0.6]], ['矩形', 'rectangle']], rhombus: [[2.9, 2.3], [[0, -0.75], [1.05, 0], [0, 0.75], [-1.05, 0]], ['菱形', 'rhombus']], square: [[0, -0.5], [[-0.65, -0.65], [0.65, -0.65], [0.65, 0.65], [-0.65, 0.65]], ['正方形', 'square']] }, ids = Object.keys(shape)
      const at = (k: string, i: number): XY => { const [[x, y], q] = shape[k]!; return [x + q[i]![0], y + q[i]![1]] }
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [-2, 6] }), ...ids.flatMap((k) => [p('poly', k, { points: pts(range(4).map((i) => at(k, i))), fill: true, tone: k === focus ? 'hot' : 'blue' }), p('text', `n${k}`, { x: shape[k]![0][0], y: shape[k]![0][1] - (k === 'rhombus' ? 0.78 : 0.68), side: 'below', text: z(...shape[k]![2]), tone: k === focus ? 'hot' : 'blue' }), ...[0, 1].map((i) => p('line', `g${k}${i}`, { x: neat(at(k, i)[0]), y: neat(at(k, i)[1]), x2: neat(at(k, i + 2)[0]), y2: neat(at(k, i + 2)[1]), tone: 'green', dash: true, show: 2 }))]),
        ...([['a', -1.5, 4.4, -2.5, 3.2], ['b', 1.5, 4.4, 2.5, 3.25], ['c', -2.3, 0.95, -0.95, -0.1], ['d', 2.3, 0.7, 0.95, -0.1]] as const).map(([id, x, y, x2, y2]) => p('arrow', id, { x, y, x2, y2, tone: 'ink', show: 1 })),
        p('text', 'ta', { x: -2.15, y: 3.95, side: 'left', text: z('有一个直角', 'right angle'), show: 1, tone: 'ink' }), p('text', 'tb', { x: 2.15, y: 3.95, side: 'right', text: z('邻边相等', 'equal sides'), show: 1, tone: 'ink' }), p('text', 'tc', { x: -1.8, y: 0.25, side: 'left', text: z('邻边相等', 'equal sides'), show: 1, tone: 'ink' }), p('text', 'td', { x: 1.8, y: 0.25, side: 'right', text: z('有一个直角', 'right angle'), show: 1, tone: 'ink' }),
        p('read', 'cross', { is: ids.indexOf(focus), text: z('对角线', 'its diagonals'), options: z('互相平分|互相平分，而且一样长|互相平分，而且垂直|平分、一样长、还垂直', 'cut each other in half|halve each other, equally long|halve each other at a right angle|halved, equal and at a right angle').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<Record<'a' | 'b' | 'c' | 'A' | 'B' | 'C', number>>({
    name: 'solve-triangle', title: ['解三角形：正弦定理和余弦定理', 'Solving a triangle'], course: 'school math',
    cue: /解三角形|(?:正弦|余弦)定理|外接圆半径.{0,8}(?:正弦|sin)|\\frac\{a\}\{\\sin|law of (?:sines|cosines)|(?:sine|cosine) rule|solv(?:e|ing) (?:a|the) triangle|ambiguous case/i,
    shows: 'the triangle that fits the three given sides or angles, drawn to scale, with every other side and angle worked out; when two triangles fit, both are drawn',
    inputs: { a: num(NONE, 0.01, 1e4, ['a', 'a'], { step: 0.5, opt: true }), b: num(5, 0.01, 1e4, ['b', 'b'], { step: 0.5, opt: true, unsaid: NONE }), c: num(8, 0.01, 1e4, ['c', 'c'], { step: 0.5, opt: true, unsaid: NONE }), A: num(60, 0.1, 179.9, ['角 A（度）', 'angle A (deg)'], { step: 1, opt: true, unsaid: NONE }), B: num(NONE, 0.1, 179.9, ['角 B（度）', 'angle B (deg)'], { step: 1, opt: true }), C: num(NONE, 0.1, 179.9, ['角 C（度）', 'angle C (deg)'], { step: 1, opt: true }) },
    check: (v) => { const given = Object.values(v).filter((x) => Number.isFinite(x)).length; return given !== 3 ? 'it needs exactly three of a, b, c, A, B, C, at least one of them a side' : solveTriangle(v).length ? undefined : 'no triangle fits these three' },
    parts: (v, z) => {
      const all = solveTriangle(v), one = all[0]!, other = all[1], spot = (t: typeof one): XY[] => [[0, 0], [t.c, 0], [t.b * Math.cos(t.A * RAD), t.b * Math.sin(t.A * RAD)]], P = spot(one), Q = other ? spot(other) : [], every = [...P, ...Q], w = Math.max(...every.map((q) => q[0])) - Math.min(...every.map((q) => q[0])), h = Math.max(...every.map((q) => q[1])), pad = Math.max(w, h) * 0.16, keys = ['a', 'b', 'c', 'A', 'B', 'C'] as const, mid = (i: number, j: number): XY => [(P[i]![0] + P[j]![0]) / 2, (P[i]![1] + P[j]![1]) / 2], given = (k: (typeof keys)[number]): boolean => Number.isFinite(v[k])
      const say = (k: 'a' | 'b' | 'c'): string => (given(k) ? `${k} = {${neat(one[k])}}` : k), half = P[2]![0]
      return [
        p('space', 'sheet', { x: [neat(Math.min(...every.map((q) => q[0])) - pad), neat(Math.max(...every.map((q) => q[0])) + pad)], y: [neat(-pad), neat(h + pad * 0.8)], equal: true }), p('poly', 'tri', { points: pts(P), fill: true }),
        ...(other ? [p('poly', 'tri2', { points: pts(Q), dash: true, tone: 'hot' }), p('text', 'n2', { x: neat(Q[1]![0]), y: 0, side: 'below', text: 'B′', tone: 'hot' })] : []),
        p('text', 'nA', { x: 0, y: 0, text: 'A', side: 'left', tone: 'ink' }), p('text', 'nB', { x: neat(one.c), y: 0, text: 'B', side: 'right', tone: 'ink' }), p('text', 'nC', { x: neat(half), y: neat(P[2]![1]), text: 'C', side: 'above', tone: 'ink' }),
        p('text', 'sa', { x: neat(mid(1, 2)[0]), y: neat(mid(1, 2)[1]), text: say('a'), side: 'right', tone: given('a') ? 'blue' : 'muted' }), p('text', 'sb', { x: neat(mid(0, 2)[0]), y: neat(mid(0, 2)[1]), text: say('b'), side: 'left', tone: given('b') ? 'blue' : 'muted' }), p('text', 'sc', { x: neat(one.c / 2), y: 0, text: say('c'), side: 'below', tone: given('c') ? 'blue' : 'muted' }),
        ...keys.filter((k) => !given(k)).map((k, i) => p('read', k, { is: neat(one[k]), text: k === k.toUpperCase() ? z(`角 ${k}`, `angle ${k}`) : k, ...(i ? {} : { ask: true }) })), ...(other ? [p('read', 'also', { is: neat(other.c), text: z('也可能 c', 'or c') })] : []), p('read', 'R', { is: neat(one.a / Math.sin(one.A * RAD)), text: 'a / sin A' }), p('read', 'S', { is: neat(one.b * one.c * Math.sin(one.A * RAD) / 2), text: z('面积', 'area') }),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'same-triangles', title: ['全等：搬过去正好盖住', 'Congruent triangles: moved over, they match'], course: 'school math',
    cue: /全等(?:三角形|的判定|图形)?|边角边|角边角|边边边|角角边|\b(?:SSS|SAS|ASA|AAS|HL|SSA)\b|congruen(?:t|ce) (?:triangles?|of triangles|criteri)/i,
    shows: 'two triangles with the equal parts marked, then one carried over onto the other. With two sides and an angle not between them it can fail, and the picture shows the second triangle',
    inputs: { how: { value: 'SAS', pick: ['SSS', 'SAS', 'ASA', 'AAS', 'HL', 'SSA'] } }, end: 2,
    parts: ({ how }, z) => {
      const right = how === 'HL', A: XY = [0, 0], B: XY = [3.1, 0], C: XY = right ? [0, 2] : [1.05, 2.05], T = [A, B, C], turn = -28 * RAD, off: XY = [5.3, 0.75], go = (q: XY): XY => [off[0] + q[0] * Math.cos(turn) - q[1] * Math.sin(turn), off[1] + q[0] * Math.sin(turn) + q[1] * Math.cos(turn)], U = T.map(go)
      const marks: Readonly<Record<string, readonly (readonly [string, number, number])[]>> = { SSS: [['s', 0, 1], ['s', 1, 2], ['s', 2, 0]], SAS: [['s', 0, 1], ['a', 0, 1], ['s', 2, 0]], ASA: [['a', 0, 1], ['s', 0, 1], ['a', 1, 2]], AAS: [['a', 0, 1], ['a', 1, 2], ['s', 2, 0]], HL: [['a', 0, 1], ['s', 1, 2], ['s', 2, 0]], SSA: [['a', 0, 1], ['s', 2, 0], ['s', 1, 2]] }
      const draw = (id: string, V: readonly XY[]): Part[] => { let [s, a] = [0, 0]; return marks[how]!.flatMap(([kind, i, j], n) => (kind === 's' ? ticks(`${id}s${n}`, V[i]!, V[j]!, (s += 1)) : corner(`${id}a${n}`, V[i]!, V[(i + 1) % 3]!, V[(i + 2) % 3]!, (a += 1)))) }
      // 边边角：从 C 照样长的一边摆下来，还能落在底边的另一处
      const far = how === 'SSA', shortC: XY = [2.2, 2.05], V: XY[] = far ? [A, B, shortC] : [...T], W: XY[] = far ? [A, [2 * shortC[0] - B[0], 0], shortC] : [...T], P = far ? V : T, Q = far ? W.map(go) : U
      return [
        p('space', 'sheet', { x: [-0.5, 9], y: [-1.5, 3.4] }), p('poly', 'one', { points: pts(P), fill: true }), p('poly', 'two', { points: pts(Q), fill: true, tone: 'violet' }), ...draw('p', P), ...draw('q', Q), ...['A', 'B', 'C'].map((n, i) => p('text', `n${i}`, { x: P[i]![0], y: P[i]![1], text: n, side: (['left', 'right', 'above'] as const)[i]!, tone: 'ink' })), ...['D', 'E', 'F'].map((n, i) => p('text', `m${i}`, { x: neat(Q[i]![0]), y: neat(Q[i]![1]), text: n, side: (['left', 'right', 'above'] as const)[i]!, tone: 'ink' })),
        p('arrow', 'way', { x: 5, y: 1.75, x2: 3.3, y2: 1.75, tone: 'green', show: 1, hide: 2 }), p('poly', 'over', { points: pts(far ? W : T), dash: true, thick: true, tone: 'hot', show: 1 }),
        line(0, 4.2, -1.25, z('一样的记号就是一样大', 'the same mark means the same size')), line(1, 4.2, -1.25, far ? z('搬过来：三样都对，却没盖住', 'moved over: all three fit, and yet it does not') : z('搬过来，正好盖住', 'moved over, it covers exactly')), p('text', 'say2', { x: 4.2, y: -1.25, text: far ? z('角不夹在两边中间，能摆出两个', 'the angle is not between the sides: two ways') : z('这三样一定，形状和大小就定了', 'these three fix its shape and size'), tone: 'ink', show: 2 }),
        p('read', 'ok', { is: far ? 1 : 0, text: how, options: z('能判定全等|不能判定全等', 'enough|not enough').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ n: number; k: number }>({
    name: 'pascal', title: ['杨辉三角和二项式系数', 'Pascal’s triangle and (a + b)^n'], course: 'school math',
    cue: /杨辉三角|二项式(?:定理|系数|展开)|帕斯卡三角|\(\s*a\s*\+\s*b\s*\)\s*\^|(?:通项|第.{1,3}项).{0,8}二项|pascal['’]?s triangle|binomial (?:theorem|coefficient|expansion)/i,
    shows: 'the triangle growing row by row, every number the sum of the two above it, and the last row written out as the expansion of (a + b) to that power',
    inputs: { n: num(5, 1, 8, ['几次方 n', 'power n'], { step: 1 }), k: num(2, 0, 8, ['取几个 b（k）', 'k'], { step: 1, opt: true }) }, end: ({ n }) => n,
    parts: ({ n, k }, z) => {
      const hot = Math.min(k, n), w = Math.min(1.1, 9.2 / (n + 1)), x = (r: number, i: number): number => neat((i - r / 2) * w), y = (r: number): number => -r * 0.78, last = rowAt(n), up = (m: number): string => (m === 0 ? '' : m === 1 ? '' : `^{${m}}`), term = (i: number): string => `${last[i] === 1 ? '' : last[i]}${n - i ? `a${up(n - i)}` : ''}${i ? `b${up(i)}` : ''}`, words = range(n + 1).map(term), bare = (one: string): number => one.replace(/[\^{}]/g, '').length, rows = words.reduce<string[]>((all, one) => { const now = all.at(-1)!; return bare(now) + bare(one) > 26 ? [...all, one] : [...all.slice(0, -1), now.endsWith('= ') ? now + one : now + ' + ' + one] }, [`(a + b)^{${n}} = `])
      return [
        p('space', 'sheet', { x: [-4.8, 4.8], y: [neat(-n * 0.78 - 0.9 - rows.length * 0.6), 0.5] }), ...range(n + 1).flatMap((r) => rowAt(r).map((v, i) => p('text', `c${r}_${i}`, { x: x(r, i), y: y(r), text: String(v), tone: r === n ? (i === hot ? 'hot' : 'blue') : 'ink', show: r }))),
        ...(hot > 0 && hot < n ? [0, 1].map((i) => p('line', `up${i}`, { x: x(n - 1, hot - 1 + i), y: y(n - 1) - 0.2, x2: x(n, hot) + (i ? 0.1 : -0.1), y2: y(n) + 0.24, tone: 'hot', show: n })) : []),
        ...rows.map((one, i) => p('text', `sum${i}`, { x: 0, y: neat(-n * 0.78 - 1 - i * 0.6), text: (i ? '+ ' : '') + one, tone: 'ink', show: n })),
        p('read', 'c', { is: last[hot]!, text: `C(${n}, ${hot})`, show: n, ask: true }), p('read', 'all', { is: 2 ** n, text: z('这一行加起来', 'the row adds up to'), show: n }),
      ]
    },
  }),
  material<{ items: string[]; take: number; order: string }>({
    name: 'choice-tree', title: ['排列和组合：一个个选，画成树', 'Counting choices with a tree'], course: 'school math',
    cue: /排列(?:数|组合|与|和|的)|组合数|(?:分步|分类)(?:乘法|加法)?(?:计数)?原理|树(?:状)?图.{0,8}(?:列举|所有|种)|[AC]_\{?\d\}?\^\{?\d|permutations?\b|combinations?\b(?! (?:lock|therapy|reaction))|counting principle|tree of choices/i,
    shows: 'every way to pick, drawn as a tree with one level for each pick; when the order does not matter, the branches that are the same pick are crossed out',
    inputs: { items: { value: ['A', 'B', 'C', 'D'], most: 5, is: 'the things to pick from' }, take: num(2, 1, 3, ['选几个', 'how many to pick'], { step: 1 }), order: { value: 'order counts', pick: ['order counts', 'order does not count'] } }, end: ({ take, order }) => take + (order === 'order counts' ? 0 : 1),
    check: ({ items, take }) => { const n = items.length; return take > n ? 'you cannot pick more than there are' : range(take).reduce((s, i) => s * (n - i), 1) > 24 ? 'that is more than 24 branches: take fewer things, or fewer picks, and go on by the rule' : undefined },
    parts: ({ items, take, order }, z) => {
      const n = items.length, grow = (k: number): number[][] => (k ? grow(k - 1).flatMap((way) => range(n).filter((i) => !way.includes(i)).map((i) => [...way, i])) : [[]]), leaves = grow(take), H = 5, W = 9.4, yOf = (k: number): number => H - k * (H - 0.9) / take, each = n - take + 1, gap = take > 1 ? 0.7 : 0, total = leaves.length + (leaves.length / each - 1) * gap, xOf = (way: readonly number[]): number => { const under = leaves.map((one, i) => [one, i + Math.floor(i / each) * gap] as const).filter(([one]) => way.every((v, i) => one[i] === v)).map(([, i]) => i); return neat(((under[0]! + under.at(-1)!) / 2 + 0.5) * W / total - W / 2) }, free = order !== 'order counts', same = (way: readonly number[]): boolean => way.every((v, i) => i === 0 || v > way[i - 1]!), many = range(take).reduce((s, i) => s * (n - i), 1), turns = range(take, 1).reduce((s, i) => s * i, 1)
      return [
        p('space', 'sheet', { x: [-4.8, 4.8], y: [-0.9, H + 0.4] }), p('dot', 'top', { x: 0, y: H, tone: 'ink' }),
        ...range(take, 1).flatMap((k) => grow(k).flatMap((way, i) => { const gone = free && k === take && !same(way), [x, y] = [xOf(way), yOf(k)], ux = xOf(way.slice(0, -1)), uy = yOf(k - 1), pick = items[way.at(-1)!]!, off = { show: k, ...(gone ? { hide: take + 1 } : {}) }; return [p('line', `l${k}_${i}`, { x: ux, y: uy - (k === 1 ? 0 : 0.5), x2: x, y2: y + 0.22, tone: gone ? 'muted' : 'ink', ...off }), p('text', `t${k}_${i}`, { x, y, text: pick, tone: k === take ? 'blue' : 'ink', ...off }), ...(gone ? [p('line', `f${i}`, { x: ux, y: uy - (k === 1 ? 0 : 0.5), x2: x, y2: y + 0.22, tone: 'muted', dash: true, show: take + 1 }), p('text', `g${i}`, { x, y, text: '×', tone: 'muted', show: take + 1 })] : [])] })),
        p('text', 'rule', { x: 0, y: -0.25, text: `${range(take).map((i) => String(n - i)).join(' × ')}${take > 1 || free ? ` = ${many}` : z(' 种', ' ways')}${free && take > 1 ? z(`，同一组数了 ${turns} 遍`, `, ${turns} for each group`) : ''}`, tone: 'ink', show: take + (free ? 1 : 0) }),
        p('read', 'ways', { is: free ? many / turns : many, text: free ? `C(${n}, ${take})` : `A(${n}, ${take})`, show: take + (free ? 1 : 0), ask: true }),
      ]
    },
  }),
]
