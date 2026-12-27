import type { ReactNode } from 'react'
import { buoyancyAt, gasAt, heatAt, phaseAt, pressureAt, tank } from '../../../model/lecture/physics/fluids.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { Arrow } from './marks.js'

const ink = 'var(--lab-ink)', muted = 'var(--lab-muted)', paper = 'var(--lab-paper)'
const blue = 'var(--lab-blue)', orange = 'var(--lab-warm)', teal = 'var(--lab-accent)'
const violet = 'var(--lab-violet)', green = 'var(--lab-green)'
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

function Pool({ uid, top, right, bottom }: { uid: string; top: number; right: number; bottom: number }): ReactNode {
  return <g>
    <defs>
      <linearGradient id={uid + '-pool'} x2="0" y2="1">
        <stop stopColor={teal} stopOpacity=".12" />
        <stop offset="1" stopColor={blue} stopOpacity=".32" />
      </linearGradient>
    </defs>
    <rect x={24} y={top} width={right - 24} height={bottom - top} fill={`url(#${uid}-pool)`} />
    <path d={`M24 ${top}H${right}`} stroke={teal} strokeWidth={2.5} />
    <path d={`M24 ${top - 26}V${bottom}H${right}V${top - 26}`} fill="none" stroke={muted} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
    <path d={`M32 ${top + 8}V${bottom - 10}M${right - 8} ${top + 8}V${bottom - 10}`} stroke={paper} strokeOpacity=".7" strokeWidth={4} />
  </g>
}

function Buoyancy({ p, t, zh, uid }: SceneProps): ReactNode {
  const s = buoyancyAt(p, t)
  const top = 94, scale = 176 / tank.bottom
  const x = 223, y = top + scale * s.depth, h = scale * tank.height, w = h * s.litres
  const dx = x - w / 2, dy = y - h / 2, water = h * s.ratio
  const mid = dy + h - water / 2
  const level = s.density / s.liquid
  // Calibrate once at release. As the block emerges, only buoyancy shrinks.
  const unit = level > 1 ? 36 / s.weight : 52 / (s.lift / s.ratio)
  const settled = Math.abs(s.speed) < 0.001 && Math.abs(s.ratio - level) < 0.001
  const status = s.resting ? (zh ? '沉底' : 'On the grate')
    : level === 1 ? (zh ? '悬浮' : 'Suspended')
      : settled ? (zh ? '漂浮' : 'Floating')
        : s.speed < 0 || (s.speed === 0 && level < 1) ? (zh ? '上浮' : 'Rising') : (zh ? '下沉' : 'Sinking')
  const extra = s.resting ? s.support : s.resistance
  const other = s.resting ? green : violet
  const rows = [
    { label: zh ? '浮力' : 'Buoyancy', value: s.lift, color: blue },
    { label: zh ? '重力' : 'Weight', value: -s.weight, color: orange },
    { label: s.resting ? (zh ? '支持力' : 'Support') : (zh ? '阻力' : 'Drag'), value: extra, color: other },
  ]
  return <g>
    <defs>
      <pattern id={uid + '-hatch'} width={9} height={9} patternUnits="userSpaceOnUse">
        <path d="M0 9L9 0" stroke={blue} strokeWidth={2} opacity=".38" />
      </pattern>
    </defs>
    <Pool uid={uid} top={top} right={380} bottom={282} />
    <path d="M33 270H371" stroke={muted} strokeWidth={5} strokeDasharray="9 5" />
    <text x={200} y={308} textAnchor="middle" style={{ fill: muted }}>{zh ? '透水网架' : 'Permeable grate'}</text>
    <text x={38} y={top - 12} style={{ fill: teal }}>{zh ? '液面' : 'Surface'}</text>
    <text x={24} y={29} style={{ fontSize: 20, fontWeight: 600 }}>
      {zh ? '浸没 ' : 'Submerged '}{(s.ratio * 100).toFixed(1)}%
    </text>
    <path d={`M${dx - 5} ${dy + h - water}H130v${water}H${dx - 5}`} stroke={blue} fill="none" strokeWidth={1.5} strokeDasharray="5 4" />
    <path d={`M138 ${dy + h - water}h-8v${water}h8`} stroke={blue} fill="none" strokeWidth={2.5} />
    <text x={119} y={mid + 7} textAnchor="end" style={{ fill: ink, fontSize: 20 }}>{s.displaced.toFixed(2)} L</text>
    <rect x={dx} y={dy} width={w} height={h} fill={paper} />
    <rect x={dx} y={dy} width={w} height={h} fill={orange} fillOpacity=".27" />
    <rect x={dx} y={dy + h - water} width={w} height={water} fill={blue} fillOpacity=".24" />
    <rect x={dx} y={dy + h - water} width={w} height={water} fill={`url(#${uid}-hatch)`} />
    <rect x={dx} y={dy} width={w} height={h} fill="none" stroke={ink} strokeWidth={2.5} />
    {s.ratio < 1 && <path d={`M${dx} ${top}h${w}`} stroke={teal} strokeWidth={2.5} />}
    <Arrow x1={x} y1={y} x2={x} y2={y - unit * s.lift} color={blue} width={5} />
    <Arrow x1={x} y1={y} x2={x} y2={y + unit * s.weight} color={orange} width={5} />
    <circle cx={x} cy={y} r={4} fill={ink} />
    {Math.abs(extra) >= 0.005 && <Arrow x1={dx + w + 16} y1={s.resting ? 270 : y} x2={dx + w + 16}
      y2={(s.resting ? 270 : y) - unit * extra} color={other} width={4} />}
    <text x={418} y={45} style={{ fontSize: 25, fontWeight: 650 }}>{status}</text>
    {rows.map(({ label, value, color }, i) => {
      const d = Math.abs(value) >= 0.005 ? Math.sign(value) : 0
      return <g key={label} transform={`translate(418 ${82 + i * 79})`}>
        <path d="M0-20H194" stroke="var(--lab-line)" />
        <Arrow x1={10} x2={10} y1={5 + d * 13} y2={5 - d * 13} color={color} width={3.5} />
        <text x={32} y={10} style={{ fontSize: 20, fill: color, fontWeight: 600 }}>{label}</text>
        <text x={32} y={40} style={{ fontSize: 23 }}>{Math.abs(value).toFixed(2)} N</text>
      </g>
    })}
  </g>
}

