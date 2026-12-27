/** 目录的小插画有独立构图，笔画按显示宽度 86–108 px 设计。 */
const ink = 'var(--lab-ink)', paper = 'var(--lab-paper)', blue = 'var(--lab-blue)'
const teal = 'var(--lab-accent)', red = 'var(--lab-warm)', ochre = 'var(--lab-ochre)'
const amber = 'var(--lab-amber)', wash = 'var(--lab-wash)'

function Rope() {
  const y = (x: number) => 40 - 27 * Math.cos((x - 34) * Math.PI / 51)
  const d = Array.from({ length: 103 }, (_, i) => `${i ? 'L' : 'M'}${9 + i} ${y(9 + i)}`).join('')
  const twists = []
  for (let x = 10; x <= 110;) {
    const slope = y(x + .5) - y(x - .5)
    twists.push(<g key={x} transform={`translate(${x} ${y(x)}) rotate(${Math.atan(slope) * 180 / Math.PI})`}>
      <path d="M-2.5 3.7Q-2 -1 2.8 -3.8" strokeWidth={1.15} />
      <path d="M-.1 .3Q.7 -1.8 3.4 -2.6" stroke={paper} strokeWidth={1.45} />
    </g>)
    x += 6.1 / Math.hypot(1, slope)
  }
  return <g>
    <path d={d} transform="translate(0 2)" opacity={.13} strokeWidth={12} />
    <path d={d} strokeWidth={11.4} />
    <path d={d} stroke={blue} strokeWidth={8.8} />
    <path d={d} stroke={wash} opacity={.45} strokeWidth={5.7} />
    {twists}
    <g transform={`translate(48 ${y(48)})`} fill={red}>
      <path d="M-4 0Q-6 10 -15 16L-8 16L-7 21Q-1 15 1 5Q1 14 8 18L7 12L11 10L4 1Z"/>
      <path d="M-11 1Q-6 -13 2 -10Q11 -9 11 -2C12 4 4 14 -4 10Q-12 7 -11 1Z"/>
      <path d="M-10 -2Q-4 0 -4 9M-6 -7Q2 -5 2 10M0 -10Q8 -6 8 5" />
      <path d="M-6 -3L-3 0M-1 -7L2 -4M4 -7L6 -5" stroke={paper} />
    </g>
    <path d="M93 45l4 -8M87 41l1 -6M99 49l5 -6" stroke={blue} strokeWidth={2}/>
  </g>
}

function Speaker() {
  return <g transform="rotate(-7 54 42)">
    <path d="M12 32Q7 45 13 58L29 60V29Z" fill={ochre}/>
    <path d="M16 33Q12 44 16 57M21 31Q17 46 21 59M25 33Q22 48 25 57" />
    <path d="M25 31Q45 29 64 12L66 70Q42 57 25 58Q18 44 25 31Z" fill={amber}/>
    <path d="M25 49Q43 51 61 58L64 68Q44 58 25 58Z" fill={ochre} stroke="none" opacity={.65}/>
    <path d="M29 35Q44 34 56 25M31 39L45 35M27 48Q40 49 50 54" stroke={ochre} strokeWidth={1.1}/>
    <path d="M33 51l-3 6M38 52l-3 5M43 53l-3 5M48 55l-3 5M53 57l-3 4" strokeWidth={1.1}/>
    <path d="M62 11C42 15 41 68 63 70C87 73 87 9 62 11Z" fill={ink}/>
    <ellipse cx={64} cy={40} rx={15.3} ry={28.2} fill={wash} />
    <path d="M66 15C44 15 44 65 66 66Q48 40 66 15Z" fill={blue} opacity={.56}/>
    <path d="M68 17C82 28 77 57 68 63M70 22C78 32 74 51 71 54" stroke={blue} strokeWidth={1.15}/>
    <path d="M52 31C71 23 70 55 52 50Q48 40 52 31Z" fill={red}/>
    <path d="M55 34q4 -2 6 2" stroke={paper} strokeWidth={2}/>
    <path d="M86 31Q91 39 86 47M93 25Q104 38 94 53M101 19Q117 37 103 59" stroke={blue} strokeWidth={2.65}/>
  </g>
}

