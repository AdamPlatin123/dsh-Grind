/**
 * 笔记写在哪：落笔时记住挨着哪样板书、离它多远；画出来时再找那样板书现在在哪。
 * 窗口变宽变窄、字号换了、书页滑动了，笔记都跟着它写的那个地方走。
 */
import type { Jot, LitJot, StrokeJot, TextJot } from '../../../model/lecture/jots.js'
import { JOT_DOTS } from '../../../model/lecture/jots-limits.js'
import type { JotColor } from '../../../model/lecture/jots-limits.js'
import { readPage } from '../circle/page.js'
import { boxesOf } from '../circle/read.js'
import { boundsOf, byLine, inBox, middle } from '../circle/shape.js'
import type { Box, Dot, Region } from '../circle/shape.js'
import { frameOf, rectOf } from '../circle/spots.js'
import type { Names } from '../circle/spots.js'
import { all, holdersOf, readLines, readText } from '../circle/words.js'

/** 从哪量起，用多长的尺子。`within`：只在这个框里看得见（书页滑走的那一截不画）。 */
interface Origin extends Dot { readonly unit: number; readonly within?: Box }
export type Spot = Pick<TextJot, 'at' | 'on' | 'side' | 'unit'>

const round = (value: number, by = 10): number => Math.round(value * by) / by
const away = ({ x, y, w, h }: Box, at: Dot): number => Math.hypot(Math.max(x - at.x, 0, at.x - x - w), Math.max(y - at.y, 0, at.y - y - h))
/** 图跟着宽度放大缩小，尺子是它的宽；流程图换了宽度会重新排，尺子是图上的一格；别的板书跟着字号走，尺子是字的大小。 */
function rulerOf(root: Element): { readonly box: Box; readonly unit: number } {
  const frame = frameOf(root)
  const grid = frame?.querySelector('[data-node]') ? Number(frame.getAttribute('viewBox')?.split(' ')[2]) : 0
  if (frame && grid > 0) { const box = rectOf(frame); if (box.w > 0) return { box, unit: (box.w / grid) * 100 } }
  if (frame && /^(?:svg|div)$/.test(frame.localName)) { const box = rectOf(frame); if (box.w > 0) return { box, unit: box.w } }
  return { box: rectOf(root), unit: parseFloat(getComputedStyle(root).fontSize) || 16 }
}
const papersOf = (root: Element): HTMLElement[] => all(root, '.dt2-wb-page-paper')
/** 板书里能当记号的字、公式和流程图上的方框。还没写出来的也排好了位置，一样能用。 */
const lettersOf = (root: Element): { readonly key: string; readonly box: Box }[] => [
  ...all(root, '.dt2-wb-line-body [data-u]').map((el) => ({ key: `u${el.dataset.u}`, box: rectOf(el) })),
  ...all(root, 'svg [data-node]').map((el) => ({ key: `n@${el.dataset.node}`, box: rectOf(el) })),
  ...holdersOf(root).flatMap((el, i) => (el.dataset.u === undefined ? [{ key: `m${i}`, box: rectOf(el) }] : [])),
].filter(({ box }) => box.w > 0 && box.h > 0)

function originOf(root: Element, { on, side }: Pick<Spot, 'on' | 'side'>): Origin | null {
  if (on?.startsWith('page@')) {
    const paper = papersOf(root)[Number(on.slice(5))]
    if (!paper) return null
    const { x, y, w } = rectOf(paper)
    return { x, y, unit: w || 1, within: rectOf(paper.parentElement!) }
  }
  const { box, unit } = rulerOf(root)
  const letter = on === undefined ? undefined : lettersOf(root).find(({ key }) => key === on)?.box
  if (on !== undefined && !letter) return null
  return { x: side === 'right' ? box.x + box.w : side === 'left' ? box.x : letter?.x ?? box.x, y: letter?.y ?? box.y, unit }
}

