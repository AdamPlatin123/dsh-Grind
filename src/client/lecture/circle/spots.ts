/**
 * 圈住了图上的哪样东西。画板书时每样东西身上都写着自己是谁（`data-spot`），
 * 所以不用认图：看哪些东西落在圈里就行。字和公式在 `words.ts`。
 */
import type { Copy } from '../text.js'
import { boundsOf, grid, inBox, middle, shareOf } from './shape.js'
import type { Box, Dot, Region } from './shape.js'

/**
 * 图上的一样东西：编号，和叫什么。一样东西分几处画（线和旁边的字），就用同一个编号。
 * `line` 是细长的一条，圈住一截也算；`weak` 是底色、刻度这些，圈里没有别的才轮到它。
 */
export const spot = (key: string, name: string, kind?: 'line' | 'weak'): Record<string, string> => ({ 'data-spot': key, 'data-name': name, ...(kind ? { 'data-spot-kind': kind } : {}) })
/** 函数图的横轴：从哪到哪、画在图里的哪一段。圈住一截曲线时，照它换算。 */
export const axis = (xMin: number, xMax: number, left: number, right: number): Record<string, string> => ({ 'data-axis': [xMin, xMax, left, right].join(' ') })

/** 圈到的东西。编号怎么写见 `read.ts`。 */
export interface Caught { readonly spots: string[]; readonly words: string; readonly within?: string }
export type Names = Copy['spots']

