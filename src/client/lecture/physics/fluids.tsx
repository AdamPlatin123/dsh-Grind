import type { ReactNode } from 'react'
import { buoyancyAt, pressureAt, tank } from '../../../model/lecture/physics/fluids.js'
import type { Params, SceneProps } from '../../../model/lecture/physics/types.js'
import { spot } from '../circle/spots.js'
import { Arrow } from './marks.js'
import { Drag } from './drag.js'
import { Glass, Liquid, Marker, blue, gold, green, ink, muted, paper, range, teal, tint, warm } from './fluids-glass.js'
import { Gas, Heat, Phase } from './fluids-heat.js'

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

// 拎动物块时沿第一次上浮或下沉的轨迹找时间。到平衡位置就显示静止帧，
// 小幅回摆仍能在时间轴上查看。密度相同时没有可拖动的轨迹。
function timeAtDepth(p: Params, depth: number): number {
  const start = tank.start, end = buoyancyAt(p, 5).depth, direction = Math.sign(end - start)
  if ((depth - start) * direction <= 0) return 0
  if ((depth - end) * direction >= 0) return 5
  let a = 0, b = 1 / 40
  const before = (t: number) => (buoyancyAt(p, t).depth - depth) * direction < 0
  while (b < 5 && before(b)) { a = b; b += 1 / 40 }
  for (let i = 0; i < 10; i++) {
    const mid = (a + b) / 2
    if (before(mid)) a = mid
    else b = mid
  }
  return b
}

function Block({ uid, x, y, w, h, wet, metal }: {
  uid: string; x: number; y: number; w: number; h: number; wet: number; metal: boolean
}): ReactNode {
  const base = metal ? muted : gold, grain = tint(base, 48, ink)
  return <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
    <defs>
      <linearGradient id={uid + '-face'} x1="0" y1="0" x2=".4" y2="1">
        <stop stopColor={tint(base, 27)} />
        <stop offset=".56" stopColor={tint(base, 46)} />
        <stop offset="1" stopColor={tint(base, 66)} />
      </linearGradient>
      <pattern id={uid + '-wood'} width={106} height={53} patternUnits="userSpaceOnUse">
        <g stroke={grain} strokeWidth={1.1} fill="none">
          <path d="M0 5q21 3 43 0t63 0M0 13c12-1 14 1 22-2s34-3 49 2 26 .5 35 0M0 22c23-1 21-10 44-9s16 13 62 9M0 34q20-1 26-3c25-8 37 10 80 3M0 43q17 3 40-2t66 2" />
          <path d="M19 23q16-11 28-5t22 8Q59 29 43 25T19 23ZM1 49q13 2 29-1m31-2 19 2M61 8q21 3 30 1" />
          <ellipse cx={37} cy={21} rx={5} ry={1.8} fill={grain} />
        </g>
      </pattern>
      <pattern id={uid + '-wet'} width={9} height={9} patternUnits="userSpaceOnUse">
        <path d="M0 9L9 0" stroke={blue} strokeWidth={1.7} opacity=".58" />
      </pattern>
    </defs>
    <rect y={3} x={2} width={w} height={h} rx={4} fill={ink} opacity=".13" />
    <rect width={w} height={h} rx={3} fill={`url(#${uid}-face)`} />
    {!metal && <rect width={w} height={h} rx={3} fill={`url(#${uid}-wood)`} opacity=".72" />}
    {!metal && <g transform={`translate(${w - 8} 2)`}>
      <path d={`M-1 0H6V${h - 4}H-1Z`} stroke={grain} strokeWidth={1} fill={tint(gold, 62)} />
      {range(Math.floor((h - 6) / 7)).map(i => <path key={i} d={`M0 ${i * 7 + 6}l5-5`} stroke={grain} strokeWidth={1.25} opacity=".85" />)}
    </g>}
    {metal && <g>
      <path d={`M4 ${h * .6}L${w * .55} 3h${w * .28}L4 ${h * .86}ZM${w * .55} ${h - 4}L${w - 4} ${h * .6}V${h * .7}L${w * .7} ${h - 4}Z`} fill={paper} opacity=".35" />
      {[7, w - 7].map(a => [7, h - 7].map(b => <g key={a + '-' + b} transform={`translate(${a} ${b})`}>
        <circle r={2.6} fill={paper} stroke={muted} strokeWidth={1.2} /><path d="M-1 1L1-1" stroke={ink} />
      </g>))}
    </g>}
    <path d={`M2 ${h - 5}V3H${w - 5}`} fill="none" stroke={paper} strokeWidth={2.4} opacity=".72" />
    <path d={`M4 ${h - 3}H${w - 3}V5`} fill="none" stroke={grain} strokeWidth={3.4} opacity=".65" />
    <rect y={h - wet} width={w} height={wet} fill={tint(teal, 80)} opacity=".26" />
    <rect y={h - wet} width={w} height={wet} fill={`url(#${uid}-wet)`} />
    <rect width={w} height={h} rx={3} fill="none" stroke={ink} strokeWidth={2.4} />
    {wet < h && <path d={`M-8 ${h - wet}h${w + 16}`} stroke={teal} strokeWidth={2.4} />}
  </g>
}