function Forks() {
  return <g>
    <path d="M12 59L104 57L111 62L18 65Z" fill={amber}/>
    <path d="M18 65L111 62V70L18 73Z" fill={amber}/>
    <path d="M12 59L18 65V73L12 67Z" fill={ochre}/>
    <path d="M22 69l15 -1M43 68l21 -.5M48 71l23 -1M82 66h14M100 68l7 -2" stroke={ochre} strokeWidth={1.1}/>
    {[blue,teal].map((color,i)=><g key={i} transform={`translate(${i ? 89 : 32} ${i ? 60 : 61})`}>
      <path d="M-7 0Q-1 -3 7 0" strokeWidth={2.2}/>
      <path d="M-3 0V-13Q-14 -15 -14 -26L-14 -49Q-11 -51 -7 -49V-26C-7 -16 7 -17 7 -26V-50H14V-26Q14 -15 3 -13V0Z" fill={color}/>
      <path d="M-11 -47V-28M10 -47V-29M-1 -12V-4" stroke={paper} strokeWidth={1.25}/>
      <path d="M-12 -23l5 -2M-10 -19l4 -2M-7 -16l3 -2M-2 -8l4 -2" strokeWidth={1.05}/>
      <path d="M-19 -47q-4 8 0 14M18 -47q4 8 0 14" stroke={color} strokeWidth={1.9}/>
      <path d="M22 -51Q34 -35 23 -22" stroke={color} strokeWidth={2.1} transform={i ? 'scale(-1 1)' : undefined}/>
    </g>)}
  </g>
}

function Lens() {
  return <g>
    {/* 黄铜座，玻璃上两道平行的入射光在右边相交。 */}
    <path d="M34 69Q41 65 49 65L51 57H62L64 65Q76 66 79 70L78 73H34Z" fill={ochre}/>
    <path d="M42 69Q54 67 69 69M55 58V65" stroke={amber} strokeWidth={2}/>
    <path d="M51 8Q55 4 62 7Q85 27 63 58Q57 62 51 58Q31 32 51 8Z" fill={amber} />
    <path d="M56 8C37 20 40 48 56 59C76 53 80 17 56 8Z" fill={wash}/>
    <path d="M57 9Q75 30 56 58Q65 57 71 39Q75 20 57 9Z" stroke={blue} strokeWidth={1.1} fill={blue} fillOpacity={.28}/>
    <path d="M53 14Q45 22 47 35M50 39l3 -3M51 44l5 -6" stroke={blue} strokeWidth={1.4}/>
    <path d="M14 20L57 20L110 38M9 45L57 45L110 27" stroke={blue} strokeWidth={2}/>
    <path d="M31 16L38 20L31 24M24 41L31 45L24 49" fill={blue} stroke={blue}/>
    <circle cx={94} cy={32.5} r={4.2} fill={red} />
    <path d="M94 22v-4M99 25l4 -4M94 43v4M88 41l-3 3" stroke={red}/>
  </g>
}

