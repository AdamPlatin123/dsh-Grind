/** 立体几何和空间解析几何：长方体里的角、空间里的点、球、两个向量、平面、三个平面、二次曲面、切平面、柱坐标和球坐标、旋转体。 */
import { neat, num, p, range, rowOf, said, through } from './kit-parts.js'
import { add3, around, axes3, boxOf, cabinet, corners, cross3, dot3, inside, len3, ring3, seg, slice, spot, unit3, view, wire, word, type V3 } from './kit-space.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const RAD = Math.PI / 180, trio = (text: string): V3 => rowOf(text) as unknown as V3, good = (text: string, n = 3): boolean => { const v = rowOf(text); return v.length === n && v.every(Number.isFinite) }
const spell = (v: readonly number[]): string => `(${v.map((n) => said(Number(n.toFixed(3)) + 0)).join(', ')})`
/** `"A1B"` 拆成一个个点的名字。A′ 和 A1 是一回事。 */
export const namesOf = (text: string): string[] => (text.replace(/['′₁]/g, '1').match(/[A-Z]1?/g) ?? [])
type Turn = { kind: 'lines' | 'line and plane' | 'planes'; angle: number }
/** 两样东西的夹角：两个字母是直线，三个以上是平面。 */
export const angleOf = (spots: Readonly<Record<string, V3>>, first: readonly string[], second: readonly string[]): Turn => {
  const way = (one: readonly string[]): V3 => { const q = one.map((k) => spots[k]!); return one.length === 2 ? unit3(add3(q[1]!, q[0]!, -1)) : unit3(cross3(add3(q[1]!, q[0]!, -1), add3(q[2]!, q[0]!, -1))) }
  const [u, v] = [way(first), way(second)], c = Math.min(1, Math.abs(dot3(u, v))), lines = [first, second].filter((one) => one.length === 2).length
  if (lines === 2) return { kind: 'lines', angle: Math.acos(c) / RAD }
  if (lines === 1) return { kind: 'line and plane', angle: Math.asin(c) / RAD }
  const [e, f] = crease(spots, first, second).arms
  return { kind: 'planes', angle: Math.acos(Math.max(-1, Math.min(1, dot3(e, f)))) / RAD }
}
/** 两个面的交线，和从交线上一点往两个面里各引一条垂线。 */
const crease = (spots: Readonly<Record<string, V3>>, first: readonly string[], second: readonly string[]): { foot: V3; arms: [V3, V3] } => {
  const [P, Q] = [first, second].map((one) => one.map((k) => spots[k]!)) as [V3[], V3[]], flat = (q: readonly V3[]): V3 => unit3(cross3(add3(q[1]!, q[0]!, -1), add3(q[2]!, q[0]!, -1))), [n, m] = [flat(P), flat(Q)], d = unit3(cross3(n, m)), mid = (q: readonly V3[]): V3 => q.reduce<V3>((s, one) => add3(s, one, 1 / q.length), [0, 0, 0])
  const shared = P.filter((q) => Math.abs(dot3(m, add3(q, Q[0]!, -1))) < 1e-9), c1 = dot3(n, P[0]!), c2 = dot3(m, Q[0]!), c = dot3(n, m), D = 1 - c * c, base: V3 = [0, 1, 2].map((i) => ((c1 - c2 * c) * n[i as 0]! + (c2 - c1 * c) * m[i as 0]!) / (D || 1)) as unknown as V3
  const near = shared.length ? mid(shared) : add3(base, d, dot3(add3(mid(P), base, -1), d)), off = (one: V3): V3 => { const w = add3(one, near, -1); return add3(w, d, -dot3(w, d)) }, both = (q: readonly V3[]): boolean => len3(off(mid(q))) < 1e-9
  // 交线从面的正中穿过时，两边都有，取和另一面夹得小的那边
  const arm = (q: readonly V3[]): V3 => unit3(both(q) ? q.map(off).sort((u, v) => len3(v) - len3(u))[0]! : off(mid(q))), a = arm(P), b = arm(Q), turn = (both(P) || both(Q)) && dot3(a, b) < 0
  return { foot: near, arms: [turn && both(P) ? [-a[0], -a[1], -a[2]] : a, turn && !both(P) ? [-b[0], -b[1], -b[2]] : b] }
}
/** 三个平面一起的秩：系数的、连右边一起的，和一个公共点、公共方向。 */
export const meet3 = (rows: readonly (readonly number[])[]): { r: number; ra: number; point?: V3; dir?: V3 } => {
  const m = rows.map((row) => [...row]), lead: number[] = []; let r = 0
  for (let c = 0; c < 4 && r < 3; c += 1) { let k = r; for (let i = r; i < 3; i += 1) if (Math.abs(m[i]![c]!) > Math.abs(m[k]![c]!)) k = i; if (Math.abs(m[k]![c]!) < 1e-9) continue; [m[r], m[k]] = [m[k]!, m[r]!]; const top = m[r]![c]!; m[r] = m[r]!.map((v) => v / top); for (let i = 0; i < 3; i += 1) if (i !== r) { const f = m[i]![c]!; m[i] = m[i]!.map((v, j) => v - f * m[r]![j]!) } lead.push(c); r += 1 }
  const ra = lead.length, own = lead.filter((c) => c < 3)
  if (own.length !== ra) return { r: own.length, ra }
  const point = [0, 0, 0]; own.forEach((c, i) => { point[c] = m[i]![3]! }); const free = [0, 1, 2].find((c) => !own.includes(c))
  if (own.length !== 2 || free === undefined) return { r: own.length, ra, point: point as unknown as V3 }
  const dir = [0, 0, 0]; dir[free] = 1; own.forEach((c, i) => { dir[c] = -m[i]![free]! })
  return { r: 2, ra, point: point as unknown as V3, dir: unit3(dir as unknown as V3) }
}
const BALLS = ['around a box', 'around a corner', 'around a regular tetrahedron', 'inside a cube', 'touching the edges of a cube'] as const

export const SOLID: readonly Material[] = [
  material<{ a: number; b: number; c: number; extra: string[]; first: string; second: string }>({
    name: 'box-angle', title: ['长方体里的角：线和线、线和面、面和面', 'Angles inside a box'], course: 'school math',
    cue: /异面直线|线(?:与|和)?面(?:所成的?)?角|二面角|线面(?:垂直|平行)|面面(?:垂直|平行)|(?:正|长)方体.{0,16}(?:所成|夹角|垂直|平行|角)|ABCD\s*[-–—]\s*A|skew lines|dihedral|angle between (?:a|the|two) (?:lines? and|planes?)|perpendicular to (?:a|the) plane/i,
    shows: 'a box with the two lines or faces you name drawn in, then one line slid over until they meet, or dropped onto the plane, so the angle can be seen and read',
    inputs: { a: num(2, 0.2, 100, ['AB', 'AB'], { step: 0.5 }), b: num(2, 0.2, 100, ['AD', 'AD'], { step: 0.5 }), c: num(2, 0.2, 100, ['AA_1', 'AA_1'], { step: 0.5 }), extra: { value: ['E 0.5 0 1'], most: 4, opt: true, unsaid: [], is: 'more points as parts of AB, AD, AA1, such as "E 0.5 0 1"' }, first: { value: 'A1B', is: 'two letters for a line, three or more for a face, such as "A1B" or "ABCD"' }, second: { value: 'AC', is: 'the other line or face' } }, end: 1,
    check: ({ extra, first, second }) => { const known = ['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1', ...extra.map((one) => one.trim().split(/\s+/)[0]!)], bad = [first, second].find((one) => namesOf(one).length < 2 || namesOf(one).some((k) => !known.includes(k))); if (extra.some((one) => !/^[A-Z]1?\s/.test(one.trim()) || !good(one.trim().replace(/^\S+\s+/, '')))) return 'write each extra point as "E 0.5 0 1"'; return bad ? `"${bad}" has a point that is not in the picture` : undefined },
    parts: ({ a, b, c, extra, first, second }, z) => {
      const box = corners(a, b, c), names = ['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'], spots: Record<string, V3> = Object.fromEntries(names.map((k, i) => [k, box[i]!])); for (const one of extra) { const [k, ...v] = one.trim().split(/\s+/); const [x, y, w] = v.map(Number) as [number, number, number]; spots[k!] = [x * a, y * b, w * c] }
      const [F, G] = [namesOf(first), namesOf(second)], { kind, angle } = angleOf(spots, F, G), at = (k: string): V3 => spots[k]!, big = Math.max(a, b, c), nice = (k: string): string => k.replace('1', '_1'), draw = (id: string, one: readonly string[], tone: string): Part[] => (one.length === 2 ? [seg(id, cabinet, at(one[0]!), at(one[1]!), { thick: true, tone })] : [p('poly', id, { points: through(one.map((k) => cabinet(at(k)))), fill: true, tone })]), held = (q: V3): boolean => q.every((v, i) => v > -1e-9 && v < [a, b, c][i]! + 1e-9), extraParts: Part[] = [], more: V3[] = []
      if (kind === 'lines') {
        // 把第二条搬到和第一条碰头的地方，尽量还在长方体里
        const ways = [F, [...F].reverse()].flatMap((f) => [G, [...G].reverse()].map((g) => ({ on: at(f[0]!), arm: at(f[1]!), to: add3(at(f[0]!), add3(at(g[1]!), at(g[0]!), -1)) }))), { on, arm, to } = ways.find((w) => held(w.to)) ?? ways[0]!, half = (q: V3): V3 => add3(on, unit3(add3(q, on, -1)), big * 0.3), flip = dot3(add3(arm, on, -1), add3(to, on, -1)) < -1e-9
        more.push(to); extraParts.push(seg('slid', cabinet, on, to, { dash: true, thick: true, tone: 'violet', show: 1 })); if (!flip && angle > 1) extraParts.push(wire('bow', cabinet, range(9).map((i) => { const q = add3(half(arm), add3(half(to), half(arm), -1), i / 8); return add3(on, unit3(add3(q, on, -1)), big * 0.3) }), { tone: 'green', show: 1 }))
      } else if (kind === 'line and plane') {
        const [l, f] = F.length === 2 ? [F, G] : [G, F], n = unit3(cross3(add3(at(f[1]!), at(f[0]!), -1), add3(at(f[2]!), at(f[0]!), -1))), h = (q: V3): number => dot3(n, add3(q, at(f[0]!), -1)), [u, v] = l.map(at).sort((q, r) => Math.abs(h(r)) - Math.abs(h(q))) as [V3, V3], foot = add3(u, n, -h(u)), low = add3(v, n, -h(v))
        if (Math.abs(h(u)) > 1e-9) extraParts.push(seg('drop', cabinet, u, foot, { dash: true, tone: 'green', show: 1 })); if (len3(add3(foot, low, -1)) > 1e-9) extraParts.push(seg('under', cabinet, low, foot, { thick: true, tone: 'green', show: 1 })); if (Math.abs(h(v)) > 1e-9) extraParts.push(seg('drop2', cabinet, v, low, { dash: true, tone: 'green', show: 1 }))
      } else if (angle > 1e-6 && angle < 180 - 1e-6) { const { foot, arms } = crease(spots, F, G); arms.forEach((arm, i) => extraParts.push(seg(`arm${i}`, cabinet, foot, add3(foot, arm, big * 0.42), { thick: true, tone: 'green', show: 1 }))); extraParts.push(spot('foot', cabinet, foot, { tone: 'green', show: 1 })) }
      const label: Readonly<Record<string, string>> = { A: 'left', B: 'right', C: 'right', D: 'left', A1: 'left', B1: 'right', C1: 'above', D1: 'above' }, every = [...Object.values(spots), ...more].map(cabinet)
      return [
        p('space', 'sheet', { ...around(every, 0.14), equal: true }), ...draw('first', F, 'hot'), ...draw('second', G, 'violet'), ...boxOf('e', cabinet, box, 3), ...extraParts,
        ...Object.keys(spots).map((k) => word(`n${k}`, cabinet, at(k), nice(k), { tone: 'ink', side: label[k] ?? (at(k)[2] > c / 2 ? 'above' : 'below') })), ...extra.map((one, i) => spot(`x${i}`, cabinet, at(one.trim().split(/\s+/)[0]!), { tone: 'ink' })),
        p('read', 'angle', { is: neat(angle), text: z('夹角（度）', 'angle (deg)'), show: 1, ask: true }), p('read', 'so', { is: Math.abs(angle - 90) < 1e-6 ? 1 : angle < 1e-6 || angle > 180 - 1e-6 ? 2 : 0, text: z('它们', 'they are'), options: z('斜着|垂直|平行', 'at a slant|at right angles|parallel').split('|'), show: 1 }), p('read', 'cos', { is: Math.abs(angle - 90) < 1e-9 ? 0 : neat(Math.cos(angle * RAD)), text: 'cos', show: 1 }),
      ]
    },
  }),
  material<{ x: number; y: number; z: number; x2: number; y2: number; z2: number }>({
    name: 'space-point', title: ['空间直角坐标系里的点', 'A point in space'], course: 'school math',
    cue: /空间(?:直角)?坐标(?:系)?|空间(?:中)?(?:两点|一点|的点|向量的坐标)|三维坐标|(?:coordinates?|point|distance) in (?:3D|space|three dimensions)|three[- ]dimensional coordinates/i,
    shows: 'the three axes and a point reached by walking along x, then y, then z, with the box those steps make: its diagonal is the distance',
    inputs: { x: num(3, -50, 50, ['x', 'x'], { step: 0.5 }), y: num(4, -50, 50, ['y', 'y'], { step: 0.5 }), z: num(3, -50, 50, ['z', 'z'], { step: 0.5 }), x2: num(0, -50, 50, ['x_2', 'x_2'], { step: 0.5, opt: true, unsaid: 0 }), y2: num(0, -50, 50, ['y_2', 'y_2'], { step: 0.5, opt: true, unsaid: 0 }), z2: num(0, -50, 50, ['z_2', 'z_2'], { step: 0.5, opt: true, unsaid: 0 }) },
    check: (v) => (v.x === v.x2 && v.y === v.y2 && v.z === v.z2 ? 'the two points are the same' : undefined),
    parts: (v, z) => {
      const P: V3 = [v.x, v.y, v.z], Q: V3 = [v.x2, v.y2, v.z2], origin = len3(Q) === 0, { see } = view(34, 22), R = Math.max(...P.map(Math.abs), ...Q.map(Math.abs)), L = (i: 0 | 1 | 2): number => Math.max(R * 0.45, P[i], Q[i]) * 1.22, back = (i: 0 | 1 | 2): number => -Math.min(0, P[i], Q[i]) * 1.1, steps: V3[] = [Q, [P[0], Q[1], Q[2]], [P[0], P[1], Q[2]], P]
      const axis = (i: 0 | 1 | 2): Part[] => { const on = (k: number): V3 => [0, 1, 2].map((j) => (j === i ? k : 0)) as unknown as V3; return [seg(`ax${i}`, see, on(-back(i)), on(L(i)), { tone: 'muted' }, 'arrow'), word(`an${i}`, see, on(L(i)), 'xyz'[i]!, { tone: 'muted', side: (['left', 'right', 'above'] as const)[i]! })] }, box = corners(1, 1, 1).map((q) => q.map((t, i) => Q[i as 0]! + (P[i as 0]! - Q[i as 0]!) * t) as unknown as V3)
      const all: V3[] = [P, Q, ...box, [L(0), 0, 0], [0, L(1), 0], [0, 0, L(2)], [-back(0), 0, 0], [0, -back(1), 0], [0, 0, -back(2)]], diff = P.map((t, i) => t - Q[i as 0]!)
      return [
        p('space', 'sheet', { ...around(all.map(see), 0.12), equal: true }), ...axis(0), ...axis(1), ...axis(2), ...([[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] as const).filter(([i, j]) => len3(add3(box[i]!, box[j]!, -1)) > 1e-9).map(([i, j], k) => seg(`b${k}`, see, box[i]!, box[j]!, { tone: 'muted', dash: true })),
        ...steps.slice(1).flatMap((q, i) => (len3(add3(q, steps[i]!, -1)) < 1e-9 ? [] : [seg(`s${i}`, see, steps[i]!, q, { thick: true, tone: (['blue', 'green', 'violet'] as const)[i]!, text: `{${neat(Math.abs(diff[i]!))}}` })])), seg('d', see, Q, P, { thick: true, tone: 'hot' }),
        spot('P', see, P, { text: `P${spell(P)}`, tone: 'hot' }), ...(origin ? [spot('O', see, Q, { text: 'O', tone: 'ink', side: 'left' })] : [spot('Q', see, Q, { text: `Q${spell(Q)}`, tone: 'ink', side: 'below' })]),
        p('read', 'far', { is: neat(len3(add3(P, Q, -1))), text: origin ? '|OP|' : '|PQ|', ask: true }), p('read', 'floor', { is: neat(Math.hypot(diff[0]!, diff[1]!)), text: z('在底面上的那段', 'its part on the floor') }),
      ]
    },
  }),
  material<{ how: string; a: number; b: number; c: number }>({
    name: 'ball-and-box', title: ['外接球和内切球', 'A ball around or inside a solid'], course: 'school math',
    cue: /外接球|内切球|棱切球|(?:球|顶点).{0,8}(?:同一(?:个)?球面|球面上)|补成(?:长|正)方体|circumscribed sphere|inscribed sphere|circumsphere|insphere|sphere (?:around|inside) a (?:cube|box|tetrahedron)/i,
    shows: 'the solid and its ball to scale, then the length that gives the radius: the long diagonal of the box, the side of the cube, or the box a corner can be filled up to',
    inputs: { how: { value: 'around a box', pick: [...BALLS] }, a: num(3, 0.1, 100, ['a（棱长）', 'a (edge)'], { step: 0.5 }), b: num(4, 0.1, 100, ['b', 'b'], { step: 0.5, opt: true, unsaid: (v) => v.a as number, need: ({ how }) => String(how).startsWith('around a') && how !== 'around a regular tetrahedron' }), c: num(5, 0.1, 100, ['c', 'c'], { step: 0.5, opt: true, unsaid: (v) => v.a as number, need: ({ how }) => String(how).startsWith('around a') && how !== 'around a regular tetrahedron' }) }, end: 1,
    parts: ({ how, a, b, c }, z) => {
      const k = (BALLS as readonly string[]).indexOf(how), s: V3 = k < 2 ? [a, b, c] : k === 2 ? [a / Math.SQRT2, a / Math.SQRT2, a / Math.SQRT2] : [a, a, a], { see } = view(35, 18), mid = add3([0, 0, 0], s, 0.5), box = corners(...s).map((q) => add3(q, mid, -1)), R = k < 3 ? len3(s) / 2 : k === 3 ? a / 2 : a * Math.SQRT2 / 2, flat = ring3((t) => [R * Math.cos(t), R * Math.sin(t), 0])
      const pick = k === 1 ? [0, 1, 3, 4] : k === 2 ? [0, 2, 5, 7] : [], sides = pick.flatMap((i, n) => pick.slice(n + 1).map((j) => [i, j] as const)), ends: readonly [V3, V3] = k < 3 ? [box[k === 2 ? 1 : 0]!, box[k === 2 ? 7 : 6]!] : k === 3 ? [[0, -R, 0], [0, R, 0]] : [[0, -s[1] / 2, -s[2] / 2], [0, s[1] / 2, s[2] / 2]], real: readonly [V3, V3] = k === 2 ? [box[0]!, box[6]!] : ends
      return [
        p('space', 'sheet', { ...around([[-R, -R], [R, R], ...box.map(see)], 0.08), equal: true }), p('circle', 'ball', { x: 0, y: 0, r: neat(R), fill: true, tone: 'blue' }), wire('belt', see, flat, { dash: true, tone: 'blue' }),
        ...(k === 1 || k === 2 ? [...sides.map(([i, j], n) => seg(`t${n}`, see, box[i]!, box[j]!, { thick: true, tone: 'ink' })), ...boxOf('e', see, box, 0, { dash: true, tone: 'muted', show: 1 })] : boxOf('e', see, box, 0)),
        seg('across', see, real[0], real[1], { thick: true, tone: 'hot', show: 1 }), spot('O', see, [0, 0, 0], { text: 'O', tone: 'hot', show: 1 }),
        p('read', 'long', { is: neat(2 * R), text: k < 3 ? z('长方体的对角线 = 2R', 'the box diagonal = 2R') : k === 3 ? z('棱长 = 2R', 'the edge = 2R') : z('面对角线 = 2R', 'the face diagonal = 2R'), show: 1 }), p('read', 'R', { is: neat(R), text: 'R', show: 1, ask: true }), p('read', 'S', { is: neat(4 * Math.PI * R * R), text: z('表面积', 'surface'), show: 1 }), p('read', 'V', { is: neat(4 / 3 * Math.PI * R ** 3), text: z('体积', 'volume'), show: 1 }),
      ]
    },
  }),
  material<{ a: string; b: string; c: string }>({
    name: 'cross-product', title: ['两个向量的叉积', 'The cross product'], course: 'calculus',
    cue: /向量积|叉积|叉乘|外积(?!累)|混合积|平行六面体|右手(?:螺旋)?(?:定则|法则|系).{0,8}向量|[ab]\s*(?:×|\\times)\s*[ab]\b.{0,10}(?:向量|垂直|面积)|cross product|(?:scalar )?triple product|parallelepiped/i,
    shows: 'two arrows in space with the parallelogram they span, and the third arrow standing straight up from it; with a third vector, the slanted box and its volume',
    inputs: { a: { value: '2 0 0', is: 'a as "x y z"' }, b: { value: '1 2 0', is: 'b as "x y z"' }, c: { value: '', is: 'a third vector for the volume', opt: true, unsaid: '' } }, end: 1,
    check: ({ a, b, c }) => (!good(a) || !good(b) || (c && !good(c)) ? 'write each vector as "x y z"' : len3(cross3(trio(a), trio(b))) < 1e-9 ? 'a and b lie on one line: their cross product is 0 and there is no parallelogram' : undefined),
    parts: (v, z) => {
      const [A, B] = [trio(v.a), trio(v.b)], C = v.c ? trio(v.c) : undefined, N = cross3(A, B), { see } = view(36, 24), big = Math.max(len3(A), len3(B), C ? len3(C) : 0), long = len3(N) > big * 1.8 || len3(N) < big * 0.35, M = long ? add3([0, 0, 0], unit3(N), big * 1.1) : N, o: V3 = [0, 0, 0], sum = add3(A, B), L = big * 0.9, all = [o, A, B, sum, M, ...(C ? [C, add3(C, A), add3(C, B), add3(C, sum)] : [])]
      return [
        p('space', 'sheet', { ...around([...all, [L, 0, 0] as V3, [0, L, 0] as V3, [0, 0, L] as V3].map(see), 0.13), equal: true }), ...axes3(see, [L, L, L]), p('poly', 'flat', { points: through([o, A, sum, B].map(see)), fill: true, tone: 'green' }), seg('a', see, o, A, { thick: true }, 'arrow'), word('na', see, add3(o, A, 1.06), 'a', { tone: 'blue', side: 'below' }), seg('b', see, o, B, { thick: true, tone: 'violet' }, 'arrow'), word('nb', see, add3(o, B, 1.06), 'b', { tone: 'violet', side: 'right' }),
        ...(C ? [seg('c', see, o, C, { thick: true, tone: 'ink' }, 'arrow'), word('nc', see, add3(o, C, 1.05), 'c', { tone: 'ink', side: 'above' }), ...[[A, add3(A, C)], [B, add3(B, C)], [sum, add3(sum, C)], [C, add3(A, C)], [C, add3(B, C)], [add3(A, C), add3(sum, C)], [add3(B, C), add3(sum, C)]].map(([q, r], i) => seg(`e${i}`, see, q!, r!, { tone: 'muted', show: 1 }))] : []),
        seg('n', see, o, M, { thick: true, tone: 'hot', show: 1 }, 'arrow'), word('nn', see, add3(o, M, 1.05), 'a × b', { tone: 'hot', show: 1, side: see(M)[1] >= 0 ? 'above' : 'below' }),
        p('read', 'cross', { is: 0, text: 'a × b', options: [spell(N)], show: 1 }), p('read', 'area', { is: neat(len3(N)), text: z('平行四边形面积', 'area'), show: 1, ask: true }), ...(C ? [p('read', 'V', { is: neat(Math.abs(dot3(N, C))), text: z('斜盒子体积', 'volume'), show: 1 })] : []), ...(long ? [p('read', 'len', { is: 0, text: z('箭头长短', 'arrow length'), options: [z('没按比例，只看方向', 'not to scale')], show: 1 })] : []),
      ]
    },
  }),
  material<{ plane: string; P: string; dir: string }>({
    name: 'plane-line', title: ['平面、它的法向量，和点到它的距离', 'A plane, its normal and a distance'], course: 'calculus',
    cue: /平面(?:(?:与|和|、)直线)?(?:的)?(?:方程|法向量|点法式|一般式)|法向量|点到平面|直线(?:与|和)平面.{0,6}(?:交点|夹角|方程)|空间直线|equation of (?:a|the) plane|normal (?:vector )?(?:to|of) (?:a|the) plane|(?:point|distance).{0,12}to (?:a|the) plane|line in space/i,
    shows: 'a piece of the plane with its normal standing on it, the point, and the shortest way down to the plane; with a direction, also where the line through the point goes through the plane',
    inputs: { plane: { value: '1 2 2 -6', is: 'A B C D of Ax + By + Cz + D = 0' }, P: { value: '3 2 4', is: 'the point as "x y z"' }, dir: { value: '', is: 'direction of a line through the point, "x y z"', opt: true, unsaid: '' } }, end: 1,
    check: ({ plane, P, dir }) => { if (!good(plane, 4) || !good(P) || (dir && !good(dir))) return 'write the plane as "A B C D" and the point as "x y z"'; const n = rowOf(plane); return Math.hypot(n[0]!, n[1]!, n[2]!) < 1e-9 ? 'A, B and C cannot all be 0' : undefined },
    parts: ({ plane, P: where, dir }, z) => {
      const [a, b, c, d] = rowOf(plane) as [number, number, number, number], n: V3 = [a, b, c], P = trio(where), N = unit3(n), h = (dot3(n, P) + d) / len3(n), F = add3(P, N, -h), D = dir ? trio(dir) : undefined, cut = D && Math.abs(dot3(n, D)) > 1e-9 ? add3(P, D, -(dot3(n, P) + d) / dot3(n, D)) : undefined, far = cut && len3(add3(cut, F, -1)) < Math.max(3, Math.abs(h)) * 4, half = Math.max(1, Math.abs(h) * 0.8, far ? len3(add3(cut!, F, -1)) * 1.15 : 0), e = unit3(cross3(N, Math.abs(N[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), f = cross3(N, e), turn = [35, 60, 5, -25, 85, -50].reduce((best, t) => { const off = (k: number): number => Math.abs(Math.abs(dot3(view(k, 24).eye, N)) - 0.3); return off(t) < off(best) - 0.12 ? t : best }, 35), { see } = view(turn, 24), sheet = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => add3(add3(F, e, i * half), f, j * half)), foot = add3(add3(F, e, -half * 0.6), f, half * 0.45), up = add3(foot, N, half * 0.75), L = Math.max(...P.map(Math.abs), half) * 0.8, off = Math.abs(h) > 1e-9
      const all = [...sheet, P, up, [L, 0, 0] as V3, [0, L, 0] as V3, [0, 0, L] as V3, [0, 0, 0] as V3, ...(far ? [cut!] : [])], term = (k: number, s: string): string => (k === 0 ? '' : `${k < 0 ? ' − ' : ' + '}${Math.abs(k) === 1 && s ? '' : Math.abs(k)}${s}`), name = `${term(a, 'x')}${term(b, 'y')}${term(c, 'z')}${term(d, '')} = 0`.replace(/^ \+ /, '').replace(/^ − /, '−')
      return [
        p('space', 'sheet', { ...around(all.map(see), 0.12), equal: true }), ...axes3(see, [L, L, L]), p('poly', 'flat', { points: through(sheet.map(see)), fill: true }), seg('n', see, foot, up, { thick: true, tone: 'violet' }, 'arrow'), word('nn', see, up, 'n', { tone: 'violet', side: 'above' }),
        ...(off ? [seg('way', see, P, F, { thick: true, tone: 'hot', dash: true, show: 1 }), spot('F', see, F, { tone: 'hot', show: 1, text: z('垂足', 'foot'), side: 'below' })] : []), spot('P', see, P, { text: 'P', tone: 'ink' }), ...(far ? [seg('l', see, add3(P, add3(cut!, P, -1), -0.3), add3(P, add3(cut!, P, -1), 1.25), { tone: 'green', thick: true }), spot('Q', see, cut!, { text: 'Q', tone: 'green', show: 1 })] : []),
        p('read', 'eq', { is: 0, text: z('平面', 'plane'), options: [name] }), p('read', 'far', { is: neat(Math.abs(h)), text: z('P 到平面', 'from P to it'), show: 1, ask: true }), ...(cut ? [p('read', 'Q', { is: 0, text: z('直线穿过平面在', 'the line meets it at'), options: [spell(cut)], show: 1 })] : D ? [p('read', 'Q', { is: 0, text: z('直线和平面', 'line and plane'), options: [z('平行', 'parallel')], show: 1 })] : []),
      ]
    },
  }),
  material<{ rows: string[] }>({
    name: 'three-planes', title: ['三个方程就是三个平面', 'Three equations, three planes'], course: 'linear algebra',
    cue: /三元(?:一次|线性)?方程组|三个平面|(?:方程组|平面).{0,10}(?:无解|唯一解|无穷多解).{0,10}(?:平面|几何|秩)?|系数矩阵.{0,8}秩.{0,10}(?:解|增广)|增广矩阵|three planes|system of three (?:linear )?equations|(?:rank|augmented matrix).{0,20}(?:solution|consistent)/i,
    shows: 'the three planes cut out of one cube, each in its own colour, with the lines where two of them cross: they share one point, a whole line, or nothing',
    inputs: { rows: { value: ['1 1 1 3', '1 -1 0 0', '0 1 -1 0'], most: 3, is: 'three rows "a b c d" for ax + by + cz = d' } }, end: 1,
    check: ({ rows }) => (rows.length !== 3 || rows.some((one) => !good(one, 4)) ? 'write three rows, each "a b c d"' : rows.some((one) => Math.hypot(...rowOf(one).slice(0, 3)) < 1e-9) ? 'a row with a = b = c = 0 is not a plane' : undefined),
    parts: ({ rows }, z) => {
      const R = rows.map(rowOf), { r, ra, point, dir } = meet3(R), near = R.map((q) => { const n = q.slice(0, 3) as unknown as V3; return add3([0, 0, 0], n, q[3]! / dot3(n, n)) }), mid: V3 = point ?? near.reduce<V3>((s, q) => add3(s, q, 1 / 3), [0, 0, 0]), half = point ? 2 : Math.max(1.5, ...near.map((q) => len3(add3(q, mid, -1)) * 1.25)), { see } = view(33, 21), tones = ['blue', 'green', 'violet'] as const, face = R.map((q) => slice(q.slice(0, 3) as unknown as V3, q[3]!, mid, half)), cube = corners(2 * half, 2 * half, 2 * half).map((q) => add3(add3(q, [half, half, half], -1), mid))
      const pairs = ([[0, 1], [0, 2], [1, 2]] as const).flatMap(([i, j]) => { const both = meet3([R[i]!, R[j]!, R[j]!]), line = both.r === 2 && both.point && both.dir ? inside(both.point, both.dir, mid, half) : undefined; return line ? [line] : [] }), what = ra > r ? 2 : r === 3 ? 0 : 1, names = R.map(([a, b, c, d]) => [[a!, 'x'], [b!, 'y'], [c!, 'z']].map(([k, s]) => (k === 0 ? '' : `${(k as number) < 0 ? ' − ' : ' + '}${Math.abs(k as number) === 1 ? '' : Math.abs(k as number)}${s}`)).join('').replace(/^ \+ /, '').replace(/^ − /, '−') + ` = ${said(d!)}`)
      return [
        p('space', 'sheet', { ...around(cube.map(see), 0.05), equal: true }), ...boxOf('e', see, cube, 0, { tone: 'muted', dash: true }), ...face.flatMap((q, i) => (q.length ? [p('poly', `f${i}`, { points: through(q.map(see)), fill: true, tone: tones[i]! })] : [])), ...pairs.map(([q, s], i) => seg(`l${i}`, see, q, s, { tone: 'ink', thick: true, show: 1 })),
        ...(what === 0 ? [spot('S', see, point!, { tone: 'hot', show: 1 })] : what === 1 && dir ? (() => { const both = inside(point!, dir, mid, half); return both ? [seg('all', see, both[0], both[1], { tone: 'hot', thick: true, show: 1 })] : [] })() : []),
        ...names.map((text, i) => p('read', `p${i}`, { is: 0, text: [z('蓝', 'blue'), z('绿', 'green'), z('紫', 'violet')][i]!, options: [text] })), p('read', 'rank', { is: 0, text: z('秩', 'ranks'), options: [`${r}${z('，加上右边 ', ', with d: ')}${ra}`], show: 1 }), p('read', 'so', { is: what, text: z('公共的点', 'shared points'), options: [point && what === 0 ? z('只有一个 ', 'just one ') + spell(point) : '1', r === 2 ? z('一整条直线', 'a whole line') : z('整个平面', 'a whole plane'), z('没有', 'none')], show: 1, ask: true }),
      ]
    },
  }),
]
