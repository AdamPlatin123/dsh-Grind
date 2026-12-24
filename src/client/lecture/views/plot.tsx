/** 函数图像：曲线从左往右画出来，点沿着曲线滑到新位置，走过的地方留下浅色的印。 */
import type { ReactNode } from 'react'
import { useMemo } from 'react'

import { layoutPlot } from '../../../model/lecture/layout.js'
import type { PlotLayout } from '../../../model/lecture/layout.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { ease, useProgress } from './progress.js'

interface Spot { readonly dx: number; readonly dy: number; readonly anchor: 'start' | 'middle' | 'end' }
/** 标签放哪边最不挡曲线：几个位置各数一数压住多少个曲线点。 */
export function labelSpot(plot: PlotLayout, at: { x: number; y: number }, text: string): Spot {
  const width = Array.from(text).reduce((sum, ch) => sum + (/[\u2e80-\uffef]/.test(ch) ? 13.5 : 7.4), 0)
  const spots: Spot[] = [
    { dx: 12, dy: -10, anchor: 'start' }, { dx: -12, dy: -10, anchor: 'end' }, { dx: 0, dy: -18, anchor: 'middle' },
    { dx: 0, dy: -44, anchor: 'middle' }, { dx: 12, dy: 22, anchor: 'start' }, { dx: -12, dy: 22, anchor: 'end' },
  ]
  const cost = ({ dx, dy, anchor }: Spot): number => {
    const left = at.x + dx - (anchor === 'end' ? width : anchor === 'middle' ? width / 2 : 0)
    const [top, bottom] = [at.y + dy - 13, at.y + dy + 5]
    const outside = left < plot.frame.left || left + width > plot.frame.right || top < plot.frame.top - 6 || bottom > plot.frame.bottom
    return (outside ? 1000 : 0) + plot.points.filter((p) => p && p.x > left - 3 && p.x < left + width + 3 && p.y > top && p.y < bottom).length
  }
  return spots.reduce((best, spot) => (cost(spot) < cost(best) ? spot : best))
}

const short = (value: number): string => String(Number(value.toFixed(Math.abs(value) < 10 ? 2 : 1)))

export function PlotCard({ item, player, width }: { readonly item: Extract<Item, { kind: 'plot' }>; readonly player: LecturePlayer; readonly width: number }): ReactNode {
  const { action, points: moves } = item
  const plot = useMemo(() => layoutPlot(action, width), [action, width])
  const drawn = useProgress(player, item.beat)
  const last = moves.at(-1)
  const sliding = ease(useProgress(player, last?.beat ?? -1))
  const { frame } = plot

  let path = ''
  let down = false
  for (const point of plot.points.slice(0, Math.ceil(drawn * plot.points.length))) {
    if (point) path += `${down ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
    down = point !== null
  }
  const from = moves.at(-2)?.action.x ?? last?.action.x ?? 0
  const x = last ? from + (last.action.x - from) * sliding : 0
  const dot = last ? { x: plot.toX(x), y: Math.min(frame.bottom, Math.max(frame.top, plot.toY(plot.fn(x)))) } : undefined
  const visible = moves.length > 1 ? 1 : sliding
  const captionAt = (at: number): string => `${last?.action.label ? `${last.action.label}  ` : ''}(${short(at)}, ${short(plot.fn(at))})`
  // 按终点选位置，滑动过程中标签就不会跳来跳去
  const spot = last && labelSpot(plot, { x: plot.toX(last.action.x), y: Math.min(frame.bottom, Math.max(frame.top, plot.toY(plot.fn(last.action.x)))) }, captionAt(last.action.x))

  return (
    <div className="dt2-wb-figure">
      <svg width={plot.width} height={plot.height} role="img" aria-label={action.label ?? action.fn}>
        {plot.yTicks.map((tick) => (
          <g key={`y${tick}`}><path className={tick === 0 ? 'dt2-wb-axis' : 'dt2-wb-grid'} d={`M${frame.left} ${plot.toY(tick)}H${frame.right}`} /><text className="dt2-wb-tick" x={frame.left - 8} y={plot.toY(tick) + 4} textAnchor="end">{short(tick)}</text></g>
        ))}
        {plot.xTicks.map((tick) => (
          <g key={`x${tick}`}><path className={tick === 0 ? 'dt2-wb-axis' : 'dt2-wb-grid'} d={`M${plot.toX(tick)} ${frame.top}V${frame.bottom}`} /><text className="dt2-wb-tick" x={plot.toX(tick)} y={frame.bottom + 18} textAnchor="middle">{short(tick)}</text></g>
        ))}
        <path className="dt2-wb-curve" d={path} />
        {action.label && drawn === 1 && <text className="dt2-wb-plot-label" x={frame.left + 10} y={frame.top + 14}>{action.label}</text>}
        {moves.slice(0, -1).map(({ action: { x: old }, beat }) => <circle key={beat} className="dt2-wb-ghost" cx={plot.toX(old)} cy={Math.min(frame.bottom, Math.max(frame.top, plot.toY(plot.fn(old))))} r={4.5} />)}
        {dot && spot && (
          <g opacity={visible}>
            <path className="dt2-wb-drop" d={`M${dot.x} ${dot.y}V${frame.bottom}`} />
            <circle className="dt2-wb-dot" cx={dot.x} cy={dot.y} r={6.5} />
            <text className="dt2-wb-dot-label" x={dot.x + spot.dx} y={Math.max(frame.top + 12, dot.y + spot.dy)} textAnchor={spot.anchor}>{captionAt(x)}</text>
          </g>
        )}
      </svg>
    </div>
  )
}
