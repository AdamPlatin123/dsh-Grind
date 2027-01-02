/** 空间里的曲面：几种二次曲面、切平面、柱坐标和球坐标里的小块、旋转体怎么切、穿过盒子的量、小圈加成大圈。 */
import { fnOf, line, neat, num, p, range, said, through } from './kit-parts.js'
import { formula } from './kit-expr.js'
import { add3, around, axes3, boxOf, corners, ring3, seg, spot, view, wire, word, type V3 } from './kit-space.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const RAD = Math.PI / 180
export const at3 = (f: string): ((x: number, y: number, z?: number) => number) => { const run = formula(f); return (x, y, z = 0) => run((one) => (one === 'x' ? x : one === 'y' ? y : one === 'z' ? z : undefined)) }
/** 辛普森。 */
const sum1 = (f: (x: number) => number, a: number, b: number, n = 200): number => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3 }
const sum2 = (f: (u: number, v: number) => number, [a, b]: readonly [number, number], [c, d]: readonly [number, number]): number => sum1((u) => sum1((v) => f(u, v), c, d, 24), a, b, 24)
const QUADRICS = ['ellipsoid', 'paraboloid', 'saddle', 'cone', 'one sheet', 'two sheets', 'cylinder', 'parabolic cylinder'] as const
type Quadric = (typeof QUADRICS)[number]
const NAMES: Readonly<Record<Quadric, readonly [string, string, string]>> = { ellipsoid: ['椭球面', 'ellipsoid', 'x²/a² + y²/b² + z²/c² = 1'], paraboloid: ['椭圆抛物面', 'elliptic paraboloid', 'z = x²/a² + y²/b²'], saddle: ['双曲抛物面（马鞍面）', 'hyperbolic paraboloid', 'z = x²/a² − y²/b²'], cone: ['锥面', 'cone', 'z² = x²/a² + y²/b²'], 'one sheet': ['单叶双曲面', 'hyperboloid, one sheet', 'x²/a² + y²/b² − z²/c² = 1'], 'two sheets': ['双叶双曲面', 'hyperboloid, two sheets', 'z²/c² − x²/a² − y²/b² = 1'], cylinder: ['椭圆柱面', 'elliptic cylinder', 'x²/a² + y²/b² = 1'], 'parabolic cylinder': ['抛物柱面', 'parabolic cylinder', 'z = x²/a²'] }