function Pressure({ p, t, uid, zh }: SceneProps): ReactNode {
  const { depth, gauge } = pressureAt(p, t)
  const y = 59 + depth * 17
  const angle = (v: number) => 135 + v * 270 / 150
  const a = angle(gauge)
  return <g>
    <Pool uid={uid} top={59} right={318} bottom={298} />
    {range(21).map(i => <g transform={`translate(39 ${59 + 8.5 * i})`} key={i}>
      <path d={i % 2 === 0 ? 'M0 0h20' : 'M0 0h10'} stroke={muted} strokeWidth={2} />
      {i % 10 === 0 && <text x={28} y={i === 0 ? -7 : 6}>{i / 2} m</text>}
    </g>)}
    <text x={38} y={24} style={{ fill: muted }}>{zh ? '大气压' : 'Air pressure'}</text>
    {depth > 0 && <path d={`M292 59h8V${y}h-8`} stroke={teal} strokeWidth={2.5} fill="none" />}
    <text x={290} y={45} textAnchor="end" style={{ fontSize: 19, fill: teal }}>{depth.toFixed(2)} m</text>
    <path d={`M200 20V${y}`} stroke={muted} strokeWidth={2.5} />
    <path d={`M200 ${y}H300`} stroke={muted} strokeWidth={2} strokeDasharray="6 6" />
    <path d="M176 20h48" stroke={ink} strokeWidth={5} strokeLinecap="round" />
    <circle cx={200} cy={y} r={17} fill={paper} stroke={ink} strokeWidth={3} />
    <circle cx={200} cy={y} r={10} fill={teal} />
    {[0, 90, 180, 270].map(rot => <g key={rot} transform={`translate(200 ${y}) rotate(${rot})`}>
      <Arrow x1={22 + gauge * 0.34} y1={0} x2={22} y2={0} color={blue} width={3} />
    </g>)}
    <g transform="translate(482 140)">
      <circle r={118} fill={paper} stroke={muted} strokeWidth={3} />
      <circle r={112} fill="none" stroke="var(--lab-line)" strokeWidth={2} />
      <g transform={`rotate(${a})`}><path d="M-14-4L100 -1V1L-14 4Z" fill={orange} /></g>
      {range(31).map(i => <g key={i} transform={`rotate(${angle(i * 5)})`}>
        <line x1={i % 5 === 0 ? 90 : 98} x2={104} stroke={muted} strokeWidth={i % 5 === 0 ? 3 : 2} />
        {i % 10 === 0 && <g transform={`translate(72 0) rotate(${-angle(i * 5)})`}>
          <text y={6} textAnchor="middle" stroke={paper} strokeWidth={4} paintOrder="stroke">{i * 5}</text>
        </g>}
      </g>)}
      <circle r={8} fill={ink} />
      <text textAnchor="middle" y={86} style={{ fontSize: 22, fontWeight: 650 }}>{gauge.toFixed(2)} kPa</text>
    </g>
    <text x={482} textAnchor="middle" y={297} style={{ fontSize: 21 }}>{zh ? '表压' : 'Gauge pressure'}</text>
  </g>
}

