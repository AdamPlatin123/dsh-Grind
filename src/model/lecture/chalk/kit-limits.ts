/** 微分学第二批：介值、夹逼、比快慢、局部的直线、一起变的两个量、隐函数、渐近线、曲率圆。 */
import { fnOf, neat, num, p, range, said, through } from './kit-parts.js'
import { at3 } from './kit-surface.js'
import { material, NONE, type Material } from './kit-types.js'

const slope = (f: (x: number) => number, x: number, h = 1e-5 * Math.max(1, Math.abs(x))): number => (f(x + h) - f(x - h)) / (2 * h)
const bend = (f: (x: number) => number, x: number): number => { const h = 1e-3 * Math.max(1, Math.abs(x)); return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h) }
const tidy = (v: number, n = 6): number => { const t = Number(v.toFixed(n)); return t === 0 ? 0 : neat(t) }
const short = (v: number): string => said(Math.abs(v) >= 1e4 || (v !== 0 && Math.abs(v) < 1e-4) ? v.toExponential(2).replace('e+', 'e').replace('e-', 'e−') : String(Number(v.toPrecision(4))))
/** 二分：每次留下变号的那一半。 */
export const halving = (f: (x: number) => number, a: number, b: number, n: number): [number, number][] => { const out: [number, number][] = [[a, b]]; for (let i = 0; i < n; i += 1) { const [u, v] = out.at(-1)!, m = (u + v) / 2; out.push(f(m) === 0 ? [m, m] : f(u) * f(m) < 0 ? [u, m] : [m, v]) } return out }
/** f(x, y) = 0 在方框里的线，按小格走，接成一段段。 */
export const zeroSet = (f: (x: number, y: number) => number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], n = 70): [number, number][][] => {
  const [dx, dy] = [(x1 - x0) / n, (y1 - y0) / n], v = range(n + 1).map((i) => range(n + 1).map((j) => f(x0 + i * dx, y0 + j * dy) + 1e-12)), cut = (i: number, j: number, k: number, l: number): [number, number, string] | undefined => { const [a, b] = [v[i]![j]!, v[k]![l]!]; if (!(a * b < 0)) return undefined; const t = a / (a - b); return [x0 + (i + (k - i) * t) * dx, y0 + (j + (l - j) * t) * dy, `${i},${j},${k},${l}`] }
  const links = new Map<string, { at: [number, number]; to: string[] }>(), join = (a: [number, number, string], b: [number, number, string]): void => { for (const [u, w] of [[a, b], [b, a]] as const) { const one = links.get(u[2]) ?? { at: [u[0], u[1]], to: [] }; one.to.push(w[2]); links.set(u[2], one) } }
  for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) { const q = [cut(i, j, i + 1, j), cut(i + 1, j, i + 1, j + 1), cut(i, j + 1, i + 1, j + 1), cut(i, j, i, j + 1)].filter((one) => one !== undefined); if (q.length === 2) join(q[0]!, q[1]!); else if (q.length === 4) { join(q[0]!, q[1]!); join(q[2]!, q[3]!) } }
  const seen = new Set<string>(), out: [number, number][][] = [], walk = (from: string): void => { const path: [number, number][] = []; let now: string | undefined = from; while (now && !seen.has(now)) { seen.add(now); const one: { at: [number, number]; to: string[] } = links.get(now)!; path.push(one.at); now = one.to.find((k) => !seen.has(k)); if (!now && one.to.includes(from) && path.length > 3) path.push(links.get(from)!.at) } if (path.length > 2) out.push(path) }
  for (const [k, one] of links) if (one.to.length === 1 && !seen.has(k)) walk(k)
  for (const k of links.keys()) if (!seen.has(k)) walk(k)
  return out.sort((a, b) => b.length - a.length).slice(0, 8)
}

