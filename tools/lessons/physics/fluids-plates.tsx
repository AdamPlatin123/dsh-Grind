/** 实验册页边小画，按 120 × 80 单独落笔。 */
const ink = 'var(--lab-ink)', paper = 'var(--lab-paper)', muted = 'var(--lab-muted)'
const warm = 'var(--lab-warm)', blue = 'var(--lab-blue)', teal = 'var(--lab-accent)', ochre = 'var(--lab-ochre)'
const wash = (c: string, n: number) => `color-mix(in srgb, ${c} ${n}%, ${paper})`

function Foot({ l = 9, r = 111 }: { l?: number; r?: number }) {
  return <g stroke={muted}>
    <path d={`M${l} 73Q61 71 ${r} 73m-19 3h-13`} opacity=".62" strokeWidth="1.2" />
    <path d={`M${l + 6} 73l6 2 15 1 26-3z`} fill={ink} stroke="none" opacity=".12" />
  </g>
}

function FloatingBlock() {
  return <g>
    <Foot l={5} r={115} />
    <path d="M12 23Q58 19 109 23L106 67Q66 70 13 68Z" fill={wash(teal,5)} />
    <path d="M13 35Q61 29 108 35L106 67H14Z" fill={wash(teal,24)} stroke={teal} />
    <path d="M7 24Q6 21 14 21Q65 18 109 21Q115 22 111 25L11 26Z" fill={paper} />
    <path d="M16 23L102 22" strokeWidth=".85" stroke={muted}/>
    <path d="M12 26L13 67Q13 72 19 72H102Q108 72 108 66L109 25" strokeWidth="2.2" />
    <path d="M16 29L17 66Q58 68 104 66V28" stroke={muted} strokeWidth="1.1" />
    <path d="M21 40v17m77-7v12" stroke={paper} strokeWidth="2.7" />
    <path d="M35 16L47 7L86 8L87 44L74 54L35 52Z" fill={wash(ochre,42)} strokeWidth="2.25"/>
    <path d="M35 16L47 7L86 8L74 17Z" fill={wash(ochre,19)} />
    <path d="M74 17L86 8L87 44L74 54Z" fill={wash(ochre,64)} />
    <path d="M37 20q16 2 25-1m-23 8q6 0 12-3c10-5 12 4 20 1M40 31q11-1 15-4t10 2l6 2M46 13l22-2m9 7 7-5m-7 10 7-5m-7 10 7-5" stroke={ochre} strokeWidth="1.3"/>
    <path d="M35 33L87 33V44L74 54L35 52Z" fill={blue} fillOpacity=".24" />
    <path d="M37 41l7-7m-7 14 14-14m-10 17 17-17m-10 17 17-17m-10 17 17-17m-10 17 17-17m-10 17 15-15" stroke={blue} strokeWidth="1.2" />
    <path d="M13 35Q24 33 35 34H74L87 33Q98 33 107 35" stroke={teal} strokeWidth="2.5"/>
    <path d="M20 38h10m-4 5h6m59-6h11m-8 5h5M51 58h16m-22 3h8" stroke={teal} opacity=".85" strokeWidth="1.4"/>
  </g>
}

function Manometer() {
  return <g>
    <path d="M19 47C18 21 4 15 16 9C40-2 22 59 45 48" strokeWidth="2.7"/>
    <path d="M7 35q10 2 16-1t12 1M8 65h23m-18 5h21" stroke={teal}/>
    <path d="M14 42l9-1 1 7-9 1Z" fill={wash(muted,31)} />
    <circle cx={20} cy={54} r={10} fill={wash(blue,74)} strokeWidth="2" />
    <path d="M15 53q0-4 5-4" stroke={paper} strokeWidth="2.5"/>
    <path d="M42 41L51 40L53 54H42Z" fill={wash(ochre,45)} />
    <path d="M45 43v8m3-10v10" strokeWidth="1.15" stroke={ochre}/>
    <g transform="translate(77 38)">
      <circle cx={2} cy={3} r={32} fill={wash(muted,52)} strokeWidth="2.3"/>
      <path d="M-12 31l3-3m1 5 3-4m2 5 3-5m2 5 3-5m2 5 4-6m1 4 4-6" strokeWidth="1.2" />
      <circle r={32} fill={wash(muted,23)} strokeWidth="2"/>
      <circle r={27} fill={paper} />
      <path d="M-27-10Q-21-25-6-28" stroke={paper} strokeWidth="2.4" />
      {Array.from({length:17},(_,i) => <path key={i} d={i%4 ? 'M21 0h2' : 'M18 0h6'} transform={`rotate(${138+i*16.5})`} strokeWidth={i%4 ? 1.15 : 2.3}/>)}
      <path d="M-6 3L16-13L-3 7Z" fill={warm} stroke={warm} strokeWidth="1.1"/>
      <circle r={3.8} fill={ink} />
      <path d="M-7 16h14m-9 4h5" stroke={muted} strokeWidth="1.1" />
    </g>
  </g>
}

