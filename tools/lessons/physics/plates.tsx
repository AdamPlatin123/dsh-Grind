/** 小图按手指大小另画。缩小课堂全图，会看不清砝码、绳结和指针。 */
import { FluidsPlate } from './fluids-plates.js'
import { MechanicsPlate } from './mechanics-plates.js'
import { WavesPlate } from './waves-plates.js'

const ink = 'var(--lab-ink)', paper = 'var(--lab-paper)', gray = 'var(--lab-muted)'
const blue = 'var(--lab-blue)', warm = 'var(--lab-warm)', ochre = 'var(--lab-ochre)', amber = 'var(--lab-amber)'
const tint = (c: string, n: number) => `color-mix(in srgb, ${c} ${n}%, ${paper})`

function Plunger() {
  return <g>
    <path d="M5 61Q60 59 114 60m-98 4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4m14-4-4 4" stroke={gray}/>
    <path d="M48 27L59 22L91 23L81 27Z" fill={tint(ochre, 20)}/>
    <path d="M81 27L91 23L92 54L81 60Z" fill={tint(ochre, 56)}/>
    <path d="M48 27Q64 26 81 27L81 60L49 59Z" fill={tint(ochre, 32)}/>
    <path d="M52 32q8-2 10 0t16 0M66 56q5-4 11-2M52 51l4 1m-3 3q6-2 9 0m23-6 4-2m-4-3 4-2m-4-3 4-2" stroke={ochre} strokeWidth="1.2"/>
    <path d="M6 36v15m0-7h38" strokeWidth="3"/>
    <path d="M14 37h22l-1 13H14Z" fill={tint(blue, 23)}/>
    <path d="M18 38v4m5-4v6m5-6v4m13-6v18" stroke={blue} strokeWidth="2"/>
    <path d="M49 15q24-1 53 0m-7-5 8 5-8 5" stroke={blue} strokeWidth="3"/>
    <path d="M75 56H34m6-4-7 4 7 4" stroke={warm} strokeWidth="2.6"/>
  </g>
}
function Scales() {
  return <g>
    <path d="M30 72h57m-12 3h8" stroke={gray}/>
    <path d="M46 67l13-28 14 28Z" fill={tint(blue, 15)}/>
    <path d="M54 63l6-14 6 14Z" fill={paper}/>
    <path d="M39 67h42l2 5H37Z" fill={tint(gray, 60)}/>
    <g transform="rotate(-13 60 38)">
      <path d="M6 35Q54 34 114 35v6Q48 42 6 41Z" fill={tint(ochre, 37)}/>
      {Array.from({length: 13}, (_, i) => <path key={i} d={`M${12 + 8*i} 35v${i%3 ? 2 : 4}`} strokeWidth="1"/>)}
      <circle cx="60" cy="38" r="4" fill={paper}/><circle cx="60" cy="38" r="1.3" stroke="none" fill={ink}/>
      {[20, 101].map((x,i) => <g key={x} transform={`translate(${x} 39) rotate(13)`}>
        <path d="M0-7V7m-3-13q2-4 6 0"/>
        <path d="M-6 7H6l4 12Q0 22-10 19Z" fill={i ? warm : blue}/>
        <path d="M-4 10l-2 7" stroke={paper} strokeWidth="2" opacity=".8"/>
      </g>)}
    </g>
  </g>
}
function Satellite() {
  return <g>
    <ellipse cx="57" cy="41" rx="51" ry="25" transform="rotate(-23 57 41)" stroke={gray} strokeDasharray="4 4"/>
    <circle cx="57" cy="41" r="26" fill={tint(blue, 80)}/>
    <path d="M42 22l4-2 7 3-3 7-7 2 4 6 4 2 1 6-4 1-2 5-5-10-7-5 3-9Zm23-4l10 8-8 1-6 6 6 4 5-4 6 1 1 10-6 5-3 8-8 3-1-8-5-5 2-8 4-5-7-6Z" fill={paper} stroke="none"/>
    <path d="M59 17q-28 8-19 42M59 17q29 8 11 44M34 34q18-12 45-1M33 45q24 13 47-3" opacity=".55" strokeWidth="1"/>
    <g transform="translate(92 14) rotate(22)">
      <path d="M-20 0H20"/>
      <path d="M-22-5h12V5h-12ZM10-5h12V5H10Z" fill={blue}/>
      <path d="M-16-4v8m32-8v8m-37-4h10M11 0h10" stroke={paper} strokeWidth="1"/>
      <path d="M-7-6h14V6H-7Z" fill={amber}/>
      <path d="M-6 7q4 8 12 0m-6 4v3" fill={paper}/>
    </g>
    <path d="M11 47q-5 9 1 17m-7-5 8 6 1-9" stroke={warm} strokeWidth="2.3"/>
  </g>
}
function Light() {
  return <g>
    <path d="M17 58L44 46H112L88 58Z" fill={tint(gray, 13)}/>
    <path d="M17 58h71v9H17Z" fill={tint(gray, 35)}/><path d="M88 58l24-12v9L88 67Z" fill={tint(gray, 58)}/>
    <path d="M26 66l5-6m5 6 5-6m5 6 5-6m5 6 5-6m5 6 5-6m5 6 5-6" strokeWidth="1.2"/>
    <path d="M10 13q6-8 8 5t9 5 9 6 9 7 9 6l4 6m-9-4 10 5-2-11" stroke={blue} strokeWidth="2.6"/>
    <path d="M62 48l25-29m-8 1 9-3-2 9" stroke={warm} strokeWidth="2.5"/>
    <circle cx="94" cy="12" r="6.6" fill={warm}/><path d="M91 12h6" stroke={paper} strokeWidth="2.3"/>
    <path d="M61 31l1 6m13 7-5 3m-24 5h-8" stroke={ochre} strokeWidth="2"/>
  </g>
}
export function Sketch({ name }: { name: string }) {
  return <span className="print dt2-lab" aria-hidden="true">
    <svg viewBox="0 0 120 80" stroke={ink} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <MechanicsPlate name={name} /><FluidsPlate name={name} /><WavesPlate name={name} />
      {name === 'lever' && <Scales />}{name === 'force' && <Plunger />}
      {name === 'orbit' && <Satellite />}{name === 'photoelectric' && <Light />}
    </svg>
  </span>
}
