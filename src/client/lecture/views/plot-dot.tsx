/** 函数图上的点：在曲线上的顺着线滑，离开线的上下左右都能去。一张图上可以同时摆几个，各有各的名字。 */
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react'

import { plainMath } from '../../../model/lecture/ink.js'
import { dropAt, freeRange, slopeAt, tidyStep } from '../../../model/lecture/layout.js'
import type { PlotLayout, Pt } from '../../../model/lecture/layout.js'
import type { PlotAction, PointAction } from '../../../model/lecture/types.js'
import { spot as named } from '../circle/spots.js'
import type { At } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { follow } from './drag.js'
import { ease, useProgress } from './progress.js'

interface Spot { readonly dx: number; readonly dy: number; readonly anchor: 'start' | 'middle' | 'end' }
interface Area { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
/** 同一个点先后去过的地方。没起名的都算同一个点。 */
export interface Track { readonly name: string; readonly moves: readonly At<PointAction>[]; readonly last: At<PointAction> }
/** 学习者自己拖到的地方。导师再动这个点时作废。 */
export interface Held extends Pt { readonly key: number }

export function tracksOf(points: readonly At<PointAction>[]): Track[] {
  const byName = new Map<string, At<PointAction>[]>()
  for (const point of points) byName.set(point.action.name ?? '', [...(byName.get(point.action.name ?? '') ?? []), point])
  return [...byName].map(([name, moves]) => ({ name, moves, last: moves.at(-1)! }))
}
export const isFree = ({ last }: Track): boolean => last.action.y !== undefined
const placeOf = (plot: PlotLayout, { x, y }: PointAction): Pt => ({ x, y: y ?? plot.fn(x) })

export const short = (value: number): string => String(Number(value.toFixed(Math.abs(value) < 10 ? 2 : 1)) + 0)
/** 高低留在框里。 */
const inside = ({ frame, toY }: PlotLayout, y: number): number => Math.min(frame.bottom, Math.max(frame.top, toY(y)))
/** 自己拖开以后，导师给那个位置起的名字就不对了，只写坐标。 */
const captionOf = ({ last }: Track, at: Pt, held: boolean): string => `${last.action.label && !held ? `${plainMath(last.action.label)}  ` : ''}(${short(at.x)}, ${short(at.y)})`

const SPOTS: readonly Spot[] = [
  { dx: 12, dy: -10, anchor: 'start' }, { dx: -12, dy: -10, anchor: 'end' }, { dx: 0, dy: -18, anchor: 'middle' },
  { dx: 0, dy: -44, anchor: 'middle' }, { dx: 12, dy: 22, anchor: 'start' }, { dx: -12, dy: 22, anchor: 'end' },
]
function areaOf(at: Pt, { dx, dy, anchor }: Spot, text: string): Area {
  const width = Array.from(text).reduce((sum, ch) => sum + (/[\u2e80-\uffef]/.test(ch) ? 13.5 : 7.4), 0)
  const left = at.x + dx - (anchor === 'end' ? width : anchor === 'middle' ? width / 2 : 0)
  return { left, right: left + width, top: at.y + dy - 13, bottom: at.y + dy + 5 }
}

/** 每个点的标签放哪边：不挡曲线，也不压着别的点和它们的标签。按终点选，滑动时就不会跳来跳去。 */
export function placeLabels(plot: PlotLayout, tracks: readonly Track[], held: Readonly<Record<string, Held>>): Spot[] {
  const lines = [plot.points, ...plot.extra.map(({ points }) => points)]
  const rests = tracks.map((track) => { const at = held[track.name] ?? placeOf(plot, track.last.action); return { at: { x: plot.toX(at.x), y: inside(plot, at.y) }, text: captionOf(track, at, track.name in held) } })
  const taken: Area[] = []
  return rests.map(({ at, text }, i) => {
    const others = [...taken, ...rests.flatMap(({ at: { x, y } }, k) => (k === i ? [] : [{ left: x - 9, right: x + 9, top: y - 9, bottom: y + 9 }]))]
    const cost = (spot: Spot): number => {
      const box = areaOf(at, spot, text)
      const outside = box.left < plot.frame.left || box.right > plot.frame.right || box.top < plot.frame.top - 6 || box.bottom > plot.frame.bottom
      return (outside ? 1000 : 0) + others.filter((o) => o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top).length * 200
        + lines.reduce((sum, points) => sum + points.filter((p) => p && p.x > box.left - 3 && p.x < box.right + 3 && p.y > box.top && p.y < box.bottom).length, 0)
    }
    const best = SPOTS.reduce((found, spot) => (cost(spot) < cost(found) ? spot : found))
    taken.push(areaOf(at, best, text))
    return best
  })
}

export function PlotDot({ track, spot, held, onHold, action, plot, player, svg, drawn }: {
  readonly track: Track; readonly spot: Spot; readonly held: Held | undefined; readonly onHold: (at: Pt) => void
  readonly action: PlotAction; readonly plot: PlotLayout; readonly player: LecturePlayer; readonly svg: RefObject<SVGSVGElement | null>; readonly drawn: number
}): ReactNode {
  const copy = useText()
  const { moves, last } = track
  const sliding = ease(useProgress(player, last.beat))
  const free = isFree(track)
  const { frame } = plot
  const span = action.xMax - action.xMin
  const [from, to] = [placeOf(plot, moves.at(-2)?.action ?? last.action), placeOf(plot, last.action)]
  // 两头都在线上就顺着线滑，不然直着走过去
  const along = !free && moves.at(-2)?.action.y === undefined
  const x = from.x + (to.x - from.x) * sliding
  const at: Pt = held ?? { x, y: along ? plot.fn(x) : from.y + (to.y - from.y) * sliding }
  const dot = { x: plot.toX(at.x), y: inside(plot, at.y) }
  const slope = last.action.tangent && !free ? slopeAt(plot.fn, at.x, span) : undefined
  const caption = captionOf(track, at, held !== undefined)
  const key = track.name ? `dot-${track.name}` : 'dot'
  const live = drawn === 1 && sliding === 1

  const hold = (next: Pt): void => {
    if (free) return onHold(next)
    const size = span / 200
    const onLine = Math.round(Math.min(action.xMax, Math.max(action.xMin, next.x)) / size) * size
    if (Number.isFinite(plot.fn(onLine))) onHold({ x: onLine, y: plot.fn(onLine) })
  }
  const grab = (event: PointerEvent): void => follow(event, svg, (hand) => {
    const px = { x: hand.x * plot.width, y: hand.y * plot.height }
    hold(free ? dropAt(action, plot, px, to) : { x: action.xMin + ((px.x - frame.left) / (frame.right - frame.left)) * span, y: 0 })
  })
  const nudge = (event: KeyboardEvent): void => {
    const right = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    const up = !free ? 0 : event.key === 'ArrowDown' ? -1 : event.key === 'ArrowUp' ? 1 : 0
    if (!right && !up) return
    event.preventDefault()
    event.stopPropagation()
    if (!free) return hold({ x: at.x + (right * span) / 50, y: 0 })
    const range = freeRange(action, plot)
    const step = (value: number, by: number, [low, high]: readonly [number, number], size: number): number => (by ? Number(Math.min(high, Math.max(low, value + by * tidyStep(size / 50))).toPrecision(12)) : value)
    hold({ x: step(at.x, right, range.x, span), y: step(at.y, up, range.y, plot.yMax - plot.yMin) })
  }
  /** 切线往两头伸出去一样长。 */
  const tangent = (): string => {
    if (slope === undefined || !Number.isFinite(slope)) return ''
    const [ux, uy] = [plot.toX(1) - plot.toX(0), (plot.toY(1) - plot.toY(0)) * slope]
    const scale = 92 / (Math.hypot(ux, uy) || 1)
    return `M${dot.x - ux * scale} ${dot.y - uy * scale}L${dot.x + ux * scale} ${dot.y + uy * scale}`
  }

  return (
    <>
      {!held && moves.slice(0, -1).map(({ action: old, beat }) => <circle key={beat} className="dt2-wb-ghost" cx={plot.toX(old.x)} cy={inside(plot, placeOf(plot, old).y)} r={4.5} />)}
      {/* 几个点叠在一竖排时，别的点引下来的虚线会压在上面。只有拖的那一圈接鼠标，才不会被挡住 */}
      <g opacity={moves.length > 1 ? 1 : sliding} pointerEvents="none" data-dot={track.name} data-at={`${short(at.x)},${short(at.y)}`}>
        {slope !== undefined && <path className="dt2-wb-tangent" {...named('tangent', copy.spots.tangent(short(slope)), 'line')} d={tangent()} />}
        {/* 离开线的点，横着也引一条到纵轴，才读得出多高 */}
        <path className="dt2-wb-drop" d={`M${dot.x} ${dot.y}V${frame.bottom}${free ? `M${dot.x} ${dot.y}H${frame.left}` : ''}`} fill="none" />
        <circle className="dt2-wb-dot" {...named(key, copy.spots.point(caption))} cx={dot.x} cy={dot.y} r={6.5} />
        <text className="dt2-wb-dot-label" {...named(key, copy.spots.point(caption))} x={dot.x + spot.dx} y={Math.max(frame.top + 12, dot.y + spot.dy)} textAnchor={spot.anchor}>{caption}</text>
        {live && <circle className="dt2-wb-grab" pointerEvents="all" cx={dot.x} cy={dot.y} r={16} tabIndex={0} role="slider" aria-label={free ? copy.dragFree : copy.dragHint} aria-valuenow={free ? at.y : at.x} aria-valuetext={caption} onPointerDown={grab} onKeyDown={nudge} />}
      </g>
    </>
  )
}
