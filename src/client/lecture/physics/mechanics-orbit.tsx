import { circularAt, pendulumAt } from '../../../model/lecture/physics/mechanics.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { spot } from '../circle/spots.js'
import { Drag } from './drag.js'
import { Ball, Vector, amber, blue, ink, line, many, muted, num, paper, teal, warm, wash } from './mechanics-art.js'

const { cos, sin, PI, min, max, abs, atan2 } = Math

/** 横轴画一整周，时间点和器材共用同一个 t。未来用铅笔虚线，经过的部分用实线。 */
function Cycle({ t, period, limit, series, compact, uid }: {
  t: number; period: number; limit: number; compact: boolean; uid: string
  series: { color: string; values: number[]; now: number; name: string }[]
}) {
  const left = compact ? 62 : 376, width = compact ? 310 : 237
  const X = (phase: number) => left + width * phase
  const Y = (v: number) => compact ? 310 - 47 * v / limit : 149 - 75 * v / limit
  const x = X(t / period), title = Y(limit) - 19
  return <g>
    <defs><clipPath id={`${uid}-trace`}><rect x={left} width={max(0, x - left)} height="400" /></clipPath></defs>
    {[-limit, 0, limit].map(v => <g key={v}>
      <text x={left - 8} y={Y(v) + 5} textAnchor="end">{Number(v.toPrecision(3))}</text>
      <path d={`M${left} ${Y(v)}h${width}`} stroke={v === 0 ? muted : line} strokeWidth={v === 0 ? 1.6 : 1} />
    </g>)}
    {['0', 'T/4', 'T/2', '3T/4', 'T'].map((name, i) => <g key={i}>
      <path d={`M${X(i / 4)} ${Y(limit)}V${Y(-limit)}`} stroke={i ? line : muted} />
      <text x={X(i / 4)} y={Y(-limit) + 26} textAnchor="middle">{name}</text>
    </g>)}
    <path d={`M${x} ${Y(limit) - 6}V${Y(-limit) + 5}`} stroke={warm} strokeWidth="1.5" strokeDasharray="4 5" />
    {series.map(({ color, values, now, name }, i) => {
      const xy = values.map((v, j) => `${X(j / (values.length - 1))},${Y(v)}`).join(' ')
      return <g key={color}>
        <text x={X((i + .5) / series.length)} y={title} textAnchor="middle" style={{ fill: color }}>{name}</text>
        <polyline {...spot(`mv-trace-${i}`, `${name}, T = ${num(period)} s`, 'line')} fill="none" stroke={color} strokeDasharray="4 5" opacity=".61" strokeWidth="2" points={xy} />
        <polyline fill="none" stroke={color} clipPath={`url(#${uid}-trace)`} strokeWidth="3.1" points={xy} />
        <circle {...spot(`mv-now-${i}`, `${name} · ${num(now)}, t = ${num(t)} s`)} cx={x} cy={Y(now)} r="6.3" fill={color} stroke={paper} strokeWidth="2" />
        <Drag control="time" cx={x} cy={Y(now)} value={xx => (xx - left) / width * period} />
      </g>
    })}
    {!compact && <text data-detail="" x={X(.5)} y="293" textAnchor="middle">T = {num(period)} s</text>}
  </g>
}

export function Pendulum({ p, t, zh, compact = false, uid }: SceneProps) {
  const { theta, limit, length, angle, period, v } = pendulumAt(p, t)
  const radius = min(compact ? 135 : 137, 82 + length * (compact ? 21 : 23))
  const ox = compact ? 200 : 163, oy = compact ? 64 : 69
  const X = (a: number) => ox + radius * sin(a), Y = (a: number) => oy + radius * cos(a)
  const values = Array.from({ length: 65 }, (_, i) => pendulumAt(p, i * period / 64).angle)
  const extent = p.angle ?? 35, x = X(theta), y = Y(theta)
  return <g>
    <text data-detail="" x={compact ? 23 : 19} y="33">L = {num(length)} m</text>
    <text data-detail="" {...spot('mv-angle', `θ = ${num(angle)}°`)} x={compact ? 375 : 308} y="33" textAnchor="end" style={{ fill: blue }}>θ = {num(angle)}°</text>
    <g transform={`translate(${ox} ${oy})`}>
      <path d="M-55 -27L54 -26V-13H-55Z" fill={wash} stroke={ink} strokeWidth="1.9" />
      {many(13, i => <path key={i} d={`M${-52 + 8 * i} -15l7 -10`} stroke={muted} strokeWidth="1.25"/>)}
      <path d="M-15 -13L-6 4Q0 11 6 4L15 -13Z" fill={line} stroke={ink} strokeWidth="2.1" />
    </g>
    <path d={`M${ox} ${oy}V${Y(0) + 18} M${X(-limit)} ${Y(limit)}A${radius} ${radius} 0 0 0 ${X(limit)} ${Y(limit)}`}
      stroke={muted} strokeWidth="1.7" fill="none" strokeDasharray="4 5" />
    {[-limit, limit].map(a => <g key={a} opacity=".69">
      <line x1={ox} y1={oy} x2={X(a)} y2={Y(a)} stroke={muted} strokeDasharray="4 5" />
      <circle {...spot(a < 0 ? 'mv-left' : 'mv-right', `θ = ${num(a * 180 / PI)}°, v = 0`, 'weak')} cx={X(a)} cy={Y(a)} r="15" fill={wash} stroke={muted} strokeWidth="1.65" strokeDasharray="4 5" />
    </g>)}
    <path d={`M${ox} ${oy}v54A54 54 0 0 ${theta > 0 ? 0 : 1} ${ox + 54 * sin(theta)} ${oy + 54 * cos(theta)}Z`}
      fill={amber} stroke={warm} strokeWidth="1.6" />
    <path {...spot('mv-cord', `L = ${length} m, θ = ${num(angle)}°`, 'line')} d={`M${ox} ${oy}L${x} ${y}`} stroke={ink} strokeWidth="2.5" />
    <circle {...spot('mv-pivot', zh ? '固定悬点' : 'Fixed pivot')} cx={ox} cy={oy} r="5.4" fill={ink} /><circle cx={ox - 1} cy={oy - 1} r="1.9" fill={paper} />
    <g transform={`translate(${x} ${y}) rotate(${-angle})`}>
      <path d="M-4 -14V-18Q0 -22 4 -18V-14Z" fill={line} stroke={ink} strokeWidth="1.7"/>
    </g>
    <g {...spot('mv-bob', `${zh ? '摆球' : 'Bob'} · t = ${num(t)} s, θ = ${num(angle)}°, |v| = ${num(abs(v))} m/s`)}>
      <Ball x={x} y={y} r={16.5} />
    </g>
    {!compact && <text x={ox} y="293" textAnchor="middle">{zh ? '向右为正' : 'Positive to the right'}</text>}
    <Cycle {...{ t, period, compact, uid }} limit={extent} series={[{ color: blue, values, now: angle, name: zh ? '摆角 θ (°)' : 'Angle θ (°)' }]} />
    <Drag control="angle" cx={x} cy={y} r={28} at={xx => xx < ox ? 'opposite' : 'release'}
      value={(xx, yy) => atan2(abs(xx - ox), max(0, yy - oy)) * 180 / PI} />
  </g>
}

