/** 实验册的小图版。沿用正课器材的轮廓，按 86–108 px 的印刷宽度另排。 */
const ink = 'var(--lab-ink)', paper = 'var(--lab-paper)', lead = 'var(--lab-muted)'
const blue = 'var(--lab-blue)', red = 'var(--lab-warm)', ochre = 'var(--lab-ochre)'
const tint = (pigment: string, strength: number) => `color-mix(in srgb, ${pigment} ${strength}%, ${paper})`
const wood = tint(ochre, 38), brass = tint(ochre, 75), steel = tint(lead, 28)

function Bench() {
  return <g>
    <path d="M6 66Q51 65.5 114 66" strokeWidth="2" />
    <path d="M10 69l-3 4m11 -4l-4 4m12 -4l-3 3m11 -3l-4 4m12 -4l-4 3m12 -3l-4 4m12 -4l-3 3m11 -3l-4 4m12 -4l-4 4m12 -4l-4 3m12 -3l-3 4m11 -4l-4 4m12 -4l-4 3m11 -3l-4 4"
      stroke={lead} strokeWidth="1.15" opacity=".77" />
  </g>
}

function Wheel({ x }: { x: number }) {
  return <g transform={`translate(${x} 55)`}>
    <circle r="10.6" fill={ink} />
    <circle r="7.8" fill={paper} stroke={lead} strokeWidth="1" />
    <path d="M0 -7V7M-6.1 -3.5L6.1 3.5M-6.1 3.5L6.1 -3.5" strokeWidth="1.4" />
    <circle r="3.1" fill={brass} strokeWidth="1.3" />
    <path d="M-8 -3Q-7 -7 -3 -8" stroke={paper} strokeWidth="1.3" opacity=".72" />
  </g>
}

/** 轨道小车，上面插着可换的槽码。 */
function Trolley() {
  return <g>
    <Bench />
    <path d="M9 34h14M5 41h14M14 48h9M23 20h11" stroke={blue} strokeWidth="2.3" />
    <path d="M11 27h25M18 54h10" stroke={lead} strokeWidth="1.3" />
    <path d="M31 33V19q0 -3 3 -3h3v17" fill={steel} />
    <path d="M48 31l1 -18h19l1 18Z" fill={wood}/>
    {[12,18,24].map(y => <g key={y} transform={`translate(0 ${y})`}>
      <path d="M43 1Q59 -2 74 1V6Q60 8 43 6Z" fill={wood} />
      <path d="M63 2.7L72 2M45 2.5h6" stroke={ochre} strokeWidth="1.6"/>
    </g>)}
    <path d="M55 11V6h6v5" fill={brass}/>
    <path d="M71 33l9 -11 17 1 5 10Z" fill={steel} />
    <path d="M84 25h9M84 28h11" stroke={lead} strokeWidth="1.1"/>
    <path d="M25 35L32 30L100 30L106 35L106 48H25Z" fill={tint(blue,46)} strokeWidth="2.1" />
    <path d="M26 35H106L100 30H32Z" fill={tint(blue,17)} />
    <path d="M97 36v10M29 38h63" stroke={paper} strokeWidth="1.9"/>
    <path d="M92 42l-3 3m-3 -3l-3 3m-3 -3l-3 3" stroke={blue} strokeWidth="1.35" />
    <path d="M21 47H111V52H21Z" fill={ink} />
    <circle cx="34" cy="42" r="1.6" fill={ink} stroke="none"/>
    <circle cx="101" cy="42" r="1.6" fill={ink} stroke="none"/>
    <Wheel x={43}/><Wheel x={89}/>
  </g>
}

function Marble({ x, y, r, color }: {x: number; y: number; r: number; color: string}) {
  return <g transform={`translate(${x} ${y}) scale(${r/10})`}>
    <circle r="10" fill={tint(color,78)} strokeWidth="1.85"/>
    <path d="M-7 5Q2 9 9 -2A9 9 0 0 1 -7 5Z" stroke="none" fill={ink} opacity=".24"/>
    <path d="M-6 -2Q-5 -6 -1 -6.4" stroke={paper} strokeWidth="2.5" />
    <path d="M3 6l3 -3m-5 2l3 -3" strokeWidth="1.1" opacity=".57"/>
  </g>
}