export const LIMITS: readonly Material[] = [
  material<{ f: string; a: number; b: number; level: number }>({
    name: 'zero-between', title: ['连续的线一定会穿过中间的值', 'A continuous curve must cross every height between'], course: 'calculus',
    cue: /介值(?:定理|性)|零点(?:存在)?(?:定理|存在)|(?:连续函数|闭区间).{0,10}(?:零点|性质|根)|二分法|证明.{0,8}(?:方程)?(?:至少)?有.{0,4}(?:一个)?(?:实)?根|intermediate value|bisection|has (?:at least one )?(?:a )?root (?:in|between)|zeros? of a continuous/i,
    shows: 'the curve below the level at one end and above it at the other, so it has to cross; then the stretch is halved again and again around the crossing',
    inputs: { f: { value: 'x^3-x-1', is: 'formula in x, continuous on [a, b]' }, a: num(1, -100, 100, ['a', 'a'], { step: 0.5 }), b: num(2, -100, 100, ['b', 'b'], { step: 0.5 }), level: num(0, -1000, 1000, ['要的高度', 'the height wanted'], { step: 0.5, opt: true, unsaid: 0 }) }, end: 4,
    check: ({ f, a, b, level }) => { const g = fnOf(f); return a >= b ? 'a has to be less than b' : !range(41).every((i) => Number.isFinite(g(a + (b - a) * i / 40))) ? 'the function is not continuous on this stretch' : (g(a) - level) * (g(b) - level) < 0 ? undefined : 'f(a) and f(b) have to be on different sides of the level: here nothing forces a crossing' },
    parts: ({ f, a, b, level }, z) => {
      const g = fnOf(f), steps = halving((x) => g(x) - level, a, b, 4), ys = range(61).map((i) => g(a + (b - a) * i / 60)), lo = Math.min(level, ...ys), hi = Math.max(level, ...ys), h = hi - lo, w = b - a, rest = steps.slice(1, 5)
      return [
        p('axes', 'plane', { x: [neat(a - w * 0.12), neat(b + w * 0.12)], y: [neat(lo - h * 0.62), neat(hi + h * 0.12)], xLabel: 'x', yLabel: 'y' }), p('curve', 'graph', { y: f, from: a, to: b, thick: true }), p('line', 'level', { x: neat(a - w * 0.06), y: 'level', x2: neat(b + w * 0.06), y2: 'level', dash: true, tone: 'green' }),
        p('dot', 'A', { x: 'a', y: neat(g(a)), text: `f(a) = {${tidy(g(a), 4)}}`, tone: 'hot', side: g(a) < level ? 'right' : 'above' }), p('dot', 'B', { x: 'b', y: neat(g(b)), text: `f(b) = {${tidy(g(b), 4)}}`, tone: 'violet', side: 'left' }),
        ...rest.map(([u, v], i) => p('line', `s${i}`, { x: neat(u), y: neat(lo - h * (0.16 + i * 0.12)), x2: neat(Math.max(v, u + w * 0.004)), y2: neat(lo - h * (0.16 + i * 0.12)), thick: true, tone: 'hot', show: i + 1 })),
        ...range(5).map((i) => p('read', `r${i}`, { is: 0, text: i ? z(`二分 ${i} 次，根在`, `after ${i} halvings`) : z('根在', 'the root is in'), options: [`(${short(steps[i]![0])}, ${short(steps[i]![1])})`], show: i, ...(i < 4 ? { hide: i + 1 } : { ask: true }) })),
      ]
    },
  }),
  material<{ low: string; mid: string; high: string; a: number }>({
    name: 'squeeze', title: ['夹逼：两边都去同一个数，中间也得去', 'The squeeze theorem'], course: 'calculus',
    cue: /夹逼(?:准则|定理)?|夹挤|两边夹|迫敛|sin\s*\(?\s*1\s*\/\s*x|squeeze theorem|sandwich (?:theorem|rule)|pinching theorem/i,
    shows: 'the middle curve always between the other two; as x nears the point the two outer curves close on one height and leave the middle one nowhere else to go',
    inputs: { low: { value: '-abs(x)', is: 'the lower curve, formula in x' }, mid: { value: 'x*sin(1/x)', is: 'the middle one' }, high: { value: 'abs(x)', is: 'the upper curve' }, a: num(0, -100, 100, ['x 去', 'x goes to'], { step: 0.5 }) }, end: 1,
    check: ({ low, mid, high, a }) => { const [f, g, h] = [low, mid, high].map((one) => fnOf(one)) as [(x: number) => number, (x: number) => number, (x: number) => number], xs = range(60).flatMap((i) => [a + 0.0113 * (i + 1), a - 0.0113 * (i + 1)]); return xs.some((x) => g(x) < f(x) - 1e-7 || g(x) > h(x) + 1e-7) ? 'the middle one is not between the other two near this point' : Math.abs(f(a + 1e-6) - h(a + 1e-6)) < 1e-3 ? undefined : 'the two outer curves do not meet at this point' },
    parts: ({ low, mid, high, a }, z) => {
      const [f, g, h] = [low, mid, high].map((one) => fnOf(one)) as [(x: number) => number, (x: number) => number, (x: number) => number], L = tidy((f(a + 1e-6) + h(a + 1e-6)) / 2, 5), S = 0.68, ys = range(41).flatMap((i) => { const x = a - S + 2 * S * i / 40 + 0.0007; return [f(x), h(x)] }).filter(Number.isFinite), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.14
      const pts = range(1201).map((i) => { const t = (i - 600) / 600; return a + Math.sign(t) * S * Math.abs(t) ** 1.5 }).filter((x) => x !== a), runs = [pts.filter((x) => x < a), pts.filter((x) => x > a)].map((xs) => xs.filter((x) => Number.isFinite(g(x))).map((x) => [x, g(x)] as const))
      return [
        p('axes', 'plane', { x: [neat(a - S), neat(a + S)], y: [neat(lo - pad), neat(hi + pad)], xLabel: 'x', yLabel: 'y' }), ...runs.map((q, i) => p('poly', `m${i}`, { points: through(q), open: true, tone: 'blue' })), p('curve', 'low', { y: low, thick: true, tone: 'green' }), p('curve', 'high', { y: high, thick: true, tone: 'hot' }), p('dot', 'L', { x: 'a', y: L, tone: 'ink', show: 1 }),
        ...[0.5, 0.1, 0.02].map((d, i) => p('read', `r${i}`, { is: 0, text: z(`x 取 ${short(a + d)}`, `at x ${short(a + d)}`), options: [`${short(f(a + d))} ≤ ${short(g(a + d))} ≤ ${short(h(a + d))}`], show: 1 })), p('read', 'L', { is: L, text: z('中间那条只能去', 'the middle one must go to'), show: 1, ask: true }),
      ]
    },
  }),
  material<{ f: string; g: string; a: number }>({
    name: 'ratio-near', title: ['两个都去 0，谁快谁慢看比', 'Two things going to 0: compare them by their ratio'], course: 'calculus',
    cue: /等价无穷小|(?:高|低|同)阶无穷小|无穷小(?:的)?(?:比较|替换|代换|阶)|洛必达|0\s*\/\s*0|重要极限|l['’]?h[oô]pital|equivalent infinitesimal|indeterminate form|(?:same|higher) order (?:of|infinitesimal)/i,
    shows: 'both curves near the point where they are 0, and their ratio taken closer and closer: it settles on the ratio of their slopes there',
    inputs: { f: { value: '1-cos(x)', is: 'formula in x, 0 at a' }, g: { value: 'x^2', is: 'formula in x, 0 at a' }, a: num(0, -100, 100, ['x 去', 'x goes to'], { step: 0.5 }) }, end: 1,
    check: ({ f, g, a }) => { const [u, v] = [fnOf(f), fnOf(g)], e = 1e-6; return [u, v].every((one) => Math.abs(one(a + e)) < 1e-2 && Math.abs(one(a + 1e-4)) <= Math.abs(one(a + 0.3)) + 1) ? undefined : 'both have to go to 0 at this point' },
    parts: ({ f, g, a }, z) => {
      const [u, v] = [fnOf(f), fnOf(g)], r = (d: number): number => u(a + d) / v(a + d), list = [1, 0.1, 0.01, 0.001].map((d) => [d, r(d)] as const).filter(([, q]) => Number.isFinite(q)), L = r(1e-3), wild = Math.abs(r(1e-3)) > 20 * Math.max(1e-9, Math.abs(r(1e-2))) ** 0.5 && Math.abs(r(1e-3)) > 3 * Math.abs(r(1e-2)), none = Math.abs(r(1e-3)) < 0.35 * Math.abs(r(1e-2)) && Math.abs(r(1e-3)) < 0.05, end = Number(L.toFixed(3)), S = 1.1, ys = range(41).flatMap((i) => { const x = a - S + 2 * S * i / 40; return [u(x), v(x)] }).filter((y) => Math.abs(y) < 6), lo = Math.min(0, ...ys), hi = Math.max(0.1, ...ys), pad = (hi - lo) * 0.15
      return [
        p('axes', 'plane', { x: [neat(a - S), neat(a + S)], y: [neat(lo - pad), neat(hi + pad)], xLabel: 'x', yLabel: 'y' }), p('curve', 'f', { y: f, thick: true }), p('curve', 'g', { y: g, thick: true, tone: 'hot' }), p('text', 'nf', { x: neat(a - S * 0.95), y: neat(hi + pad * 0.4), side: 'right', text: 'f', tone: 'blue' }), p('text', 'ng', { x: neat(a - S * 0.8), y: neat(hi + pad * 0.4), side: 'right', text: 'g', tone: 'hot' }), p('dot', 'O', { x: 'a', y: 0, tone: 'ink' }),
        ...list.map(([d, q], i) => p('read', `r${i}`, { is: 0, text: z(`x 取 ${short(a + d)} 时 f / g`, `f / g at x ${short(a + d)}`), options: [short(q)], show: 1 })),
        p('read', 'so', { is: wild ? 2 : none ? 1 : Math.abs(end - 1) < 2e-3 ? 0 : 3, text: z('所以', 'so'), options: [z('等价，可以换着用', 'equivalent, one can stand for the other'), z('f 小得更快（高阶）', 'f shrinks faster'), z('f 小得更慢（低阶）', 'f shrinks more slowly'), z(`同阶，比去 ${short(end)}`, `same order, the ratio goes to ${short(end)}`)], show: 1, ask: true }),
      ]
    },
  }),
  material<{ f: string; x0: number; dx: number }>({
    name: 'local-line', title: ['微分：拿切线当成曲线', 'The differential: the tangent standing in for the curve'], course: 'calculus',
    cue: /(?:^|[^偏全常])微分(?!方程|中值|电路|器|运放)(?:的)?(?:定义|几何|近似|形式|是|与|和|dy)|局部线性|线性(?:近似|逼近|化)|dy\s*(?:和|与|=)|近似计算.{0,8}(?:微分|切线)|differential (?:of|dy|as)|linear(?:ization| approximation)|dy (?:and|versus|vs)/i,
    shows: 'the curve and its tangent at a point, one step dx to the right, how high the tangent says (dy) and how high the curve really goes (Δy), and the sliver between them',
    inputs: { f: { value: 'sqrt(x)', is: 'formula in x' }, x0: num(4, -100, 100, ['x_0', 'x_0'], { step: 0.5 }), dx: num(1, -10, 10, ['dx', 'dx'], { step: 0.1 }) },
    check: ({ f, x0, dx }) => (dx === 0 ? 'dx cannot be 0' : [x0, x0 + dx].every((x) => Number.isFinite(fnOf(f)(x))) ? undefined : 'the function has no value at one of the two points'),
    parts: ({ f, x0, dx }, z) => {
      const g = fnOf(f), k = tidy(slope(g, x0), 7), [y0, y1, t1] = [g(x0), g(x0 + dx), g(x0) + k * dx], s = Math.abs(dx), X = [Math.min(x0, x0 + dx) - s * 0.55, Math.max(x0, x0 + dx) + s * 0.75], ys = range(41).map((i) => g(X[0]! + (X[1]! - X[0]!) * i / 40)).filter(Number.isFinite), lo = Math.min(y0, y1, t1, ...ys), hi = Math.max(y0, y1, t1, ...ys), pad = Math.max(hi - lo, 1e-6) * 0.2, x1 = x0 + dx, out = dx > 0 ? 1 : -1
      return [
        p('axes', 'plane', { x: X.map(neat), y: [neat(lo - pad), neat(hi + pad)], xLabel: 'x', yLabel: 'y' }), p('curve', 'graph', { y: f, thick: true }), p('curve', 'touch', { y: `${neat(y0)}+(${k})*(x-(${x0}))`, tone: 'green' }), p('line', 'run', { x: x0, y: neat(y0), x2: neat(x1), y2: neat(y0), dash: true, tone: 'muted', text: 'dx' }),
        p('line', 'dy', { x: neat(x1), y: neat(y0), x2: neat(x1), y2: neat(t1), thick: true, tone: 'green' }), p('text', 'ndy', { x: neat(x1), y: neat((y0 + t1) / 2), text: 'dy', tone: 'green', side: out > 0 ? 'left' : 'right' }), p('line', 'up', { x: neat(x1 + out * s * 0.16), y: neat(y0), x2: neat(x1 + out * s * 0.16), y2: neat(y1), thick: true, tone: 'blue' }), p('text', 'nup', { x: neat(x1 + out * s * 0.16), y: neat((y0 + y1) / 2), text: 'Δy', tone: 'blue', side: out > 0 ? 'right' : 'left' }),
        p('dot', 'P', { x: x0, y: neat(y0), text: 'P', tone: 'ink', side: 'above' }), p('dot', 'Q', { x: neat(x1), y: neat(y1), tone: 'blue', hollow: true }), p('read', 'dy', { is: tidy(k * dx), text: 'dy', ask: true }), p('read', 'real', { is: tidy(y1 - y0), text: 'Δy' }), p('read', 'off', { is: tidy(y1 - y0 - k * dx), text: z('差', 'off by') }), p('read', 'guess', { is: tidy(t1), text: z(`用切线估 f(${short(x1)})`, `f(${short(x1)}) by the tangent`) }),
      ]
    },
  }),
  material<{ L: number; x: number; vx: number }>({
    name: 'linked-rates', title: ['梯子往下滑：两个量一起变', 'The sliding ladder: related rates'], course: 'calculus',
    cue: /相关变化率|梯子.{0,10}(?:滑|下落|底端)|(?:两个|几个)?(?:变量|量).{0,6}(?:都)?随(?:着)?时间.{0,10}(?:变化率|导数)|related rates|sliding ladder|ladder (?:slides|leaning)/i,
    shows: 'a ladder against a wall with its foot pulled out at a steady speed: the squares of the two sides always add up to the same number, so the top comes down faster and faster',
    inputs: { L: num(5, 0.5, 50, ['梯子长', 'ladder'], { step: 0.5, unit: 'm' }), x: num(3, 0.05, 49.5, ['底端离墙', 'foot from the wall'], { step: 0.1, unit: 'm' }), vx: num(1, 0.01, 20, ['底端往外的速度', 'speed of the foot'], { step: 0.1, unit: 'm/s' }) },
    check: ({ L, x }) => (x >= L * 0.995 ? 'the foot is further out than the ladder is long' : undefined),
    parts: ({ L, x }, z) => {
      const y = Math.sqrt(L * L - x * x), spots = [0.3, 0.55, 0.78, 0.94].map((k) => k * L).filter((u) => Math.abs(u - x) > L * 0.08)
      return [
        p('space', 'sheet', { x: [neat(-L * 0.35), neat(L * 1.35)], y: [neat(-L * 0.22), neat(L * 1.08)], equal: true }), p('line', 'wall', { x: 0, y: 0, x2: 0, y2: neat(L * 1.05), tone: 'ink', thick: true }), p('line', 'floor', { x: 0, y: 0, x2: neat(L * 1.3), y2: 0, tone: 'ink', thick: true }), ...spots.map((u, i) => p('line', `g${i}`, { x: neat(u), y: 0, x2: 0, y2: neat(Math.sqrt(L * L - u * u)), tone: 'muted', dash: true })),
        p('line', 'ladder', { x: 'x', y: 0, x2: 0, y2: 'sqrt(L^2-x^2)', thick: true, tone: 'blue' }), p('dot', 'foot', { x: 'x', y: 0, tone: 'hot', move: ['x'] }), p('dot', 'top', { x: 0, y: 'sqrt(L^2-x^2)', tone: 'violet' }), p('arrow', 'out', { x: 'x', y: neat(-L * 0.06), x2: neat(x + L * 0.24), y2: neat(-L * 0.06), tone: 'hot', thick: true }), p('text', 'nx', { x: neat(x / 2), y: 0, text: 'x = {x}', side: 'below', tone: 'hot' }), p('text', 'ny', { x: 0, y: neat(y / 2), text: 'y = {sqrt(L^2-x^2)}', side: 'left', tone: 'violet' }), ...(y > L * 0.3 ? [p('arrow', 'down', { x: neat(-L * 0.06), y: neat(y), x2: neat(-L * 0.06), y2: neat(y - L * 0.22), tone: 'violet', thick: true })] : []),
        p('read', 'rule', { is: 0, text: z('一直成立', 'always true'), options: [`x² + y² = ${short(L * L)}`] }), p('read', 'rate', { is: 0, text: z('两边对 t 求导', 'differentiate in t'), options: ["x·x′ + y·y′ = 0"] }), p('read', 'vy', { is: '-x*vx/sqrt(L^2-x^2)', text: z('上端的速度 y′', 'speed of the top y′'), ask: true }),
      ]
    },
  }),
  material<{ F: string; x0: number; y0: number; size: number }>({
    name: 'implicit-slope', title: ['隐函数：曲线上一点的斜率', 'The slope of a curve given by an equation'], course: 'calculus',
    cue: /隐函数|F\s*\(\s*x\s*,\s*y\s*\)\s*=\s*0|(?:方程|曲线).{0,8}两边.{0,6}求导|笛卡尔叶形线|implicit (?:differentiation|function|derivative)|curve given by an equation/i,
    shows: 'the curve of every point that satisfies the equation, a point on it, and the tangent there worked out from the equation without solving it for y',
    inputs: { F: { value: 'x^3+y^3-6x*y', is: 'left side of F(x, y) = 0' }, x0: num(3, -100, 100, ['x_0', 'x_0'], { step: 0.1 }), y0: num(3, -100, 100, ['y_0', 'y_0'], { step: 0.1 }), size: num(5, 0.5, 200, ['画多大', 'how far to draw'], { step: 0.5, opt: true, unsaid: (v) => Math.max(2, Math.abs(v.x0 as number), Math.abs(v.y0 as number)) * 1.6 }) },
    check: ({ F, x0, y0 }) => { const f = at3(F), v = f(x0, y0), g = Math.hypot((f(x0 + 1e-5, y0) - f(x0 - 1e-5, y0)) / 2e-5, (f(x0, y0 + 1e-5) - f(x0, y0 - 1e-5)) / 2e-5); return !Number.isFinite(v) ? 'F has no value at this point' : Math.abs(v) > 0.02 * Math.max(1, g) ? `this point is not on the curve: F there is ${neat(v)}, not 0` : g < 1e-6 ? 'both partial derivatives are 0 here: the slope is not fixed by the equation' : undefined },
    parts: ({ F, x0, y0, size }, z) => {
      const f = at3(F), e = 1e-5, [fx, fy] = [(f(x0 + e, y0) - f(x0 - e, y0)) / (2 * e), (f(x0, y0 + e) - f(x0, y0 - e)) / (2 * e)], S = Math.max(size, Math.abs(x0) * 1.15, Math.abs(y0) * 1.15), lines = zeroSet((x, y) => f(x, y), [-S, S], [-S, S]), up = Math.abs(fy) < 1e-6, k = -fx / fy, d = S * 0.5 / Math.hypot(1, up ? 0 : k)
      return [
        p('axes', 'plane', { x: [neat(-S), neat(S)], y: [neat(-S), neat(S)], xLabel: 'x', yLabel: 'y', equal: true }), ...lines.map((q, i) => p('poly', `c${i}`, { points: through(q), open: true, thick: true })), up ? p('line', 'touch', { x: x0, y: neat(y0 - S * 0.5), x2: x0, y2: neat(y0 + S * 0.5), tone: 'hot', thick: true }) : p('line', 'touch', { x: neat(x0 - d), y: neat(y0 - k * d), x2: neat(x0 + d), y2: neat(y0 + k * d), tone: 'hot', thick: true }), p('dot', 'P', { x: 'x0', y: 'y0', text: 'P', tone: 'ink' }),
        p('read', 'fx', { is: tidy(fx, 4), text: 'F_x' }), p('read', 'fy', { is: tidy(fy, 4), text: 'F_y' }), up ? p('read', 'k', { is: 0, text: z('切线', 'tangent'), options: [z('竖直，没有斜率', 'upright, no slope')], ask: true }) : p('read', 'k', { is: tidy(k, 5), text: z('斜率 −F_x / F_y', 'slope −F_x / F_y'), ask: true }),
      ]
    },
  }),
  material<{ f: string; k: number; b: number; walls: number[] }>({
    name: 'asymptotes', title: ['渐近线：越走越贴近的直线', 'Asymptotes'], course: 'calculus',
    cue: /(?:斜|水平|竖直|铅直|垂直)?渐近线(?!斜率)|(?:函数)?作图.{0,8}(?:渐近|步骤)|asymptotes?\b(?!.{0,16}hyperbola)/i,
    shows: 'the curve with its upright asymptotes where it runs off, and the slanted or level line it settles on far away, with the gap shrinking',
    inputs: { f: { value: 'x+1/(x-1)', is: 'formula in x' }, k: num(1, -100, 100, ['斜渐近线的斜率（水平是 0）', 'slope of the line far away (0 if level)'], { step: 0.5, opt: true, unsaid: NONE }), b: num(0, -100, 100, ['截距', 'intercept'], { step: 0.5, opt: true, unsaid: NONE }), walls: { value: [1], most: 4, opt: true, unsaid: [], is: 'x of the upright asymptotes' } },
    check: ({ f, k, b, walls }) => { const g = fnOf(f); if (Number.isFinite(k) && Number.isFinite(b)) { const near = (x: number): boolean => Math.abs(g(x) - k * x - b) < 1e-2 * Math.max(1, Math.abs(k)); if (!near(1e4) && !near(-1e4)) return 'the curve does not settle on this line far away' } return walls.some((w) => !(Math.max(Math.abs(g(w + 1e-7)), Math.abs(g(w - 1e-7))) > 10)) ? 'the curve does not run off at one of these x values' : undefined },
    parts: ({ f, k, b, walls }, z) => {
      const g = fnOf(f), line = Number.isFinite(k) && Number.isFinite(b), far = Math.max(3, ...walls.map((w) => Math.abs(w) * 1.6 + 2)), mid = walls.length ? walls.reduce((s, w) => s + w, 0) / walls.length : 0, X = [Math.min(0, mid - far), Math.max(0, mid + far)] as const, cy = line ? k * mid + b : 0, H = Math.max(3, line ? Math.abs(k) * far * 1.15 : 0, far)
      const cuts = [X[0], ...[...walls].sort((p1, p2) => p1 - p2), X[1]], eps = (X[1] - X[0]) * 2e-3
      return [
        p('axes', 'plane', { x: X.map(neat), y: [neat(Math.min(0, cy - H)), neat(Math.max(0, cy + H))], xLabel: 'x', yLabel: 'y' }), ...cuts.slice(1).map((c, i) => p('curve', `c${i}`, { y: f, from: neat(cuts[i]! + (i ? eps : 0)), to: neat(c - (i < cuts.length - 2 ? eps : 0)), thick: true })), ...walls.map((w, i) => p('line', `w${i}`, { x: w, y: neat(Math.min(0, cy - H)), x2: w, y2: neat(Math.max(0, cy + H)), dash: true, tone: 'hot' })), ...(line ? [p('curve', 'far', { y: `(${k})*x+(${b})`, dash: true, tone: 'green' })] : []),
        ...walls.map((w, i) => p('read', `v${i}`, { is: 0, text: z('竖直的', 'upright'), options: [`x = ${short(w)}`] })), ...(line ? [p('read', 'line', { is: 0, text: k === 0 ? z('水平的', 'level') : z('斜的', 'slanted'), options: [`y = ${k === 0 ? short(b) : `${k === 1 ? '' : k === -1 ? '−' : short(k)}x${b === 0 ? '' : b > 0 ? ` + ${short(b)}` : ` − ${short(-b)}`}`}`], ask: true }), p('read', 'gap', { is: 0, text: z('x 到 100 时离它', 'gap at x = 100'), options: [short(g(100) - k * 100 - b)] })] : []),
      ]
    },
  }),
  material<{ f: string; x0: number }>({
    name: 'curvature-circle', title: ['曲率圆：弯得有多急', 'The circle of curvature'], course: 'calculus',
    cue: /曲率(?:半径|圆|中心|公式)?(?!.{0,6}(?:透镜|时空|半径.{0,4}镜))|弯曲程度|密切圆|curvature|osculating circle|radius of curvature/i,
    shows: 'the curve and the circle that fits it best at one point: the tighter the bend, the smaller the circle',
    inputs: { f: { value: 'x^2/2', is: 'formula in x' }, x0: num(1, -100, 100, ['x_0', 'x_0'], { step: 0.1 }) },
    check: ({ f, x0 }) => { const g = fnOf(f), q = bend(g, x0); return !Number.isFinite(q) ? 'the function has no value near this point' : Math.abs(q) < 1e-5 ? 'here the curve is not bending at all: there is no circle' : undefined },
    parts: ({ f, x0 }, z) => {
      const g = fnOf(f), k = slope(g, x0), q = bend(g, x0), s = 1 + k * k, R = s ** 1.5 / Math.abs(q), y0 = g(x0), cx = x0 - k * s / q, cy = y0 + s / q, W = Math.max(R * 1.25, 1), mx = (x0 + cx) / 2, my = (y0 + cy) / 2, show = Math.min(W * 1.3, 40)
      return [
        p('axes', 'plane', { x: [neat(Math.min(0, mx - show)), neat(Math.max(0, mx + show))], y: [neat(Math.min(0, my - show)), neat(Math.max(0, my + show))], equal: true, xLabel: 'x', yLabel: 'y' }), p('curve', 'graph', { y: f, thick: true }), p('circle', 'fit', { x: neat(cx), y: neat(cy), r: neat(R), tone: 'hot' }), p('line', 'r', { x: neat(cx), y: neat(cy), x2: x0, y2: neat(y0), dash: true, tone: 'hot', text: 'R' }), p('dot', 'C', { x: neat(cx), y: neat(cy), tone: 'hot' }), p('dot', 'P', { x: 'x0', y: neat(y0), text: 'P', tone: 'ink' }),
        p('read', 'K', { is: tidy(1 / R, 5), text: z('曲率 K', 'curvature K'), ask: true }), p('read', 'R', { is: tidy(R, 5), text: z('半径 R = 1/K', 'radius R = 1/K') }), p('read', 'd', { is: 0, text: z('这里', 'here'), options: [`y′ = ${short(tidy(k, 5))}${z('，', ', ')}y″ = ${short(tidy(q, 4))}`] }),
      ]
    },
  }),
]