const itemsOn = (sheet: Element): HTMLElement[] => all(sheet, '.dt2-wb-item[data-at]').filter((el) => { const { w, h } = rectOf(el); return w > 0 && h > 0 })
/** 这一处挨着哪样板书：最近的那一样，再找里面最近的一个字。写在旁边空白里的，横着从那样板书的边上量，字换了行也不会跑进板书里。 */
export function spotAt(sheet: Element, at: Dot): { readonly spot: Spot; readonly from: Dot } | null {
  const near = itemsOn(sheet).map((el) => ({ el, far: away(rectOf(el), at) })).sort((a, b) => a.far - b.far)[0]?.el
  if (!near) return null
  const page = papersOf(near).findIndex((paper) => inBox(rectOf(paper.parentElement!), at))
  const { box } = rulerOf(near)
  const letters = page >= 0 ? [] : lettersOf(near)
  const letter = letters.map(({ key, box: own }) => ({ key, far: away(own, at) })).sort((a, b) => a.far - b.far)[0]?.key
  const part = { on: page >= 0 ? `page@${page}` : letter, side: page >= 0 ? undefined : at.x > box.x + box.w ? 'right' as const : at.x < box.x ? 'left' as const : undefined }
  const from = originOf(near, part)
  return from && { spot: { at: near.dataset.at!, unit: round(from.unit, 100), ...(part.on ? { on: part.on } : {}), ...(part.side ? { side: part.side } : {}) }, from }
}
/** 上一笔挨着的那一处现在在哪。一个字分好几笔写，几笔得跟着同一处走，不然窗口一变就散了。 */
export function sameSpot(sheet: Element, spot: Spot): Dot | null {
  const el = itemsOn(sheet).find(({ dataset }) => dataset.at === spot.at)
  return el ? originOf(el, spot) : null
}

/** 手抖出来的小折去掉，点少一大半，看着一样。 */
export function thin(dots: readonly Dot[], slack = 0.6): Dot[] {
  if (dots.length < 3) return [...dots]
  const [first, last] = [dots[0]!, dots.at(-1)!]
  const long = Math.hypot(last.x - first.x, last.y - first.y)
  let [far, at] = [0, 0]
  for (let i = 1; i < dots.length - 1; i += 1) {
    const { x, y } = dots[i]!
    const off = long < 0.01 ? Math.hypot(x - first.x, y - first.y) : Math.abs((last.x - first.x) * (first.y - y) - (first.x - x) * (last.y - first.y)) / long
    if (off > far) [far, at] = [off, i]
  }
  return far <= slack ? [first, last] : [...thin(dots.slice(0, at + 1), slack).slice(0, -1), ...thin(dots.slice(at), slack)]
}
/** 一笔记下来。点太多就每隔几个取一个。 */
export function strokeAt(from: Dot, dots: readonly Dot[]): number[] {
  const few = thin(dots)
  const step = Math.ceil(few.length / (JOT_DOTS / 2))
  return few.filter((_, i) => i % step === 0 || i === few.length - 1).slice(0, JOT_DOTS / 2).flatMap(({ x, y }) => [round(x - from.x), round(y - from.y)])
}