type Floating = ReturnType<typeof buoyancyAt>

function Forces({ s, zh, compact }: { s: Floating; zh: boolean; compact: boolean }): ReactNode {
  const level = s.density / s.liquid
  // 同一场实验里，箭头长度与力成正比。不能随浮力变小而放大重力箭头。
  const unit = (compact ? 53 : 82) / Math.max(s.fullLift, s.weight)
  const settled = Math.abs(s.speed) < 0.001 && Math.abs(s.ratio - level) < 0.001
  const status = s.resting ? (zh ? '沉底' : 'On the grate')
    : level === 1 ? (zh ? '悬浮' : 'Suspended')
      : settled ? (zh ? '漂浮' : 'Floating')
        : s.speed < 0 || (s.speed === 0 && level < 1) ? (zh ? '上浮' : 'Rising') : (zh ? '下沉' : 'Sinking')
  const third = s.resting ? s.support : s.resistance
  const extra = Math.abs(third) >= .005
  const percent = Number((s.ratio * 100).toFixed(1)) + '%'
  const state = spot('lab-state', status + ' · ' + (zh ? '浸没 ' + percent : percent + ' submerged'))
  const forces = [
    { key: 'lift', label: zh ? '浮力' : 'Buoyancy', value: s.lift, color: blue, line: -1 },
    { key: 'weight', label: zh ? '重力' : 'Weight', value: -s.weight, color: warm, line: 1 },
    ...(extra ? [{ key: s.resting ? 'support' : 'drag', label: s.resting ? (zh ? '支持力' : 'Support') : (zh ? '阻力' : 'Drag'), value: third, color: s.resting ? green : ink, line: 0 }] : []),
  ]
  return <g>
    <g transform={compact ? 'translate(301 319)' : 'translate(504 40)'} textAnchor="middle">
      <Marker x={0} y={0} w={zh ? 63 : status.length * 11 + 12} />
      <text {...state} className="dt2-lab-bare" fontSize={23} fontWeight={650}>{status}</text>
      <text {...state} y={compact ? 30 : 251} fill={muted}>{zh ? '浸没 ' + percent : percent + ' submerged'}</text>
    </g>
    <g transform={compact ? 'translate(39 328)' : 'translate(429 160)'}>
      <path d={compact ? 'M0-63V63' : 'M0-96V96'} stroke={muted} strokeDasharray="2 6" opacity=".45" />
      {forces.map(({ key, label, value, color, line }) => {
        const x = line === 0 ? -15 : 0
        const y = line * (compact ? 44 : 68)
        const magnitude = Math.abs(value).toFixed(2) + ' N'
        const direction = value > 0 ? (zh ? '向上' : 'up') : (zh ? '向下' : 'down')
        const part = spot('lab-force-' + key, `${label} ${magnitude} ${direction}`)
        return <g key={key}>
          <g {...part}><Arrow x1={x} y1={0} x2={x} y2={-unit * value} color={color} width={3.5} /></g>
          {compact ? <text {...part} x={18} y={y + 6} fontSize={17}><tspan fill={color} fontWeight={600}>{label} </tspan>{magnitude}</text>
            : <g {...part}><text x={25} y={y - 4} fill={color} fontWeight={620}>{label}</text><text x={25} y={y + 21} fontSize={21}>{magnitude}</text></g>}
        </g>
      })}
      {extra && <path d="M-15 0H0" stroke={ink} strokeWidth={1.6} />}
      <circle r={4} fill={ink} />
    </g>
  </g>
}

