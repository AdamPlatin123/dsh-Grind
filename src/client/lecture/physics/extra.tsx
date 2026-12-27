import type { ReactNode } from 'react'
import { balance, emission, orbit, push } from '../../../model/lecture/physics/extra.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { Arrow } from './marks.js'

const ink = 'var(--lab-ink)', paper = 'var(--lab-paper)', line = 'var(--lab-line)', muted = 'var(--lab-muted)'
const teal = 'var(--lab-accent)', orange = 'var(--lab-warm)', blue = 'var(--lab-blue)'
const fixed = (v: number): number => Number(v.toFixed(2))

function Force({ p, t, zh, uid }: SceneProps) {
  const { x, a, normal, friction, applied } = push(p, t)
  const end = Math.max(3, push(p, 3).x)
  const at = 140 + 360 * x / end
  const unit = 95 / Math.max(normal, applied)
  return <g>
    <defs>
      <pattern id={uid} width="9" height="9" patternUnits="userSpaceOnUse">
        <path d="M0 9L9 0" stroke={line} strokeWidth="2" />
      </pattern>
    </defs>
    <text x="24" y="30" fill={muted}>{zh ? (a ? '向右加速' : '保持静止') : (a ? 'Accelerating' : 'At rest')}</text>
    <text x="613" y="30" textAnchor="end" fill={ink}>x = {fixed(x)} m</text>
    <rect x="15" y="195" width="610" height="14" fill={`url(#${uid})`} />
    <path d="M15 195h610M140 279h360" stroke={muted} strokeWidth="2" />
    {Array.from({ length: 5 }, (_, i) => <g key={i} transform={`translate(${140 + i * 90} 279)`}>
      <path d="M0 0v6" stroke={muted} strokeWidth="2" />
      <text y="27" textAnchor="middle" fill={muted}>{fixed(end * i / 4)}</text>
    </g>)}
    <text x="550" y="304" fill={muted}>x / m</text>
    <path d={`M${at} 196V279`} stroke={teal} strokeDasharray="4 5" strokeWidth="1.8" />
    <circle cx={at} cy="279" r="5.5" fill={teal} />
    <g transform={`translate(${at} 159)`}>
      <rect x="-43" y="-36" width="86" height="72" rx="7" fill={paper} stroke={ink} strokeWidth="2.5" />
      <path d="M-40 -32H40V-17H-40ZM-40 21H40V33H-40Z" fill={blue} opacity="0.17" />
      <text x="-21" y="-10" fontSize="16" textAnchor="middle" fontWeight="600">{p.mass}</text>
      <text x="21" y="-10" fontSize="16" textAnchor="middle">kg</text>
      <circle r="4" fill={ink} />
      <Arrow x1={0} x2={0} y1={0} y2={-normal * unit} color={blue} width={4} />
      <Arrow x1={0} x2={0} y1={0} y2={normal * unit} color={blue} width={4} />
      <Arrow x1={0} x2={applied * unit} y1={0} y2={0} color={teal} width={5} />
      <Arrow x1={0} x2={-friction * unit} y1={0} y2={0} color={orange} width={5} />
      <g fill={blue}><text x="9" y="-75">N = {fixed(normal)} N</text><text x="9" y="86">G = {fixed(normal)} N</text></g>
      <text x="51" y="-13" fill={teal}>F {applied} N</text>
      <text x="-50" y="-13" textAnchor="end" fill={orange}>f {fixed(friction)} N</text>
    </g>
  </g>
}

function Lever({ p, t, zh }: SceneProps) {
  const { angle, left, right } = balance(p, t)
  const l = p.arm! * 87, r = 174
  const legs = [{ x: -l, m: p.left! }, { x: r, m: p.right! }]
  return <g>
    <text x="320" y="31" textAnchor="middle" fontWeight="600">{zh ? (left === right ? '平衡' : left > right ? '左端向下' : '右端向下') : (left === right ? 'Balanced' : left > right ? 'Left falls' : 'Right falls')}</text>
    <path d="M30 159h580" stroke={muted} strokeDasharray="7 7" />
    <g transform="translate(348 159)">
      <path d="M0 0L-34 95H34Z" fill={line} stroke={muted} strokeWidth="2" />
      <rect x="-60" y="95" width="120" height="9" rx="4" fill={muted} />
      <g transform={`rotate(${angle * 180 / Math.PI})`}>
        <path d={`M${-l} 0 H${r}`} stroke={ink} strokeWidth="12" strokeLinecap="round" />
        {Array.from({ length: 11 }, (_, i) => (i - 6) * 43.5 >= -l && <path key={i} d={`M${(i - 6) * 43.5} -5v6`} stroke={paper} strokeWidth="2" />)}
        <text x={-l / 2} y="-17" textAnchor="middle">{p.arm} m</text>
        <text x={r / 2} y="-17" textAnchor="middle">2 m</text>
      </g>
      <circle r="10" fill={paper} stroke={ink} strokeWidth="4" />
      {legs.map(({ x, m }, i) => {
        const fill = i === 0 ? teal : orange
        const tx = x * Math.cos(angle), ty = x * Math.sin(angle)
        return <g key={i} transform={`translate(${tx} ${ty})`}>
          <circle r="14" fill={fill} stroke={paper} strokeWidth="3" />
          <text x={i ? 21 : -21} y="-11" textAnchor={i ? 'start' : 'end'} fill={fill}>{m} kg</text>
          <Arrow x1={0} x2={0} y1={16} y2={m * 9 + 16} color={fill} width={5} />
        </g>
      })}
    </g>
    <text x="348" y="291" fill={muted} textAnchor="middle">{zh ? '支点' : 'Pivot'}</text>
  </g>
}