function Projectile() {
  return <g>
    <Bench />
    {/* 弧线的起点对着斜槽的出口。 */}
    <path d="M39 29Q79 -19 111 63" stroke={blue} strokeDasharray="3.2 4.6" strokeWidth="2.1" />
    <circle cx="49" cy="19.05" r="2.5" fill={blue} stroke="none"/>
    <circle cx="89" cy="24" r="2.4" fill={blue} stroke="none"/>
    <circle cx="111" cy="63" r="2.5" fill={blue} stroke="none"/>
    <Marble x={67} y={11.6} r={7.4} color={red} />
    <path d="M8 65V60L13 56H47L51 60V65Z" fill={wood} strokeWidth="1.9"/>
    <path d="M8 60H50M32 62.5H42" strokeWidth="1.2"/>
    <path d="M16 57a13 13 0 1 1 22 -1Z" fill={tint(ochre,19)}/>
    <path d="M32 39l-1 4M37 43l-3 2M39 50h-4" stroke={ochre}/>
    <g transform="translate(24 48) rotate(-50)">
      <path d="M-13 -6H24V6H-13Z" fill={tint(blue,64)} strokeWidth="1.9"/>
      <path d="M-11 -2H21" stroke={paper} strokeWidth="2"/>
      <path d="M20 -8H26V8H20ZM-15 -7H-10V7H-15Z" fill={brass}/>
    </g>
    <circle cx="24" cy="48" r="4.4" fill={paper}/>
    <circle cx="24" cy="48" r="1.7" fill={ink} stroke="none"/>
  </g>
}

function Incline() {
  return <g>
    <Bench />
    <path d="M11 65L11 14L109 65Z" fill={tint(ochre,17)} strokeWidth="2.1"/>
    <path d="M10 14L12 9L111 60L108 65Z" fill={wood} strokeWidth="1.8"/>
    <path d="M18 22L13 28M24 25l-9 11m15 -8L18 43M37 32L26 46M44 36L33 50M51 40L40 54M58 43L47 57M65 47l-9 12m16 -8l-7 9" stroke={ochre} strokeWidth="1.1" opacity=".76"/>
    <path d="M17 55q6 -2 13 0M17 59h5m4 0h12" stroke={ochre} strokeWidth="1.2"/>
    <path d="M110 65H84A26 26 0 0 1 87 53Z" fill={tint(red,27)} stroke={red}/>
    <g transform="translate(48 27.3) rotate(27.24)">
      <path d="M-15 -18L9 -18L15 -14V-1H-15Z" fill={tint(blue,38)} strokeWidth="2"/>
      <path d="M9 -18L15 -14V-1H9Z" fill={tint(blue,74)} strokeWidth="1.3"/>
      <path d="M-12 -14.5H5" stroke={paper} strokeWidth="2.2"/>
      <path d="M-12 -6l4 -4M-7 -5l4 -4M-2 -5l3 -3" stroke={blue} />
      <path d="M22 -13H48" stroke={red} strokeWidth="3.2"/>
      <path d="M51 -13L42 -18V-8Z" stroke={red} fill={red}/>
    </g>
  </g>
}

