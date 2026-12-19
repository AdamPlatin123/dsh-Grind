/**
 * 完整大纲卡片主体：供方案 D（`conversation.chat.node`）与 `tool.call.toolview` 退路共用。
 *
 * - 写好时显示版本、作者、规模、总时长和提示数，并提供「在白板查看」按钮；
 *   起草中和没通过检查各显示一句话，不显示英文错误原文。
 * - 挂载或版本到达时刷新白板缓存，让白板立刻同步最新版本。
 */
import type { ReactNode } from 'react'
import { useEffect } from 'react'

import { refreshGoal } from '../data.js'
import { STYLES } from '../styles.js'
import type { Copy } from '../text.js'
import { countLabel, durationLabel, outlineCountsLabel, useText } from '../text.js'
import type { BlueprintCard } from './toolview-helpers.js'

export interface BlueprintCardBodyProps {
  readonly sessionId: string | undefined
  readonly source: 'turn-row' | 'toolview'
  readonly phase: string
  readonly card: BlueprintCard
  readonly onOpenBoard?: (() => void) | undefined
}

export function blueprintCountsText(copy: Copy, card: BlueprintCard): string | undefined {
  const { moduleCount, lessonCount } = card
  return moduleCount !== undefined && moduleCount > 0 && lessonCount !== undefined
    ? outlineCountsLabel(copy, moduleCount, lessonCount)
    : undefined
}

/** 完整大纲卡片（供 `conversation.chat.node` 主路径与 `tool.call.toolview` 退路共用）。 */
export function BlueprintCardBody(props: BlueprintCardBodyProps): ReactNode {
  const copy = useText()
  const { sessionId, source, phase, card, onOpenBoard } = props
  const rev = card.state === 'saved' ? card.rev : undefined

  useEffect(() => {
    if (sessionId) void refreshGoal(sessionId)
  }, [sessionId, phase, rev])

  const counts = blueprintCountsText(copy, card)
  const frame = (body: ReactNode): ReactNode => (
    <div
      className="dt2-toolcard dt2-bp-card"
      data-dt2-blueprint-source={source}
      {...(source === 'toolview' ? { 'data-dt2-toolview': 'tutor_blueprint' } : {})}
      data-dt2-tool-phase={phase}
      data-dt2-blueprint-card={card.state}
      data-dt2-rev={rev}
    >
      <style>{STYLES}</style>
      {body}
    </div>
  )

  if (card.state !== 'saved') {
    const drafting = card.state === 'drafting'
    return frame(
      <p className={drafting ? 'dt2-line dt2-pulse' : 'dt2-line'} role="status">
        {drafting ? copy.bpCardDrafting : copy.bpCardFailed}
        {drafting && counts !== undefined && <span className="dt2-muted dt2-mono"> · {counts}</span>}
      </p>,
    )
  }

  const title = [
    `${card.fallback ? copy.author_fallback : copy.bpCardDraft} v${card.rev}`,
    ...(counts === undefined ? [] : [counts]),
    ...(card.totalMinutes === undefined ? [] : [durationLabel(copy, card.totalMinutes, true)]),
    ...(card.warningCount ? [countLabel(copy.countNotes, card.warningCount)] : []),
  ].join(' · ')
  return frame(
    <>
      <p className="dt2-bp-title" data-dt2-blueprint-title="">{title}</p>
      <p className="dt2-muted">{copy.bpCardNote}</p>
      {onOpenBoard && (
        <button type="button" className="dt2-btn-link" data-dt2-action="open-board" onClick={onOpenBoard}>
          {copy.viewOnBoard}
        </button>
      )}
    </>,
  )
}
