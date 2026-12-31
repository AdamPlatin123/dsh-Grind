/** 示意图里的实验仪器和导管，照课本的线条画。摆在哪、接在哪由 `model/lecture/ware.ts` 算。 */
import type { ReactNode } from 'react'

import type { ScenePart, Vec } from '../../../model/lecture/scene.js'
import { holdOf, wareScale, wareSpot, wareTurn } from '../../../model/lecture/ware.js'
import type { Ware } from '../../../model/lecture/ware.js'

/** `rim`：玻璃的线。`body`：装东西的那块地方，不写就是把线收拢。`more`：旋塞、刻度这些小东西。 */
interface Shape { readonly rim: string; readonly body?: string; readonly more?: string; readonly solid?: string }
const BULB = 'M-3.3 -15.5L-2.6 -14.9V-1.09A8.5 8.5 0 1 0 2.6 -1.09V'
const marks = (from: number, to: number, count: number, x: number, long: number): string => Array.from({ length: count + 1 }, (_, i) => `M${x} ${(from + ((to - from) * i) / count).toFixed(2)}h${i % 5 === 0 ? long : long * 0.6}`).join('')
const SHAPES: Readonly<Record<Ware, Shape>> = {
  flask: { rim: `${BULB}-14.9L3.3 -15.5` },
  'distilling-flask': { rim: `${BULB}-8.03L13.39 -3.67M14.07 -5.33L2.6 -9.97V-14.9L3.3 -15.5`, body: `${BULB}-8.03L13.39 -3.67L14.07 -5.33L2.6 -9.97V-14.9L3.3 -15.5Z` },
  'conical-flask': { rim: 'M-3 -8L-2.4 -7.5V-4.6L-7.2 6.2Q-8 8 -6 8H6Q8 8 7.2 6.2L2.4 -4.6V-7.5L3 -8' },
  beaker: { rim: 'M-7.8 -7.5L-7 -6.7V6Q-7 7.5 -5.5 7.5H5.5Q7 7.5 7 6V-7.5', more: marks(4, -4, 4, 6.6, -2) },
  'test-tube': { rim: 'M-2.6 -10L-1.9 -9.5V8.1A1.9 1.9 0 0 0 1.9 8.1V-9.5L2.6 -10' },
  bottle: { rim: 'M-3.4 -7.5H-2.6V-5.4Q-5 -4.8 -5 -3V6.3Q-5 7.5 -3.8 7.5H3.8Q5 7.5 5 6.3V-3Q5 -4.8 2.6 -5.4V-7.5H3.4' },
  cylinder: { rim: 'M-3 -11L-2.2 -10.3V9.2H2.2V-11', solid: 'M-4.2 11H4.2L3.2 9.4H-3.2Z', more: marks(7.5, -7.5, 15, 1.9, -2.2) },
  trough: { rim: 'M-14 -5V3.6Q-14 5 -12.6 5H12.6Q14 5 14 3.6V-5' },
  condenser: { rim: 'M-19 -0.9H19M-19 0.9H19M-14 -0.9Q-13.4 -2.9 -12 -2.9H-9.8V-5.9M-8.2 -5.9V-2.9H12Q13.4 -2.9 14 -0.9M14 0.9Q13.4 2.9 12 2.9H9.8V5.9M8.2 5.9V2.9H-12Q-13.4 2.9 -14 0.9',
    body: 'M-14 -0.9Q-13.4 -2.9 -12 -2.9H-9.8V-5.9H-8.2V-2.9H12Q13.4 -2.9 14 -0.9ZM14 0.9Q13.4 2.9 12 2.9H9.8V5.9H8.2V2.9H-12Q-13.4 2.9 -14 0.9Z' },
  adapter: { rim: 'M-3.25 -3.05L0.9 -1.35Q4 0 4.05 3V5.4M-3.95 -1.35L0.2 0.35Q2.3 1.2 2.35 3.4V5.4', body: 'M-3.25 -3.05L0.9 -1.35Q4 0 4.05 3V5.4H2.35V3.4Q2.3 1.2 0.2 0.35L-3.95 -1.35Z' },
  thermometer: { rim: 'M-0.75 11.2V-12.7A0.75 0.75 0 0 1 0.75 -12.7V11.2', more: marks(9, -11, 20, 0.7, -0.9) },
  burner: { rim: 'M-1.7 -1.6H1.7L4.4 1.4Q5 5 3.4 5H-3.4Q-5 5 -4.4 1.4Z', solid: 'M-1.3 -2.6H1.3V-1.4H-1.3Z' },
  burette: { rim: 'M-1.3 -18V11.3L-0.5 13.2V18M1.3 -18V11.3L0.5 13.2V18', body: 'M-1.3 -18H1.3V11.3L0.5 13.2V18H-0.5V13.2L-1.3 11.3Z', solid: 'M-1.1 13.6H1.1V15.2H-1.1ZM1.1 14H2.5V14.8H1.1Z', more: marks(-16, 10, 26, 1.1, -1.3) },
  funnel: { rim: 'M-6 -8L-0.8 -1.2V8L0.8 6.8V-1.2L6 -8', body: 'M-6 -8L-0.8 -1.2V8L0.8 6.8V-1.2L6 -8Z' },
  'separating-funnel': { rim: 'M-1.6 -12V-9.7C-5.8 -7.6 -5.2 -1.6 -0.7 2.8V12L0.7 11V2.8C5.2 -1.6 5.8 -7.6 1.6 -9.7V-12', solid: 'M-1.3 3.6H1.3V5.2H-1.3ZM1.3 4H2.8V4.8H1.3Z' },
  rod: { rim: '', body: 'M-1.1 -8.4Q-1.1 -9 -0.5 -9H0.5Q1.1 -9 1.1 -8.4V8.4Q1.1 9 0.5 9H-0.5Q-1.1 9 -1.1 8.4Z' },
}
/** 液面里冒的泡：放在哪、多大。 */
const BUBBLES = [[-3.4, 0.72, 0.5], [2.6, 0.8, 0.42], [0.4, 0.5, 0.6], [-1.6, 0.3, 0.42], [3.4, 0.38, 0.5], [-4.2, 0.45, 0.36], [1.6, 0.18, 0.4]] as const

