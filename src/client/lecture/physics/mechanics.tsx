import type { ReactNode } from 'react'

import {
  circularAt, collisionAt, inclineAt, motionAt, pendulumAt, projectileAt, pulleyAt, RAMP_LENGTH, springAt,
} from '../../../model/lecture/physics/mechanics.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { Arrow } from './marks.js'

const ink = 'var(--lab-ink)', muted = 'var(--lab-muted)', line = 'var(--lab-line)', paper = 'var(--lab-paper)'
const teal = 'var(--lab-accent)', blue = 'var(--lab-blue)', warm = 'var(--lab-warm)', violet = 'var(--lab-violet)'
const { sin, cos, PI, min, max, abs } = Math
const many = (n: number, each: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => each(i))
const num = (x: number) => Number(x.toFixed(2))

function Ball({ x, y, r, uid, color }: { x: number; y: number; r: number; uid: string; color: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <defs><radialGradient id={uid} cx=".33" cy=".23" r=".79">
      <stop stopColor="white" stopOpacity=".75" /><stop offset=".48" stopColor="white" stopOpacity=".04" /><stop offset="1" stopColor="#042036" stopOpacity=".42" />
    </radialGradient></defs>
    <circle r={r} fill={color} /><circle r={r} fill={`url(#${uid})`} stroke={color} strokeWidth="1.5" />
  </g>
}

function Cart({ x, y, color, name, roll }: { x: number; y: number; color: string; name: string; roll: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x="-36" y="-23" width="72" height="9" rx="2" fill={ink} />
    <rect x="-32" y="-49" width="64" height="32" rx="6" fill={paper} stroke={color} strokeWidth="3" />
    <rect x="-32" y="-49" width="64" height="32" rx="6" fill={color} opacity=".18" />
    <text x="0" y="-26" fontWeight="700" textAnchor="middle">{name}</text>
    {[-19, 19].map((dx) => <g key={dx} transform={`translate(${dx} -10) rotate(${roll * 18 / PI})`}>
      <circle r="9" fill={paper} stroke={ink} strokeWidth="3" /><path d="M-7 0H7 M0 -7V7" stroke={muted} strokeWidth="2" />
      <circle r="3" fill={color} />
    </g>)}
  </g>
}

function Track({ y }: { y: number }) {
  return <g transform={`translate(0 ${y})`}>
    <path d="M21 0H619" stroke={ink} strokeWidth="2.5" />
    {many(49, (i) => <path key={i} d={`M${30 + i * 12} 2l-6 7`} stroke={line} strokeWidth="2" />)}
  </g>
}

function Meter({ y, label, value, total, color, unit = 'J' }: {
  y: number; label: string; value: number; total: number; color: string; unit?: string
}) {
  return <g transform={`translate(0 ${y})`}>
    <text x="24" y="6">{label}</text>
    <rect x="156" y="-9" width="318" height="18" rx="5" fill={line} />
    <rect x="156" y="-9" width={318 * value / total} height="18" rx="5" fill={color} />
    <text x="616" y="6" textAnchor="end">{value.toFixed(2)} {unit}</text>
  </g>
}

function Projectile({ p, t, zh, uid }: SceneProps) {
  const { x, y, height, flight, vx, vy, peak, range } = projectileAt(p, t)
  // 两轴必须共用一把尺，才能看出抛射角；竖直运动放在画面中间。
  const scale = min(470 / max(1, range), 150 / max(1, peak))
  const start = 320 - scale * range / 2
  const X = (s: number) => start + scale * s, Y = (s: number) => 228 - scale * s
  const arrow = 48 / max(1, Math.hypot(vx, projectileAt(p, flight).vy))
  const centre = projectileAt(p, flight / 2)
  const points = Array.from({ length: 17 }, (_, i) => projectileAt(p, i * flight / 16))
  const unit = 10 ** Math.floor(Math.log10(108 / scale))
  const mark = unit * (scale * unit * 5 <= 108 ? 5 : scale * unit * 2 <= 108 ? 2 : 1)
  return <g>
    {many(8, (i) => <path key={i} d={`M40 ${228 - 21 * i}H600`} stroke={line} strokeDasharray="3 5" />)}
    <Track y={228} />
    {height > 0 && <g>
      <rect x={start - 32} y={Y(height)} width="32" height={height * scale} fill={blue} opacity=".14" />
      <path d={`M${start - 32} ${Y(height)}h32V228`} fill="none" stroke={blue} strokeWidth="2.5" />
    </g>}
    <path d={`M${X(0)} ${Y(height)}Q${X(range / 2)} ${Y(2 * centre.y - height / 2)} ${X(range)} 228`} fill="none" stroke={muted} strokeDasharray="6 6" strokeWidth="2" />
    {points.map((pt, i) => <circle key={i} cx={X(pt.x)} cy={Y(pt.y)} r="3.7" fill={t >= i * flight / 16 ? teal : muted} />)}
    <path d={`M${X(x)} ${Y(y)}V228`} stroke={blue} strokeDasharray="5 4" strokeWidth="2" />
    <Arrow x1={X(x)} y1={Y(y)} x2={X(x) + arrow * vx} y2={Y(y)} color={blue} width={4} />
    <Arrow x1={X(x)} y1={Y(y)} x2={X(x)} y2={Y(y) - arrow * vy} color={warm} width={4} />
    <Ball x={X(x)} y={Y(y)} r={8} color={teal} uid={uid} />
    <g transform="translate(28 27)">
      <circle r="5" fill={teal} /><text x="14" y="6">{zh ? '等时间间隔' : 'Equal time steps'}</text>
      <Arrow x1={250} y1={0} x2={282} y2={0} color={blue} /><text x="292" y="6">vₓ</text>
      <Arrow x1={348} y1={10} x2={348} y2={-12} color={warm} /><text x="362" y="6">vᵧ</text>
    </g>
    <path d={`M32 278v12m0-6h${scale * mark}m0-6v12`} stroke={muted} strokeWidth="2" />
    <text x={45 + scale * mark} y="290">{num(mark)} m</text>
    <text x="609" y="290" textAnchor="end">{zh ? '水平射程' : 'Range'} {range.toFixed(2)} m</text>
  </g>
}

function Motion({ p, t, zh }: SceneProps) {
  const end = motionAt(p, 6), { x, v, v0, turn } = motionAt(p, t)
  const extreme = turn > 0 && turn < 6 ? motionAt(p, turn).x : 0
  const lo = min(0, end.x, extreme), hi = max(0, end.x, extreme)
  const X = (s: number) => 320 + 510 * (s - (lo + hi) / 2) / max(hi - lo, 1)
  const vmax = max(1, abs(v0), abs(end.v))
  const T = (s: number) => 76 + s * 86, V = (u: number) => 212 - u * 62 / vmax
  const edge = min(t, max(0, turn))
  const fill = (from: number, to: number) => {
    const a = motionAt(p, from).v, b = motionAt(p, to).v
    return <path d={`M${T(from)} 212V${V(a)}L${T(to)} ${V(b)}V212Z`} fill={a + b > 0 ? teal : warm} opacity=".26" />
  }
  return <g>
    <Track y={82} />
    <path d={`M${X(0)} 29V96`} stroke={muted} strokeDasharray="4 4" strokeWidth="2" />
    <text x={X(0)} y="113" textAnchor="middle">0 m</text>
    <Cart x={X(x)} y={82} roll={X(x) - X(0)} name="x" color={teal} />
    <Arrow x1={X(x)} y1={18} x2={X(x) + 50 * v / vmax} y2={18} color={v < 0 ? warm : teal} />
    <text x="16" y="137">{zh ? '速度' : 'Velocity'} (m/s)</text>
    <text x="607" y="137" textAnchor="end">{zh ? '带符号的面积 = 位移' : 'Signed area = displacement'}</text>
    {many(7, (i) => <g key={i}><path d={`M${T(i)} 149V276`} stroke={line} /><text x={T(i)} y="303" textAnchor="middle">{i}</text></g>)}
    {[vmax, 0, -vmax].map((u) => <g key={u}>
      <path d={`M76 ${V(u)}H594`} stroke={u ? line : muted} strokeWidth={u ? 1 : 2} />
      <text x="65" y={V(u) + 6} textAnchor="end">{num(u)}</text>
    </g>)}
    <text x="628" y="303" textAnchor="end">s</text>
    {fill(0, edge)}{fill(edge, t)}
    <path d={`M76 ${V(v0)}L592 ${V(end.v)}`} stroke={muted} strokeDasharray="6 5" strokeWidth="2" />
    <path d={`M76 ${V(v0)}L${T(t)} ${V(v)}`} stroke={teal} strokeWidth="3.5" />
    <path d={`M${T(t)} ${V(v)}V212`} stroke={blue} strokeWidth="2" />
    <circle cx={T(t)} cy={V(v)} r="6" fill={teal} stroke={paper} strokeWidth="2" />
  </g>
}

function Incline({ p, t, zh }: SceneProps) {
  const { x, theta, normal, weight, friction, still } = inclineAt(p, t)
  const c = cos(theta), s = sin(theta)
  const X = (d: number) => 178 + (d - 101) * c, Y = (d: number) => 158 + (d - 101) * s
  const d = x * 202 / RAMP_LENGTH
  const tx = 476, ty = 150, scale = 97 / weight
  return <g>
    <text x="26" y="32" fontWeight="600">{still ? (zh ? '静止' : 'At rest') : (zh ? '沿斜面下滑' : 'Sliding downhill')}</text>
    <text x="475" y="32" fontWeight="600" textAnchor="middle">{zh ? '物块受力' : 'Forces on block'}</text>
    <path d={`M${X(-30)} ${Y(-30)}L${X(232)} ${Y(232)}H${X(-30)}Z`} fill={muted} fillOpacity=".08" stroke={line} strokeWidth="2" />
    <path d={`M${X(-30)} ${Y(-30)}L${X(232)} ${Y(232)}`} stroke={ink} strokeWidth="4" />
    <path d={`M${X(232) - 46} ${Y(232)}A46 46 0 0 1 ${X(186)} ${Y(186)}`} stroke={blue} fill="none" strokeWidth="2" />
    <g transform={`translate(${X(d)} ${Y(d)}) rotate(${theta * 180 / PI})`}>
      <rect x="-25" y="-37" width="50" height="35" rx="4" stroke={teal} fill={paper} strokeWidth="3" />
      <rect x="-25" y="-37" width="50" height="35" rx="4" fill={teal} opacity=".25" />
      <circle cy="-19" r="4" fill={teal} />
    </g>
    <path d="M340 33V287" stroke={line} strokeDasharray="5 4" />
    <g transform={`translate(${tx} ${ty}) rotate(${theta * 180 / PI})`}>
      <path d="M-117 0H117" stroke={muted} strokeDasharray="5 5" />
      <rect x="-20" y="-20" width="40" height="40" rx="3" fill={teal} fillOpacity=".14" stroke={teal} strokeWidth="2" />
    </g>
    <Arrow x1={tx} y1={ty} x2={tx} y2={ty + 97} color={warm} width={4} />
    <Arrow x1={tx} y1={ty} x2={tx + s * normal * scale} y2={ty - c * normal * scale} color={blue} width={4} />
    <Arrow x1={tx} y1={ty} x2={tx - c * friction * scale} y2={ty - s * friction * scale} color={violet} width={4} />
    <circle cx={tx} cy={ty} r="4" fill={ink} />
    <text x={tx + s * normal * scale + 10} y={ty - c * normal * scale + 6} style={{ fill: blue }}>N</text>
    <text x={tx + 12} y={ty + 94} style={{ fill: warm }}>mg</text>
    {friction > 0 && <text x={tx - c * friction * scale - 14} y={ty - s * friction * scale - 7} textAnchor="end" style={{ fill: violet }}>f</text>}
    <text x="27" y="300">θ = {num(theta * 180 / PI)}°</text>
    <text x="308" y="300" textAnchor="end">{x.toFixed(2)} / {RAMP_LENGTH} m</text>
    <text x="480" y="300" textAnchor="middle">{zh ? '沿坡向下为正' : 'Downhill is positive'}</text>
  </g>
}

function Spring({ p, t, zh }: SceneProps) {
  const { x, force, kinetic, potential, A } = springAt(p, t)
  const equilibrium = 346, centre = equilibrium + 180 * x, left = 64, end = centre - 54
  const pitch = (end - left) / 13
  const total = kinetic + potential
  return <g>
    <text x="25" y="34">{zh ? '回复力' : 'Restoring force'} F</text>
    <text x="614" y="34" textAnchor="end">{zh ? '机械能' : 'Total energy'} {total.toFixed(2)} J</text>
    <Track y={159} />
    <rect x="26" y="68" width="24" height="91" fill={line} />
    {many(7, (i) => <path key={i} d={`M26 ${82 + 12 * i}l20-13`} stroke={muted} strokeWidth="1.5" />)}
    <path d="M50 68V159" stroke={ink} strokeWidth="3" />
    <path d={`M50 130H${left} M${end} 130h16`} stroke={ink} strokeWidth="3" />
    {many(13, (i) => <g key={i} transform={`translate(${left + i * pitch} 130)`}>
      <path d={`M0 0Q${-pitch * 0.15} -30 ${pitch / 2} 0`} fill="none" stroke={muted} strokeWidth="3" />
      <path d={`M${pitch / 2} 0Q${pitch * 1.15} 30 ${pitch} 0`} fill="none" stroke={blue} strokeWidth="3.4" />
    </g>)}
    <path d={`M${equilibrium} 57V183`} stroke={muted} strokeWidth="2" strokeDasharray="5 4" />
    <g transform={`translate(${centre} 128)`}>
      <rect x="-39" y="-29" width="78" height="58" rx="7" fill={paper} stroke={teal} strokeWidth="3" />
      <rect x="-39" y="-29" width="78" height="58" rx="7" fill={teal} opacity=".18" />
      <text y="7" textAnchor="middle" fontWeight="600">m</text>
    </g>
    <Arrow x1={centre} y1={76} x2={centre + min(5, 180 / p.stiffness!) * force} y2={76} color={warm} width={4} />
    <circle cx={centre} cy={76} r="4" fill={warm} />
    {[-1, 0, 1].map((i) => <g key={i} transform={`translate(${equilibrium + 180 * A * i} 175)`}>
      <path d="M0 0V9" stroke={muted} strokeWidth="2" />
      <text x={i * max(0, 28 - A * 180)} y="31" textAnchor="middle">{i === 0 ? '0' : i < 0 ? '−A' : 'A'}</text>
    </g>)}
    <Meter y={240} label={zh ? '弹性势能' : 'Potential'} color={violet} total={total} value={potential} />
    <Meter y={282} label={zh ? '动能' : 'Kinetic'} color={teal} total={total} value={kinetic} />
  </g>
}

function Collision({ p, t, zh }: SceneProps) {
  const { v1, v2, hit, u, x1, x2, initial, kinetic } = collisionAt(p, t)
  const a = 225 + x1 * 80, b = 297 + x2 * 80
  const before = t < hit
  return <g>
    <text x="23" y="34" fontWeight="600">{before ? (zh ? '碰撞前' : 'Before impact') : (zh ? '碰撞后' : 'After impact')}</text>
    <text x="616" y="34" textAnchor="end">{zh ? '碰撞时刻' : 'Impact at'} {hit.toFixed(2)} s</text>
    <path d="M261 56V179" stroke={muted} strokeDasharray="4 5" strokeWidth="2" />
    <Track y={164} />
    <Cart x={a} y={164} roll={x1 * 80} color={blue} name={zh ? '甲' : 'A'} />
    <Cart x={b} y={164} roll={x2 * 80} color={teal} name={zh ? '乙' : 'B'} />
    <Arrow x1={a} y1={97} x2={a + 29 * v1 / u} y2={97} width={4} color={blue} />
    <Arrow x1={b} y1={67} x2={b + 29 * v2 / u} y2={67} width={4} color={teal} />
    <circle cx={a} cy={97} r="4" fill={blue} /><circle cx={b} cy={67} r="4" fill={teal} />
    <text x="24" y="212">{zh ? '动能去向' : 'Energy balance'}</text>
    <text x="616" y="212" textAnchor="end">{zh ? '初始动能' : 'Initial kinetic energy'} {initial.toFixed(2)} J</text>
    <Meter y={244} label={zh ? '总动能' : 'Kinetic'} color={teal} total={initial} value={kinetic} />
    <Meter y={285} label={zh ? '动能损失' : 'Loss'} color={warm} total={initial} value={max(0, initial - kinetic)} />
  </g>
}

/** 两个周期实验共享的实时时间图。横轴是一整个周期，点与左边物体对应。 */
function Cycle({ t, period, series, limit }: {
  t: number; period: number; series: { color: string; values: number[]; now: number }[]; limit: number
}) {
  const X = (phase: number) => 396 + phase * 218, Y = (v: number) => 157 - 76 * v / limit
  const x = X(t / period)
  return <g>
    {[-limit, 0, limit].map((v) => <g key={v}>
      <text x="387" y={Y(v) + 6} textAnchor="end">{num(v)}</text>
      <path d={`M396 ${Y(v)}h218`} stroke={v === 0 ? muted : line} />
    </g>)}
    {many(5, (i) => <path key={i} d={`M${X(i / 4)} 81V233`} stroke={line} />)}
    <path d={`M${x} 75V239`} stroke={muted} strokeDasharray="4 4" strokeWidth="2" />
    {series.map(({ color, values, now }) => <g key={color}>
      <polyline fill="none" stroke={color} strokeWidth="3" points={values.map((v, i) => `${X(i / (values.length - 1))},${Y(v)}`).join(' ')} />
      <circle cx={x} cy={Y(now)} r="6.5" fill={color} stroke={paper} strokeWidth="2" />
    </g>)}
    <text x="396" y="263" textAnchor="middle">0</text>
    <text x="505" y="263" textAnchor="middle">T/2</text>
    <text x="614" y="263" textAnchor="middle">T</text>
    <text x="505" y="301" textAnchor="middle">T = {period.toFixed(2)} s</text>
  </g>
}

function Pendulum({ p, t, zh, uid }: SceneProps) {
  const { theta, limit, length, angle, period } = pendulumAt(p, t)
  const radius = 78 + 26 * length
  const X = (a: number) => 170 + radius * sin(a), Y = (a: number) => 65 + radius * cos(a)
  const angles = Array.from({ length: 65 }, (_, i) => pendulumAt(p, i * period / 64).angle)
  return <g>
    <text x="170" y="31" textAnchor="middle">{zh ? '摆长' : 'Length'} {num(length)} m</text>
    <path d="M106 53H234" stroke={muted} strokeWidth="5" strokeLinecap="round" />
    <path d="M153 53L170 70L187 53" fill={line} stroke={muted} strokeWidth="2" />
    <path d={`M170 65V${Y(0) + 33} M${X(-limit)} ${Y(limit)} A${radius} ${radius} 0 0 0 ${X(limit)} ${Y(limit)}`}
      stroke={muted} strokeWidth="2" fill="none" strokeDasharray="5 4" />
    <path d={`M170 65 L170 119 A54 54 0 0 ${theta > 0 ? 0 : 1} ${170 + 54 * sin(theta)} ${65 + 54 * cos(theta)} Z`}
      fill={blue} fillOpacity=".12" stroke={blue} strokeWidth="1.6" />
    {[-limit, limit].map((a) => <g key={a} opacity=".5">
      <line x1="170" y1="65" x2={X(a)} y2={Y(a)} stroke={muted} strokeDasharray="4 5" />
      <circle cx={X(a)} cy={Y(a)} r="13" fill="none" stroke={muted} strokeWidth="2" />
    </g>)}
    <path d={`M170 65L${X(theta)} ${Y(theta)}`} stroke={ink} strokeWidth="3" />
    <circle cx="170" cy="65" r="5" fill={ink} />
    <Ball x={X(theta)} y={Y(theta)} r={14} color={blue} uid={uid} />
    <text x="170" y="301" textAnchor="middle">{zh ? '向右为正' : 'Positive to the right'}</text>
    <text x="505" y="41" textAnchor="middle" style={{ fill: blue }}>{zh ? '摆角' : 'Angle'} θ (°)</text>
    <Cycle t={t} period={period} limit={num(limit * 180 / PI)} series={[{ color: blue, values: angles, now: angle }]} />
  </g>
}

function Circular({ p, t, zh, uid }: SceneProps) {
  const { v, r, vx, vy, theta, period } = circularAt(p, t)
  const radius = 56 + r * 16
  const x = 170 + radius * cos(theta), y = 156 - radius * sin(theta)
  const phases = Array.from({ length: 65 }, (_, i) => i * PI / 32)
  return <g>
    <text x="170" y="28" textAnchor="middle">r = {num(r)} m</text>
    <circle cx="170" cy="156" r={radius} fill={teal} fillOpacity=".045" stroke={muted} strokeWidth="1.8" strokeDasharray="6 5" />
    <path d={`M170 156L${x} ${y}`} stroke={muted} strokeWidth="1.8" />
    <circle cx="170" cy="156" r="4" fill={muted} />
    <Arrow x1={x} y1={y} x2={x + vx * 11} y2={y - vy * 11} color={teal} width={4} />
    <Arrow x1={x} y1={y} x2={x - 50 * cos(theta)} y2={y + 50 * sin(theta)} color={warm} width={4} />
    <Ball x={x} y={y} r={8} color={teal} uid={uid} />
    <text x="163" y="301" textAnchor="end" style={{ fill: teal }}>{zh ? '速度 v' : 'Velocity v'}</text>
    <text x="187" y="301" style={{ fill: warm }}>{zh ? '加速度方向' : 'Direction of a'}</text>
    <text x="454" y="41" textAnchor="middle" style={{ fill: blue }}>vₓ (m/s)</text>
    <text x="564" y="41" textAnchor="middle" style={{ fill: violet }}>vᵧ (m/s)</text>
    <Cycle t={t} period={period} limit={v} series={[
      { color: blue, values: phases.map((a) => -v * sin(a)), now: vx },
      { color: violet, values: phases.map((a) => v * cos(a)), now: vy },
    ]} />
  </g>
}

function Pulley({ p, t, zh }: SceneProps) {
  const { m1, m2, weight1, weight2, tension, x, length1, length2 } = pulleyAt(p, t)
  // 轮心 (152, 60)，轮半径 38 px。两段绳都按 60 px/m 画，轮缘走过的弧长等于绳的位移。
  const y1 = 60 + length1 * 60, y2 = 60 + length2 * 60
  const spin = -x * 60 / 38 * 180 / PI
  const forceScale = 82 / max(weight1, weight2)
  const sides = [
    { name: 'A', sub: '₁', mass: m1, weight: weight1, cx: 114, y: y1, guide: 49, fx: 394, color: blue },
    { name: 'B', sub: '₂', mass: m2, weight: weight2, cx: 190, y: y2, guide: 255, fx: 550, color: violet },
  ]
  return <g>
    <path d="M304 22V298" stroke={line} strokeDasharray="5 4" />
    <path d="M96 10H208 M152 10V60" stroke={muted} strokeWidth="5" strokeLinecap="round" />
    <circle cx="152" cy="60" r="36" fill={paper} stroke={line} strokeWidth="4" />
    <g transform={`translate(152 60) rotate(${spin})`}>
      {many(6, (i) => <path key={i} d="M0 0V-34" transform={`rotate(${60 * i})`}
        stroke={i ? line : teal} strokeWidth="6" />)}
      <circle cy="-29" r="5" fill={teal} />
      <circle r="8" fill={muted} /><circle r="3" fill={paper} />
    </g>
    <path d={`M114 ${y1}V60A38 38 0 0 1 190 60V${y2}`} stroke={ink} strokeWidth="3.5" fill="none" />
    <path d="M28 185H276 M330 160H614" stroke={muted} strokeDasharray="4 5" />
    <text x="472" y="30" textAnchor="middle" fontWeight="600">{zh ? '两物受力' : 'Forces on A and B'} (N)</text>
    {sides.map(({ name, sub, mass, weight, cx, y, guide, fx, color }) => {
      const up = 160 - tension * forceScale, down = 160 + weight * forceScale
      return <g key={name}>
        <g transform={`translate(${cx} ${y})`}>
          <rect x="-32" width="64" height="40" rx="6" fill={paper} stroke={color} strokeWidth="3" />
          <rect x="-32" width="64" height="40" rx="6" fill={color} opacity=".17" />
          <text y="27" textAnchor="middle" fontWeight="700">{name}</text>
        </g>
        <Arrow x1={guide} y1={185} x2={guide} y2={y + 20} color={color} width={4} />
        <text x={cx === 114 ? 81 : 223} y="302" textAnchor="middle" style={{ fill: color }}>
          {name} {y === 165 ? '' : y > 165 ? '↓' : '↑'} {abs(x).toFixed(2)} m
        </text>
        <Arrow x1={fx} y1={160} x2={fx} y2={up} color={teal} width={4} />
        <Arrow x1={fx} y1={160} x2={fx} y2={down} color={warm} width={4} />
        <circle cx={fx} cy="160" r="4" fill={color} />
        <text x={fx} y={up - 10} textAnchor="middle" style={{ fill: teal }}>T = {tension.toFixed(2)}</text>
        <text x={fx} y={down + 22} textAnchor="middle" style={{ fill: warm }}>m{sub}g = {weight.toFixed(2)}</text>
        <text x={fx} y="302" textAnchor="middle" style={{ fill: color }}>{name} · m{sub} = {mass} kg</text>
      </g>
    })}
  </g>
}

export function MechanicsScene(props: SceneProps): ReactNode {
  switch (props.name) {
    case 'projectile': return <Projectile {...props} />
    case 'motion': return <Motion {...props} />
    case 'incline': return <Incline {...props} />
    case 'spring': return <Spring {...props} />
    case 'collision': return <Collision {...props} />
    case 'pendulum': return <Pendulum {...props} />
    case 'circular': return <Circular {...props} />
    case 'pulley': return <Pulley {...props} />
    default: return null
  }
}
