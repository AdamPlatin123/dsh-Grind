/**
 * 坐标平面上的箭头：每支箭头现在在哪、一步变换变到哪、画面该框住多大一块。全是纯函数。
 *
 * 模型只说「u 是 (2, 1)」「w 是 2 倍 u 加 v」「整个平面乘上这个矩阵」，坐标都由程序算，画面和数字不会对不上。
 */
import type { PlaneAction, PlaneVector, TransformAction, VectorAction } from './types.js'

export type Mat = readonly [number, number, number, number]
export interface Vec { readonly x: number; readonly y: number }
export const IDENTITY: Mat = [1, 0, 0, 1]

export const apply = ([a, b, c, d]: Mat, { x, y }: Vec): Vec => ({ x: a * x + b * y, y: c * x + d * y })
/** 先做 `first`，再做 `then`。 */
export const compose = (then: Mat, first: Mat): Mat => [
  then[0] * first[0] + then[1] * first[2], then[0] * first[1] + then[1] * first[3],
  then[2] * first[0] + then[3] * first[2], then[2] * first[1] + then[3] * first[3],
]
export const det = ([a, b, c, d]: Mat): number => a * d - b * c
export const toMat = (values: readonly number[]): Mat => [values[0] ?? 1, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1]
const mix = (from: number, to: number, t: number): number => from + (to - from) * t
/** 从「不动」慢慢变到这个矩阵，网格线在半路上也一直是直的。 */
export const partway = (matrix: Mat, t: number): Mat => [mix(1, matrix[0], t), mix(0, matrix[1], t), mix(0, matrix[2], t), mix(1, matrix[3], t)]

export interface Arrow extends PlaneVector { readonly x: number; readonly y: number }
export interface PlaneState { readonly arrows: readonly Arrow[]; readonly grid: Mat }
export type PlaneMove = VectorAction | TransformAction

/** 由别的箭头拼出来的，坐标现算。拼的时候只看排在它前面的，不会绕圈。 */
export function resolve(vectors: readonly PlaneVector[]): Arrow[] {
  const done = new Map<string, Arrow>()
  for (const vector of vectors) {
    const at = vector.combo
      ? vector.combo.reduce((sum, { of, by }) => ({ x: sum.x + by * (done.get(of)?.x ?? 0), y: sum.y + by * (done.get(of)?.y ?? 0) }), { x: 0, y: 0 })
      : { x: vector.x ?? 0, y: vector.y ?? 0 }
    done.set(vector.name, { ...vector, ...at })
  }
  return [...done.values()]
}

export const startOf = (plane: Pick<PlaneAction, 'vectors'>): PlaneState => ({ arrows: resolve(plane.vectors), grid: IDENTITY })

/** 做完一步以后的样子。`t` 小于 1 就是半路上。 */
export function step(state: PlaneState, move: PlaneMove, t = 1): PlaneState {
  if (move.type === 'transform') {
    const now = partway(toMat(move.matrix), t)
    return { grid: compose(now, state.grid), arrows: state.arrows.map((arrow) => ({ ...arrow, ...apply(now, arrow) })) }
  }
  const { type: _type, target: _target, ...next } = move
  const old = state.arrows.find(({ name }) => name === next.name)
  const list: PlaneVector[] = old ? state.arrows.map((arrow) => (arrow.name === next.name ? { ...next, label: next.label ?? old.label, as: next.as ?? old.as, from: next.from ?? old.from } : arrow)) : [...state.arrows, next]
  const after = resolve(list)
  if (t >= 1) return { ...state, arrows: after }
  // 挪动的从老地方滑过去，新来的从起点长出来；靠它拼出来的那些也一起动。
  // 只是另一支的几倍，就从那一支上拉长、缩短，乘负数当场掉头：倍数是什么意思，看这一下就知道
  const before = (one: string): Arrow | undefined => state.arrows.find(({ name }) => name === one)
  const start = ({ name, combo, from }: Arrow): Vec => before(name) ?? (combo?.length === 1 && from === undefined ? before(combo[0]!.of) : undefined) ?? { x: 0, y: 0 }
  return { ...state, arrows: after.map((arrow) => { const from = start(arrow); return { ...arrow, x: mix(from.x, arrow.x, t), y: mix(from.y, arrow.y, t) } }) }
}

