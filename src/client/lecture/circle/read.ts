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
import { glyphsOf } from './maths.js'
import { findOnSheet, readPage } from './page.js'
import { boundsOf, grid, inBox, middle, shareOf } from './shape.js'
import type { Box, Region } from './shape.js'
import { along, axisOf, CURVE_DOTS, curvesOf, readPlace, readThings, rectOf, things } from './spots.js'
import type { Caught, Names } from './spots.js'
import { all, holdersOf, readLines, readText, WRITTEN } from './words.js'

export const readItem = (root: Element, region: Region, names: Names): Caught | null =>
  (root.querySelector('.dt2-wb-page') ? readPage(root, region, names) : null) ?? readText(root, region, names) ?? readLines(root, region, names) ?? readThings(root, region, names) ?? readPlace(root, region, names)

/** 圈里占得最多的那一样先认；它里面什么都没圈到，再看下一样。 */
export function readBoard(sheet: Element, region: Region, names: Names): Circled | null {
  const dots = region.kind === 'tap' ? [middle(region.box)] : grid(region.box, 8).filter(region.has)
  const items = all(sheet, '[data-at]')
    .map((el) => { const box = rectOf(el); return { el, share: shareOf(dots, (at) => inBox(box, at, 4)) } })
    .filter(({ share }) => share > 0).sort((a, b) => b.share - a.share)
  for (const { el } of items) {
    const caught = readItem(el, region, names)
    if (caught) return { at: el.dataset.at!, ...caught }
  }
  return null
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
