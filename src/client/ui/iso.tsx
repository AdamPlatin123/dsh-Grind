/** 等轴测小积木：方块、圆柱、球和地面影子。封面都由这几样搭出来，颜色由外层的配色类给。 */
import type { ReactNode } from 'react'

export type Tone = 'main' | 'paper' | 'accent' | 'deep'
type Point = readonly [x: number, y: number, z: number]

const UNIT = 15
const CX = 160
const CY = 112
const round = (value: number): number => Math.round(value * 10) / 10

/** 积木坐标换成画布坐标：x 往右下，y 往左下，z 往上。 */
export function project([x, y, z]: Point): readonly [number, number] {
  return [round(CX + (x - y) * 0.866 * UNIT), round(CY + (x + y) * 0.5 * UNIT - z * UNIT)]
}
const points = (list: readonly Point[]): string => list.map((point) => project(point).join(',')).join(' ')
export const pathOf = (list: readonly Point[]): string => list.map((point, i) => `${i ? 'L' : 'M'}${project(point).join(' ')}`).join('')

/** 依次弹出来的一件东西。`float` 的那件在鼠标移上来时会浮一下。 */
export function Piece({ i = 0, float = false, children }: { readonly i?: number; readonly float?: boolean; readonly children: ReactNode }): ReactNode {
  return <g className={float ? 'dt2-art-float' : undefined}><g className="dt2-art-pop" style={{ '--i': i } as Record<string, number>}>{children}</g></g>
}

export function Box({ at: [x, y, z], size: [w, d, h], tone = 'main' }: { readonly at: Point; readonly size: Point; readonly tone?: Tone }): ReactNode {
  const top = z + h
  return (
    <g className={`dt2-iso dt2-iso-${tone}`}>
      <polygon className="dt2-iso-l" points={points([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, top], [x, y + d, top]])} />
      <polygon className="dt2-iso-r" points={points([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, top], [x + w, y, top]])} />
      <polygon className="dt2-iso-t" points={points([[x, y, top], [x + w, y, top], [x + w, y + d, top], [x, y + d, top]])} />
    </g>
  )
}

/** 贴在某个高度上的一块平面，画屏幕、纹路、窗户用。 */
export function Tile({ at: [x, y, z], size: [w, d], tone = 'main' }: { readonly at: Point; readonly size: readonly [number, number]; readonly tone?: Tone }): ReactNode {
  return <g className={`dt2-iso dt2-iso-${tone}`}><polygon className="dt2-iso-t" points={points([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]])} /></g>
}

export function Cylinder({ at, r, h, tone = 'main' }: { readonly at: Point; readonly r: number; readonly h: number; readonly tone?: Tone }): ReactNode {
  const [cx, cy] = project(at)
  const rx = round(r * 1.225 * UNIT)
  const ry = round(r * 0.707 * UNIT)
  const top = round(cy - h * UNIT)
  return (
    <g className={`dt2-iso dt2-iso-${tone}`}>
      <path className="dt2-iso-l" d={`M${cx - rx} ${top}V${cy}A${rx} ${ry} 0 0 0 ${cx} ${cy + ry}V${top + ry}Z`} />
      <path className="dt2-iso-r" d={`M${cx + rx} ${top}V${cy}A${rx} ${ry} 0 0 1 ${cx} ${cy + ry}V${top + ry}Z`} />
      <ellipse className="dt2-iso-t" cx={cx} cy={top} rx={rx} ry={ry} />
    </g>
  )
}

export function Ball({ at, r, tone = 'accent' }: { readonly at: Point; readonly r: number; readonly tone?: Tone }): ReactNode {
  const [cx, cy] = project(at)
  const radius = r * UNIT
  return (
    <g className={`dt2-iso dt2-iso-${tone}`}>
      <circle className="dt2-iso-l" cx={cx} cy={cy} r={radius} />
      <path className="dt2-iso-r" d={`M${cx + radius} ${cy}A${radius} ${radius} 0 0 1 ${cx - radius * 0.5} ${cy + radius * 0.87}A${radius * 1.1} ${radius * 1.1} 0 0 0 ${cx + radius} ${cy}Z`} />
      <ellipse className="dt2-iso-t" cx={cx - radius * 0.32} cy={cy - radius * 0.38} rx={radius * 0.34} ry={radius * 0.24} transform={`rotate(-28 ${cx - radius * 0.32} ${cy - radius * 0.38})`} />
    </g>
  )
}

/** 地上的影子。 */
export function Shade({ at: [x, y], size: [w, d] }: { readonly at: readonly [number, number]; readonly size: readonly [number, number] }): ReactNode {
  return <polygon className="dt2-iso-shade" points={points([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]])} />
}

export function Line({ through, i = 0, dashed = false }: { readonly through: readonly Point[]; readonly i?: number; readonly dashed?: boolean }): ReactNode {
  return <path className={dashed ? 'dt2-art-dash' : 'dt2-art-line'} pathLength={dashed ? undefined : 1} d={pathOf(through)} style={{ '--i': i } as Record<string, number>} />
}