function Heat({ p, t, zh }: SceneProps): ReactNode {
  const s = heatAt(p, t)
  const divider = 30 + 562 * s.mass / (s.mass + 200)
  const fraction = s.difference / (s.hot - s.cold)
  const sides = [
    { x: 30, w: divider - 30, temp: s.left, mass: s.mass, color: orange, bulb: 60 },
    { x: divider + 18, w: 592 - divider, temp: s.right, mass: 200, color: blue, bulb: 580 },
  ]
  return <g>
    <text x={320} y={32} textAnchor="middle" style={{ fontWeight: 650, fontSize: 23 }}>
      {zh ? '两侧温差' : 'Temperature gap'} {s.difference.toFixed(2)} °C
    </text>
    <rect x={24} y={60} width={592} height={207} rx={8} fill="none" stroke={muted} strokeWidth={4} />
    {sides.map(({ x, w, temp, mass, color, bulb }, i) => {
      const middle = x + w / 2 + (i ? -22 : 22)
      const level = 228 - 1.45 * temp
      return <g key={i}>
        <rect x={x} y={83} width={w} height={178} fill={teal} opacity=".15" />
        <rect x={x} y={83} width={w} height={178} fill={color} opacity={fraction * .32} />
        <path d={`M${x} 83h${w}`} stroke={teal} strokeWidth={2} />
        <text x={middle} y={129} textAnchor="middle" style={{ fill: muted, fontSize: 20 }}>{mass} g</text>
        <text x={middle} y={168} textAnchor="middle" style={{ fontSize: 25, fontWeight: 650 }}>{temp.toFixed(2)} °C</text>
        <g transform={`translate(${bulb} 0)`}>
          <rect x={-8} y={74} width={16} height={159} rx={8} fill={paper} stroke={muted} strokeWidth={2} />
          <circle cy={232} r={14} fill={paper} stroke={muted} strokeWidth={2} />
          {range(11).map(j => <path key={j} d={`M${i ? -11 : 11} ${228 - 14.5 * j}h${(i ? -1 : 1) * (j % 5 === 0 ? 12 : 6)}`} stroke={muted} strokeWidth={2} />)}
          <path d={`M0 232V${level}`} stroke={orange} strokeWidth={8} strokeLinecap="round" />
          <circle cy={232} r={10} fill={orange} />
        </g>
      </g>
    })}
    <rect x={divider} y={65} width={18} height={196} fill={muted} opacity=".55" />
    <path d={`M${divider + 5} 65V261`} stroke={paper} strokeWidth={4} opacity=".55" />
    {s.difference >= .01 && <g transform={`translate(${divider + 9} 218)`} opacity={Math.sqrt(fraction)}>
      <Arrow x1={-63} x2={63} y1={0} y2={0} color={orange} width={5} />
      <text y={-13} textAnchor="middle" style={{ fontSize: 20, fontWeight: 600 }}>{zh ? '传热' : 'Heat'}</text>
      <path d={`M${-54 + 96 * ((1 - fraction) * 4 % 1)} -7l7 7-7 7`} fill="none" stroke={orange} strokeWidth={4} />
    </g>}
    <text x={320} y={302} textAnchor="middle" style={{ fontSize: 20 }}>
      {zh ? '隔板导热 · 平衡温度' : 'Conducting wall · Final temperature'} {s.equilibrium.toFixed(2)} °C
    </text>
  </g>
}

