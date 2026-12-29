/** 条形图：比几样东西的大小。导师请先猜时，第一根给出来，后面几根自己拖。 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useState } from 'react'

import { barsStep, barsTop } from '../../../model/lecture/guess.js'
import { plainMath } from '../../../model/lecture/ink.js'
import { Line } from '../../ui/words.js'
import { spot } from '../circle/spots.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { follow } from './drag.js'
import { TurnBar, TurnNote, useTrying } from './guess.js'
import type { Turn } from './guess.js'
import { clamp01, ease, useProgress } from './progress.js'

export function BarsCard({ item, player, turn }: { readonly item: Extract<Item, { kind: 'bars' }>; readonly player: LecturePlayer; readonly turn: Turn }): ReactNode {
  const copy = useText()
  const { items, unit = '', label } = item.action
  const p = useProgress(player, item.beat) * items.length
  const [trying, start] = useTrying(turn)
  const [mine, setMine] = useState<readonly (number | null)[]>(() => items.map(({ value }, i) => (i === 0 ? value : null)))
  const most = Math.max(...items.map(({ value }) => value), 1e-9)
  // 问过「先猜吗」的图，猜之前和之后用同一把尺子，看着才公平
  const asked = turn.waiting || turn.guess !== undefined
  const top = asked ? barsTop(item.action) : most
  const step = barsStep(item.action)
  const text = (value: number): string => Number(value.toFixed(2)).toLocaleString('en') + unit
  const set = (index: number, value: number): void => setMine((now) => now.map((one, i) => (i === index ? Number((Math.round(Math.min(top, Math.max(0, value)) / step) * step).toPrecision(12)) : one)))
  const nudge = (index: number) => (event: KeyboardEvent): void => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key]
    if (!by) return
    event.preventDefault()
    event.stopPropagation()
    set(index, (mine[index] ?? 0) + by * step)
  }
  const grab = (index: number) => (event: PointerEvent): void => follow(event, { current: event.currentTarget }, ({ x }) => set(index, x * top), true)

  return (
    <figure className="dt2-wb-bars">
      {label && <figcaption><Line text={label} /></figcaption>}
      {turn.live && trying && <p className="dt2-wb-bars-hint">{copy.dragBars}</p>}
      <ul>
        {items.map((one, i) => {
          const part = asked && i === 0 ? 1 : ease(clamp01(p - i * 0.7))
          const own = turn.waiting && i > 0
          const value = own ? mine[i] ?? null : one.value * part
          const shown = own && value === null ? '?' : text(own ? value! : one.value)
          // 名字、柱子和数字是同一样东西，圈住哪一处都算这一根
          const name = spot(`b${i}`, copy.spots.bar(plainMath(one.label), shown))
          return (
            <li key={i}>
              <span {...name}><Line text={one.label} /></span>
              <span className="dt2-wb-bar-track">
                <i {...name} data-most={!asked && one.value === most ? '' : undefined} data-mine={own ? '' : undefined} style={{ width: `${((value ?? 0) / top) * 100}%` }} />
                <b {...name} style={{ opacity: own ? 1 : part }}>{shown}</b>
                {own && trying && turn.live && (
                  <span className="dt2-wb-bar-room" tabIndex={0} role="slider" aria-label={plainMath(one.label)} aria-valuemin={0} aria-valuemax={top} aria-valuenow={value ?? 0} aria-valuetext={value === null ? '?' : text(value)} onPointerDown={grab(i)} onKeyDown={nudge(i)}>
                    <u style={{ left: `${((value ?? 0) / top) * 100}%` }} />
                  </span>
                )}
                {turn.guess && i > 0 && <span className="dt2-wb-bar-room dt2-wb-bar-was" title={`${copy.mineGuessed} ${text(turn.guess[i]!)}`}><u style={{ left: `${Math.min(100, (turn.guess[i]! / top) * 100)}%` }} /></span>}
              </span>
            </li>
          )
        })}
      </ul>
      <TurnBar invite={item.action.guess} turn={turn} trying={trying} ready={mine.every((one) => one !== null)} touched={mine.some((one, i) => i > 0 && one !== null)} onStart={start} onReset={() => setMine((now) => now.map((one, i) => (i === 0 ? one : null)))} onReveal={() => turn.decide(mine.map((one) => one ?? 0))} />
      {p >= items.length && <TurnNote action={item.action} turn={turn} label={copy.mineGuessed} />}
    </figure>
  )
}
