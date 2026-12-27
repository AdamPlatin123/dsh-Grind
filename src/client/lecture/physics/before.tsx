import { useContext } from 'react'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { superpose } from '../../../model/lecture/physics/waves.js'
import { Position, waitingForMark } from '../experiment/position.js'
import { spot } from '../circle/spots.js'
import { Cart, Rail, Block, blue, muted, teal, warm, ink, paper } from './mechanics-art.js'
import { Arrow } from './marks.js'

/** 有些初始画面本身带着答案（相消的合波、熔化平台、折返点）。猜前只生成题目给出的物件。 */
export function useStart({ name, p, zh, compact }: SceneProps) {
  const mark = useContext(Position)
  if (!waitingForMark(mark)) return
  const w = compact ? 400 : 640, h = compact ? 400 : 320, mid = h/2
  if (name === 'interference') {
    const { first, second } = superpose(p,0)
    return <g>{[first,second].map((fn,i) => {
      const y=mid+(i ? 1:-1)*59
      return <g key={i} {...spot('wave-'+i,`${zh?'波':'Wave'} ${i+1} · ${i?p.b:p.a} cm`)}>
        <text x={w/2} y={y-43} textAnchor="middle">{zh?'波':'Wave'} {i+1}</text>
        <path d={`M24 ${y}H${w-24}`} stroke={muted} strokeDasharray="5 5" />
        <polyline fill="none" strokeWidth="3.5" stroke={i ? teal:blue}
          points={Array.from({length:201},(_,j)=>`${24+j/200*(w-48)},${y-34*fn(j*8/200)/Math.max(.001,p.a!,p.b!)}`).join(' ')} />
      </g>
    })}</g>
  }
  if (name === 'phase') return <g transform={`translate(${w/2} ${mid})`} {...spot('lab-ice','−20 °C')}>
    <path d="M-83 -90V58Q-83 75 -66 75H66Q83 75 83 58V-90" fill="none" stroke={ink} strokeWidth="3" />
    {[-1,1].map(i=><g key={i} transform={`translate(${i*35} 33) rotate(${i*4})`}>
      <rect x="-31" y="-31" width="62" height="62" rx="7" fill={blue} fillOpacity=".18" stroke={blue} strokeWidth="2.5"/>
      <path d="M-22 -8V-21H-4M3 23H22V13" strokeWidth="4" fill="none" stroke={paper}/>
    </g>)}
    <path d="M-94 84H94" stroke={warm} strokeWidth="8"/>
    <text y="-39" textAnchor="middle">{zh?'冰':'Ice'}　−20 °C</text>
  </g>
  if (name === 'force') return <g transform={`translate(${w/2} ${mid+30})`}>
    <Rail left={-155} right={155} y={0} />
    <g {...spot('lab-mass',`m = ${p.mass} kg`)}><Block size={1.5}/></g>
    {p.force! > 0 && <Arrow x1={-66-Math.min(108,p.force! * .54)} x2={-60} y1={-42} y2={-42} width={4} color={blue}/>}
    <text x={-98} y={-73} fill={blue} textAnchor="middle">{zh?'推力':'Push'}</text>
    <text y={49} textAnchor="middle">{zh?'从静止开始':'Initially at rest'}</text>
  </g>
  if (name === 'motion') {
    const dx = Math.sign(p.speed!) * Math.min(157, Math.abs(p.speed!) * 18)
    return <g transform={`translate(${w/2} ${mid+20})`}>
      <Rail left={-177} right={177} y={0} />
      <g {...spot('mv-cart',`v₀ = ${p.speed} m/s`)}><Cart x={0} y={0} roll={0} name="x" color={blue}/></g>
      {!!dx && <Arrow x1={0} x2={dx} y1={-76} y2={-76} width={4} color={blue}/>}
      <path d="M0 0V25" stroke={muted} strokeDasharray="4 4" />
      <text y={49} textAnchor="middle">0 m</text>
      <text x={126} y={49} textAnchor="middle">{zh?'向右为正':'Right is +'}</text>
    </g>
  }
}