function Collision() {
  return <g>
    <Bench />
    <path d="M54 32l-9 -15M61 28L63 8M69 33l10 -13" stroke={red} strokeWidth="2.9"/>
    <path d="M52 22l-2 -6M68 21l3 -7" stroke={ochre} strokeWidth="1.4"/>
    <path d="M8 17H31M6 24h14" stroke={blue} strokeWidth="2"/>
    <path d="M34 17l-7 -4v8Z" fill={blue} stroke={blue}/>
    {[blue,red].map((color,i) => <g key={i} transform={i ? 'translate(120 0) scale(-1 1)' : undefined}>
      <path d="M8 49H57V55H8Z" fill={ink}/>
      <path d="M11 48V35L16 30H43L48 35V49Z" fill={tint(color,54)} strokeWidth="2"/>
      <path d="M12 35H47L43 30H16Z" fill={tint(color,22)} strokeWidth="1.35"/>
      <path d="M14 39H44" stroke={paper} strokeWidth="1.9" />
      <path d="M51 43h8v8h-8Z" fill={steel}/>
      <circle cx="18" cy="44" r="1.2" fill={ink} stroke="none"/>
      <path d="M32 46l3 -3m2 3l3 -3m2 3l2 -2" strokeWidth="1.15"/>
      {[18,44].map(cx => <g key={cx}>
        <circle cx={cx} cy="58" r="7.6" fill={paper} strokeWidth="3.3"/>
        <circle cx={cx} cy="58" r="2.5" fill={brass} strokeWidth="1.2"/>
      </g>)}
    </g>)}
  </g>
}


function Spring() {
  const turns = [23,32,41,50,59,68]
  return <g>
    <Bench />
    <path d="M8 65V10H16V65Z" fill={steel}/>
    <path d="M9 20l6 -7M9 29l6 -7M9 38l6 -7M9 47l6 -7M9 56l6 -7M9 64l6 -7" stroke={lead} strokeWidth="1.2"/>
    <path d="M16 44h4Q19 26 23 26M77 26Q82 26 81 44H87" strokeWidth="2.3"/>
    {turns.map(x => <path key={x} d={`M${x} 26c-8 0 -3.5 36 4.5 36`} stroke={lead} strokeWidth="2.35"/>)}
    {turns.map(x => <g key={x} transform={`translate(${x + 4.5} 62)`}>
      <path d="M0 0c8 0 12.5 -36 4.5 -36" strokeWidth="3.55"/>
      <path d="M.5 -1C6 -4 9 -29 5 -34" stroke={tint(blue,52)} strokeWidth="1.5"/>
    </g>)}
    <path d="M83 64L83 26L105 26L112 31V65Z" fill={wood} strokeWidth="2.1" />
    <path d="M105 26L112 31V64H105Z" fill={brass}/>
    <path d="M86 30h16" stroke={paper} strokeWidth="2.35"/>
    <path d="M85 37q6 -3 11 0t7 0M86 41l4 -1m-5 13q5 -3 10 -1t8 -1M85 58q5 -3 9 -2m4 1h4" stroke={ochre} strokeWidth="1.25" />
    <path d="M90 14H56" stroke={red} strokeWidth="3.1"/>
    <path d="M52 14l10 -5v10Z" stroke={red} fill={red}/>
  </g>
}

function Support({ x }: { x: number }) {
  return <g transform={`translate(${x} 0)`}>
    <path d="M-27 11L27 11" strokeWidth="2.4"/>
    {[-25,-18,-11,-4,3,10,17].map(xx => <path key={xx} d={`M${xx} 9l5 -4.7`} stroke={lead} strokeWidth="1.35"/>)}
  </g>
}

function Pendulum() {
  return <g>
    <Support x={59}/>
    <path d="M59 16L99 48A51 51 0 0 1 19 48Z" stroke="none" fill={tint(blue,8)}/>
    <path d="M19 48A51 51 0 0 0 99 48" stroke={blue} strokeWidth="2.1" strokeDasharray="4 5" />
    <path d="M59 16V71M59 16L19 48" stroke={lead} strokeDasharray="3.8 4" strokeWidth="1.4"/>
    <circle cx="19" cy="48" r="10" stroke={lead} strokeDasharray="3.8 3.6" fill={tint(lead,9)}/>
    <path d="M59 16v20a20 20 0 0 0 15.6 -7.5Z" stroke={ochre} fill={wood}/>
    <path d="M59 16L99 48" strokeWidth="2.6"/>
    <path d="M47 11l8 9q4 4 8 0l7 -9Z" fill={steel} />
    <circle cx="59" cy="16" r="2.4" fill={ink}/>
    <path d="M87 37l-3 5 5 3 4 -5Z" fill={brass}/>
    <Marble x={99} y={48} r={12.3} color={blue}/>
    <path d="M84 64q-5 5 -13 6" stroke={red} strokeWidth="2.3"/>
    <path d="M67 71l7 -5 1 7Z" fill={red} stroke={red}/>
  </g>
}