function Gas({ p, t, zh }: SceneProps): ReactNode {
  const s = gasAt(p)
  const top = 268 - 24 * s.volume
  const phase = t * s.rate / 9
  const reflect = (n: number) => 1 - Math.abs((n % 1) * 2 - 1)
  const x = (v: number) => 401 + 40 * (v - 3)
  const y = (kPa: number) => 263 - .58 * kPa
  const curve = range(101).map(i => {
    const v = 3 + i / 20
    return `${i === 0 ? 'M' : 'L'}${x(v)} ${y(s.nRT / v)}`
  }).join(' ')
  return <g>
    <rect x={30} y={top} width={258} height={268 - top} fill={blue} fillOpacity=".12" />
    <path d="M30 56V268H288V56" fill="none" stroke={muted} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
    <rect x={149} y={21} width={20} height={top - 24} fill={muted} />
    <path d={`M154 21V${top - 12}`} stroke={paper} strokeWidth={4} opacity=".45" />
    <path d="M125 21h68" stroke={ink} strokeWidth={7} strokeLinecap="round" />
    <rect x={32} y={top - 17} width={254} height={17} rx={3} fill={muted} />
    <path d={`M40 ${top - 12}h237`} stroke={paper} strokeOpacity=".5" strokeWidth={3} />
    {range(38).map(i => {
      const cx = 39 + 240 * reflect(phase * (2 + i % 4) + (i + 1) * .618)
      const cycles = Math.round((450 + 90 * (i % 5)) / (250 - top))
      const cy = top + 9 + (250 - top) * reflect(phase * cycles + ((i * 73 + 31) % 113) * .414)
      return <g key={i}>
        <circle cx={cx} cy={cy} r={5.6} fill={blue} />
        <circle cx={cx - 1.8} cy={cy - 1.8} r={1.8} fill={paper} opacity=".6" />
      </g>
    })}
    <text x={159} y={302} textAnchor="middle" style={{ fontSize: 20 }}>0.20 mol · {s.temperature} K</text>
    <text x={480} y={31} textAnchor="middle" style={{ fontSize: 21, fontWeight: 650 }}>
      {zh ? '等温线' : 'Isotherm'} · {s.absolute.toFixed(2)} kPa
    </text>
    <path d="M389 59V263H615" stroke={muted} strokeWidth={2} fill="none" />
    {[0, 100, 200, 300].map(v => <g key={v}>
      <text x={378} y={y(v) + 6} textAnchor="end">{v}</text>
      <path d={`M389 ${y(v)}H615`} stroke={muted} opacity=".35" strokeDasharray="5 6" />
    </g>)}
    <text x={378} y={65} textAnchor="end">p / kPa</text>
    {range(6).map(i => <text key={i} x={x(i + 3)} y={290} textAnchor="middle">{i + 3}</text>)}
    <text x={505} y={312} textAnchor="middle">V / L</text>
    <path d={curve} stroke={teal} strokeWidth={4} fill="none" />
    <path d={`M389 ${y(s.absolute)}H${x(s.volume)}V263`} stroke={orange} strokeWidth={2} strokeDasharray="6 4" fill="none" />
    <circle cx={x(s.volume)} cy={y(s.absolute)} r={7} fill={orange} stroke={paper} strokeWidth={2} />
  </g>
}

export function FluidsScene(props: SceneProps): ReactNode {
  switch (props.name) {
    case 'buoyancy': return <Buoyancy {...props} />
    case 'pressure': return <Pressure {...props} />
    case 'heat': return <Heat {...props} />
    case 'gas': return <Gas {...props} />
    case 'phase': return <Phase {...props} />
    default: return null
  }
}