export const rectOf = (el: Element | Range): Box => { const { left, top, width, height } = el.getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }
export const cut = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most - 1)}…` : text)
/** 一圈最多记这么多个编号。 */
export const MOST = 12
export const LONG = 380

/** 一条线上均匀取的点，算成窗口里的位置。 */
export function along(path: Element, n = 48): Dot[] {
  const line = path as SVGGeometryElement
  const matrix = line.getScreenCTM?.()
  if (!matrix || !line.getTotalLength) return []
  const long = line.getTotalLength()
  return Array.from({ length: n }, (_, i) => {
    const { x, y } = line.getPointAtLength((long * (i + 0.5)) / n)
    return { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f }
  })
}

interface Thing { readonly el: Element; readonly key: string; readonly name: string; readonly box: Box }
type Kind = 'solid' | 'line' | 'weak'
export const things = (root: Element, kind: Kind): Thing[] => [...root.querySelectorAll(kind === 'solid' ? '[data-spot]:not([data-spot-kind])' : `[data-spot-kind="${kind}"]`)]
  .flatMap((el) => {
    const group = el.closest('[data-setup]')?.getAttribute('data-setup')
    const id = el.getAttribute('data-spot')!, label = el.getAttribute('data-name') ?? ''
    const key = group ? group + '-' + id : id, name = group ? `[${group}] ${label}` : label
    // <g> 自身没有弧长。按绘制顺序给各段编号，重新描圈时沿用每段自己的变换和长度。
    if (kind === 'line' && el.localName === 'g') {
      return [...el.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect')]
        .filter(part => part.closest('[data-spot]') === el && !part.closest('defs'))
        .map((part, i) => ({ el: part, key: `${key}:${i}`, name, box: rectOf(part) }))
    }
    return [{ el, key, name, box: rectOf(el) }]
  })
  .filter(({ box }) => box.w > 0 || box.h > 0)

export interface Axis { readonly toX: (px: number) => number; readonly toPx: (x: number) => number; readonly wide: number }
export function axisOf(root: Element): Axis | undefined {
  const svg = root.querySelector('[data-axis]')
  if (!svg) return undefined
  const [xMin = 0, xMax = 1, left = 0, right = 1] = svg.getAttribute('data-axis')!.split(' ').map(Number)
  const { x: from, w } = rectOf(svg)
  return {
    toX: (px) => xMin + (((px - from) / w - left) / (right - left)) * (xMax - xMin),
    toPx: (x) => from + w * (left + ((x - xMin) / (xMax - xMin)) * (right - left)),
    wide: xMax - xMin,
  }
}
export const CURVE_DOTS = 160
/** 图上的几条曲线。最先画的那条永远排第 0，后来再添几条，圈过的也不会串。 */
export const curvesOf = (root: Element): Element[] => { const list = [...root.querySelectorAll('[data-curve]')]; const more = (el: Element): boolean => el.classList.contains('dt2-wb-curve-more'); return [...list.filter((el) => !more(el)), ...list.filter(more)] }

/** 手指点一下，离线这么近就算点中。 */
const TAP_NEAR = 16
function readCurves(root: Element, region: Region, names: Names): { key: string; name: string }[] {
  const scale = axisOf(root)
  if (!scale) return []
  const tapped = region.kind === 'tap' ? middle(region.box) : undefined
  const short = (value: number): string => String(Number(value.toFixed(scale.wide < 4 ? 2 : 1)))
  const found = curvesOf(root).map((path, i) => {
    const dots = along(path, CURVE_DOTS)
    if (!tapped) return { path, i, inside: dots.filter(region.has), far: 0 }
    // 点一下：离得最近的那条，算点中的那一小段
    const far = Math.min(...dots.map(({ x, y }) => Math.hypot(x - tapped.x, y - tapped.y)))
    const long = Math.max(...dots.map(({ x }) => x)) - Math.min(...dots.map(({ x }) => x))
    return { path, i, inside: far < TAP_NEAR ? dots.filter(({ x }) => Math.abs(x - tapped.x) < long * 0.045) : [], far }
  }).filter(({ inside }) => inside.length > 0).sort((a, b) => a.far - b.far)
  return (tapped ? found.slice(0, 1) : found).flatMap(({ path, i, inside }) => {
    const { x, w } = boundsOf(inside)
    const [a, b] = [scale.toX(x), scale.toX(x + w)]
    return [{ key: `x${i}:${a.toFixed(3)}:${b.toFixed(3)}`, name: names.curve(short(a), short(b), path.getAttribute('data-curve') || undefined) }]
  })
}

/** 圈里的几样东西。整样圈住的都算；圈得很小、圈在一样大东西的里面时，算最里面的那一样。 */
function caughtIn(list: readonly Thing[], region: Region): readonly Thing[] {
  const small = (a: Thing, b: Thing): number => a.box.w * a.box.h - b.box.w * b.box.h
  if (region.kind === 'tap') return list.filter(({ box }) => inBox(box, middle(region.box), 4)).sort(small).slice(0, 1)
  const outer = ({ el }: Thing): boolean => el.querySelector('[data-spot]') !== null
  const whole = list.filter((thing) => shareOf(grid(thing.box), region.has) >= (outer(thing) ? 0.8 : 0.5))
  // 整行都圈住了，就不再一格一格地报
  if (whole.length > 0) return whole.filter(({ el }) => !whole.some((other) => other.el !== el && other.el.contains(el)))
  const dots = grid(region.box).filter(region.has)
  const holding = (least: number): Thing[] => list.filter(({ box }) => shareOf(dots, (at) => inBox(box, at)) >= least)
  const inside = holding(0.6)
  return inside.length > 0 ? inside.sort(small).slice(0, 1) : holding(0.25).filter((thing) => !outer(thing))
}

function readLong(root: Element, region: Region, alone: boolean): { key: string; name: string }[] {
  const tapped = region.kind === 'tap' ? middle(region.box) : undefined
  return things(root, 'line').map((thing) => {
    const points = along(thing.el)
    const inside = points.flatMap((at, i) => ((tapped ? Math.hypot(at.x - tapped.x, at.y - tapped.y) < 12 : region.has(at)) ? [i] : []))
    const part = (i: number): string => (i / (points.length || 1)).toFixed(2)
    return { key: `l${thing.key}@${part(inside[0] ?? 0)}-${part((inside.at(-1) ?? 0) + 1)}`, name: thing.name, share: inside.length / (points.length || 1) }
  }).filter(({ share }) => share > 0).sort((a, b) => b.share - a.share)
    // 长长的线圈住大半才算；别的什么都没圈到时，圈住一截也算
    .filter(({ share }, i) => share >= 0.6 || (alone && i === 0 && (tapped !== undefined || share >= 0.1)))
}

export function readThings(root: Element, region: Region, names: Names): Caught | null {
  if (coversAll(root, region)) return readPlace(root, region, names)
  const solid = caughtIn(things(root, 'solid'), region).map(({ key, name }) => ({ key: `s${key}`, name }))
  const curves = readCurves(root, region, names)
  let found = [...solid, ...curves, ...readLong(root, region, solid.length + curves.length === 0)]
  if (found.length === 0) found = caughtIn(things(root, 'weak'), region).map(({ key, name }) => ({ key: `s${key}`, name }))
  const said = [...new Set(found.map(({ name }) => name))].slice(0, MOST)
  if (said.length === 0) return null
  return { spots: [...new Set(found.map(({ key }) => key))].slice(0, MOST), words: cut(said.join(names.join), LONG) }
}

export const frameOf = (root: Element): Element | null => root.querySelector('.dt2-wb-photo-frame, .dt2-wb-figure svg, .dt2-wb-table table, .dt2-wb-bars ul, .dt2-wb-timeline, .dt2-wb-term, .dt2-wb-brace, .dt2-wb-versus')
const coversAll = (root: Element, region: Region): boolean => { const frame = frameOf(root); return frame !== null && region.kind === 'loop' && shareOf(grid(rectOf(frame)), region.has) > 0.65 }

/** 整张图，或者照片和图上空着的一块：只说得出是哪里。 */
export function readPlace(root: Element, region: Region, names: Names): Caught | null {
  const frame = frameOf(root)
  if (!frame) return null
  const box = rectOf(frame)
  const { x, y } = middle(region.box)
  const own = rectOf(root)
  // 圈大了，圈的中心常常不在这张图上：整张都圈住了就算
  const big = coversAll(root, region)
  if (!big && !inBox(box, { x, y })) return null
  if (!big && !/^(?:svg|div)$/.test(frame.localName)) return null
  const third = (value: number): number => Math.min(2, Math.max(0, Math.floor(value * 3)))
  const at = big ? box : region.kind === 'tap' ? { x: x - 24, y: y - 24, w: 48, h: 48 } : region.box
  const where = names.where[third((y - box.y) / box.h)]![third((x - box.x) / box.w)]!
  const title = frame.getAttribute('aria-label') ?? root.querySelector('figcaption')?.textContent ?? ''
  const part = [(at.x - own.x) / own.w, (at.y - own.y) / own.h, at.w / own.w, at.h / own.h].map((value) => value.toFixed(3))
  return { spots: [`r${part.join(',')}`], words: big ? names.whole(cut(title, 80)) : (frame.localName === 'div' ? names.photo : names.part)(where) }
}
