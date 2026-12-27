import type { ReactNode } from 'react'

/** 箭头尖端就是矢量的终点。零矢量不画，短矢量的箭头跟着缩短。 */
export function Arrow({ x1, y1, x2, y2, color, width = 3, dashed }: {
  x1: number; y1: number; x2: number; y2: number; color: string; width?: number; dashed?: boolean
}): ReactNode {
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length < 0.5) return null
  const h = Math.min(length * 0.75, 5 + 2.2 * width)
  const r = h * 0.48
  return <g transform={`translate(${x1} ${y1}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})`}>
    <line x2={length - h * 0.7} stroke={color} strokeWidth={Math.min(width, length / 3)} strokeDasharray={dashed ? '6 5' : undefined} />
    <path fill={color} d={`M${length} 0 l${-h} ${-r} v${2 * r} Z`} />
  </g>
}
