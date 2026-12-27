import type { ReactNode } from 'react'
import { Buoyancy } from './buoyancy.js'
import { digits, niceTop } from '../../../model/lecture/physics/controls.js'
import { pressureAt } from '../../../model/lecture/physics/fluids.js'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { spot } from '../circle/spots.js'
import { Arrow } from './marks.js'
import { Drag } from './drag.js'
import { Glass, Liquid, Marker, blue, gold, ink, muted, paper, range, teal, tint, warm } from './fluids-glass.js'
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
      textAnchor="middle" y={6} fontSize={dial >= 1000 ? 16 : compact ? 20 : 18}>{digits(v * dial / 150)}</text>)}
    <circle r={10} fill={ink} />
    <circle r={5} fill={tint(muted, 34)} />
    <path d="M-2 2L2-2" stroke={ink} strokeWidth={2} />
    <text textAnchor="middle" y={83} fill={muted} fontSize={compact ? 22 : 18}>kPa</text>
  </g>
}

function Pressure({ p, t, uid, zh, rulers, compact = false }: SceneProps): ReactNode {
  const { depth, gauge, absolute, liquid, gravity } = pressureAt(p, t)
  // 表盘量程按整把深度尺计算。指针不因下潜绕回 0，刻度不会追着探头走。
  const metres = niceTop(rulers?.find(c => c.key === 'depth')?.max ?? Math.max(10,p.depth!))
  const dial = 3 * niceTop(liquid * gravity * metres / 3000)
  const l = 26, r = compact ? 177 : 306, floor = compact ? 338 : 289
  const surface = compact ? 91 : 73, step = (floor - surface - 54) / metres
  const x = compact ? 126 : 171, y = surface + step * depth
  const gx = compact ? 298 : 474, gy = compact ? 154 : 127
  const gaugeTag = spot('lab-gauge', `${zh ? '表压' : 'Gauge'} ${gauge.toFixed(2)} kPa · ${zh ? '绝对压强' : 'Absolute'} ${absolute.toFixed(3)} kPa`)
  const probe = spot('lab-probe', `${zh ? '探头深度' : 'Probe depth'} ${depth.toFixed(2)} m · ${zh ? '表压' : 'Gauge'} ${gauge.toFixed(2)} kPa`)
  const joint = gx - (compact ? 97 : 125)
  return <g>
    <Glass l={l} r={r} top={surface - 26} bottom={floor}>
      <Liquid id={uid + '-water'} l={l} r={r} level={surface} floor={floor} color={tint(blue, 35, teal)} />
      {range(21).map(i => <g key={i} transform={`translate(${l + 4} ${surface + i * step * metres / 20})`}>
        <path d={i % 2 === 0 ? 'M0 0h15' : 'M0 0h7'} stroke={muted} strokeWidth={1.7} />
        {i % 10 === 0 && <text x={19} y={i === 0 ? -6 : 5} fontSize={compact ? 15 : 17}>{digits(i * metres / 20)} m</text>}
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
    <text data-detail="" {...probe} x={compact ? x - 10 : 239} y={compact ? 380 : 61} textAnchor="middle" fill={teal} fontWeight={600}>{depth.toFixed(2)} m</text>
    <g {...gaugeTag}><Gauge gauge={gauge} dial={dial} x={gx} y={gy} compact={compact} /></g>
    <g data-detail="" {...gaugeTag} transform={`translate(${gx} ${compact ? 296 : 270})`} textAnchor="middle">
      <Marker x={0} y={0} w={compact ? 132 : 193} />
      <text className="dt2-lab-bare" fontWeight={640} fontSize={21}>{!compact && (zh ? '表压 ' : 'Gauge ')}{digits(gauge, 5)} kPa</text>
      {compact && <text y={-28} fill={muted}>{zh ? '表压' : 'Gauge pressure'}</text>}
      <text y={compact ? 35 : 32} fontSize={17} fill={muted}>{zh ? '绝对压强' : 'Absolute'}<tspan x={compact ? 0 : undefined} dy={compact ? 23 : 0}> {absolute.toFixed(3)} kPa</tspan></text>
    </g>
    <Drag cx={x} cy={y} r={28} control="depth" at="end" value={(_, py) => (py - surface) / step} />
  </g>
}