/** `corked`：口上要塞个塞子。`boiling`：底下有火。`show`：刚摆上来时的进度。 */
export function WareView({ part, at, px, clip, corked, boiling, show, fill }: { readonly part: ScenePart; readonly at: Vec; readonly px: number; readonly clip: string; readonly corked: boolean; readonly boiling: boolean; readonly show: number; readonly fill: number }): ReactNode {
  const { ware, liquid = 'clear' } = part
  if (!ware) return null
  const { rim, body = `${rim}Z`, more, solid } = SHAPES[ware]
  const [turn, k] = [wareTurn(part), wareScale(part) * px]
  const move = `translate(${at.x} ${at.y}) rotate(${turn}) scale(${k * (0.94 + 0.06 * show)})`
  const hold = holdOf(ware)
  // 瓶子歪着，液面还是平的：先按转过以后的上下两头量，再拿瓶子的形状去裁
  const wide = 60 * k
  const ends = hold && [-1, 1].flatMap((side) => hold.map((y) => wareSpot(part, [side * (ware === 'test-tube' ? 1.9 : ware === 'condenser' ? 14 : 0), y]).y * px))
  const [top, low] = ends ? [Math.min(...ends), Math.max(...ends)] : [0, 0]
  const level = ware === 'condenser' && fill >= 1 ? -wide : low - (low - top) * Math.min(1, fill)
  const jacket = ware === 'condenser' || ware === 'rod'
  const wet = hold !== undefined && fill > 0 && ware !== 'thermometer'
  return (
    <g className="dt2-wb-ware" data-ware={ware}>
      {ware === 'burner' && <g transform={move} className="dt2-wb-ware-flame"><path d="M0 -8C2.6 -5 2.2 -2.8 0 -2.5C-2.2 -2.8 -2.6 -5 0 -8Z" /><path data-inner="" d="M0 -5.6C1.2 -4.2 1 -3 0 -2.8C-1 -3 -1.2 -4.2 0 -5.6Z" /></g>}
      <path className="dt2-wb-ware-body" transform={move} d={body} data-metal={ware === 'rod' ? '' : undefined} />
      {wet && <>
        <clipPath id={clip}><path transform={move} d={body} /></clipPath>
        <g clipPath={`url(#${clip})`} data-liquid={liquid} data-jacket={jacket ? '' : undefined} className="dt2-wb-ware-liquid" transform-origin="0 0">
          <rect x={at.x - wide} y={at.y + level} width={wide * 2} height={wide * 2} />
          {!jacket && ware !== 'burner' && <path d={`M${at.x - wide} ${at.y + level}h${wide * 2}`} />}
          {boiling && BUBBLES.map(([x, up, r], i) => <circle key={i} cx={at.x + x * k} cy={at.y + low - (low - level) * up} r={r * k} />)}
        </g>
      </>}
      {ware === 'thermometer' && <g transform={move} className="dt2-wb-ware-red"><path d={`M0 11.2V${11.2 - 22.7 * fill}`} /><circle cy={12.3} r={1.35} /></g>}
      {more && <path className="dt2-wb-ware-marks" transform={move} d={more} />}
      {rim && <path className="dt2-wb-ware-rim" transform={move} d={rim} />}
      {solid && <path className="dt2-wb-ware-solid" transform={move} d={solid} />}
      {corked && <path className="dt2-wb-ware-cork" transform={`${move} translate(0 ${CORK[ware] ?? 0})`} d="M-3.1 -1.5H3.1L2.3 1.7H-2.3Z" />}
    </g>
  )
}
const CORK: Partial<Record<Ware, number>> = { flask: -15.4, 'distilling-flask': -15.4, 'conical-flask': -7.9, 'test-tube': -9.9, bottle: -7.4 }
/** 口上要不要塞塞子：插了温度计、漏斗，或者有导管从这里出去。敞口的、接着滴定管和牛角管的不塞。 */
export function corkedOf(part: ScenePart, parts: readonly ScenePart[]): boolean {
  if (!part.ware || CORK[part.ware] === undefined || Math.abs(wareTurn(part)) === 180) return false
  return parts.some(({ is, ware, on, from, to, look }) => look !== 'gone' && ((is === 'ware' && (ware === 'thermometer' || ware === 'separating-funnel' || ware === 'funnel') && on?.startsWith(`${part.id}-`))
    || (is === 'pipe' && [from, to].some((end) => end?.startsWith(`${part.id}-`) && !/-arm$/.test(end)))))
}

