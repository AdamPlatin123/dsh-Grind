/** 随堂题先盖住白板：只接管当前这一题，题卡和它的输入状态始终只有一份。 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

import type { Group, Item } from '../fold.js'
import type { PlayerView } from '../playing.js'
import { useText } from '../text.js'
import { AskCard } from './ask.js'

type AskItem = Extract<Item, { kind: 'ask' }>

export interface AskCoverState {
  readonly item: AskItem | undefined
  readonly covered: boolean
  readonly canCover: boolean
  /** 举手去听回答了，题卡先让开；回来还在，写了一半的也在。 */
  readonly away: boolean
  readonly toggle: () => void
}

/** 题刚出现时按偏好决定要不要盖住；同一题的开关和揭晓都只影响这一题。 */
export function useAskCover({ groups, view, closedBook, plain, talk, shared }: {
  readonly groups: readonly Group[]
  readonly view: PlayerView
  readonly closedBook: boolean
  readonly plain?: boolean | undefined
  readonly talk?: unknown
  readonly shared?: boolean | undefined
}): AskCoverState {
  const open = plain || talk || shared ? undefined : groups.flatMap(({ items }) => items).find((item): item is AskItem => item.kind === 'ask' && item.beat === view.active && item.reply === undefined)
  const key = open === undefined ? undefined : view.beats[view.active]?.key
  const started = useRef<{ readonly key: string; readonly cover: boolean } | null>(null)
  if (open !== undefined && key !== undefined && view.phase === 'asking' && started.current?.key !== key) started.current = { key, cover: closedBook }
  const gated = open !== undefined && key !== undefined && started.current?.key === key && started.current.cover
  const [peekKey, setPeekKey] = useState<string | null>(null)
  const canCover = gated && closedBook && view.phase === 'asking'
  const toggle = (): void => { if (canCover && key !== undefined) setPeekKey((old) => (old === key ? null : key)) }
  return { item: gated ? open : undefined, covered: canCover && peekKey !== key, canCover, away: view.phase !== 'asking', toggle }
}

export function AskCover({ item, covered, canCover, away, onToggle, onReply, scroller }: {
  readonly item: AskItem
  readonly covered: boolean
  readonly canCover: boolean
  readonly away: boolean
  readonly onToggle: () => void
  readonly onReply: (segmentId: string, text: string | null) => Promise<void>
  readonly scroller: RefObject<HTMLDivElement | null>
}): ReactNode {
  const copy = useText()
  const gate = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!covered || !gate.current) return undefined
    const target = gate.current.querySelector<HTMLElement>('.dt2-wb-closed-card .dt2-choice:not(:disabled), .dt2-wb-closed-card textarea:not(:disabled), .dt2-wb-closed-card input:not(:disabled), .dt2-wb-closed-card select:not(:disabled)') ?? gate.current
    target.focus({ preventScroll: true })
    const siblings = [...(scroller.current?.parentElement?.children ?? [])].filter((el) => el !== gate.current && el.tagName !== 'STYLE')
    for (const el of siblings) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true') }
    return () => { for (const el of siblings) { el.removeAttribute('inert'); el.removeAttribute('aria-hidden') } }
  }, [covered, scroller])
  return (
    <div ref={gate} className="dt2-wb-closed" role="dialog" aria-label={copy.askCoverLabel} data-dt2-wb-closed="" data-peek={covered ? undefined : ''} hidden={away} tabIndex={-1}>
      <div className="dt2-wb-closed-card">
        {covered && <p className="dt2-wb-closed-note">{copy.askCoveredNote}</p>}
        <AskCard item={item} peek={canCover ? { covered, onToggle } : undefined} onReply={onReply} />
      </div>
    </div>
  )
}