export function Circular({ p, t, zh, uid, compact = false }: SceneProps) {
  const { v, r, vx, vy, theta, period, a } = circularAt(p, t)
  const radius = compact ? min(84,50 + r * 12) : min(101,56 + r * 16)
  const ox = compact ? 186 : 155, oy = compact ? 113 : 155
  const x = ox + radius * cos(theta), y = oy - radius * sin(theta)
  const phases = Array.from({ length: 65 }, (_, i) => i * PI / 32)
  const len = min(0.63 * radius, 33 + 4 * v)
  const dx = vx * len / v, dy = -vy * len / v
  const inward = min(46, radius * .74)
  return <g>
    <text data-detail="" x="17" y="29">r = {num(r)} m</text>
    <circle {...spot('mv-path', `r = ${r} m, T = ${num(period)} s`, 'line')} cx={ox} cy={oy} r={radius} fill={wash} fillOpacity=".52" stroke={muted} strokeWidth="1.8" strokeDasharray="5 5" />
    <circle cx={ox} cy={oy} r={radius} transform={`translate(0 ${2 * oy}) scale(1 -1)`} pathLength="1"
      fill="none" stroke={blue} strokeWidth="2.3" strokeDasharray={`${min(t / period, 1)} 1`} />
    <path d={`M${ox} ${oy}L${x} ${y}`} stroke={muted} strokeWidth="1.7" />
    <circle {...spot('mv-centre', zh ? '圆心' : 'Centre')} cx={ox} cy={oy} r="4" fill={ink} />
    <path d={`M${x} ${y}h${dx}v${dy}`} fill="none" stroke={teal} strokeWidth="1.7" strokeDasharray="3 4" />
    <g transform={`translate(${x} ${y}) rotate(${-theta * 180 / PI})`}>
      <path d="M-17 0V-17H0" stroke={muted} fill="none" strokeWidth="1.35" />
    </g>
    <Vector id="mv-velocity" name={`vₓ = ${num(vx)} m/s, vᵧ = ${num(vy)} m/s`} x1={x} y1={y} x2={x + dx} y2={y + dy} color={blue} width={3.8} />
    <Vector id="mv-inward" name={`${zh ? '向心加速度' : 'Centripetal acceleration'} a = ${num(a)} m/s²`} x1={x} y1={y} x2={x - inward * cos(theta)} y2={y + inward * sin(theta)} color={warm} width={3.5} />
    <g {...spot('mv-ball', `${zh ? '小球' : 'Ball'} · t = ${num(t)} s, |v| = ${num(v)} m/s, r = ${r} m`)}>
      <Ball x={x} y={y} r={9} />
    </g>
    <g transform={compact ? 'translate(301 91)' : 'translate(42 292)'}>
      <text style={{ fill: blue }}>{zh ? '速度 v' : 'Velocity v'}</text>
      <text x={compact ? 0 : 108} y={compact ? 37 : 0} style={{ fill: warm }}>{zh ? 'a 方向' : 'Inward a'}</text>
    </g>
    <Cycle {...{ t, period, compact, uid }} limit={v} series={[
      { color: blue, values: phases.map(a => -v * sin(a)), now: vx, name: 'vₓ (m/s)' },
      { color: teal, values: phases.map(a => v * cos(a)), now: vy, name: 'vᵧ (m/s)' },
    ]} />
    <Drag control="time" cx={x} cy={y} value={(xx, yy) => ((atan2(oy - yy, xx - ox) / (2 * PI) + 1) % 1) * period} />
  </g>
}