/** 箭头从哪里出发：别的箭头的尖上，或者原点。 */
export function tailOf(arrows: readonly Arrow[], arrow: Arrow, depth = 0): Vec {
  const base = arrow.from === undefined || depth > 6 ? undefined : arrows.find(({ name }) => name === arrow.from)
  if (!base) return { x: 0, y: 0 }
  const tail = tailOf(arrows, base, depth + 1)
  return { x: tail.x + base.x, y: tail.y + base.y }
}
export function tipOf(arrows: readonly Arrow[], arrow: Arrow): Vec {
  const tail = tailOf(arrows, arrow)
  return { x: tail.x + arrow.x, y: tail.y + arrow.y }
}

/** 有别的箭头从同一个起点、朝同一个方向穿过它的尖（或者这个点）：名字写在外面会被压住。 */
export function passedOver(arrows: readonly Arrow[], arrow: Arrow): boolean {
  return arrow.from === undefined && arrows.some((other) => other !== arrow && other.as !== 'point' && other.from === undefined
    && Math.abs(arrow.x * other.y - arrow.y * other.x) < 1e-6 && arrow.x * other.x + arrow.y * other.y > arrow.x ** 2 + arrow.y ** 2 + 1e-6)
}

export interface PlaneLayout {
  readonly width: number; readonly height: number; readonly unit: number
  readonly left: number; readonly right: number; readonly bottom: number; readonly top: number
  readonly every: number
  readonly toX: (x: number) => number; readonly toY: (y: number) => number
}

/** 把这张图从头到尾会出现的箭头都框进去，横竖一样的比例，原点一定在里面。 */
export function layoutPlane(plane: PlaneAction, moves: readonly PlaneMove[], available: number): PlaneLayout {
  const width = Math.min(560, Math.max(280, available))
  const height = Math.round(width * 0.74)
  const xs = [0]
  const ys = [0]
  const add = ({ x, y }: Vec): void => { xs.push(x); ys.push(y) }
  let state = startOf(plane)
  for (const move of [undefined, ...moves]) {
    if (move) state = step(state, move)
    for (const arrow of state.arrows) add(tipOf(state.arrows, arrow))
    if (plane.square) for (const corner of [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]) add(apply(state.grid, corner))
  }
  const [minX, maxX, minY, maxY] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1]
  // 至少四格宽，免得一支短箭头被放得老大
  const unit = Math.min(width / Math.max(6, maxX - minX), height / Math.max(4.4, maxY - minY))
  const [midX, midY] = [(minX + maxX) / 2, (minY + maxY) / 2]
  const [spanX, spanY] = [width / unit, height / unit]
  const every = [1, 2, 5, 10, 20, 50].find((size) => size * unit >= 30) ?? 100
  const [left, top] = [midX - spanX / 2, midY + spanY / 2]
  return { width, height, unit, every, left, right: left + spanX, top, bottom: top - spanY, toX: (x) => (x - left) * unit, toY: (y) => (top - y) * unit }
}

/** 网格线：第几条横线、竖线的两个端点。范围多留一些，变形以后也铺满。 */
export function gridLines(layout: PlaneLayout, grid: Mat): { readonly a: Vec; readonly b: Vec; readonly axis: boolean }[] {
  const reach = Math.ceil(Math.max(Math.abs(layout.left), Math.abs(layout.right), Math.abs(layout.top), Math.abs(layout.bottom)) / layout.every) * layout.every
  const size = Math.max(0.35, Math.sqrt(Math.abs(det(grid))))
  const far = Math.min(60 * layout.every, Math.ceil((reach * 1.6) / size / layout.every) * layout.every)
  const lines: { a: Vec; b: Vec; axis: boolean }[] = []
  for (let at = -far; at <= far; at += layout.every) {
    lines.push({ a: apply(grid, { x: at, y: -far }), b: apply(grid, { x: at, y: far }), axis: at === 0 }, { a: apply(grid, { x: -far, y: at }), b: apply(grid, { x: far, y: at }), axis: at === 0 })
  }
  return lines
}

/** 坐标写短一点：最多两位小数，-0 写成 0。 */
export const num = (value: number): string => String(Number(value.toFixed(2)) + 0)