/** 导管：两道细线夹着空心。盐桥是实心的。`flow` 画一个箭头，气往哪边走。 */
export function Pipe({ route, solid, flow, show, bubbling }: { readonly route: readonly Vec[]; readonly solid: boolean; readonly flow: boolean; readonly show: number; readonly bubbling: boolean }): ReactNode {
  if (route.length < 2) return null
  const bend = 9
  const d = route.map((at, i) => {
    const [before, after] = [route[i - 1], route[i + 1]]
    if (!before) return `M${at.x} ${at.y}`
    if (!after) return `L${at.x} ${at.y}`
    const near = (to: Vec): Vec => { const far = Math.hypot(to.x - at.x, to.y - at.y) || 1; const go = Math.min(bend, far / 2); return { x: at.x + ((to.x - at.x) / far) * go, y: at.y + ((to.y - at.y) / far) * go } }
    const [a, b] = [near(before), near(after)]
    return `L${a.x} ${a.y}Q${at.x} ${at.y} ${b.x} ${b.y}`
  }).join('')
  const longest = route.slice(1).map((to, i) => ({ from: route[i]!, to, far: Math.hypot(to.x - route[i]!.x, to.y - route[i]!.y) })).reduce((a, b) => (b.far > a.far ? b : a))
  const [mid, way] = [{ x: (longest.from.x + longest.to.x) / 2, y: (longest.from.y + longest.to.y) / 2 }, (Math.atan2(longest.to.y - longest.from.y, longest.to.x - longest.from.x) * 180) / Math.PI]
  const end = route.at(-1)!
  return (
    <g className="dt2-wb-ware-pipe" data-solid={solid ? '' : undefined} opacity={show}>
      <path d={d} /><path data-inside="" d={d} />
      {flow && <path data-flow="" transform={`translate(${mid.x} ${mid.y}) rotate(${way})`} d="M-7 -6L7 0L-7 6Z" />}
      {bubbling && [[4, 2, 2.6], [-3, -5, 2], [5, -9, 2.2]].map(([x, y, r], i) => <circle key={i} cx={end.x + x!} cy={end.y + y!} r={r} />)}
    </g>
  )
}