export const SURFACE: readonly Material[] = [
  material<{ how: Quadric; a: number; b: number; c: number; cut: number }>({
    name: 'quadric', title: ['二次曲面：横着切一刀是什么', 'Quadric surfaces and their sections'], course: 'calculus',
    cue: /二次曲面|椭球面|(?:椭圆|双曲|旋转)抛物面|马鞍面|(?:单|双)叶双曲面|(?:锥|柱)面(?:方程|的方程|是|和|、)|截痕法|quadric|ellipsoid|paraboloid|hyperboloid|saddle surface|(?:elliptic|parabolic) cylinder/i,
    shows: 'the surface as a net of lines with its axes, and the curve a level cut leaves on it: slide the cut up and down',
    inputs: { how: { value: 'paraboloid', pick: [...QUADRICS] }, a: num(1, 0.2, 10, ['a', 'a'], { step: 0.1, opt: true, unsaid: 1 }), b: num(1, 0.2, 10, ['b', 'b'], { step: 0.1, opt: true, unsaid: 1 }), c: num(1, 0.2, 10, ['c', 'c'], { step: 0.1, opt: true, unsaid: 1 }), cut: num(0.6, -3, 3, ['水平切在 z', 'level cut at z'], { step: 0.1, opt: true }) },
    parts: ({ how, a, b, c, cut }, z) => {
      const { see } = view(36, 22), H = how === 'ellipsoid' ? c : how === 'one sheet' ? 1.3 * c : how === 'two sheets' ? 2 * c : how === 'cylinder' ? Math.max(a, b) * 0.9 : how === 'cone' ? 1.5 : 2, nets: V3[][] = [], g = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((t) => t * RAD), lathe = (rad: (h: number) => number, lo: number, hi: number, rows: number): void => { for (const t of g) nets.push(range(25).map((i) => { const h = lo + (hi - lo) * i / 24, r = rad(h); return [a * r * Math.cos(t), b * r * Math.sin(t), h] })); for (const i of range(rows + 1)) { const h = lo + (hi - lo) * i / rows, r = rad(h); if (r > 1e-6) nets.push(ring3((t) => [a * r * Math.cos(t), b * r * Math.sin(t), h])) } }
      // 切在曲面够得着的地方
      const low = how === 'paraboloid' || how === 'parabolic cylinder' ? 0.05 : -H, h = Math.max(low, Math.min(H, how === 'two sheets' && Math.abs(cut) < c ? 1.3 * c : cut)), r2 = { ellipsoid: 1 - h * h / c / c, paraboloid: h, saddle: h, cone: h * h, 'one sheet': 1 + h * h / c / c, 'two sheets': h * h / c / c - 1, cylinder: 1, 'parabolic cylinder': h }[how], r = Math.sqrt(Math.abs(r2)), S = 1.45, trim = (list: V3[]): V3[] => list.filter((q) => Math.abs(q[0]) <= S * a * 1.001 && Math.abs(q[1]) <= S * b * 1.001)
      let cuts: V3[][] = [], shape = ''
      if (how === 'ellipsoid') lathe((v) => Math.sqrt(Math.max(0, 1 - v * v / c / c)), -H, H, 6)
      else if (how === 'paraboloid') lathe((v) => Math.sqrt(Math.max(0, v)), 0, H, 5)
      else if (how === 'cone') lathe((v) => Math.abs(v), -H, H, 6)
      else if (how === 'one sheet') lathe((v) => Math.sqrt(1 + v * v / c / c), -H, H, 6)
      else if (how === 'two sheets') { const f = (v: number): number => Math.sqrt(Math.max(0, v * v / c / c - 1)); lathe(f, c, H, 4); lathe(f, -H, -c, 4) } else if (how === 'cylinder') lathe(() => 1, -H, H, 4)
      else for (const i of range(9)) { const u = -S + 2 * S * i / 8, f = (x: number, y: number): number => how === 'saddle' ? x * x - y * y : x * x; nets.push(range(25).map((k) => { const v = -S + 2 * S * k / 24; return [a * u, b * v, f(u, v)] }), range(25).map((k) => { const v = -S + 2 * S * k / 24; return [a * v, b * u, f(v, u)] })) }
      if (how === 'saddle') { const k = Math.max(0.02, r); cuts = [1, -1].map((s) => trim(range(61).map((i) => { const t = -2.4 + 4.8 * i / 60; return h >= 0 ? [a * s * k * Math.cosh(t), b * k * Math.sinh(t), h] : [a * k * Math.sinh(t), b * s * k * Math.cosh(t), h] }))); shape = z('双曲线', 'a hyperbola') } else if (how === 'parabolic cylinder') { cuts = [1, -1].map((s) => [[a * s * r, -b * S, h], [a * s * r, b * S, h]]); shape = z('两条直线', 'two lines') } else { cuts = r > 0.02 ? [ring3((t) => [a * r * Math.cos(t), b * r * Math.sin(t), h])] : []; shape = r > 0.02 ? (a === b ? z('圆', 'a circle') : z('椭圆', 'an ellipse')) : z('一个点', 'a point') }
      const all = nets.flat(), L: V3 = [Math.max(...all.map((q) => q[0])) * 1.35, Math.max(...all.map((q) => q[1])) * 1.25, Math.max(...all.map((q) => q[2])) * 1.25]
      return [
        p('space', 'sheet', { ...around([...all, [L[0], 0, 0] as V3, [0, L[1], 0] as V3, [0, 0, L[2]] as V3].map(see), 0.07), equal: true }), ...axes3(see, L), ...nets.map((q, i) => wire(`w${i}`, see, q, { thin: true, tone: 'blue' })), ...cuts.filter((q) => q.length > 1).map((q, i) => wire(`cut${i}`, see, q, { thick: true, tone: 'hot' })),
        p('read', 'name', { is: 0, text: z('这是', 'this is'), options: [z(NAMES[how][0], NAMES[how][1])] }), p('read', 'eq', { is: 0, text: z('方程', 'equation'), options: [NAMES[how][2]] }), p('read', 'cut', { is: 0, text: `z = ${said(Number(h.toFixed(2)))} ${z('切出', 'cuts')}`, options: [shape], ask: true }),
      ]
    },
  }),
  material<{ f: string; x0: number; y0: number; dx: number; dy: number }>({
    name: 'surface-touch', title: ['曲面上一点的切平面', 'The tangent plane of a surface'], course: 'calculus',
    cue: /切平面|全微分|(?:两个|偏)偏导.{0,8}(?:几何|切线|意义)|二元函数.{0,10}(?:微分|近似|切)|曲面.{0,6}法(?:线|向量)|tangent plane|total differential|linear approximation of (?:a )?(?:function )?f?\(?x, ?y|normal to (?:a|the) surface/i,
    shows: 'the surface z = f(x, y) as a net, the two slopes at a point as two short lines, and the flat sheet through both of them; a small step shows how close the sheet stays',
    inputs: { f: { value: '4-x^2/2-y^2/3', is: 'formula in x and y' }, x0: num(1, -20, 20, ['x_0', 'x_0'], { step: 0.1 }), y0: num(1, -20, 20, ['y_0', 'y_0'], { step: 0.1 }), dx: num(0.2, -2, 2, ['dx', 'dx'], { step: 0.05, opt: true }), dy: num(0.1, -2, 2, ['dy', 'dy'], { step: 0.05, opt: true }) }, end: 1,
    check: ({ f, x0, y0 }) => { const g = at3(f); return [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([i, j]) => Number.isFinite(g(x0 + i! * 1.4, y0 + j! * 1.4))) ? undefined : 'the function has no value somewhere near this point' },
    parts: ({ f, x0, y0, dx, dy }, z) => {
      const g = at3(f), e = 1e-4, fx = (g(x0 + e, y0) - g(x0 - e, y0)) / (2 * e), fy = (g(x0, y0 + e) - g(x0, y0 - e)) / (2 * e), z0 = g(x0, y0), S = 1.4, grid = range(8).flatMap((i) => { const u = -S + 2 * S * i / 7; return [range(17).map((k) => [u, -S + 2 * S * k / 16] as const), range(17).map((k) => [-S + 2 * S * k / 16, u] as const)] }), hs = grid.flat().map(([u, v]) => g(x0 + u, y0 + v)), lo = Math.min(...hs), hi = Math.max(...hs), k = Math.min(1.5, Math.max(0.15, 2 / Math.max(hi - lo, 1e-6))), { see } = view(35, 26), T = 0.85
      // 高度按比例压过，好让陡的和平的都看得清
      const on = (u: number, v: number): V3 => [u, v, (g(x0 + u, y0 + v) - z0) * k], flat = (u: number, v: number): V3 => [u, v, (fx * u + fy * v) * k], sheet = ([[-T, -T], [T, -T], [T, T], [-T, T]] as const).map(([u, v]) => flat(u, v)), nets = grid.map((row) => row.map(([u, v]) => on(u, v)))
      return [
        p('space', 'sheet', { ...around([...nets.flat(), ...sheet].map(see), 0.1), equal: true }), ...nets.map((q, i) => wire(`w${i}`, see, q, { thin: true, tone: 'blue' })), p('poly', 'flat', { points: through(sheet.map(see)), fill: true, tone: 'green', show: 1 }),
        seg('tx', see, flat(-T, 0), flat(T, 0), { thick: true, tone: 'hot' }), word('nx', see, flat(T, 0), z('沿 x', 'along x'), { tone: 'hot', side: 'below' }), seg('ty', see, flat(0, -T), flat(0, T), { thick: true, tone: 'violet' }), word('ny', see, flat(0, T), z('沿 y', 'along y'), { tone: 'violet', side: 'right' }), spot('P', see, [0, 0, 0], { tone: 'ink', text: 'P' }),
        p('read', 'fx', { is: neat(Number(fx.toFixed(6))), text: 'f_x', ask: true }), p('read', 'fy', { is: neat(Number(fy.toFixed(6))), text: 'f_y' }), p('read', 'dz', { is: neat(Number((fx * dx + fy * dy).toFixed(7))), text: z('切平面说高了 dz', 'the sheet says dz'), show: 1 }), p('read', 'real', { is: neat(Number((g(x0 + dx, y0 + dy) - z0).toFixed(7))), text: z('真的 Δz', 'real Δz'), show: 1 }),
      ]
    },
  }),
  material<{ how: string; r: number; theta: number; h: number; phi: number }>({
    name: 'polar-3d', title: ['柱坐标和球坐标里的一小块', 'A small block in cylindrical or spherical coordinates'], course: 'calculus',
    cue: /(?:柱|球)(?:面)?坐标|体积元(?:素)?|三重积分.{0,10}(?:柱|球|换元)|r\^?2\s*\\?sin|(?:cylindrical|spherical) coordinates?|volume element|triple integral in/i,
    shows: 'a point found by turning, going out and going up (or tilting), then the little block around it with the length of each side: two of them grow with the distance',
    inputs: { how: { value: 'spherical', pick: ['cylindrical', 'spherical'] }, r: num(2, 0.2, 50, ['r', 'r'], { step: 0.1 }), theta: num(50, 0, 360, ['θ（度，绕 z 轴转）', 'θ (deg, round the z axis)'], { step: 5 }), h: num(1.5, 0, 50, ['z', 'z'], { step: 0.1, opt: true, unsaid: (v) => v.r as number, need: ({ how }) => how === 'cylindrical' }), phi: num(50, 1, 179, ['φ（度，从 z 轴往下）', 'φ (deg, down from the z axis)'], { step: 5, opt: true, unsaid: 50, need: ({ how }) => how === 'spherical' }) }, end: 1,
    parts: ({ how, r, theta, h, phi }, z) => {
      const ball = how === 'spherical', { see } = view(34, 24), [t, f] = [theta * RAD, phi * RAD], at = (R: number, a: number, b: number): V3 => ball ? [R * Math.sin(b) * Math.cos(a), R * Math.sin(b) * Math.sin(a), R * Math.cos(b)] : [R * Math.cos(a), R * Math.sin(a), b], up = ball ? f : h, [dr, da, db] = [r * 0.3, 0.34, ball ? 0.32 : Math.max(r, h) * 0.28], lim = (b: number): number => ball ? Math.min(Math.PI - 0.02, b) : b
      const P = at(r, t, up), floor: V3 = [P[0], P[1], 0], far = Math.hypot(P[0], P[1]), arcs = [[r, up], [r + dr, up], [r, lim(up + db)], [r + dr, lim(up + db)]].map(([R, b]) => range(9).map((i) => at(R!, t + da * i / 8, b!))), lines = [[t, up], [t + da, up], [t, lim(up + db)], [t + da, lim(up + db)]].map(([a, b]) => [at(r, a!, b!), at(r + dr, a!, b!)]), downs = [[r, t], [r + dr, t], [r, t + da], [r + dr, t + da]].map(([R, a]) => range(9).map((i) => at(R!, a!, up + (lim(up + db) - up) * i / 8))), L = Math.max(r, ball ? 0 : h) * 1.15, every = [...arcs, ...lines, ...downs].flat(), need: V3[] = [[L, 0, 0], [0, L, 0], [0, 0, Math.max(L * 0.9, ball ? 0 : h * 1.25)], [0, 0, 0], floor]
      return [
        p('space', 'sheet', { ...around([...every, ...need].map(see), 0.12), equal: true }), ...axes3(see, [L, L, need[2]![2]]), seg('low', see, [0, 0, 0], floor, { dash: true, tone: 'muted' }), ...(Math.abs(P[2]) > 1e-9 ? [seg('rise', see, floor, P, { dash: true, tone: ball ? 'muted' : 'violet', ...(ball ? {} : { thick: true }) })] : []), ...(ball ? [seg('r', see, [0, 0, 0], P, { thick: true, tone: 'hot' })] : [seg('r', see, [0, 0, 0], floor, { thick: true, tone: 'hot' })]),
        ...(theta > 4 && far > 1e-9 ? [wire('turn', see, range(25).map((i) => [far * 0.45 * Math.cos(t * i / 24), far * 0.45 * Math.sin(t * i / 24), 0]), { tone: 'green' }), word('nt', see, [far * 0.62 * Math.cos(t / 2), far * 0.62 * Math.sin(t / 2), 0], 'θ', { tone: 'green' })] : []), ...(ball ? [wire('tilt', see, range(17).map((i) => at(r * 0.42, t, f * i / 16)), { tone: 'violet' }), word('nf', see, at(r * 0.56, t, f / 2), 'φ', { tone: 'violet' })] : []),
        ...[...arcs, ...lines, ...downs].map((q, i) => wire(`b${i}`, see, q, { tone: 'blue', show: 1 })), spot('P', see, P, { text: 'P', tone: 'hot' }),
        p('read', 'xyz', { is: 0, text: 'P', options: [`(${P.map((v) => said(Number(v.toFixed(3)) + 0)).join(', ')})`] }), p('read', 'sides', { is: 0, text: z('小块三边', 'its three sides'), options: [ball ? 'dr、r dφ、r sin φ dθ'.replaceAll('、', z('、', ', ')) : 'dr、r dθ、dz'.replaceAll('、', z('、', ', '))], show: 1 }), p('read', 'dV', { is: 0, text: 'dV', options: [ball ? 'r² sin φ dr dφ dθ' : 'r dr dθ dz'], show: 1, ask: true }),
      ]
    },
  }),
  material<{ f: string; from: number; to: number; about: string; x: number }>({
    name: 'spin-solid', title: ['旋转体：切成圆片，或者套成一层层', 'A solid of revolution: discs or shells'], course: 'calculus',
    cue: /旋转体|绕\s*(?:x|y|\$x\$|\$y\$)\s*轴(?:旋转|转)|圆盘法|柱壳法|圆环法|薄壳|(?:solid|volume) of revolution|(?:disk|disc|shell|washer) method|rotat(?:ed|ing) (?:about|around) the [xy]/i,
    shows: 'the region under the curve with one thin strip, then what it turns into: about the x axis a disc, about the y axis a hollow shell, and the whole solid around it',
    inputs: { f: { value: 'sqrt(x)', is: 'formula in x, not negative' }, from: num(0, 0, 100, ['从 x', 'from x'], { step: 0.5 }), to: num(4, 0.1, 100, ['到 x', 'to x'], { step: 0.5 }), about: { value: 'x axis', pick: ['x axis', 'y axis'] }, x: num(2.5, 0, 100, ['切在 x', 'strip at x'], { step: 0.1, opt: true, unsaid: (v) => ((v.from as number) + 2 * (v.to as number)) / 3 }) }, end: 2,
    check: ({ f, from, to }) => { const g = fnOf(f); return from >= to ? 'from has to be less than to' : range(21).every((i) => g(from + (to - from) * i / 20) >= -1e-9) ? undefined : 'the curve has to stay on or above the x axis here' },
    parts: ({ f, from, to, about, x }, z) => {
      const g = fnOf(f), s = Math.min(to, Math.max(from, x)), flat = about === 'x axis', xs = range(61).map((i) => from + (to - from) * i / 60), top = Math.max(...xs.map(g), 1e-6), tilt = 0.24, w = (to - from) * 0.035, hs = g(s), V = flat ? sum1((u) => Math.PI * g(u) ** 2, from, to) : sum1((u) => 2 * Math.PI * u * g(u), from, to), X = flat ? [Math.min(0, from - top * tilt) - (to - from) * 0.06, to + Math.max(top * tilt, (to - from) * 0.12)] : [-to * 1.12, to * 1.15], Y = flat ? [-top * 1.2, top * 1.3] : [-to * tilt * 1.15, Math.max(top * 1.25, top + to * tilt)]
      const oval = (id: string, cx: number, cy: number, rx: number, ry: number, more: Record<string, string | number | boolean>): Part[] => (rx > 1e-6 && ry > 1e-6 ? [p('circle', id, { x: neat(cx), y: neat(cy), r: neat(rx), ry: neat(ry), ...more })] : [])
      return [
        p('axes', 'plane', { x: X.map(neat), y: Y.map(neat), xLabel: 'x', yLabel: 'y', ...(Y[1]! - Y[0]! < (X[1]! - X[0]!) * 1.6 && Y[1]! - Y[0]! > (X[1]! - X[0]!) * 0.3 ? { equal: true } : {}) }), p('area', 'region', { y: f, y2: '0', from, to }), p('curve', 'edge', { y: f, from, to, thick: true }), p('poly', 'strip', { points: through([[s - w, 0], [s + w, 0], [s + w, hs], [s - w, hs]]), fill: true, tone: 'hot' }),
        ...(flat ? [...oval('disc', s, 0, hs * tilt, hs, { tone: 'hot', fill: true, show: 1 }), p('curve', 'below', { y: `-(${f})`, from, to, tone: 'blue', show: 2 }), ...oval('end', to, 0, g(to) * tilt, g(to), { tone: 'blue', show: 2 }), ...oval('start', from, 0, g(from) * tilt, g(from), { tone: 'blue', show: 2, dash: true })]
          : [...(hs > 1e-6 ? [p('line', 'wall', { x: neat(-s), y: 0, x2: neat(-s), y2: neat(hs), tone: 'hot', show: 1 }), p('line', 'wall2', { x: neat(s), y: 0, x2: neat(s), y2: neat(hs), tone: 'hot', show: 1 })] : []), ...oval('cap', 0, hs, s, s * tilt, { tone: 'hot', show: 1 }), ...oval('base', 0, 0, s, s * tilt, { tone: 'hot', show: 1, dash: true }), p('poly', 'mirror', { points: through(xs.map((u) => [-u, g(u)] as const)), open: true, thick: true, tone: 'blue', show: 2 }), ...oval('rim', 0, 0, to, to * tilt, { tone: 'blue', show: 2 }), ...(g(to) > 1e-6 ? [p('line', 'side', { x: neat(to), y: 0, x2: neat(to), y2: neat(g(to)), tone: 'blue', show: 2 }), p('line', 'side2', { x: neat(-to), y: 0, x2: neat(-to), y2: neat(g(to)), tone: 'blue', show: 2 }), ...oval('lid', 0, g(to), to, to * tilt, { tone: 'blue', show: 2 })] : [])]),
        p('read', 'one', { is: 0, text: flat ? z('一片的体积', 'one disc') : z('一层的体积', 'one shell'), options: [flat ? 'π f(x)² dx' : '2πx · f(x) dx'], show: 1 }), p('read', 'size', { is: neat(flat ? Math.PI * hs * hs : 2 * Math.PI * s * hs), text: flat ? z('圆片面积', 'its area') : z('展开的面积', 'its area unrolled'), show: 1 }), p('read', 'V', { is: neat(V), text: z('总体积', 'volume'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ P: string; Q: string; R: string; a: number; b: number; c: number }>({
    name: 'flux-faces', title: ['穿过盒子的通量：高斯公式', 'Flux through a box and the divergence theorem'], course: 'calculus',
    cue: /(?:曲面积分|第二类曲面|通量)(?!.{0,6}磁)|高斯公式|散度(?:定理)?(?!.{0,6}(?:KL|分布))|divergence theorem|gauss['’]?s theorem|surface integral|flux (?:through|out of|across)|\\iint.{0,16}(?:dydz|dS)/i,
    shows: 'a box with an arrow on every face for how much of the field goes out there; the six add up to the same number as the sources inside it',
    inputs: { P: { value: 'x', is: 'x part of the field, formula in x, y, z' }, Q: { value: 'y^2', is: 'y part' }, R: { value: '1', is: 'z part' }, a: num(2, 0.1, 20, ['x 到', 'x up to'], { step: 0.5 }), b: num(1, 0.1, 20, ['y 到', 'y up to'], { step: 0.5 }), c: num(1, 0.1, 20, ['z 到', 'z up to'], { step: 0.5 }) }, end: 1,
    parts: ({ P, Q, R, a, b, c }, z) => {
      const [f, g, h] = [P, Q, R].map(at3) as [ReturnType<typeof at3>, ReturnType<typeof at3>, ReturnType<typeof at3>], out = [sum2((y, w) => f(a, y, w), [0, b], [0, c]), -sum2((y, w) => f(0, y, w), [0, b], [0, c]), sum2((x, w) => g(x, b, w), [0, a], [0, c]), -sum2((x, w) => g(x, 0, w), [0, a], [0, c]), sum2((x, y) => h(x, y, c), [0, a], [0, b]), -sum2((x, y) => h(x, y, 0), [0, a], [0, b])].map((v) => (Math.abs(v) < 1e-9 ? 0 : neat(Number(v.toFixed(7))))), all = neat(Number(out.reduce((s, v) => s + v, 0).toFixed(6))) + 0
      const S = Math.max(a, b, c), box = corners(a, b, c), { see } = view(34, 22), mids: V3[] = [[a, b / 2, c / 2], [0, b / 2, c / 2], [a / 2, b, c / 2], [a / 2, 0, c / 2], [a / 2, b / 2, c], [a / 2, b / 2, 0]], ways: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], most = Math.max(...out.map(Math.abs), 1e-9), long = S * 0.62, tips = mids.map((m, i) => add3(m, ways[i]!, long)), names = [z('前', 'front'), z('后', 'back'), z('右', 'right'), z('左', 'left'), z('上', 'top'), z('下', 'bottom')]
      return [
        p('space', 'sheet', { ...around([...box, ...mids.map((m, i) => add3(m, ways[i]!, long * 1.55))].map(see), 0.06), equal: true }), ...boxOf('e', see, box, 0), ...mids.map((m, i) => { const v = out[i]!, far = long * (0.35 + 0.65 * Math.abs(v) / most), tip = add3(m, ways[i]!, far); return v === 0 ? spot(`f${i}`, see, m, { tone: 'muted' }) : v > 0 ? seg(`f${i}`, see, m, tip, { thick: true, tone: 'hot' }, 'arrow') : seg(`f${i}`, see, tip, m, { thick: true, tone: 'violet' }, 'arrow') }),
        ...tips.map((_, i) => { const far = long * (out[i] === 0 ? 0.25 : 0.35 + 0.65 * Math.abs(out[i]!) / most) + S * 0.09; return word(`t${i}`, see, add3(mids[i]!, ways[i]!, far), `{${out[i]}}`, { tone: out[i]! > 0 ? 'hot' : out[i]! < 0 ? 'violet' : 'muted', side: (['left', 'right', 'right', 'left', 'above', 'below'] as const)[i]! }) }),
        p('read', 'list', { is: 0, text: z('六个面', 'six faces'), options: [names.map((n, i) => `${n} ${said(out[i]!)}`).join(z('，', ', '))] }), p('read', 'all', { is: all, text: z('加起来流出', 'total going out'), show: 1, ask: true }), p('read', 'div', { is: all, text: z('里面 ∭ div 也是', 'and ∭ div inside is also'), show: 1 }),
      ]
    },
  }),
  material<{ P: string; Q: string; a: number; b: number; n: number }>({
    name: 'small-loops', title: ['小圈加成大圈：格林公式和斯托克斯公式', 'Small loops add up to the big one'], course: 'calculus',
    cue: /格林公式|斯托克斯(?:公式|定理)|环流量|旋度|(?:闭|封闭)曲线.{0,10}(?:积分|转)|green['’]?s theorem|stokes['’]? theorem|circulation|\bcurl\b|\\oint/i,
    shows: 'a region cut into small squares, each with a loop running round it: along every inner line two loops run opposite ways and cancel, so only the outer edge is left',
    inputs: { P: { value: '-y', is: 'x part of the field, formula in x and y' }, Q: { value: 'x', is: 'y part' }, a: num(3, 0.2, 20, ['宽', 'width'], { step: 0.5 }), b: num(2, 0.2, 20, ['高', 'height'], { step: 0.5 }), n: num(3, 1, 4, ['横着切几格', 'squares across'], { step: 1, opt: true }) }, end: 2,
    parts: ({ P, Q, a, b, n }, z) => {
      const [f, g] = [at3(P), at3(Q)], m = Math.max(1, Math.min(4, Math.round(n * b / a))), [w, h] = [a / n, b / m], clean = (v: number): number => (Math.abs(v) < 1e-9 ? 0 : neat(Number(v.toFixed(7)))), round = clean(sum1((x) => f(x, 0), 0, a) + sum1((y) => g(a, y), 0, b) - sum1((x) => f(x, b), 0, a) - sum1((y) => g(0, y), 0, b)), S = Math.max(a, b), e = S * 0.05, up = round >= 0
      const loop = (id: string, x: number, y: number, ww: number, hh: number, more: Record<string, string | number | boolean>): Part[] => { const q: [number, number][] = [[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]], list = up ? q : [...q].reverse(); return list.map(([u, v], i) => { const [u2, v2] = list[(i + 1) % 4]!; return p('arrow', `${id}${i}`, { x: neat(u), y: neat(v), x2: neat(u2), y2: neat(v2), ...more }) }) }
      return [
        p('space', 'sheet', { x: [neat(-S * 0.12), neat(a + S * 0.12)], y: [neat(-S * 0.34), neat(b + S * 0.1)], equal: true }), p('poly', 'region', { points: through([[0, 0], [a, 0], [a, b], [0, b]]), fill: true }), ...range(n).flatMap((i) => range(m).flatMap((j) => loop(`s${i}_${j}_`, i * w + e, j * h + e, w - 2 * e, h - 2 * e, { tone: 'green', show: 1, hide: 2 }))), ...range(n - 1, 1).map((i) => p('line', `v${i}`, { x: neat(i * w), y: 0, x2: neat(i * w), y2: b, dash: true, tone: 'muted', show: 1 })), ...range(m - 1, 1).map((j) => p('line', `h${j}`, { x: 0, y: neat(j * h), x2: a, y2: neat(j * h), dash: true, tone: 'muted', show: 1 })),
        ...loop('big', 0, 0, a, b, { tone: 'hot', thick: true }).map((one) => ({ ...one })), line(0, a / 2, -S * 0.22, z('沿着边走一圈，力顺着走就是正的', 'once round the edge, with the field is plus')), line(1, a / 2, -S * 0.22, z('里面每条线走了两遍，方向相反', 'each inner line is run twice, opposite ways')), line(2, a / 2, -S * 0.22, z('抵消光了，只剩外面这一圈', 'they cancel, only the outer edge is left'), true),
        p('read', 'round', { is: round, text: z('走一圈的积分', 'the integral round the edge'), show: 2, ask: true }), p('read', 'area', { is: round, text: z('里面 ∬(Q_x − P_y)', '∬(Q_x − P_y) inside'), show: 2 }),
      ]
    },
  }),
]
