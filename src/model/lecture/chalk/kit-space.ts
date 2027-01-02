/** 立体图共用的几样：从哪边看、长方体、一个平面切出来的那一块。没有真的三维，都是照正投影算好再画。 */
import { neat, p, range, through } from './kit-parts.js'
import type { Part } from './types.js'

export type XY = readonly [number, number]
export type V3 = readonly [number, number, number]
type Look = Record<string, string | number | boolean>
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len3 = (a: V3): number => Math.hypot(...a)
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const unit3 = (a: V3): V3 => { const n = len3(a) || 1; return [a[0] / n, a[1] / n, a[2] / n] }
/** 课本上画长方体的样子：x 往右，y 往里，z 往上。 */
export const cabinet = ([x, y, z]: V3): XY => [x + y * 0.42, z + y * 0.36]
const RAD = Math.PI / 180
/** 从斜上方看：x 朝左下，y 朝右，z 朝上。`eye` 是朝着人的方向。 */
export const view = (turn = 32, lift = 20): { see: (q: V3) => XY; eye: V3 } => {
  const [ca, sa, ce, se] = [Math.cos(turn * RAD), Math.sin(turn * RAD), Math.cos(lift * RAD), Math.sin(lift * RAD)]
  return { see: ([x, y, z]) => [y * ca - x * sa, z * ce - (x * ca + y * sa) * se], eye: [ce * ca, ce * sa, se] }
}
export const seg = (id: string, see: (q: V3) => XY, a: V3, b: V3, more: Look = {}, kind: 'line' | 'arrow' = 'line'): Part => { const [u, v] = [see(a), see(b)]; return p(kind, id, { x: neat(u[0]), y: neat(u[1]), x2: neat(v[0]), y2: neat(v[1]), ...more }) }
export const wire = (id: string, see: (q: V3) => XY, list: readonly V3[], more: Look = {}): Part => p('poly', id, { points: through(list.map(see)), open: true, ...more })
export const spot = (id: string, see: (q: V3) => XY, q: V3, more: Look = {}): Part => { const [x, y] = see(q); return p('dot', id, { x: neat(x), y: neat(y), ...more }) }
export const word = (id: string, see: (q: V3) => XY, q: V3, text: string, more: Look = {}): Part => { const [x, y] = see(q); return p('text', id, { x: neat(x), y: neat(y), text, ...more }) }
/** 三根坐标轴。 */
export const axes3 = (see: (q: V3) => XY, L: V3, back = 0): Part[] => ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const).flatMap((d, i) => { const to: V3 = [d[0] * L[0], d[1] * L[1], d[2] * L[2]], from: V3 = [-d[0] * L[0] * back, -d[1] * L[1] * back, -d[2] * L[2] * back]; return [seg(`ax${i}`, see, from, to, { tone: 'muted' }, 'arrow'), word(`an${i}`, see, to, 'xyz'[i]!, { tone: 'muted', side: (['left', 'right', 'left'] as const)[i]! })] })
/** 图要多大：把点都包进去，四边留一点。 */
export const around = (spots: readonly XY[], pad = 0.1, low = 0): { x: number[]; y: number[] } => { const xs = spots.map((q) => q[0]), ys = spots.map((q) => q[1]), w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6) * pad; return { x: [neat(Math.min(...xs) - w), neat(Math.max(...xs) + w)], y: [neat(Math.min(...ys) - w - low), neat(Math.max(...ys) + w)] } }
/** 长方体八个角：下面一圈 A、B、C、D，上面一圈跟着。 */
export const corners = (a: number, b: number, c: number): V3[] => [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]]
export const EDGES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
/** 长方体的十二条棱，挡在后面的三条画虚线。 */
export const boxOf = (id: string, see: (q: V3) => XY, list: readonly V3[], hidden: number, more: Look = {}): Part[] => EDGES.map(([i, j], k) => seg(`${id}${k}`, see, list[i]!, list[j]!, { tone: 'ink', ...more, ...(i === hidden || j === hidden ? { dash: true, tone: 'muted' } : {}) }))
/** 平面 n·q = d 在一个正方体里露出来的那一块。 */
export const slice = (n: V3, d: number, mid: V3, half: number): V3[] => {
  const list = corners(2 * half, 2 * half, 2 * half).map((q) => add3(add3(q, [half, half, half], -1), mid)), hits: V3[] = []
  for (const [i, j] of EDGES) { const [a, b] = [list[i]!, list[j]!], [u, v] = [dot3(n, a) - d, dot3(n, b) - d]; if (Math.abs(u) < 1e-9) hits.push(a); if (Math.abs(v) < 1e-9) hits.push(b); if (u * v < -1e-15) hits.push(add3(a, add3(b, a, -1), u / (u - v))) }
  const own = hits.filter((q, i) => hits.findIndex((r) => len3(add3(q, r, -1)) < 1e-7) === i)
  if (own.length < 3) return []
  const c = own.reduce<V3>((s, q) => add3(s, q, 1 / own.length), [0, 0, 0]), e = unit3(add3(own[0]!, c, -1)), f = unit3(cross3(n, e)), turn = (q: V3): number => { const w = add3(q, c, -1); return Math.atan2(dot3(w, f), dot3(w, e)) }
  return own.sort((a, b) => turn(a) - turn(b))
}
/** 直线 q + t·d 落在正方体里的一段。 */
export const inside = (q: V3, d: V3, mid: V3, half: number): [V3, V3] | undefined => {
  let [lo, hi] = [-Infinity, Infinity]
  for (const i of [0, 1, 2] as const) { if (Math.abs(d[i]) < 1e-12) { if (Math.abs(q[i] - mid[i]) > half + 1e-9) return undefined; continue } const [a, b] = [(mid[i] - half - q[i]) / d[i], (mid[i] + half - q[i]) / d[i]]; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)) }
  return hi - lo > 1e-9 ? [add3(q, d, lo), add3(q, d, hi)] : undefined
}
export const ring3 = (f: (t: number) => V3, n = 48, from = 0, to = 2 * Math.PI): V3[] => range(n + 1).map((i) => f(from + (to - from) * i / n))
