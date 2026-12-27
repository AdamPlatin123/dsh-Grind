import { imageOf, longitudinal, superpose, transverse } from '../../../model/lecture/physics/waves.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { Arrow } from './marks.js'
import { Electric, Magnetic } from './waves-fields.js'
import { Induction } from './waves-induction.js'

const ink = 'var(--lab-ink)', guide = 'var(--lab-line)', paper = 'var(--lab-paper)', muted = 'var(--lab-muted)'
const teal = 'var(--lab-accent)', blue = 'var(--lab-blue)', warm = 'var(--lab-warm)', violet = 'var(--lab-violet)'
const steps = (n: number) => Array.from({ length: n }, (_, i) => i)
const line = (left: number, width: number, heightAt: (x: number) => number) =>
  steps(257).map((i) => `${i ? 'L' : 'M'}${left + i * width / 256} ${heightAt(i / 256).toFixed(2)}`).join(' ')

function Direction({ zh }: { zh: boolean }) {
  return <g>
    <text x={490} y={31} fill={teal} textAnchor="end">{zh ? '传播方向' : 'Wave travel'}</text>
    <Arrow x1={502} x2={609} y1={25} y2={25} color={teal} />
  </g>
}

function Transverse({ p, t, zh }: SceneProps) {
  const { wavelength, y } = transverse(p, t)
  const x = (m: number) => 32 + 72 * m
  const ordinate = (m: number) => 163 - 3.1 * y(m)
  const wave = line(32, 576, (v) => ordinate(v * 8))
  const dy = p.amplitude! * 3.1
  return <g>
    <Direction zh={zh} />
    <circle cx={37} cy={25} r={6} fill={warm} />
    <text x={53} y={31}>{zh ? '2 m 处的质点' : 'Particle at 2 m'}</text>
    <path d={`M32 52 v14 M32 59 H${x(wavelength)} m0 -7 v14`} stroke={blue} strokeWidth={2.5} />
    <rect x={x(wavelength / 2) - 14} y={44} width={28} height={28} rx={8} fill={paper} />
    <text x={x(wavelength / 2)} y={65} textAnchor="middle" fill={blue}>λ</text>
    <rect x={32} y={163 - dy} width={576} height={2 * dy} fill={teal} opacity={0.05} />
    {[163 - dy, 163 + dy].map((height) => <line key={height} x1={32} x2={608} y1={height} y2={height} stroke={guide} strokeDasharray="5 5" />)}
    {steps(9).map((m) => <g key={m}>
      <line x1={x(m)} x2={x(m)} y1={79} y2={258} stroke={guide} />
      {m % 2 === 0 && <text x={x(m)} y={286} fill={muted} textAnchor="middle">{m} m</text>}
    </g>)}
    <line x1={32} x2={608} y1={163} y2={163} stroke={muted} strokeWidth={1.5} />
    <path d={`${wave} L608 163 H32 Z`} fill={teal} opacity={0.11} />
    <path d={wave} stroke={teal} strokeWidth={4} fill="none" />
    {steps(33).map((i) => <circle key={i} cx={x(i / 4)} cy={ordinate(i / 4)} r={3.5} fill={teal} />)}
    <line x1={x(2)} x2={x(2)} y1={163 - dy} y2={163 + dy} stroke={warm} strokeDasharray="5 4" strokeWidth={2.5} />
    <circle cx={x(2)} cy={163} r={4} stroke={warm} strokeWidth={2} fill={paper} />
    <circle cx={x(2)} cy={ordinate(2)} r={9} fill={warm} stroke={paper} strokeWidth={2.5} />
  </g>
}

function Sound({ p, t, zh }: SceneProps) {
  const { shift, compression } = longitudinal(p, t)
  // 2 m 长的空气柱。所有质点依平衡位置取相位，放大位移后仍不穿过相邻质点。
  const x = (m: number) => 40 + 280 * m + shift(m) * 0.44
  const point = x(1)
  const rail = 0.44 * p.amplitude!
  return <g>
    <Direction zh={zh} />
    <circle cx={37} cy={25} r={6} fill={warm} />
    <text x={53} y={31}>{zh ? '空气质点' : 'Air particle'}</text>
    <rect x={24} y={60} width={592} height={158} rx={18} fill={paper} stroke={guide} />
    {steps(80).map((i) => {
      const c = compression((i + 0.5) / 40)
      return <rect key={i} x={40 + i * 7} y={61} width={7} height={156} fill={c > 0 ? blue : teal} opacity={0.22 * Math.abs(c) * p.amplitude! / 25} />
    })}
    <line x1={320} x2={320} y1={61} y2={218} stroke={warm} strokeDasharray="5 5" />
    {steps(65).map((i) => {
      const m = i / 32
      const high = compression(m) > 0
      return <g key={i} transform={`translate(${x(m)} 0)`} fill={high ? blue : teal}>
        {steps(7).map((row) => <circle key={row} r={2.35} cy={79 + row * 20} />)}
      </g>
    })}
    <line x1={320 - rail} x2={320 + rail} y1={139} y2={139} stroke={warm} strokeWidth={3} />
    <circle cx={point} cy={139} r={7} fill={warm} stroke={paper} strokeWidth={2} />
    {[0, 1, 2].map((m) => <text key={m} x={40 + 280 * m} y={247} fill={muted} textAnchor="middle">{m} m</text>)}
    <circle cx={130} cy={284} r={6} fill={blue} />
    <text x={145} y={290}>{zh ? '密部' : 'Compression'}</text>
    <circle cx={372} cy={284} r={6} fill={teal} />
    <text x={387} y={290}>{zh ? '疏部' : 'Rarefaction'}</text>
  </g>
}

