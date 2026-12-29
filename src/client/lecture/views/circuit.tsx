/** 电路：合上开关，灯按算出来的亮度亮。能先猜每个灯多亮；讲完以后灯泡能拧下来，开关能断开，串联并联能换。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useId, useState } from 'react'

import { circuitStart, levelOf, solve } from '../../../model/lecture/circuit.js'
import type { CircuitState } from '../../../model/lecture/circuit.js'
import { plainMath } from '../../../model/lecture/ink.js'
import { Label } from '../../ui/label.js'
import { adjusted } from '../../../model/lecture/live.js'
import type { CircuitAction, Wiring } from '../../../model/lecture/types.js'
import { spot } from '../circle/spots.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { TurnBar, TurnNote, useTrying } from './guess.js'
import type { Turn } from './guess.js'
import { LiveNote, ownMark, useOwn } from './live.js'
import { clamp01, ease, useProgress } from './progress.js'

const FIRST = 112
const RUNG = 104
/** 眼睛看亮度不是按功率来的：四分之一的功率，看着大约有一半亮。 */
const glowOf = (share: number): number => Math.min(1, share ** 0.5)
const amps = (value: number): string => `${value === 0 ? 0 : value.toFixed(value < 0.1 ? 3 : 2)} A`

/** 一段电线；`flow` 是流过它的电流，有电流就有一串小点往前走，电流大就走得快。 */
function Wire({ d, flow, full }: { readonly d: string; readonly flow: number; readonly full: number }): ReactNode {
  const { spots } = useText()
  return <><path className="dt2-wb-wire" {...spot(`w${d.replace(/[^\d.]+/g, '-')}`, spots.wire, 'line')} d={d} />{flow > 0 && <path className="dt2-wb-flow" d={d} style={{ animationDuration: `${Math.min(4, Math.max(0.09, (18 / 64) * (full / flow))).toFixed(3)}s` }} />}</>
}

function Bulb({ x, y, glow, out, mine, unknown, halo, name, children }: { readonly name: Record<string, string>; readonly x: number; readonly y: number; readonly glow: number; readonly out: boolean; readonly mine: boolean; readonly unknown: boolean; readonly halo: string; readonly children?: ReactNode }): ReactNode {
  return (
    <g transform={`translate(${x} ${y})`} data-mine={mine ? '' : undefined}>
      <g className="dt2-wb-bulb" data-out={out ? '' : undefined}>
        <circle cy={-37} r={54} fill={`url(#${halo})`} opacity={glow} className="dt2-wb-halo" />
        <path className="dt2-wb-glass" {...name} d="M-8.5 -11C-8.5 -19 -21 -23 -21 -38A21 21 0 1 1 21 -38C21 -23 8.5 -19 8.5 -11Z" />
        <path className="dt2-wb-lit" style={{ opacity: glow }} d="M-8.5 -11C-8.5 -19 -21 -23 -21 -38A21 21 0 1 1 21 -38C21 -23 8.5 -19 8.5 -11Z" />
        <path className="dt2-wb-filament" d="M-5 -12L-8 -35L-4 -41L0 -34L4 -41L8 -35L5 -12" />
        <path className="dt2-wb-screw" d="M-8.5 -11h17v4h-17zM-7.5 -7h15v4h-15zM-6 -3h12v3h-12z" />
        {unknown && <text className="dt2-wb-unknown" y={-34}>?</text>}
      </g>
      <path className="dt2-wb-socket" d="M-17 -7h8v7h18v-7h8v12a4 4 0 0 1 -4 4h-26a4 4 0 0 1 -4 -4z" />
      {children}
    </g>
  )
}