function Phase({ p, t, zh }: SceneProps): ReactNode {
  const s = phaseAt(p, t)
  const stage = {
    ice: zh ? '冰升温' : 'Heating ice',
    melting: zh ? '熔化' : 'Melting',
    water: zh ? '水升温' : 'Heating water',
    boiling: zh ? '沸腾' : 'Boiling',
    vapour: zh ? '刚好汽化完' : 'Last drop gone',
  }[s.stage]
  const steam = s.stage === 'boiling' || s.stage === 'vapour'
  // Schematic amounts of condensed matter. Ice occupies more space per gram.
  const waterHeight = .29 * s.liquid, iceHeight = .29 * s.ice / .917
  const level = 237 - waterHeight
  const top = level - iceHeight
  const x = (seconds: number) => 260 + 345 * seconds / s.end
  const y = (temp: number) => 207 - 1.45 * temp
  const clock = (seconds: number) => String(Number(seconds.toFixed(1)))
  const stops = [
    { at: 0, temp: -20 }, { at: s.melt, temp: 0 }, { at: s.thawed, temp: 0 },
    { at: s.boil, temp: 100 }, { at: s.end, temp: 100 },
  ]
  const point = (at: number, temp: number) => `${x(at)},${y(temp)}`
  const start = stops.filter(({ at }) => at < s.elapsed).map(({ at, temp }) => point(at, temp))
  const current = point(s.elapsed, s.temperature)
  return <g>
    <text x={100} y={32} textAnchor="middle" style={{ fontSize: 22, fontWeight: 650 }}>{stage}</text>
    <path d="M15 64h10v174h150V64h10" fill="none" stroke={muted} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
    <rect x={27} y={level} width={146} height={waterHeight} fill={teal} opacity=".35" />
    {s.liquid > 0 && <path d={`M27 ${level}H173`} stroke={teal} strokeWidth={2} />}
    {s.ice > 0 && <g transform={`translate(27 ${top}) scale(1 ${iceHeight / 100})`}>
      <rect width={146} height={100} fill={blue} opacity=".33" />
      <path d="M0 0H146L98 44 59 22 21 75Z M23 100L57 56 93 100Z" fill={blue} opacity=".4" />
      <path d="M9 38L31 9M9 62L48 9M99 87L135 42" stroke={paper} strokeWidth={4} opacity=".8" />
    </g>}
    {steam && range(3).map(i => {
      const base = level - 7 - 10 * ((s.elapsed / 20 + i * .37) % 1)
      return <path key={i} d={`M${64 + i * 36} ${base}c-19-26 21-28 0-55`} stroke={muted} strokeWidth={4} fill="none" strokeLinecap="round" opacity=".7" />
    })}
    {s.stage === 'boiling' && waterHeight > 12 && range(9).map(i =>
      <circle key={i} cx={39 + (i * 43 % 121)} cy={231 - (waterHeight - 12) * ((s.elapsed / 42 + i * .29) % 1)}
        r={2 + i % 4} stroke={teal} strokeWidth={2} fill={paper} opacity=".85" />)}
    <rect x={23} y={243} width={154} height={21} rx={6} fill={muted} opacity=".2" />
    <path d="M34 254h12l7-5 10 10 10-10 10 10 10-10 10 10 10-10 10 10 10-10 10 10 8-5h13"
      stroke={s.stage === 'vapour' ? muted : orange} strokeWidth={4} strokeLinejoin="round" fill="none" />
    <text x={100} y={295} textAnchor="middle" style={{ fontSize: 19 }}>
      {steam ? (zh ? '已汽化 ' : 'Vapour ') + s.vapour.toFixed(1)
        : s.stage === 'water' ? (zh ? '水 ' : 'Water ') + s.liquid.toFixed(1) : (zh ? '冰 ' : 'Ice ') + s.ice.toFixed(1)} g
    </text>

    <text x={215} y={30} style={{ fontSize: 19 }}>{zh ? '温度 / °C' : 'Temperature / °C'}</text>
    <path d="M260 47V246H616" fill="none" stroke={muted} strokeWidth={2} />
    {[-20, 0, 100].map(temp => <g key={temp}>
      <text textAnchor="end" x={248} y={y(temp) + 6}>{temp}</text>
      <path d={`M254 ${y(temp)}H605`} stroke={muted} strokeDasharray="4 5" opacity=".35" />
    </g>)}
    {[0, s.boil, s.end].map(at => <g key={at}>
      <path d={`M${x(at)} 246v6`} stroke={muted} strokeWidth={2} />
      <text textAnchor={at === s.end ? 'end' : 'middle'} x={x(at)} y={274}>{clock(at)}</text>
    </g>)}
    <text x={445} y={302} textAnchor="middle" style={{ fontSize: 19 }}>{zh ? '时间 / s' : 'Time / s'}</text>
    <text x={482} y={46} textAnchor="middle" style={{ fill: teal, fontWeight: 600 }}>{zh ? '沸腾' : 'Boiling'}</text>
    <path d={`M${x(s.thawed) - 15} 200V120h8`} stroke={teal} strokeWidth={2} fill="none" />
    <text x={296} y={110} textAnchor="middle" style={{ fill: teal, fontWeight: 600 }}>{zh ? '熔化' : 'Melting'}</text>
    <polyline points={stops.map(({ at, temp }) => point(at, temp)).join(' ')} stroke={muted} strokeDasharray="6 5" strokeWidth={3} fill="none" />
    {start.length > 0 && <polyline points={[...start, current].join(' ')} stroke={teal} strokeWidth={4} fill="none" />}
    <path d={`M${current}V246`} stroke={orange} strokeWidth={2} strokeDasharray="4 4" />
    <circle cx={x(s.elapsed)} cy={y(s.temperature)} r={7} stroke={paper} strokeWidth={2} fill={orange} />
  </g>
}
