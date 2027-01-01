/**
 * 圈住了什么，和照编号找回来。圈到的每一处有一个编号，窗口变宽变窄、字号换了，照它还能重新描圈：
 *
 * - `u3-9`   这张便签的第 3 到第 9 个字
 * - `m2:4-6` 第 2 个公式里的第 4 到第 6 个字
 * - `s…`     图上的一样东西；`l…@0.2-0.6` 一条线的一段
 * - `x0:1:3` 第 0 条曲线上，横轴从 1 到 3 的一段
 * - `r…`     图上的一块地方，按这张图宽高的几分之几记
 * - `p3:0-5`、`q…` 书页上第 3 行的第 0 到第 5 个字，和书页上的一块地方
 */
import type { Circled } from '../../../model/lecture/types.js'
import { glyphsOf, sourceOf } from './maths.js'
import { findOnSheet, readPage } from './page.js'
import { boundsOf, grid, inBox, middle, regionOfText, shareOf } from './shape.js'
import type { Box, Region } from './shape.js'
import { along, axisOf, cut, CURVE_DOTS, curvesOf, LONG, readPlace, readThings, rectOf, things } from './spots.js'
import type { Caught, Names } from './spots.js'
import { all, holdersOf, readLines, readLoose, readText, WRITTEN } from './words.js'

export const readItem = (root: Element, region: Region, names: Names): Caught | null =>
  (root.querySelector('.dt2-wb-page') ? readPage(root, region, names) : null) ?? readText(root, region, names) ?? readLines(root, region, names) ?? readThings(root, region, names) ?? readPlace(root, region, names) ?? readLoose(root, region, names)

/** 大圈里除了主要的那一样，最多再带几样；连起来说最多说这么长。 */
const ALSO = 7
const ALL_LONG = 1100
/**
 * 圈里占得最多的那一样先认；它里面什么都没圈到，再看下一样。
 * 圈得大、一次圈住好几样的，都算：别的那几样得圈住大半，或者占了圈里不小的一块，免得把蹭到边的也带上。
 */
export function readBoard(sheet: Element, region: Region, names: Names): Circled | null {
  const dots = region.kind === 'tap' ? [middle(region.box)] : grid(region.box, 8).filter(region.has)
  const holds = all(sheet, '.dt2-wb-item[data-at]')
  const items = (holds.length > 0 ? holds : all(sheet, '[data-at]'))
    .map((el) => { const box = rectOf(el); return { el, share: shareOf(dots, (at) => inBox(box, at, 4)) } })
    .filter(({ share }) => share > 0).sort((a, b) => b.share - a.share)
  for (const [i, { el }] of items.entries()) {
    const caught = readItem(el, region, names)
    if (!caught) continue
    const main = { el, at: el.dataset.at!, caught }
    if (region.kind === 'tap') return { at: main.at, ...caught }
    const rest = items.slice(i + 1).flatMap(({ el: other, share }) => {
      const at = other.dataset.at!
      if (at === main.at || (share < 0.2 && shareOf(grid(rectOf(other)), region.has) < 0.5)) return []
      const also = readItem(other, region, names)
      return also ? [{ el: other, at, caught: also }] : []
    }).filter(({ at }, n, list) => list.findIndex((one) => one.at === at) === n).slice(0, ALSO)
    if (rest.length === 0) return { at: main.at, ...caught }
    // 照板上的先后说，读起来才顺
    const inOrder = [main, ...rest].sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    return { at: main.at, spots: caught.spots, words: joined(inOrder.map(({ caught: { words } }) => words), names.join), more: rest.map(({ at, caught: { spots } }) => ({ at, spots })) }
  }
  return null
}
/** 几样连成一句。太长了，每样都留个开头，不会只剩前面几样。 */
function joined(words: readonly string[], join: string): string {
  const most = words.join(join).length > ALL_LONG ? Math.floor(ALL_LONG / words.length) - join.length : LONG
  return words.map((text) => cut(text, most)).join(join)
}

/**
 * 直接选中的字。便签和推导照着字和式子认；别的板书上选中什么就引用什么，圈描在选中的地方。
 * 不在板书上的（标题、导师正在说的话）没有编号，只有这几个字。
 */
