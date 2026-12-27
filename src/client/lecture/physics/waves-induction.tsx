import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { induction, inductionDuration } from '../../../model/lecture/physics/waves.js'

const guide = 'var(--lab-line)', muted = 'var(--lab-muted)', paper = 'var(--lab-paper)'
const blue = 'var(--lab-blue)', warm = 'var(--lab-warm)'

export function Induction({ p, t, zh }: SceneProps) {
  const now = induction(p, t)
  const end = inductionDuration(p)
  const field = now.field === 0 ? 'B = 0' : now.field > 0 ? (zh ? '⊙ B 向外' : '⊙ B out of page') : (zh ? '⊗ B 向里' : '⊗ B into page')
  const flow = now.current > 0 ? (zh ? '逆时针' : 'Counterclockwise') : now.current < 0 ? (zh ? '顺时针' : 'Clockwise') : (zh ? '无电流' : 'No current')
  const samples = Array.from({ length: 129 }, (_, i) => induction(p, end * i / 128))
  // 两图同一时刻、各自带单位。极小信号切换量程，刻度跟着换。
  const rows = [
    { key: 'flux', label: 'Φ / mWb', y: 86, max: Math.abs(p.field!) <= 20 ? 0.2 : 1, color: blue },
    { key: 'emf', label: 'ε / mV', y: 222, max: Math.abs(p.field! * p.frequency!) <= 15 ? 1 : 6.5, color: warm },
  ] as const
  const x = (ratio: number) => 358 + 248 * ratio
  const at = x(t / end)
  return <g>
    <g>
      <text x={144} y={30} textAnchor="middle" fill={blue} fontWeight={600}>{field}</text>
      <g transform="translate(144 140)">
        <circle r={84} fill={blue} fillOpacity={Math.abs(now.field) / 600} stroke={guide} strokeWidth={10} />
        <circle r={84} fill="none" stroke={now.current === 0 ? muted : warm} strokeWidth={4} />
        {now.field !== 0 && <g stroke={blue} strokeWidth={2} opacity={0.35 + Math.abs(now.field) * 0.0065}>
          {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`translate(${(i % 3 - 1) * 40} ${(Math.floor(i / 3) - 1) * 40})`}>
            <circle r={11} fill="none" />
            {now.field > 0 ? <circle r={2.1} fill={blue} /> : <path d="M-5 -5L5 5M-5 5L5 -5" />}
          </g>)}
        </g>}
        {now.current !== 0 && [0, 90, 180, 270].map((angle) => <g key={angle} transform={`rotate(${angle}) translate(0 -84)`}>
          {/* 正电流逆时针，线圈最高点的箭头向左。 */}
          <path d="M-14 0L10 -11L10 11Z" fill={warm} stroke={paper} strokeWidth={1.5} transform={now.current < 0 ? 'rotate(180)' : undefined} />
        </g>)}
      </g>
      <text x={144} y={263} textAnchor="middle" fontWeight={600} fill={now.current === 0 ? muted : warm}>{flow}</text>
      <text x={144} y={297} textAnchor="middle" fill={muted}>S = 100 cm² · R = 10 Ω</text>
    </g>
    <line x1={271} x2={271} y1={22} y2={298} stroke={guide} />
    {rows.map(({ key, label, y, max, color }) => {
      const ordinate = (value: number) => y - 42 * value / max
      const points = samples.map((s, i) => `${x(i / 128)},${ordinate(s[key]).toFixed(2)}`).join(' ')
      return <g key={key}>
        <text x={358} y={y - 61} fill={color} fontWeight={600}>{label}</text>
        {[-max, 0, max].map((value) => <g key={value}>
          <line x1={358} x2={606} y1={ordinate(value)} y2={ordinate(value)} stroke={value ? guide : muted} strokeWidth={value ? 1 : 1.5} />
          <text x={346} y={ordinate(value) + 6} fill={muted} textAnchor="end">{value}</text>
        </g>)}
        {[0, 0.25, 0.5, 0.75, 1].map((k) => <line key={k} x1={x(k)} x2={x(k)} y1={y - 42} y2={y + 42} stroke={guide} />)}
        <polyline points={points} stroke={color} strokeWidth={3.5} fill="none" />
        <line x1={at} x2={at} y1={y - 46} y2={y + 46} stroke={muted} strokeWidth={2} strokeDasharray="5 4" />
        <circle cx={at} cy={ordinate(now[key])} r={7} fill={color} stroke={paper} strokeWidth={2} />
      </g>
    })}
    {[0, 0.5, 1].map((k) => <text key={k} x={x(k)} y={296} textAnchor="middle" fill={muted}>{Number((k * end).toFixed(2))} s</text>)}
  </g>
}