function Pulley() {
  return <g>
    <Support x={59}/>
    <circle cx="59" cy="30" r="16.6" fill={steel}/>
    <circle cx="59" cy="30" r="12.8" fill={paper} stroke={lead}/>
    {[0,60,120].map(a=><path key={a} transform={`translate(59 30) rotate(${a})`} d="M0 -11.5V11.5" stroke={lead} strokeWidth="2.6"/>)}
    <path d="M41 53V30A18 18 0 0 1 77 30V44" strokeWidth="2.7"/>
    <path d="M55 11L54 30a5 5 0 0 0 10 0l-1 -19Z" fill={wood}/>
    <circle cx="59" cy="30" r="2.2" fill={ink} stroke="none"/>
    <circle cx="51" cy="37" r="2.4" fill={red} stroke="none"/>
    {[blue,red].map((color,i) => <g key={i} transform={i ? 'translate(77 45) scale(.84)' : 'translate(41 52)'}>
      <path d="M-12 3Q-12 -1 0 -1T12 3V18Q0 23 -12 18Z" fill={tint(color,56)} strokeWidth="2"/>
      <ellipse rx="12" ry="3.4" cy="2" fill={tint(color,19)} strokeWidth="1.5"/>
      <path d="M-3 2V-1Q0 -5 3 -1V2Z" fill={steel} strokeWidth="1.3"/>
      <path d="M-7 7V16" stroke={paper} strokeWidth="2.3"/>
      <path d="M6 9l4 -3m-4 8l4 -4m-3 8l3 -3" strokeWidth="1.2"/>
    </g>)}
    <path d="M15 39V64M102 50V25" stroke={blue} strokeWidth="2.6"/>
    <path d="M15 66l-4 -9h8ZM102 23l-4 9h8Z" fill={blue} stroke={blue}/>
  </g>
}

function Circular() {
  return <g transform="translate(48 40)">
    <circle r="31" stroke={lead} strokeDasharray="3 5" strokeWidth="1.6"/>
    <path d="M-23 -21A31 31 0 1 0 22 -22" stroke={blue} strokeWidth="2.6"/>
    <path d="M-29 -12l1 -10 8 5Z" fill={blue} stroke={blue}/>
    <path d="M-36 0h7m29 -36v6m-36 43l7 -3M-1 30v6" stroke={lead} strokeWidth="1.35"/>
    <path d="M0 0L26 17" strokeWidth="2.2"/>
    <circle r="5.4" fill={wood} strokeWidth="1.85"/>
    <circle r="1.7" fill={ink} stroke="none"/>
    <g transform="translate(26 17) rotate(33.18)">
      <path d="M-13 0V-13H0" stroke={lead} strokeWidth="1.35"/>
      <path d="M0 -6V-56" stroke={blue} strokeWidth="3.1"/>
      <path d="M0 -60l-5 10H5Z" fill={blue} stroke={blue}/>
      <path d="M-10 0L-25 0" stroke={red} strokeWidth="3"/>
      <path d="M-25 0l7 -4v8Z" fill={red} stroke={red}/>
    </g>
    <Marble x={26} y={17} r={9} color={blue} />
  </g>
}

export function MechanicsPlate({ name }: { name: string }) {
  switch (name) {
    case 'motion': return <Trolley/>
    case 'projectile': return <Projectile/>
    case 'incline': return <Incline/>
    case 'collision': return <Collision/>
    case 'spring': return <Spring/>
    case 'pendulum': return <Pendulum/>
    case 'pulley': return <Pulley/>
    case 'circular': return <Circular/>
    default: return null
  }
}
