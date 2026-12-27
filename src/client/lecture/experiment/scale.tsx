import { spot } from '../circle/spots.js'
import { positionText } from '../../../model/lecture/physics/prediction.js'
import { decimal } from '../../../model/lecture/physics/registry.js'
import { PlaceOnAxis, Position } from './position.js'
import type { Comparison } from './position.js'

/** 量尺跟着图走。虚线始终是学习者的标记，实心点只在演示结束时出现。 */
export function ForecastScale({ name, marker, answer, zh, compact }: {
  name: string; marker: Comparison['marker']; answer: number; zh: boolean; compact: boolean
}) {
  const {axis, phase, value, label, describe} = marker
  const w = compact ? 360 : 580
  const {min, max, unit} = axis
  const k = (w-80)/(max-min), zero = 40-min*k, x = (v: number) => zero+v*k
  const a = value ?? axis.start, b = x(answer)
  const tone = 'var(--lab-blue)', ink = 'var(--lab-ink)', soft = 'var(--lab-muted)', warm = 'var(--lab-warm)'
  return <Position.Provider value={marker}>
    <svg className="dt2-lab-traces" style={{touchAction:marker.set?'none':'auto'}} viewBox={`0 0 ${w} 82`} fill={ink} role="group" aria-label={label}>
      <text x={w/2} y="15" textAnchor="middle" fontSize={15} fontWeight="550">{label}{unit && ' / '+unit}</text>
      <path d={`M40 44H${w-40}`} stroke={ink} strokeWidth="1.45"/>
      {Array.from({length:21}, (_, i) => {
        const v = min+(max-min)*i/20
        return <g transform={`translate(${x(v)} 44)`} key={i}>
          <path d={i%5 ? 'M0 0V5':'M0 0V10'} stroke={soft} strokeWidth="1.4"/>
          {i%5===0 && <text y={28} textAnchor="middle">{decimal(v,2)}</text>}
        </g>
      })}
      {phase==='done' && value!==undefined && <g {...spot('lab-reality',`${label} ${positionText(name,answer,zh)}`)}>
        <path d={`M${x(a)} 42H${b}`} stroke={tone} opacity=".32" strokeWidth={5} />
        <circle data-answer="" cx={b} cy={44} r={6} fill={tone} stroke="var(--lab-paper)" strokeWidth={1.8} />
      </g>}
      {(value!==undefined || marker.set) && <g data-mark="" transform={`translate(${x(a)} 44)`} opacity={value===undefined?.5:1} {...spot('lab-mark', describe(a))}>
        <path d="M0 -15V13" fill="none" stroke={warm} strokeWidth={2.5} strokeDasharray="4 3"/>
        <path d="M-7 -20H7L0 -10Z" fill={warm}/>
        {value!==undefined && <title>{zh ? '你的预测' : 'Prediction'}</title>}
      </g>}
      <PlaceOnAxis x={9} y={14} width={w-18} height={65} zero={zero} unit={k}/>
    </svg>
  </Position.Provider>
}