function ThermalPair() {
  return <g>
    <Foot />
    <path d="M12 20H108L107 67Q106 72 99 72H19Q13 72 13 67Z" fill={paper} strokeWidth="2.1"/>
    <path d="M16 34H59V68H17Z" stroke={warm} fill={wash(warm,24)}/>
    <path d="M61 34H104V68H61Z" stroke={blue} fill={wash(blue,22)}/>
    <path d="M56 20H64V68H56Z" fill={wash(ochre,35)}/>
    <path d="M57 27l6-5m-6 10 6-5m-6 10 6-5m-6 12 6-5m-6 25 6-5m-6 9 6-5" stroke={ochre} strokeWidth="1.2"/>
    <path d="M11 22c-5 0-5-6 1-6Q57 14 108 16c5 0 5 6 0 6Z" fill={wash(muted,13)} />
    <path d="M21 37v14m79-4v15" stroke={paper} strokeWidth="2.4" />
    {[31,89].map((x,i)=><g key={x} transform={`translate(${x} 0)`}>
      <path d="M-5 49V11a5 5 0 1 1 10 0V49a9 9 0 1 1-10 0Z" fill={paper} strokeWidth="2.1"/>
      <path d="M0 56V12" stroke={wash(muted,24)} strokeWidth="4.5"/>
      <path d={i?'M0 56V41':'M0 56V23'} stroke={warm} strokeWidth="4.4"/>
      <circle cy={56.5} r={5.5} fill={warm} stroke="none" />
      <path d="M-3 55l2-2" stroke={paper} strokeWidth="1.4"/>
      <path d="M5 13h5M5 18h3M5 23h5M5 28h3M5 33h5M5 38h3" transform={i?'scale(-1 1)':undefined} strokeWidth="1.4"/>
    </g>)}
    <path d="M45 49H65V44L75 51L65 58V53H45Z" fill={warm} stroke={paper} strokeWidth="1.2" />
  </g>
}

function Boiling() {
  return <g>
    <Foot l={12} r={108}/>
    <path d="M24 21Q24 19 14 13L28 15H96Q102 16 95 21V54Q95 60 88 60H31Q24 60 24 54Z" strokeWidth="2.1" fill={wash(teal,5)} />
    <path d="M28 29Q38 32 47 29T67 29T91 29V55Q61 57 28 55Z" fill={wash(blue,23)} stroke={blue} />
    <path d="M28 19Q57 17 93 19M77 26h17m-9 6h9m-16 7h16m-9 7h9" strokeWidth="1.3" />
    <path d="M33 24v20m0 4v3" stroke={paper} strokeWidth="3" />
    <g stroke={blue} fill={paper} strokeWidth="1.5">
      <circle cx={54} cy={36} r={4.4}/><circle cx={69} cy={45} r={3.2}/>
      <circle cx={42} cy={44} r={2.6}/><circle cx={58} cy={50} r={2.5}/>
    </g>
    <path d="M42 25C35 17 50 14 44 6M58 23C50 16 66 10 58 4M72 25C65 18 80 12 74 7" stroke={muted} strokeWidth="2.5"/>
    <path d="M24 59H95L101 65V72H18V65Z" fill={wash(muted,23)} strokeWidth="2" />
    <path d="M22 62H97" stroke={warm} strokeWidth="3.3"/>
    <path d="M26 69l2-3m3 3 2-3m3 3 2-3m3 3 2-3m3 3 2-3" strokeWidth="1.3"/>
    <circle cx={76} cy={68} r={2.3} fill={warm} stroke="none" />
    <circle cx={90} cy={68} r={3} fill={paper} />
  </g>
}

function Cylinder() {
  return <g>
    <Foot l={11} r={110}/>
    <path d="M21 16V70H99V16" fill={paper} strokeWidth="2.5"/>
    <path d="M25 34H95V66H25Z" fill={wash(blue,10)} stroke={muted} strokeWidth="1.2"/>
    <path d="M55 11H65V27H55Z" fill={wash(muted,35)}/>
    <path d="M58 12V26" stroke={paper} strokeWidth="2" />
    <path d="M42 5Q60 4 78 5C83 5 83 13 78 13H42C37 13 37 5 42 5Z" fill={wash(ochre,48)} strokeWidth="2.1"/>
    <path d="M43 8H60m4 0h5" stroke={paper}/>
    <path d="M23 25Q61 24 97 25V35H23Z" fill={wash(muted,32)} strokeWidth="2.1" />
    <path d="M24 33H96M17 16H24M96 16H103" strokeWidth="2.5"/>
    <path d="M29 28h31m15 2 4-4m1 4 4-4m0 4 4-4" stroke={paper} strokeWidth="2"/>
    <path d="M17 38h-6m6 6h-3m3 6h-6m6 6h-3m3 6h-6" stroke={muted} strokeWidth="1.4" />
    <path d="M107 19V31m-4-5 4 5 4-5" stroke={warm} strokeWidth="2.6"/>
    {[[34,43],[46,53],[52,42],[62,59],[79,51],[35,59],[69,44],[87,60],[86,40]].map(([x,y],i)=>
      <circle key={i} cx={x} cy={y} r={2.8} fill={blue} stroke={wash(ink,70)} strokeWidth=".85" />)}
  </g>
}

export function FluidsPlate({name}:{name:string}) {
  switch(name){
    case 'heat': return <ThermalPair/>
    case 'phase': return <Boiling/>
    case 'gas': return <Cylinder/>
    case 'buoyancy': return <FloatingBlock/>
    case 'pressure': return <Manometer/>
    default: return null
  }
}