function Satellite({ p, t, zh, uid }: SceneProps) {
  const { radius, period } = orbit(p)
  const r = 124, earth = r * 6371 / radius, angle = -Math.PI * 2 * t / period
  const x = r * Math.cos(angle), y = r * Math.sin(angle)
  return <g>
    <defs>
      <radialGradient id={uid} cx="30%" cy="25%" r="78%"><stop stopColor="#91e1ed" /><stop offset="0.58" stopColor="#398ad2" /><stop offset="1" stopColor="#1d4278" /></radialGradient>
    </defs>
    <g transform="translate(196 160)">
      <circle r={r} fill="none" stroke={muted} strokeWidth="1.6" strokeDasharray="4 5" />
      <circle r={earth} fill={`url(#${uid})`} />
      <g transform={`scale(${earth / 100})`} fill="#94d7a6" opacity="0.88">
        <path d="M-92 -23Q-72 -87 -18 -87L-8 -59L-49 -44L-37 -19L-45 3L-71 -17Z M-30 0L9 18L-7 42L-31 72L-28 36L-41 14Z M25 -74L55 -71L85 -39L67 -15L39 -22L62 3L48 48L26 45L10 1L28 -31L3 -41Z" />
        <circle r="85" fill="none" stroke="#fff" strokeOpacity="0.1" />
      </g>
      <path d={`M0 0 L${x} ${y}`} stroke={ink} strokeDasharray="4 6" />
      <circle r="3" fill={ink} />
      <g transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI})`}>
        <rect x="-5" y="-24" width="10" height="48" fill={blue} stroke={paper} strokeWidth="1.5" />
        <rect x="-10" y="-8" width="20" height="16" rx="4" fill={ink} stroke={paper} strokeWidth="1.5" />
        <Arrow x1={0} y1={0} x2={0} y2={-75} color={teal} width={5} />
        <Arrow x1={0} y1={0} x2={-65} y2={0} color={orange} width={5} />
      </g>
    </g>
    <g transform="translate(380 65)">
      <text y="0" fontWeight="600">r = {radius} km</text>
      <text y="34" fill={muted}>{zh ? '图随轨道缩放' : 'Orbit fits the view'}</text>
      <Arrow x1={0} x2={34} y1={78} y2={78} color={teal} width={4} />
      <text x="46" y="84">{zh ? '速度沿切线' : 'Velocity · tangent'}</text>
      <Arrow x1={0} x2={34} y1={122} y2={122} color={orange} width={4} />
      <text x="46" y="128">{zh ? '引力指向地心' : 'Gravity · inward'}</text>
      <text y="184" fill={muted}>{zh ? '箭头只表示方向' : 'Direction only'}</text>
    </g>
  </g>
}

function Photons({ p, t, zh }: SceneProps) {
  const { energy, photon, digits } = emission(p)
  const color = p.wavelength! < 450 ? 'var(--lab-violet)' : p.wavelength! < 500 ? blue : p.wavelength! < 590 ? 'var(--lab-green)' : orange
  const n = Math.round(p.flux!)
  return <g>
    <rect x="156" y="212" width="328" height="76" rx="8" fill={line} />
    {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={181 + i * 35} cy="261" r="10" stroke={muted} fill={paper} />)}
    <text x="320" y="238" textAnchor="middle">{zh ? '金属表面' : 'Metal surface'}</text>
    <text x="25" y="39" fill={color}>E = {Number(photon.toFixed(digits))} eV</text>
    <text x="610" y="39" textAnchor="end" fill={energy >= 0 ? teal : muted}>{zh ? (energy >= 0 ? '电子逸出' : '没有电子逸出') : (energy >= 0 ? 'Emission' : 'No emission')}</text>
    <path d="M70 70L320 212L570 70" fill="none" stroke={muted} opacity="0.45" strokeDasharray="6 7" />
    {Array.from({ length: n * 2 }, (_, i) => {
      const u = (t / 2 + (i + 0.12) / n) % 2
      if (u >= 1) {
        if (energy < 0) return null
        const pos = (u - 1) * Math.sqrt(energy / 2)
        return <g key={i} transform={`translate(${320 + 205 * pos} ${211 - 116.44 * pos})`} opacity={Math.min(1, 6 * (2 - u), Math.max(0, (1.43 - pos) * 8))}>
          <circle r="10" fill={teal} /><path d="M-5 0h10" stroke={paper} strokeWidth="2.5" />
        </g>
      }
      return <g key={i} transform={`translate(${70 + u * 250} ${70 + u * 142}) rotate(29.6)`}>
        <path d="M-32 0Q-28 -14 -24 0T-16 0T-8 0T0 0" stroke={color} strokeWidth="3" fill="none" />
        <circle r="5" fill={color} />
      </g>
    })}
    <text x="320" y="105" textAnchor="middle" fill={muted}>{zh ? '需要' : 'Needs'} {p.work} eV</text>
    <text x="320" y="142" textAnchor="middle" fontSize="25" fontWeight="600">{energy >= 0 ? 'E ≥ W' : 'E < W'}</text>
  </g>
}

export function ExtraScene(props: SceneProps): ReactNode {
  switch (props.name) {
    case 'force': return <Force {...props} />
    case 'lever': return <Lever {...props} />
    case 'orbit': return <Satellite {...props} />
    case 'photoelectric': return <Photons {...props} />
    default: return null
  }
}
