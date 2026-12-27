import { coulomb, orbit } from '../../../model/lecture/physics/waves.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { Arrow } from './marks.js'

const guide = 'var(--lab-line)', paper = 'var(--lab-paper)', muted = 'var(--lab-muted)'
const teal = 'var(--lab-accent)', blue = 'var(--lab-blue)', warm = 'var(--lab-warm)', violet = 'var(--lab-violet)'
const signOf = (n: number) => n === 0 ? '0' : n > 0 ? '+' : '−'
const chargeColor = (n: number) => n === 0 ? muted : n > 0 ? warm : blue

export function Electric({ p, t, zh }: SceneProps) {
  const { field, force } = coulomb(p)
  const cx = 184, cy = 157
  const testX = cx + 133 * p.radius!
  const source = chargeColor(p.source!), probe = chargeColor(p.probe!)
  const vectors = [
    { y: 117, label: zh ? 'E  电场方向' : 'E  Electric field', color: teal, value: field },
    { y: 230, label: zh ? 'F  受力方向' : 'F  Force on q', color: violet, value: force },
  ]
  return <g>
    {[0.25, 0.5, 0.75, 1].map((r) => <circle key={r} cx={cx} cy={cy} r={r * 133} fill="none" stroke={guide} strokeDasharray="4 6" />)}
    {field !== 0 && Array.from({ length: 12 }, (_, i) => i === 0 ? null :
      <g key={i} transform={`translate(${cx} ${cy}) rotate(${i * 30})`}>
        <line x1={18} x2={145} stroke={teal} opacity={0.24} strokeWidth={1.75} />
        {[48, 91, 132].map((r, j) => {
          const offset = Math.sign(field) * (14 - j * 2)
          return <Arrow key={r} x1={r - offset} x2={r + offset} y1={0} y2={0} color={teal} width={2.75} />
        })}
      </g>,
    )}
    <line x1={cx} x2={testX} y1={cy} y2={cy} stroke={muted} strokeDasharray="5 4" strokeWidth={2} />
    <circle cx={cx} cy={cy} r={17} fill={source} />
    <text x={cx} y={cy + 7} fontWeight={700} textAnchor="middle" fill={paper}>{signOf(p.source!)}</text>
    <circle cx={testX} cy={cy} r={15} fill="none" stroke={probe} strokeWidth={2.5} opacity={0.55 + 0.45 * Math.cos(2 * Math.PI * t / 3)} />
    <circle cx={testX} cy={cy} r={12} fill={probe} />
    <text x={testX} y={cy + 6} textAnchor="middle" fontWeight={700} fill={paper}>{signOf(p.probe!)}</text>
    <g textAnchor="middle" fontWeight={600}>
      <circle cx={cx} cy={cy + 34} r={13} fill={paper} />
      <circle cx={testX} cy={cy + 34} r={13} fill={paper} />
      <circle cx={cx + (testX - cx) / 2} cy={cy - 29} r={11} fill={paper} />
      <text x={cx} y={cy + 40} fill={source}>Q</text>
      <text x={testX} y={cy + 40} fill={probe}>q</text>
      <text x={cx + (testX - cx) / 2} y={cy - 23}>r</text>
    </g>
    <rect x={365} y={28} width={250} height={264} rx={18} fill={paper} stroke={guide} />
    <line x1={382} x2={598} y1={164} y2={164} stroke={guide} />
    {vectors.map(({ y, label, value, color }) => <g key={y}>
      <text x={490} y={y - 39} fill={color} textAnchor="middle" fontWeight={600}>{label}</text>
      <line x1={391} x2={589} y1={y} y2={y} stroke={guide} strokeWidth={2} />
      {value !== 0 && <Arrow x1={490} y1={y} x2={490 + Math.sign(value) * 90} y2={y} color={color} width={5} />}
      <circle cx={490} cy={y} r={7} stroke={color} strokeWidth={3} fill={paper} />
      {value === 0 && <text x={490} y={y + 33} fill={muted} textAnchor="middle">{zh ? '大小为零' : 'Zero'}</text>}
    </g>)}
  </g>
}

export function Magnetic({ p, t, zh }: SceneProps) {
  const { ux, uy, radius, x, y } = orbit(p, t)
  const sign = Math.sign(p.field!)
  const scale = radius === null ? 46 : Math.min(46, 115 / radius)
  const origin = radius === null ? 274 : 174
  const px = 320 + scale * x, py = origin - scale * y
  const velocity = 50 * p.speed! / 200
  const force = 0.16 * p.speed! * p.field!
  const direction = !sign ? (zh ? '无磁场' : 'No field') : sign > 0 ? (zh ? '⊙ B 向外' : '⊙ B out of page') : (zh ? '⊗ B 向里' : '⊗ B into page')
  return <g>
    <text x={30} y={34} fill={blue} fontWeight={600}>{direction}</text>
    <Arrow x1={267} x2={306} y1={28} y2={28} color={teal} />
    <text x={316} y={34} fill={teal}>{zh ? '速度 v' : 'Velocity v'}</text>
    {sign !== 0 && <g>
      <Arrow x1={458} x2={497} y1={28} y2={28} color={warm} />
      <text x={507} y={34} fill={warm}>{zh ? '磁力 F' : 'Force F'}</text>
      <g fill="none" stroke={blue} strokeWidth={1.6} opacity={0.4}>
        {Array.from({ length: 60 }, (_, i) => <g key={i} transform={`translate(${45 + (i % 12) * 50} ${72 + Math.floor(i / 12) * 50})`}>
          <circle r={8} />
          {sign > 0 ? <circle r={1.5} fill={blue} /> : <path d="M-4 -4L4 4M-4 4L4 -4" />}
        </g>)}
      </g>
    </g>}
    {radius === null ? <line x1={320} x2={320} y1={origin} y2={origin - 4 * scale} stroke={muted} strokeDasharray="6 5" strokeWidth={2} /> :
      <g>
        <circle cx={320 + sign * radius * scale} cy={origin} r={radius * scale} stroke={violet} strokeWidth={2.5} fill={violet} fillOpacity={0.05} strokeDasharray="7 5" />
        <line x1={px} y1={py} x2={320 + sign * radius * scale} y2={origin} stroke={muted} strokeDasharray="4 4" strokeWidth={1.8} />
        <circle cx={320 + sign * radius * scale} cy={origin} r={4} fill={muted} />
      </g>}
    <Arrow x1={px} y1={py} x2={px + velocity * ux} y2={py - velocity * uy} color={teal} width={4} />
    <Arrow x1={px} y1={py} x2={px + force * uy} y2={py + force * ux} color={warm} width={3.5} />
    <circle cx={px} cy={py} r={8} fill={violet} stroke={paper} strokeWidth={1.5} />
    <path d={`M${px - 5} ${py} h10 m-5 -5 v10`} fill="none" stroke={paper} strokeWidth={2.5} />
    <path d="M35 297v-9m0 5h46m0 -5v9" stroke={muted} strokeWidth={2} />
    <text x={92} y={300} fill={muted}>{Number((46 / scale).toPrecision(2))} m</text>
  </g>
}
