import { useMemo } from 'react'
import { spot } from '../circle/spots.js'
import type { Params, Trace } from '../../../model/lecture/physics/types.js'
import { decimal } from '../../../model/lecture/physics/registry.js'

interface Props {
  p: Params; t: number; end: number; lines: Trace[]; zh: boolean; tick: string
  compact: boolean; /** 拖回同一时刻，经过的线完全相同。 */
  labelAt: (t: number) => string
}

/** 每行用自己的纵尺，带上单位和零线。线只画到现在，末点直接取当前状态。 */
export function TracePlot({ p, t, end, lines, zh, tick, compact, labelAt }: Props) {
  const w = compact ? 364 : 600, l = compact ? 95 : 126, r = w - 16
  const X = (u: number) => l + u * (r - l) / end
  const height = (lines.length === 1 ? 80 : 59), base = lines.length * height
  const samples = useMemo(() => lines.map(row => {
    const steps = row.steps ? Math.min(600, Math.max(1, Math.ceil(end))) : 168
    const points = Array.from({length: steps + 1}, (_, i) => {
      const at = i * end / steps
      return { at, value: row.read(p, at) }
    })
    const vs = points.map(v => v.value)
    return { points, lo: Math.min(0, ...vs), hi: Math.max(0, ...vs) }
  }), [lines, end, p])
  const px = X(t)
  return <svg data-traces="" className="dt2-lab-traces" viewBox={`0 0 ${w} ${base + 24}`} role="img"
    aria-label={zh ? '同一时刻，各行纵轴单位不同' : 'Same time, separate vertical scales'} fontSize={compact ? 13.7 : 15} fill="var(--lab-ink)">
    <path d={`M${px} 3V${base}`} stroke="var(--lab-muted)" strokeWidth="1.1" strokeDasharray="3 3" />
    {lines.map((row, i) => {
      const color = `var(--lab-${row.tone})`, name = zh ? row.label : row.en
      const { points } = samples[i]!
      // 同一个单位用同一把纵尺，温度相等时两边的点才落在各自行的同一高度。
      const related = samples.filter((_,j)=>lines[j]?.unit===row.unit)
      const lo = Math.min(...related.map(s=>s.lo)), hi = Math.max(...related.map(s=>s.hi))
      const value = row.read(p, t)
      const bottom = i * height + height - 9
      const Y = (v: number) => bottom - (height - 18) * (v - lo) / (hi - lo || 1)
      const path = [...points.filter(v => v.at < t), { at:t, value }].map(({at,value}, j) =>
        j === 0 ? `M${l} ${Y(value)}` : row.steps ? `H${X(at)}V${Y(value)}` : `L${X(at)} ${Y(value)}`).join('')
      const n = `${decimal(value, row.digits)} ${row.unit}`
      const word = `${tick} · ${name} ${n}`
      return <g key={row.key} data-trace={row.key}>
        <g {...spot('lab-line-' + row.key, word)} transform={`translate(3 ${bottom - height / 2 + 5})`}>
          <text fill={color}>{name}</text><text y={18} fontWeight="550">{n}</text>
        </g>
        <path d={`M${l} ${Y(0)}H${r}M${l} ${bottom}v-${height - 18}`} stroke="var(--lab-muted)" opacity=".46" fill="none" />
        <text x={l - 4} y={Y(0)+4} fontSize="11" textAnchor="end" fill="var(--lab-muted)">0</text>
        <path {...spot('lab-wire-' + row.key, word, 'line')} d={path} stroke={color} fill="none" strokeWidth="2.3" />
        <g {...spot('lab-current-' + row.key, word)} transform={`translate(${px} ${Y(value)})`} stroke="var(--lab-paper)" strokeWidth={1.7} fill={color}>
          {i === 1 ? <rect x={-5} y={-5} width={10} height={10} /> : i === 2 ? <path d="M0 -7L7 5H-7Z" /> : <circle r={5.4} />}
        </g>
      </g>
    })}
    {t>0 && t<end && <text x={3} y={base+16} fill="var(--lab-muted)">{tick}</text>}
    <text x={l} y={base+16} fill="var(--lab-muted)">0</text>
    <text x={r} y={base+16} textAnchor="end" fill="var(--lab-muted)">{labelAt(end)}</text>
  </svg>
}