function Interference({ p, t, zh }: SceneProps) {
  const { first, second, sum } = superpose(p, t)
  const rows = [
    { fn: first, color: blue, label: zh ? '波 1' : 'Wave 1' },
    { fn: second, color: violet, label: zh ? '波 2' : 'Wave 2' },
    { fn: sum, color: teal, label: zh ? '合波' : 'Sum' },
  ]
  return <g>
    <rect x={14} y={197} width={612} height={102} rx={15} fill={teal} opacity={0.08} />
    {[116, 239, 362, 485, 608].map((x) => <line key={x} x1={x} x2={x} y1={27} y2={289}
      stroke={x === 239 ? warm : guide} strokeWidth={x === 239 ? 2 : 1} strokeDasharray="6 5" />)}
    {rows.map(({ fn, color, label }, i) => {
      const y = 58 + i * 95
      const value = fn(2)
      const height = (m: number) => y - fn(m) * 7
      return <g key={i}>
        <text x={60} y={y - 6} textAnchor="middle" fill={color} fontWeight={600}>{label}</text>
        <text x={60} y={y + 19} textAnchor="middle">{Math.abs(value) < 0.005 ? '0.00' : value.toFixed(2)} cm</text>
        <line x1={116} x2={608} y1={y} y2={y} stroke={muted} strokeWidth={1.3} />
        <path d={line(116, 492, (v) => height(v * 8))} fill="none" stroke={color} strokeWidth={i === 2 ? 4.5 : 3.25} />
        <line x1={239} x2={239} y1={y} y2={height(2)} stroke={warm} strokeWidth={3} />
        <circle cx={239} cy={height(2)} r={7} fill={warm} stroke={paper} strokeWidth={2} />
      </g>
    })}
    <text x={239} y={23} textAnchor="middle" fill={warm}>x = 2 m</text>
  </g>
}

function Lens({ p, t, zh }: SceneProps) {
  const { distance: u = 30, focal: f = 10 } = p
  const image = imageOf(p)
  const virtual = image !== null && image.v < 0
  // 横轴依物距、像距取景。像过远时保持透镜可见，让光线延伸至视野边缘。
  const inView = image !== null && Math.abs(image.v) <= 5 * f
  const v = inView ? image.v : 0
  const left = Math.max(f, u, -v)
  const scale = 536 / (left + Math.max(f, v))
  const cx = 52 + left * scale
  const x0 = cx - u * scale, x1 = cx + v * scale
  const h = 91 / Math.max(1, Math.abs(v / u))
  const y = 159
  const label = !image ? (zh ? '平行出射' : 'Parallel rays') : !inView ? (zh ? '像在画面外' : 'Image off screen')
    : virtual ? (zh ? '正立虚像' : 'Upright virtual image') : (zh ? '倒立实像' : 'Inverted real image')
  // 两条特殊光线，一条平行入射后通过右焦点，另一条通过光心。
  const rays = [{ y0: y - h, slope: h / (f * scale), color: warm }, { y0: y, slope: h / (u * scale), color: blue }]
  return <g>
    <Arrow x1={44} x2={44} y1={37} y2={11} color={teal} width={4} />
    <text x={59} y={31} fill={teal}>{zh ? '物体' : 'Object'}</text>
    <text x={602} y={31} textAnchor="end" fill={violet} fontWeight={600}>{label}</text>
    <line x1={20} x2={620} y1={y} y2={y} stroke={muted} strokeWidth={1.5} />
    <path d={`M${cx} 50 q-37 109 0 218 q37 -109 0 -218Z`} fill={blue} fillOpacity={0.12} stroke={blue} strokeWidth={2} />
    <line x1={cx} x2={cx} y1={50} y2={268} stroke={blue} strokeDasharray="6 4" opacity={0.7} />
    {[-1, 1].map((sign) => {
      const x = cx + sign * f * scale
      return <g key={sign}>
        <line x1={x} x2={x} y1={y} y2={271} stroke={guide} strokeDasharray="4 5" />
        <circle cx={x} cy={y} r={5} fill={ink} />
        <text x={x} y={295} textAnchor="middle">{sign < 0 ? 'F₁' : 'F₂'}</text>
      </g>
    })}
    {rays.map(({ y0, slope, color }) => {
      const end = Math.min(616, cx + (268 - y0) / slope)
      const r = (t % 3) / 3
      const x = x0 + r * (end - x0)
      const onRay = (px: number) => (px < cx ? y - h + (y0 - y + h) * (px - x0) / (cx - x0) : y0 + (px - cx) * slope)
      const back = inView ? x1 : Math.max(24, cx - (y0 - 50) / slope)
      return <g key={color}>
        <path d={`M${x0} ${y - h} L${cx} ${y0} L${end} ${onRay(end)}`} fill="none" stroke={color} strokeWidth={2.7} />
        {virtual && <line x1={cx} y1={y0} x2={back} y2={y0 + (back - cx) * slope} stroke={color} strokeWidth={2} strokeDasharray="7 6" />}
        <circle cx={x} cy={onRay(x)} r={4.8} fill={color} />
      </g>
    })}
    <Arrow x1={x0} y1={y} x2={x0} y2={y - h} color={teal} width={5} />
    {inView && <Arrow x1={x1} y1={y} x2={x1} y2={y + v * h / u} color={violet} width={5} />}
  </g>
}

export function WavesScene(props: SceneProps) {
  switch (props.name) {
    case 'wave': return <Transverse {...props} />
    case 'sound': return <Sound {...props} />
    case 'interference': return <Interference {...props} />
    case 'lens': return <Lens {...props} />
    case 'field': return <Electric {...props} />
    case 'magnetic': return <Magnetic {...props} />
    case 'induction': return <Induction {...props} />
    default: return null
  }
}