export function CircuitCard({ item, player, width, turn }: { readonly item: Extract<Item, { kind: 'circuit' }>; readonly player: LecturePlayer; readonly width: number; readonly turn: Turn }): ReactNode {
  const { live, ...copy } = useText()
  const { action, moves } = item
  const { ohms } = action
  const halo = useId().replace(/:/g, '')
  const drawn = useProgress(player, item.beat)
  const [trying, start] = useTrying(turn)
  const [mine, setMine] = useState<readonly (0 | 1 | 2 | null)[]>(() => ohms.map((_, i) => (action.out?.includes(i + 1) ? 0 : null)))
  const [own, change, reset] = useOwn<CircuitState>(moves.length)
  const now = circuitStart(moves.reduce<CircuitAction>((state, move) => adjusted(state, move.action), action))
  const state: CircuitState = { ...now, ...own }
  const settled = drawn === 1 && !turn.waiting
  // 先画好线路，再合上开关，灯才亮
  const closed = state.closed && !turn.waiting && drawn > 0.35
  const lit = ease(clamp01(drawn * 1.8 - 0.75))
  const { lamps, total } = solve(ohms, { ...state, closed })
  const full = action.volts / Math.min(...ohms)

  const W = Math.min(width, 520)
  const [L, R] = [30, W - 30]
  const row = state.wiring === 'series'
  const rungs = row ? 1 : ohms.length
  const yOf = (i: number): number => FIRST + (row ? 0 : i * RUNG)
  const xOf = (i: number): number => (row ? L + ((R - L) * (i + 1)) / (ohms.length + 1) : W / 2)
  const floor = yOf(rungs - 1) + 92
  const H = floor + 36
  const [bat, gate] = [W * 0.36, W * 0.72]
  const low = yOf(rungs - 1)
  /** 第 i 根横线以上的灯一共要多少电流。 */
  const above = (i: number): number => lamps.slice(0, i + 1).reduce((sum, lamp) => sum + lamp.amps, 0)
  const isOut = (i: number): boolean => state.out.includes(i + 1)
  const same = ohms.every((one) => one === ohms[0])
  /** 一排灯挤在一起时，电流另起一行写。 */
  const tight = row && (ohms.length > 2 || !same)

  const press = (act: () => void) => ({ role: 'button', tabIndex: 0, onClick: act, onKeyDown: (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); act() } } })
  const twist = (i: number): void => change({ out: isOut(i) ? state.out.filter((one) => one !== i + 1) : [...state.out, i + 1] })
  const title = plainMath(action.label ?? live.circuitName)

  return (
    <div className="dt2-wb-figure dt2-wb-live" data-live={settled ? '' : undefined} {...ownMark(state, now)}>
      <svg className="dt2-wb-paper" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={title}>
        <defs><radialGradient id={halo}><stop offset="0.25" stopColor="#ffd23f" stopOpacity="0.75" /><stop offset="1" stopColor="#ffd23f" stopOpacity="0" /></radialGradient></defs>
        <text className="dt2-wb-live-title" x={18} y={27}><Label text={title} /></text>
        <g opacity={turn.waiting ? 1 : clamp01(drawn * 5)}>
          <Wire full={full} flow={total} d={`M${bat - 48} ${floor}H${L}V${low}`} />
          <Wire full={full} flow={total} d={`M${R} ${low}V${floor}H${gate + 22}`} />
          <Wire full={full} flow={total} d={`M${gate - 22} ${floor}H${bat + 48}`} />
          {row ? <Wire full={full} flow={total} d={`M${L} ${low}H${R}`} /> : ohms.map((_, i) => (
            <g key={i}>
              <Wire full={full} flow={lamps[i]!.amps} d={`M${L} ${yOf(i)}H${R}`} />
              {i < rungs - 1 && <><Wire full={full} flow={above(i)} d={`M${L} ${yOf(i + 1)}V${yOf(i)}`} /><Wire full={full} flow={above(i)} d={`M${R} ${yOf(i)}V${yOf(i + 1)}`} /></>}
            </g>
          ))}
          <g className="dt2-wb-battery" {...spot('battery', copy.spots.battery(`${state.volts} V`))} transform={`translate(${bat} ${floor})`}>
            <rect x={-46} y={-17} width={92} height={34} rx={8} /><path d="M-38 -17h20v34h-20a8 8 0 0 1 -8 -8v-18a8 8 0 0 1 8 -8z" />
            <text x={-32} y={5}>+</text><text x={35} y={4}>−</text><text className="dt2-wb-volts" x={5} y={5}>{state.volts} V</text>
          </g>
          <g className="dt2-wb-switch" {...spot('gate', copy.spots.gate(closed))} transform={`translate(${gate} ${floor})`} data-closed={closed ? '' : undefined}><path d="M-22 0L20 0" /><circle cx={-22} r={5} /><circle cx={22} r={5} /></g>
          {ohms.map((ohm, i) => {
            const lamp = lamps[i]!
            const guessing = turn.waiting
            const drew = turn.guess?.[i]
            const [tx, ty, anchor] = row ? [0, 28, 'middle'] as const : [28, 24, 'start'] as const
            const state = isOut(i) ? copy.spots.out : guessing || lit < 1 ? '?' : amps(lamp.amps)
            const name = spot(`b${i}`, copy.spots.lamp(`${live.lamp(i + 1)}${same ? '' : ` · ${ohm} Ω`}`, state))
            return (
              <Bulb key={i} name={name} x={xOf(i)} y={yOf(i)} halo={halo} out={isOut(i)} mine={guessing} unknown={guessing && mine[i] === null} glow={guessing ? (mine[i] ?? 0) / 2 : glowOf(lamp.share) * lit}>
                <text className="dt2-wb-lamp-name" {...name} x={tx} y={ty} textAnchor={anchor}>{live.lamp(i + 1)}{same ? '' : ` · ${ohm} Ω`}{!guessing && lit === 1 ? <tspan className="dt2-wb-amps" x={tight ? tx : undefined} dy={tight ? 17 : undefined}> {amps(lamp.amps)}</tspan> : ''}</text>
                {drew !== undefined && lit === 1 && !isOut(i) && drew !== levelOf(solve(ohms, circuitStart(action)).lamps[i]!) && moves.length === 0 && !reset && <text className="dt2-wb-mine-label" x={tx} y={ty + (tight ? 35 : 18)} textAnchor={anchor}>{live.mineLevel(live.levels[drew]!)}</text>}
                {settled && <rect className="dt2-wb-press" x={-26} y={-66} width={52} height={76} rx={14} data-dt2-wb-bulb={i + 1} aria-pressed={isOut(i)} aria-label={isOut(i) ? live.screwIn(i + 1) : live.unscrew(i + 1)} {...press(() => twist(i))} />}
              </Bulb>
            )
          })}
          {settled && <rect className="dt2-wb-press" x={gate - 32} y={floor - 28} width={64} height={42} rx={14} data-dt2-wb-gate="" aria-pressed={state.closed} aria-label={live.switch} {...press(() => change({ closed: !state.closed }))} />}
        </g>
      </svg>
      <TurnBar invite={action.guess} turn={turn} trying={trying} ready={mine.every((one) => one !== null)} touched={mine.some((one, i) => one !== null && !action.out?.includes(i + 1))} onStart={start} onReset={() => setMine((now) => now.map((_, i) => (action.out?.includes(i + 1) ? 0 : null)))} onReveal={() => turn.decide(mine.map((one) => one ?? 0))}>
        <div className="dt2-wb-levels">
          <p>{live.comparedTo}</p>
          {ohms.map((_, i) => !action.out?.includes(i + 1) && (
            <div key={i} role="radiogroup" aria-label={live.lamp(i + 1)}>
              <b>{live.lamp(i + 1)}</b>
              {live.levels.map((level, at) => <button key={at} type="button" role="radio" aria-checked={mine[i] === at} data-dt2-wb-level={`${i + 1}-${at}`} onClick={() => setMine((now) => now.map((one, j) => (j === i ? at as 0 | 1 | 2 : one)))}>{level}</button>)}
            </div>
          ))}
        </div>
      </TurnBar>
      {settled && moves.length === 0 && !reset && <TurnNote action={action} turn={turn} label={copy.mineGuessed} />}
      {settled && (
        <div className="dt2-wb-play">
          {ohms.length > 1 && <span className="dt2-wb-shows">{(['series', 'parallel'] as Wiring[]).map((wiring) => <button key={wiring} type="button" className="dt2-wb-show" aria-pressed={state.wiring === wiring} data-dt2-wb-wiring={wiring} onClick={() => change({ wiring })}>{live.wirings[wiring]}</button>)}</span>}
          <span className="dt2-wb-knobs"><label><span>{live.battery}</span><input type="range" min={1} max={Math.max(12, action.volts)} step={0.5} value={state.volts} onChange={(event) => change({ volts: Number(event.target.value) })} /><b>{state.volts} V</b></label></span>
          <span>{live.circuitHint}</span>
          {reset && <button type="button" className="dt2-btn-link" onClick={reset}>{copy.dragReset}</button>}
        </div>
      )}
      {settled && <LiveNote>{live.circuitNote}</LiveNote>}
    </div>
  )
}