/** 荧光笔一路划过去，中间补上点，划得快也不漏字。 */
function filled(dots: readonly Dot[]): Dot[] {
  return dots.flatMap((dot, i) => {
    const last = dots[i - 1]
    const steps = last ? Math.ceil(Math.hypot(dot.x - last.x, dot.y - last.y) / 3) : 1
    return Array.from({ length: Math.max(1, steps) }, (_, n) => (last ? { x: last.x + ((dot.x - last.x) * (n + 1)) / steps, y: last.y + ((dot.y - last.y) * (n + 1)) / steps } : dot))
  })
}
/** 荧光笔划过的是哪几个字。划的不是字（图上、空白处），或者划得歪七扭八，就是 null，照画的那样留着。 */
export function litAt(sheet: Element, raw: readonly Dot[], names: Names): Pick<LitJot, 'at' | 'spots' | 'words'> | null {
  const dots = filled(raw)
  const run = boundsOf(dots)
  if (run.w < 6 || run.h > Math.max(18, run.w * 0.4)) return null
  const under = itemsOn(sheet).map((el) => ({ el, share: dots.filter((dot) => inBox(rectOf(el), dot)).length })).sort((a, b) => b.share - a.share)[0]
  if (!under || under.share < dots.length * 0.4) return null
  const { el } = under
  const paper = papersOf(el).map(rectOf).find((box) => inBox(box, middle(run)))
  // 笔尖有多粗：书页上的字小，笔也细，不会带上旁边一行
  const reach = paper ? paper.w * 0.009 : (parseFloat(getComputedStyle(el).fontSize) || 16) * 0.55
  const box = { x: run.x, y: run.y - reach, w: run.w, h: run.h + reach * 2 }
  const region: Region = { kind: 'text', box, has: (at) => inBox(box, at) && dots.some(({ x, y }) => Math.abs(x - at.x) < 3 && Math.abs(y - at.y) <= reach) }
  const caught = paper ? readPage(el, region, names) : readText(el, region, names) ?? readLines(el, region, names)
  if (!caught || caught.spots.some((key) => key.startsWith('q'))) return null
  const words = boxesOf(el, caught.spots)
  if (dots.filter((dot) => words.some((own) => inBox(own, dot, 8))).length < dots.length * 0.5) return null
  // 跨了太多处的，照画的那样留着
  return caught.spots.length > 12 ? null : { at: el.dataset.at!, spots: caught.spots, words: caught.words.slice(0, 400) }
}

/** 一条笔记现在画在哪，从那样板书的左上角量。 */
export type Shown = { readonly id: string; readonly color: JotColor } & (
  | { readonly kind: 'pen' | 'mark'; readonly dots: readonly Dot[]; readonly k: number; readonly page: boolean }
  | { readonly kind: 'lit'; readonly boxes: readonly Box[] }
  | { readonly kind: 'text'; readonly x: number; readonly y: number; readonly text: string; readonly page: boolean })
export function shownOn(item: Element, jots: readonly Jot[]): Shown[] {
  const own = rectOf(item)
  return jots.flatMap((jot): Shown[] => {
    const { id, color } = jot
    if (jot.kind === 'lit') {
      // 涂在字上，上下比字高出一点点
      const boxes = byLine(boxesOf(item, jot.spots)).map(({ x, y, w, h }) => ({ x: round(x - own.x - 2), y: round(y - own.y + h * 0.04), w: round(w + 4), h: round(h * 0.94) }))
      return boxes.length > 0 ? [{ id, color, kind: 'lit', boxes }] : []
    }
    const from = originOf(item, jot)
    if (!from) return []
    const k = from.unit / jot.unit
    const put = (x: number, y: number): Dot => ({ x: from.x + x * k, y: from.y + y * k })
    const local = ({ x, y }: Dot): Dot => ({ x: round(x - own.x), y: round(y - own.y) })
    if (jot.kind === 'text') {
      const at = put(jot.x, jot.y)
      return from.within && !inBox(from.within, at, 4) ? [] : [{ id, color, kind: 'text', ...local(at), text: jot.text, page: from.within !== undefined }]
    }
    const dots = pairs(jot).map(([x, y]) => put(x, y))
    return from.within && !inBox(from.within, middle(boundsOf(dots)), 4) ? [] : [{ id, color, kind: jot.kind, dots: dots.map(local), k: round(Math.min(2, Math.max(0.5, k)), 100), page: from.within !== undefined }]
  })
}
const pairs = ({ dots }: StrokeJot): [number, number][] => Array.from({ length: Math.floor(dots.length / 2) }, (_, i) => [dots[i * 2]!, dots[i * 2 + 1]!])