function Electric() {
  return <g>
    <path d="M49 48H60V66L72 69L71 73H35V69L49 65Z" fill={amber}/>
    <path d="M54 49V64M40 69Q51 67 70 70" stroke={ochre} strokeWidth={2}/>
    <path d="M52 55l6 -3M52 59l6 -3M52 63l6 -3" strokeWidth={1}/>
    <g stroke={blue} strokeWidth={1.55}>
      <path d="M30 33H7M13 29l-6 4 6 4M32 23Q18 17 13 9m.2 7L13 9l7 1M38 15l-6 -9M54 11V5M69 15l7 -9"/>
      <path d="M75 23Q98 17 104 9m-7 .5L104 9l-1 7M32 44Q21 48 13 56m6 0h-7l1 -7M38 52l-9 11M70 52l8 11"/>
      <path d="M76 33H111M104 29l7 4 -7 4M76 44Q96 50 101 57m-7 -1l8 1 -1 -7"/>
    </g>
    <path d="M54 14C27 14 26 54 54 54C81 54 80 14 54 14Z" fill={red} strokeWidth={1.9}/>
    <path d="M37 35Q46 53 72 39C65 56 41 58 37 35Z" fill={ink} opacity={.28} stroke="none"/>
    <path d="M40 26q3 -6 9 -7M53 19h2" stroke={paper} strokeWidth={2.6}/>
    <path d="M45 34H63M54 25V43" stroke={paper} strokeWidth={4}/>
    <path d="M44 44l-2 2M48 46l-3 2.5M52 47l-3 3M57 47l-3 4M63 46l-4 5" strokeWidth={1}/>
  </g>
}

function Magnet() {
  return <g transform="rotate(-7 58 40)">
    <path d="M75 11H40C-2 11 -2 72 40 72H78V53H39C21 53 21 32 39 32H75Z" fill={ochre}/>
    <path d="M80 8H40C0 8 -1 66 40 66H80V49H39C22 49 22 26 39 26H80Z" fill={red}/>
    <path d="M13 39C13 55 23 66 40 66H80L76 72H40C25 72 14 63 10 51Z" fill={red}/>
    <path d="M17 53l-4 1M20 57l-5 1M24 60l-5 2M30 64l-7 2M37 66l-6 4M43 66l-4 5M50 66l-4 5M57 66l-4 5" strokeWidth={1.15}/>
    <path d="M16 34Q18 15 39 12H52M17 40l1 3M35 53H53" stroke={paper} strokeWidth={2.2}/>
    {[8,49].map(y=><g key={y} transform={`translate(61 ${y})`}>
      <path d="M0 0H19V18H0Z" fill={wash}/>
      <path d="M0 18H19L14 23H-5Z" fill={ochre}/>
      <path d="M5 14L14 4M10 14l5 -6M4 9l4 -5" stroke={blue} strokeWidth={1.1}/>
    </g>)}
    <path d="M86 15C107 18 106 54 86 58M86 23C97 28 96 46 86 50M89 8C122 16 121 56 88 65" stroke={blue} strokeWidth={1.8}/>
  </g>
}

function Loop() {
  const loop = 'M42 69C16 64 7 52 10 34C15 10 52 3 81 10C115 18 123 53 87 65Q81 67 76 68'
  return <g transform="translate(0 3) scale(1 .96)">
    <path d={loop} strokeWidth={10.5} />
    <path d={loop} stroke={ochre} strokeWidth={7.4}/>
    <path d={loop} stroke={amber} transform="translate(-.6 -1.3)" strokeWidth={2.2}/>
    <path d="M19 25l5 4M23 21l5 4M28 18l4 4M33 15l4 4M93 56l5 5M98 53l5 5M102 49l5 5" strokeWidth={1.1}/>
    {[37,59,81].map((x,i)=><g key={x} transform={`translate(${x} ${i===1 ? 36 : 37})`} stroke={blue}>
      <circle r={7.8}/>
      <circle r={1.8} fill={blue}/>
    </g>)}
    <path d="M49 8L66 1.5L63 8L66 16Z" fill={red}/>
    <path d="M40 61L77 61L77 74H40Z" fill={wash}/>
    <path d="M42 68H47L50 64L55 71L60 64L65 71L69 67H75"/>
  </g>
}

export function WavesPlate({ name }: { name: string }) {
  switch (name) {
    case 'wave': return <Rope />
    case 'sound': return <Speaker />
    case 'interference': return <Forks />
    case 'lens': return <Lens />
    case 'field': return <Electric />
    case 'magnetic': return <Magnet />
    case 'induction': return <Loop />
    default: return null
  }
}
