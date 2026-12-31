/** 函数图上曲线的名字写在哪：不压着线，也不压着点。点的标签再躲开它们。 */
import { piecesOf, SMALL } from '../../../model/lecture/labels.js'
import type { PlotLayout, Pt } from '../../../model/lecture/layout.js'

export interface Area { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
export type Anchor = 'start' | 'middle' | 'end'
export interface Name { readonly x: number; readonly y: number; readonly anchor: 'start' | 'end'; readonly area: Area }

/** 一行字占多大地方。只是估的，宽一点没关系。 */
export function areaOf(x: number, y: number, anchor: Anchor, text: string): Area {
  const width = piecesOf(text).reduce((all, piece) => all + Array.from(piece.text).reduce((sum, ch) => sum + (/[\u2e80-\uffef]/.test(ch) ? 14 : 7.6), 0) * (piece.shift === 0 ? 1 : SMALL), 0)
  const left = x - (anchor === 'end' ? width : anchor === 'middle' ? width / 2 : 0)
  return { left, right: left + width, top: y - 13, bottom: y + 5 }
}
export const dotArea = ({ x, y }: Pt): Area => ({ left: x - 9, right: x + 9, top: y - 9, bottom: y + 9 })
export const hits = (box: Area, others: readonly Area[]): number => others.filter((o) => o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top).length
/** 有多少截线从这块地方穿过去。 */
export const crossed = ({ points, extra }: PlotLayout, box: Area): number =>
  [points, ...extra.map((one) => one.points)].reduce((sum, line) => sum + line.filter((p) => p && p.x > box.left - 3 && p.x < box.right + 3 && p.y > box.top - 3 && p.y < box.bottom + 3).length, 0)

/** 后来加的那几条，名字跟在线的右头，上下留在框里。 */
export function endName(plot: PlotLayout, points: readonly (Pt | null)[], text: string): Name | undefined {
  const end = points.findLast((point) => point !== null)
  if (!end) return undefined
  const { frame } = plot
  const x = Math.min(end.x, frame.right) - 6
  const at = (offset: number): Name => {
    const y = Math.min(frame.bottom - 8, Math.max(frame.top + 14, end.y + offset))
    return { x, y, anchor: 'end', area: areaOf(x, y, 'end', text) }
  }
  // 右端的字可能正好压住另一条曲线。优先原位，再试本条线下方，最后才离开线端。
  let best = at(-10), cost = crossed(plot, best.area)
  for (const offset of [19, -30, 39, -50, 59]) {
    if (!cost) break
    const candidate = at(offset), next = crossed(plot, candidate.area)
    if (next < cost) { best = candidate; cost = next }
  }
  return best
}
/** 整张图的名字：先写左上角，那里有线、有点，就换到空的角上。`still`：正让人猜这条线怎么走，名字一挪就说漏了，不挪。 */
export function titleName(plot: PlotLayout, text: string, others: readonly Area[], still = false): Name {
  const { left, right, top, bottom } = plot.frame
  const at = (x: number, y: number, anchor: 'start' | 'end'): Name => ({ x, y, anchor, area: areaOf(x, y, anchor, text) })
  const first = at(left + 10, top + 14, 'start')
  if (still) return first
  // 写在下面的时候，不压着横轴那条线
  const [zero, floor] = [plot.toY(0), bottom - 10]
  const low = zero <= bottom && zero > bottom - 40 ? zero - 10 : floor
  const cost = ({ area }: Name): number => hits(area, others) * 200 + crossed(plot, area)
  return [first, at(right - 6, top + 14, 'end'), at(left + 10, low, 'start'), at(right - 6, low, 'end')].reduce((best, one) => (cost(one) < cost(best) ? one : best))
}