export function readSelection(sheet: Element | null, range: Range, names: Names): { readonly circled?: Circled; readonly words: string } | null {
  // 公式里藏着一份源码，照抄会说两遍：整条公式只留源码
  const copied = range.cloneContents()
  for (const math of copied.querySelectorAll<HTMLElement>('.dt2-math')) math.textContent = `$${sourceOf(math)}$`
  const plain = (copied.textContent ?? '').replace(/\s+/g, ' ').trim()
  const boxes = [...range.getClientRects()].map(({ left, top, width, height }) => ({ x: left, y: top, w: width, h: height })).filter(({ w, h }) => w > 0.5 && h > 0.5)
  if (!plain || boxes.length === 0) return null
  const quoted = names.quote(cut(plain, LONG))
  const region = regionOfText(boxes)
  const parts = (sheet ? all(sheet, '.dt2-wb-item[data-at]') : []).filter((el) => range.intersectsNode(el)).flatMap((el) => {
    const written = readText(el, region, names) ?? readLines(el, region, names)
    if (written) return [{ at: el.dataset.at!, ...written }]
    const own = rectOf(el)
    const inside = boxes.filter((box) => inBox(own, middle(box)))
    if (inside.length === 0 || own.w === 0 || own.h === 0) return []
    const { x, y, w, h } = boundsOf(inside.flatMap((box) => [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h }]))
    const spot = 'r' + [(x - own.x) / own.w, (y - own.y) / own.h, w / own.w, h / own.h].map((value) => value.toFixed(3)).join(',')
    return [{ at: el.dataset.at!, spots: [spot], words: quoted }]
  })
  const [first, ...rest] = parts
  if (!first) return { words: quoted }
  if (rest.length === 0) return { circled: first, words: first.words }
  const words = joined([...new Set(parts.map((part) => part.words))], names.join)
  return { circled: { at: first.at, spots: first.spots, words, more: rest.slice(0, ALSO).map(({ at, spots }) => ({ at, spots })) }, words }
}

/** 太扁的框放宽一点，圈才看得出是圈。 */
const roomy = ({ x, y, w, h }: Box, least: number): Box => ({ x: x - Math.max(0, least - w) / 2, y: y - Math.max(0, least - h) / 2, w: Math.max(w, least), h: Math.max(h, least) })
const from = (dots: Parameters<typeof boundsOf>[0]): Box[] => (dots.length > 0 ? [roomy(boundsOf(dots), 14)] : [])

function find(root: Element, key: string): Box[] {
  const rest = key.slice(1)
  switch (key[0]) {
    case 'u': {
      const [a = 0, b = 0] = rest.split('-').map(Number)
      return all(root, WRITTEN).filter(({ dataset }) => Number(dataset.u) >= a && Number(dataset.u) <= b).map(rectOf).filter(({ w }) => w > 0)
    }
    case 'm': {
      const [index = 0, a = 0, b = 0] = rest.split(/[:-]/).map(Number)
      const holder = holdersOf(root)[index]
      const written = holder && (holder.dataset.u === undefined || holder.classList.contains('dt2-wb-on'))
      return written ? glyphsOf(holder).slice(a, b + 1).map(({ box }) => box) : []
    }
    case 's': return [...things(root, 'solid'), ...things(root, 'weak')].filter((thing) => thing.key === rest).map(({ box }) => box)
    case 'l': {
      const [, name, a, b] = /^(.*)@([\d.]+)-([\d.]+)$/.exec(rest) ?? []
      const line = things(root, 'line').find((thing) => thing.key === name)
      const dots = line ? along(line.el) : []
      return from(dots.filter((_, i) => i / dots.length >= Number(a) - 0.01 && i / dots.length < Number(b)))
    }
    case 'x': {
      const [index = 0, a = 0, b = 0] = rest.split(':').map(Number)
      const scale = axisOf(root)
      const path = curvesOf(root)[index]
      return scale && path ? from(along(path, CURVE_DOTS).filter(({ x }) => x >= scale.toPx(a) - 2 && x <= scale.toPx(b) + 2)) : []
    }
    case 'r': {
      const [x = 0, y = 0, w = 0, h = 0] = rest.split(',').map(Number)
      const own = rectOf(root)
      return [{ x: own.x + x * own.w, y: own.y + y * own.h, w: w * own.w, h: h * own.h }]
    }
    case 'p': case 'q': return findOnSheet(root, key)
    default: return []
  }
}
/** 照编号找到圈住的东西现在在哪。已经不在板上的就没有。 */
export const boxesOf = (root: Element, spots: readonly string[]): Box[] => spots.flatMap((key) => find(root, key))
