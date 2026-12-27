import { Skin } from '../experiment/art.js'
/** 圆轨道和光电效应。地球/轨道半径按比例，仪器与箭头只示意；光子的个数只表示相对通量。 */
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { emission, orbit } from '../../../model/lecture/physics/extra.js'
import { decimal } from '../../../model/lecture/physics/registry.js'
import { spot } from '../circle/spots.js'
import { Arrow } from './marks.js'
import { Drag } from './drag.js'
import { Mark, amber, blue, ink, line, many, muted, num, ochre, paper, teal, warm, wash } from './mechanics-art.js'

const turn = 2 * Math.PI
/** 地球仪。所有经线、海岸和排线都裁到球面内，调整高度只缩放地球，不变形。 */
function Globe({ uid, r }: { uid: string; r: number }) {
  return <g transform={`scale(${r / 100})`}>
    <defs>
      <clipPath id={`${uid}globe`}><circle r={100} /></clipPath>
      <pattern id={`${uid}shade`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M1 0v6" stroke={ink} strokeWidth="1.6" opacity=".4"/>
      </pattern>
    </defs>
    <circle r="104" stroke={blue} strokeOpacity=".27" fill={paper} strokeWidth="1.4"/>
    <circle r="100" fill={blue} fillOpacity=".82" />
    <g clipPath={`url(#${uid}globe)`}>
      <g transform="rotate(-16)" stroke={paper} fill="none" opacity=".35" strokeWidth=".9">
        <ellipse rx="32" ry="100"/><ellipse rx="72" ry="100"/><path d="M0 -100V100M-101 -36Q-20 0 101 -36M-101 13Q0 54 100 13M-92 51Q-15 83 92 51M-79 -71Q-20 -44 85 -70"/>
      </g>
      <g stroke={blue} strokeWidth="1.5" fill={paper}>
        <path d="M-34 -102L-9 -91L4 -96L5 -88L-19 -80L-27 -69L-23 -64L-17 -70L-8 -65L-11 -57L-22 -52L-26 -57L-29 -50L-46 -43L-45 -39L-38 -37L-45 -30L-56 -30L-53 -23L-49 -20L-39 -25L-32 -30L-25 -29L-21 -21L-19 -23L-21 -32L-13 -29L-13 -23L-5 -20L-7 -15L7 -15L13 -6L19 1L30 -8L24 -14L18 -16L21 -20L33 -17L37 -2L44 5L53 -9L58 -7L62 5L67 9L66 2L73 -2L76 -12L68 -16L78 -17L85 -24L80 -35L84 -45L91 -44L96 -58L76 -90L46 -100Z"/>
        <path d="M-50 -16L-32 -20L-24 -14L-17 -12L-8 -13L0 -4L5 7L16 9L24 7L19 15L8 24L4 39L-1 43L-4 50L-16 62L-22 60L-25 42L-30 34L-28 21L-39 15L-48 17L-58 10L-62 -1L-58 -10Z"/>
        <path d="M9 42L14 32L17 31L16 42L11 48L8 47Z M-54 -50L-49 -54L-47 -44L-52 -41Z M-61 -49L-58 -53L-55 -49L-60 -44Z M45 10l3 4 -3 2Z M86 -19L92 -25L93 -32L96 -29L94 -22L89 -18Z"/>
        <path d="M62 11L75 19L73 23L64 17Z M74 26L86 27L90 32L77 31Z M79 15L87 10L90 19L83 22Z M70 47L80 40L84 34L89 40L92 37L103 59L87 74L81 64L75 58L67 59Z"/>
        <path d="M-96 -69L-79 -61L-73 -65L-67 -75L-52 -90L-62 -95Z M-112 7L-94 11L-83 22L-84 32L-95 44L-95 60L-107 45Z M-69 92L-34 80L-23 85L-16 82L12 88L38 81L49 85L87 94L27 103L-40 104Z"/>
      </g>
      <path d="M-89 -64Q-80 -80 -48 -80Q66 -74 67 10Q65 87 -31 103L120 111V-111Z" fill={blue} opacity=".15"/>
      <path d="M65 -84Q130 36 -30 108L114 114V-88Z" fill={`url(#${uid}shade)`} />
      <path d="M-91 -15Q-85 -49 -58 -67M-52 -72L-47 -75" stroke="white" opacity=".86" strokeWidth="3.6" fill="none"/>
    </g>
    <circle r={100} fill="none" stroke={ink} strokeWidth={1.9}/>
  </g>
}

function Craft() {
  return <g stroke={ink} strokeWidth={1.4}>
    <Skin name="physics/satellite" x={-28.56} y={-6} w={57.12} h={12}>
      <path d="M-14 0H16" strokeWidth={4} />
      {[-1, 1].map(s => <g key={s} transform={`scale(${s} 1)`}>
        <rect x={10} y={-5} width={17} height={10} rx={1} fill={blue} />
        <path d="M15 -4V4M21 -4V4M11 0H26" stroke={paper} strokeWidth={1} opacity=".76" />
      </g>)}
      <rect x={-7} y={-9} width={14} height={17} rx={2} fill={paper} />
      <path d="M-6 -8H6V3H-6Z" fill={amber} stroke="none" />
      <path d="M-5 -2L3 -8M-2 2L6 -4M0 7v4" stroke={ochre} />
      <path d="M-7 12Q0 4 7 12Z" fill={paper} />
      <circle cy={15} r={1.4} fill={ink}/>
    </Skin>
  </g>
}

export function Satellite({ p, t, zh, compact, uid }: SceneProps) {
  const { radius, period, speed, a } = orbit(p)
  const r = 118, earth = r * 6371 / radius, angle = -turn * t / period
  const x = r * Math.cos(angle), y = r * Math.sin(angle)
  const periodText = `${num(period / 60)} min`
  const tangent = zh ? '速度沿切线' : 'Tangential velocity'
  const inward = zh ? '引力指向地心' : 'Gravity points inward'
  return <g>
    <g transform={compact ? 'translate(200 174)' : 'translate(176 160)'}>
      <circle r={r} fill="none" stroke={muted} strokeWidth={1.65} strokeDasharray="4 5"/>
      <circle r={r - 3} fill="none" stroke={line} strokeWidth={0.7}/>
      <Globe uid={uid} r={earth} />
      <path d={`M0 0 L${x} ${y}`} stroke={paper} strokeWidth={3}/>
      <path d={`M0 0 L${x} ${y}`} stroke={ink} strokeDasharray="4 5" strokeWidth={1.4}/>
      <circle r={4} fill={ink} stroke={paper} strokeWidth={1.5} {...spot('lab-centre', zh ? '地心' : 'Earth’s centre')}/>
      <g transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI})`}>
        <path d="M0 -69V0H-72" stroke={paper} strokeWidth={8} fill="none" />
        <g {...spot('lab-speed', `${tangent} · ${num(speed)} km/s`)}><Arrow x1={0} y1={-8} x2={0} y2={-70} color={blue} width={4} /></g>
        <g {...spot('lab-gravity', `${inward} · a = ${num(a)} m/s²`)}><Arrow x1={-7} y1={0} x2={-74} y2={0} color={warm} width={4} /></g>
        <g {...spot('lab-craft', `${zh ? '卫星' : 'Satellite'} · r = ${radius} km, T = ${periodText}`)}><Craft /></g>
      </g>
      <Drag cx={x} cy={y} control="time" label={zh ? '卫星运行时间' : 'Time in orbit'} value={(u, v) => ((turn - Math.atan2(v, u)) % turn) * period / turn} />
    </g>
    <g transform={compact ? 'translate(200 24)' : 'translate(473 56)'} textAnchor="middle">
      <g data-detail=""><Mark x={0} y={0} width={195}>T = {periodText}</Mark></g>
      <text data-detail="" y={compact ? 307 : 41} fill={muted}>r = {radius} km</text>
      {[{ label: tangent, c: blue, value: `v = ${num(speed)} km/s` },
        { label: inward, c: warm, value: `a = ${num(a)} m/s²` }].map(({ label, c, value }, i) => {
        const dx = compact ? -98 + i * 196 : 0
        const dy = compact ? 342 : 93 + i * 68
        return <g key={label} transform={`translate(${dx} ${dy})`} fill={c} fontWeight={600}>
          <text fontSize={compact ? 16 : 18}>{label}</text>
          {!compact && <text data-detail="" y={26} fill={ink} fontSize={18}>{value}</text>}
        </g>
      })}
      <text fontSize={16} y={compact ? 369 : 231} fill={muted}>{zh ? '箭头只标方向，图随轨道缩放' : 'Directions only · view fits orbit'}</text>
    </g>
  </g>
}

/** 沿同一条入射路径发光。超过门槛时才画电子；剩余能量决定示意速度。 */
function Lamp() {
  return <g stroke={ink} strokeWidth={1.8}>
    <path d="M-65 -9Q-73 1 -65 9H-55V-9Z" fill={muted}/>
    <path d="M-59 -12H-31Q-22 -12 -12 -19H-3V19H-12Q-24 12 -31 12H-59Z" fill={wash}/>
    <path d="M-58 6L-31 6Q-21 5 -9 11V18Q-24 12 -31 11H-58Z" fill={blue} opacity=".34" stroke="none"/>
    <path d="M-49 -7V8M-44 -7V8M-39 -7V8" stroke={muted} strokeWidth={1.4}/>
    <ellipse rx={6} ry={19} fill={amber}/>
    <path d="M-2 -13Q-5 -2 -2 9" stroke="white" strokeWidth={2.5} fill="none"/>
    <path d="M-13 -18V18" stroke={ink} strokeWidth={2} />
  </g>
}
export function Photons({ p, t, zh, rulers, compact }: SceneProps) {
  const { energy, photon, digits } = emission(p)
  const yes = energy >= 0, flux = p.flux!, work = p.work!
  const status = yes ? (zh ? '有电子逸出' : 'Electrons escape') : (zh ? '没有电子逸出' : 'No emission')
  const hit = compact ? 197 : 202, top = compact ? 203 : 211
  const bound = Math.ceil(Math.max(6, photon, rulers?.find(c => c.key === 'work')?.max ?? work))
  const energyX = compact ? 22 : 408, energyY = compact ? 326 : 161
  const span = compact ? 342 : 191, step = span / bound
  const beam = decimal(photon, digits)
  return <g>
    <g transform={`translate(${hit} ${top})`}>
      <path d="M-118 10L-125 0H104L119 10V53H-118Z" fill={wash} stroke={ink} strokeWidth={2} />
      <path d="M-125 0L-115 -8H112L119 0Z" fill={paper} stroke={ink} strokeWidth={2}/>
      <path d="M-117 41L118 41V53L-117 53Z" fill={line} />
      <path d="M-118 46L117 46" stroke={ink} opacity=".35" strokeWidth={1.5}/>
      <g {...spot('lab-metal', `${zh ? '金属表面' : 'Metal surface'} W = ${work} eV`)}>
        {many(9, i => <g key={i} transform={`translate(${-97 + 24 * i} 20)`}>
          <circle r={8} stroke={muted} strokeWidth={1.4} fill={paper} />
          <path d="M-3 0H3" stroke={ink} strokeWidth={1.7} />
        </g>)}
        <text y={compact ? 76 : 78} textAnchor="middle" fill={muted}>{zh ? '金属表面' : 'Metal surface'}</text>
      </g>
      <path d="M-122 -130L0 -7" fill="none" stroke={blue} strokeWidth={1.6} opacity=".5" strokeDasharray="3 6"/>
      <g transform="translate(-122 -130) rotate(45)" {...spot('lab-light', `λ = ${p.wavelength} nm, E = ${beam} eV`)}><Lamp /></g>
      {many(flux * 2, i => {
        const u = (t / 2 + (i + 0.12) / flux) % 2
        if (u >= 1) {
          if (!yes) return null
          const v = (u - 1) * Math.sqrt(energy)
          const alpha = Math.min(1, (2 - u) * 8, Math.max(0, (1.46 - v) * 5))
          return <g key={i} opacity={alpha} transform={`translate(${v * 112} ${-15 - v * 112})`}>
            <path d="M-15 16L-9 10M-17 11L-12 6" stroke={teal} strokeWidth={1.3} />
            <circle r={9.5} stroke={ink} strokeWidth={1.4} fill={teal} />
            <path d="M-4 0H4" stroke={paper} strokeWidth={2.5}/>
          </g>
        }
        return <g key={i} transform={`translate(${-122 + 122 * u} ${-130 + 123 * u}) rotate(45)`} opacity={Math.min(1, u * 8)}>
          <path d="M-24 0Q-21 -12 -18 0T-12 0T-6 0T0 0" stroke={blue} strokeWidth={3} fill="none"/>
          <circle r={3} fill={blue}/>
        </g>
      })}
      <g transform="translate(-1 -8)" opacity={Math.max(0, 1 - (t / 2 * flux + 0.12) % 1 * 5)}>
        <path d="M-25 0l-12 -3M26 0L37 -4M-6 -22l-1 -12" stroke={ochre} strokeWidth={2.5} />
        <circle r={12} fill={amber} />
      </g>
    </g>
    <Mark x={compact ? 234 : 509} y={compact ? 30 : 53} width={166}>{status}</Mark>
    <g transform={`translate(${energyX} ${energyY})`}>
      <path d={`M0 0h${span}`} stroke={muted} strokeWidth={1.5}/>
      {many(bound+1,i => <path key={i} d={`M${step * i} 0v5`} stroke={muted} strokeWidth={1.2} />)}
      <g {...spot('lab-photon', `${zh ? '光子能量' : 'Photon energy'} E = ${beam} eV`)}>
        <path d={`M0 -8H${step * photon}`} stroke={blue} strokeWidth={9} strokeLinecap="butt" />
        <text x={compact ? 0 : span / 2} y={compact ? -17 : -37} textAnchor={compact ? 'start' : 'middle'} fill={blue} fontWeight={600}>E<tspan data-detail=""> = {beam} eV</tspan></text>
      </g>
      <g {...spot('lab-work', `${zh ? '逸出功' : 'Work function'} W = ${work} eV`)}>
        <path d={`M${step * work} -17v35`} stroke={warm} strokeWidth={2.5}/>
        <circle cx={step * work} cy={18} r={5.5} fill={warm} stroke={paper} strokeWidth={1.4}/>
        <text x={compact ? span : span / 2} y={compact ? 42 : 52} textAnchor={compact ? 'end' : 'middle'} fill={warm} fontWeight={600}>W<tspan data-detail=""> = {work} eV</tspan></text>
      </g>
      <Drag cx={step * work} cy={18} control="work" value={x => x / step}/>
      <text y={compact ? 65 : 123} x={compact ? 171 : span / 2} textAnchor="middle" fill={muted}>{zh ? '运动示意' : 'Schematic motion'}</text>
    </g>
  </g>
}
