/** 函数图像：曲线从左往右画出来，点沿着曲线滑，可以带着切线、涂出一块面积。讲完以后点可以自己拖。 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useMemo, useRef, useState } from 'react'

import { plainMath } from '../../../model/lecture/ink.js'
import { layoutPlot, slopeAt } from '../../../model/lecture/layout.js'
import type { PlotLayout, Pt } from '../../../model/lecture/layout.js'
import type { AreaAction } from '../../../model/lecture/types.js'
import { axis, spot as named } from '../circle/spots.js'
import type { At, Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { follow } from './drag.js'
import { blankDraft, DrawLayer, MineLayer, TurnBar, TurnNote, useTrying } from './guess.js'
import type { Turn } from './guess.js'
import { ease, useProgress } from './progress.js'

interface Spot { readonly dx: number; readonly dy: number; readonly anchor: 'start' | 'middle' | 'end' }
/** 标签放哪边最不挡曲线：几个位置各数一数压住多少个曲线点。 */
export function labelSpot(plot: PlotLayout, at: { x: number; y: number }, text: string): Spot {
  const width = Array.from(text).reduce((sum, ch) => sum + (/[\u2e80-\uffef]/.test(ch) ? 13.5 : 7.4), 0)
  const spots: Spot[] = [
    { dx: 12, dy: -10, anchor: 'start' }, { dx: -12, dy: -10, anchor: 'end' }, { dx: 0, dy: -18, anchor: 'middle' },
    { dx: 0, dy: -44, anchor: 'middle' }, { dx: 12, dy: 22, anchor: 'start' }, { dx: -12, dy: 22, anchor: 'end' },
  ]
  const lines = [plot.points, ...plot.extra.map(({ points }) => points)]
  const cost = ({ dx, dy, anchor }: Spot): number => {
    const left = at.x + dx - (anchor === 'end' ? width : anchor === 'middle' ? width / 2 : 0)
    const [top, bottom] = [at.y + dy - 13, at.y + dy + 5]
    const outside = left < plot.frame.left || left + width > plot.frame.right || top < plot.frame.top - 6 || bottom > plot.frame.bottom
    return (outside ? 1000 : 0) + lines.reduce((sum, points) => sum + points.filter((p) => p && p.x > left - 3 && p.x < left + width + 3 && p.y > top && p.y < bottom).length, 0)
  }
  return spots.reduce((best, spot) => (cost(spot) < cost(best) ? spot : best))
}

const short = (value: number): string => String(Number(value.toFixed(Math.abs(value) < 10 ? 2 : 1)) + 0)