function Buoyancy({ p, t, zh, uid, compact = false }: SceneProps): ReactNode {
  const s = buoyancyAt(p, t)
  const surface = compact ? 76 : 100, floor = compact ? 221 : 265
  const scale = (floor - surface) / tank.bottom
  const x = 220, y = surface + s.depth * scale, h = tank.height * scale, w = h * Math.max(.42, Math.min(2, s.litres))
  const wet = h * s.ratio, base = y + h / 2, left = x - w / 2
  const displaced = spot('lab-displaced', `${zh ? '排液体积' : 'Displaced volume'} ${s.displaced.toFixed(2)} L`)
  const block = spot('lab-block', `${zh ? '物块' : 'Block'} ${s.litres} L · ${s.density} kg/m³ · ${zh ? '浸没' : 'submerged'} ${(s.ratio * 100).toFixed(1)}%`)
  const markY = Math.max(surface + 31, Math.min(floor - 24, base - wet / 2))
  return <g>
    <Glass l={31} r={357} top={surface - (compact ? 56 : 69)} bottom={floor + 14}>
      <Liquid id={uid + '-water'} l={31} r={357} level={surface} floor={floor + 14} />
      <g {...spot('lab-grate', zh ? '透水网架' : 'Permeable grate')} transform={`translate(39 ${floor})`} stroke={muted}>
        <path d="M0 0H310V6H0Z" strokeWidth={1.5} fill={tint(muted, 22)} />
        {range(34).map(i => <path key={i} d={`M${4 + i * 9} 5l4-4`} strokeWidth={1.8} />)}
        <path d="M8 7v6h7V7M294 7v6h7V7" fill={muted} />
      </g>
      <path d={`M${left - 3} ${base - wet}H132v${wet}H${left - 3}`} stroke={blue} fill="none" strokeWidth={1.4} strokeDasharray="4 5" />
      <path {...displaced} d={`M139 ${base - wet}h-7v${wet}h7`} fill="none" stroke={blue} strokeWidth={2.6} />
      <g {...displaced} transform={`translate(85 ${markY})`} textAnchor="middle">
        <text y={-4} fontSize={16} fill={muted}>{zh ? '排液' : 'Displaced'}</text>
        <text y={18} fontWeight={650} fill={blue}>{s.displaced.toFixed(2)} L</text>
      </g>
      <g {...block}><Block uid={uid} x={x} y={y} w={w} h={h} wet={wet} metal={s.density > 1000} /></g>
    </Glass>
    {s.resting && <text x={185} y={floor + 42} fill={muted} fontSize={16} textAnchor="middle">{zh ? '透水网架' : 'Permeable grate'}</text>}
    <Forces s={s} zh={zh} compact={compact} />
    {s.density !== s.liquid && <Drag cx={x} cy={y} r={h / 2} control="time" label={zh ? '沿浮沉轨迹调整时间' : 'Time along the block’s path'} value={(_, py) => timeAtDepth(p, (py - surface) / scale)} />}
  </g>
}

function Gauge({ gauge, dial, x, y, compact }: { gauge: number; dial: number; x: number; y: number; compact: boolean }): ReactNode {
  const angle = (v: number) => 135 + v * 270 / 150
  return <g transform={`translate(${x} ${y}) scale(${compact ? .72 : .92})`}>
    <path d="M-118-11h-14l-5 5v12l5 5h14" stroke={ink} strokeWidth={2.6} fill={tint(gold, 47)} />
    <path d="M-129-9v18m5-18v18" stroke={gold} strokeWidth={2} />
    <circle cx={3} cy={5} r={117} fill={ink} opacity=".09" />
    <circle r={116} fill={tint(muted, 24)} stroke={ink} strokeWidth={3} />
    <path d="M-110-8A110 110 0 0 1 66-88" stroke={paper} strokeWidth={6} fill="none" />
    <path d="M108 20A110 110 0 0 1 -45 101" stroke={muted} opacity=".64" strokeWidth={4} fill="none" />
    <circle r={105} fill={paper} stroke={ink} strokeWidth={1.8} />
    <path d="M-68 68A96 96 0 1 1 68 68" fill="none" stroke={muted} strokeWidth={1.2} />
    {range(31).map(i => <path key={i} d={i % 5 === 0 ? 'M82 0H96' : 'M90 0H96'} transform={`rotate(${angle(i * 5)})`}
      stroke={i % 5 === 0 ? ink : muted} strokeWidth={i % 5 === 0 ? 2.7 : 1.8} />)}
    <g transform={`rotate(${angle(gauge * 150 / dial)})`}>
      <path d="M-21-4L90-1V1L-21 4Z" fill={warm} />
      <circle cx={-19} r={5} fill={warm} />
    </g>
    {[0, 50, 100, 150].map(v => <text key={v} transform={`rotate(${angle(v)}) translate(62) rotate(${-angle(v)})`}
      textAnchor="middle" y={6} fontSize={dial >= 1000 ? 16 : compact ? 20 : 18}>{v * dial / 150}</text>)}
    <circle r={10} fill={ink} />
    <circle r={5} fill={tint(muted, 34)} />
    <path d="M-2 2L2-2" stroke={ink} strokeWidth={2} />
    <text textAnchor="middle" y={83} fill={muted} fontSize={compact ? 22 : 18}>kPa</text>
  </g>
}