/** 断开的地方抬笔，`part` 是画到了几成。 */
function pathOf(points: readonly (Pt | null)[], part: number): string {
  let path = ''
  let down = false
  for (const point of points.slice(0, Math.ceil(part * points.length))) {
    if (point) path += `${down ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
    down = point !== null
  }
  return path
}

function Curve({ points, tone, label, beat, player, plot }: { readonly points: readonly (Pt | null)[]; readonly tone: number; readonly label: string; readonly beat: number; readonly player: LecturePlayer; readonly plot: PlotLayout }): ReactNode {
  const { spots } = useText()
  const p = useProgress(player, beat)
  // 名字写在曲线右头，上下留在框里
  const end = points.findLast((point) => point !== null)
  return (
    <g className={`dt2-tone-${tone}`}>
      <path className="dt2-wb-curve dt2-wb-curve-more" data-curve={plainMath(label)} d={pathOf(points, p)} />
      {end && p === 1 && <text className="dt2-wb-vec-label" {...named(`c${beat}`, spots.quote(plainMath(label)))} x={Math.min(end.x, plot.frame.right) - 6} y={Math.min(plot.frame.bottom - 8, Math.max(plot.frame.top + 14, end.y - 10))} textAnchor="end">{plainMath(label)}</text>}
    </g>
  )
}

function Area({ area, player, plot }: { readonly area: At<AreaAction>; readonly player: LecturePlayer; readonly plot: PlotLayout }): ReactNode {
  const { spots } = useText()
  const p = ease(useProgress(player, area.beat))
  const { from, to, label } = area.action
  if (p === 0) return null
  const inside = (y: number): number => Math.min(plot.frame.bottom, Math.max(plot.frame.top, y))
  const floor = inside(plot.toY(0))
  const edge = from + (to - from) * p
  const tops = Array.from({ length: 61 }, (_, i) => {
    const x = from + ((edge - from) * i) / 60
    const y = plot.fn(x)
    return `${plot.toX(x).toFixed(1)} ${(Number.isFinite(y) ? inside(plot.toY(y)) : floor).toFixed(1)}`
  })
  const middle = (from + to) / 2
  const top = inside(plot.toY(plot.fn(middle)))
  // 涂色的地方太矮，字就写到曲线外面
  const labelY = Math.abs(floor - top) < 34 ? Math.min(top, floor) - 12 : (floor + top) / 2 + 5
  const name = named(`a${area.beat}`, spots.area(label && plainMath(label)))
  return (
    <g>
      <path className="dt2-wb-area" {...name} data-spot-kind="weak" d={`M${plot.toX(from)} ${floor}L${tops.join('L')}L${plot.toX(edge)} ${floor}Z`} />
      {label && p === 1 && <text className="dt2-wb-area-label" {...name} x={plot.toX(middle)} y={labelY}>{plainMath(label)}</text>}
    </g>
  )
}

export function PlotCard({ item, player, width, turn }: { readonly item: Extract<Item, { kind: 'plot' }>; readonly player: LecturePlayer; readonly width: number; readonly turn: Turn }): ReactNode {
  const copy = useText()
  const { action, points: moves, curves, areas, planned } = item
  // 这一段里会加的曲线先算进高低；后来几段加的接在后面
  const others = useMemo(() => [...planned, ...curves.map((curve) => curve.action).filter((curve) => !planned.includes(curve))], [planned, curves.length])
  const asked = turn.waiting || turn.guess !== undefined
  const plot = useMemo(() => layoutPlot(action, width, others.map(({ fn }) => fn), asked), [action, width, others, asked])
  const drawn = useProgress(player, item.beat)
  const last = moves.at(-1)
  const sliding = ease(useProgress(player, last?.beat ?? -1))
  const { frame } = plot
  const svg = useRef<SVGSVGElement | null>(null)
  /** 自己拖到的位置。导师再动这个点时作废。 */
  const [mine, setMine] = useState<{ readonly key: number; readonly x: number } | null>(null)
  const held = mine?.key === moves.length ? mine.x : undefined

  const [trying, start] = useTrying(turn)
  const blank = useMemo(() => blankDraft(plot.fn(action.xMin)), [plot, action])
  const [draft, setDraft] = useState(blank)

  const from = moves.at(-2)?.action.x ?? last?.action.x ?? 0
  const x = held ?? (last ? from + (last.action.x - from) * sliding : 0)
  const inside = (y: number): number => Math.min(frame.bottom, Math.max(frame.top, y))
  const dot = last ? { x: plot.toX(x), y: inside(plot.toY(plot.fn(x))) } : undefined
  const visible = moves.length > 1 ? 1 : sliding
  const span = action.xMax - action.xMin
  const slope = last?.action.tangent ? slopeAt(plot.fn, x, span) : undefined
  const captionAt = (at: number): string => `${last?.action.label && held === undefined ? `${plainMath(last.action.label)}  ` : ''}(${short(at)}, ${short(plot.fn(at))})`
  // 按终点选位置，滑动过程中标签就不会跳来跳去
  const rest = held ?? last?.action.x ?? 0
  const spot = last && labelSpot(plot, { x: plot.toX(rest), y: inside(plot.toY(plot.fn(rest))) }, captionAt(rest))
  const live = last !== undefined && drawn === 1 && sliding === 1
  const hold = (at: number): void => {
    const size = span / 200
    const next = Math.round(Math.min(action.xMax, Math.max(action.xMin, at)) / size) * size
    if (Number.isFinite(plot.fn(next))) setMine({ key: moves.length, x: next })
  }
  const grab = (event: PointerEvent): void => follow(event, svg, (at) => hold(action.xMin + ((at.x * plot.width - frame.left) / (frame.right - frame.left)) * span))
  const nudge = (event: KeyboardEvent): void => {
    const by = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (!by) return
    event.preventDefault()
    event.stopPropagation()
    hold(x + (by * span) / 50)
  }
  /** 切线往两头伸出去一样长。 */
  const tangent = (): string => {
    if (slope === undefined || !dot || !Number.isFinite(slope)) return ''
    const [ux, uy] = [plot.toX(1) - plot.toX(0), (plot.toY(1) - plot.toY(0)) * slope]
    const scale = 92 / (Math.hypot(ux, uy) || 1)
    return `M${dot.x - ux * scale} ${dot.y - uy * scale}L${dot.x + ux * scale} ${dot.y + uy * scale}`
  }

  return (
    <div className="dt2-wb-figure">
      <svg ref={svg} className="dt2-wb-paper" {...axis(action.xMin, action.xMax, frame.left / plot.width, frame.right / plot.width)} width={plot.width} height={plot.height} role="group" aria-label={plainMath(action.label ?? (turn.waiting ? copy.drawLabel : action.fn))}>
        {plot.yTicks.map((tick) => (
          <g key={`y${tick}`}><path className={tick === 0 ? 'dt2-wb-axis' : 'dt2-wb-grid'} d={`M${frame.left} ${plot.toY(tick)}H${frame.right}`} /><text className="dt2-wb-tick" {...named(`y${tick}`, copy.spots.tick(false, short(tick)), 'weak')} x={frame.left - 8} y={plot.toY(tick) + 4} textAnchor="end">{short(tick)}</text></g>
        ))}
        {plot.xTicks.map((tick) => (
          <g key={`x${tick}`}><path className={tick === 0 ? 'dt2-wb-axis' : 'dt2-wb-grid'} d={`M${plot.toX(tick)} ${frame.top}V${frame.bottom}`} /><text className="dt2-wb-tick" {...named(`t${tick}`, copy.spots.tick(true, short(tick)), 'weak')} x={plot.toX(tick)} y={frame.bottom + 18} textAnchor="middle">{short(tick)}</text></g>
        ))}
        {areas.map((area) => <Area key={area.beat} area={area} player={player} plot={plot} />)}
        {curves.map(({ action: curve, beat }) => { const at = others.indexOf(curve); return <Curve key={beat} points={plot.extra[at]?.points ?? []} tone={(at % 3) + 1} label={curve.label ?? curve.fn} beat={beat} player={player} plot={plot} /> })}
        {turn.guess && <MineLayer plot={plot} action={action} guess={turn.guess} part={drawn} label={copy.mineDrawn} />}
        <path className="dt2-wb-curve" data-curve={curves.length > 0 && action.label ? plainMath(action.label) : ''} d={pathOf(plot.points, drawn)} />
        {turn.waiting && <DrawLayer plot={plot} action={action} svg={svg} draft={draft} live={turn.live && trying} onChange={setDraft} />}
        {action.label && (drawn === 1 || turn.waiting) && <text className="dt2-wb-plot-label" {...named('title', copy.spots.quote(plainMath(action.label)))} x={frame.left + 10} y={frame.top + 14}>{plainMath(action.label)}</text>}
        {held === undefined && moves.slice(0, -1).map(({ action: { x: old }, beat }) => <circle key={beat} className="dt2-wb-ghost" cx={plot.toX(old)} cy={inside(plot.toY(plot.fn(old)))} r={4.5} />)}
        {dot && spot && (
          <g opacity={visible}>
            {slope !== undefined && <path className="dt2-wb-tangent" {...named('tangent', copy.spots.tangent(short(slope)), 'line')} d={tangent()} />}
            <path className="dt2-wb-drop" d={`M${dot.x} ${dot.y}V${frame.bottom}`} />
            <circle className="dt2-wb-dot" {...named('dot', copy.spots.point(captionAt(x)))} cx={dot.x} cy={dot.y} r={6.5} />
            <text className="dt2-wb-dot-label" {...named('dot', copy.spots.point(captionAt(x)))} x={dot.x + spot.dx} y={Math.max(frame.top + 12, dot.y + spot.dy)} textAnchor={spot.anchor}>{captionAt(x)}</text>
            {live && <circle className="dt2-wb-grab" cx={dot.x} cy={dot.y} r={16} tabIndex={0} role="slider" aria-label={copy.dragHint} aria-valuenow={x} aria-valuetext={captionAt(x)} onPointerDown={grab} onKeyDown={nudge} />}
          </g>
        )}
      </svg>
      <TurnBar invite={action.guess} turn={turn} trying={trying} ready={draft.every((y) => y !== null)} touched={draft.some((y, i) => i > 0 && y !== null)} onStart={start} onReset={() => setDraft(blank)} onReveal={() => turn.decide(draft.map((y) => y ?? 0))} />
      {drawn === 1 && <TurnNote action={action} turn={turn} label={copy.mineDrawn} />}
      {live && (
        <div className="dt2-wb-play">
          {slope !== undefined && Number.isFinite(slope) && <b>{copy.slope(short(slope))}</b>}
          <span>{copy.dragHint}</span>
          {held !== undefined && <button type="button" className="dt2-btn-link" onClick={() => setMine(null)}>{copy.dragReset}</button>}
        </div>
      )}
    </div>
  )
}