function Pressure({ p, t, uid, zh, compact = false }: SceneProps): ReactNode {
  const { depth, gauge, absolute, liquid, gravity } = pressureAt(p, t)
  // 同一种液体和重力下从 0 到 10 m 用一块表，水银也不会绕回 0。
  const dial = [150, 300, 600, 1500, 3000, 6000].find(limit => limit >= liquid * gravity / 100) ?? 6000
  const l = 26, r = compact ? 177 : 306, floor = compact ? 338 : 289
  const surface = compact ? 91 : 73, step = (floor - surface - 54) / 10
  const x = compact ? 126 : 171, y = surface + step * depth
  const gx = compact ? 298 : 474, gy = compact ? 154 : 127
  const gaugeTag = spot('lab-gauge', `${zh ? '表压' : 'Gauge'} ${gauge.toFixed(2)} kPa · ${zh ? '绝对压强' : 'Absolute'} ${absolute.toFixed(3)} kPa`)
  const probe = spot('lab-probe', `${zh ? '探头深度' : 'Probe depth'} ${depth.toFixed(2)} m · ${zh ? '表压' : 'Gauge'} ${gauge.toFixed(2)} kPa`)
  const joint = gx - (compact ? 97 : 125)
  return <g>
    <Glass l={l} r={r} top={surface - 26} bottom={floor}>
      <Liquid id={uid + '-water'} l={l} r={r} level={surface} floor={floor} color={tint(blue, 35, teal)} />
      {range(21).map(i => <g key={i} transform={`translate(${l + 4} ${surface + i * step / 2})`}>
        <path d={i % 2 === 0 ? 'M0 0h15' : 'M0 0h7'} stroke={muted} strokeWidth={1.7} />
        {i % 10 === 0 && <text x={19} y={i === 0 ? -6 : 5} fontSize={compact ? 15 : 17}>{i / 2} m</text>}
      </g>)}
      {depth > 0 && <path d={`M${r - 25} ${surface}h6V${y}h-6`} stroke={teal} strokeWidth={2} fill="none" />}
      <path d={`M${x} ${y}H${r - 19}`} stroke={teal} strokeWidth={1.6} strokeDasharray="4 6" />
    </Glass>
    <path d={`M${x} ${y}V${surface - 36}C${x} -6 ${r + 22} 4 ${r + 17} ${surface - 16}S${joint - 13} ${gy} ${joint} ${gy}`}
      fill="none" stroke={ink} strokeWidth={3} />
    <g {...probe} transform={`translate(${x} ${y})`}>
      <path d="M-5-13V-22H5V-13Z" fill={tint(muted, 60)} stroke={ink} strokeWidth={2} />
      <circle r={17} fill={tint(muted, 30)} stroke={ink} strokeWidth={2.4} />
      <circle r={11.8} fill={blue} stroke={paper} strokeWidth={1.7} />
      <path d="M-7-2q1-6 7-6" stroke={paper} strokeWidth={2.4} fill="none" opacity=".84" />
      {[0, 90, 180, 270].map(rot => <g key={rot} transform={`rotate(${rot})`}>
        <Arrow x1={22 + gauge * 150 / dial * (compact ? .127 : .22)} y1={0} x2={22} y2={0} color={blue} width={2.7} />
      </g>)}
    </g>
    <text {...probe} x={compact ? x - 10 : 239} y={compact ? 380 : 61} textAnchor="middle" fill={teal} fontWeight={600}>{depth.toFixed(2)} m</text>
    <g {...gaugeTag}><Gauge gauge={gauge} dial={dial} x={gx} y={gy} compact={compact} /></g>
    <g {...gaugeTag} transform={`translate(${gx} ${compact ? 296 : 270})`} textAnchor="middle">
      <Marker x={0} y={0} w={compact ? 132 : 193} />
      <text className="dt2-lab-bare" fontWeight={640} fontSize={21}>{!compact && (zh ? '表压 ' : 'Gauge ')}{gauge.toFixed(2)} kPa</text>
      {compact && <text y={-28} fill={muted}>{zh ? '表压' : 'Gauge pressure'}</text>}
      <text y={compact ? 35 : 32} fontSize={17} fill={muted}>{zh ? '绝对压强' : 'Absolute'}<tspan x={compact ? 0 : undefined} dy={compact ? 23 : 0}> {absolute.toFixed(3)} kPa</tspan></text>
    </g>
    <Drag cx={x} cy={y} r={28} control="depth" at="end" value={(_, py) => (py - surface) / step} />
  </g>
}
