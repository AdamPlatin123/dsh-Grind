/**
 * 方案 D：把 `tutor_blueprint` 大纲卡片注册成 `groupTree: 'turn'` 的独立对话行（`dtutor-blueprint`），
 * 回合结束后不被宿主收进「已完成，用时 N 秒 → 调用工具」折叠，学习者不用展开就能看到并打开白板。
 *
 * - 复用 `turn-row.ts` 的 `uiConversation` 可选挂接与事件匹配机制；
 * - 校验失败的调用隐藏对话行（避免重试过程在对话流里残留失败卡），折叠内 toolview 仍保留失败说明；
 * - 拿不到 `uiConversation` 时 `useBlueprintRowActive()` 保持 `false`，由 `tool.call.toolview` 退回渲染完整卡片。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'

import type { ConversationNodeDefinition } from '../host-types.js'
import { BlueprintCardBody } from './blueprint-card.js'
import type { BlueprintCard } from './toolview-helpers.js'
import { asRecord, readBlueprintCard, tryJsonObject } from './toolview-helpers.js'
import {
  buildTurnRowViewNode,
  createActiveFlag,
  extractToolResultJson,
  isToolResultError,
  isToolResultUpdate,
  matchToolCallEvent,
  mountTurnRow,
  readEventSeq,
} from './turn-row.js'

export { BlueprintCardBody } from './blueprint-card.js'
export type { BlueprintCardBodyProps } from './blueprint-card.js'

export const BLUEPRINT_ROW_KIND = 'dtutor-blueprint'

const activeFlag = createActiveFlag()
export const setBlueprintRowActive = activeFlag.set
export const useBlueprintRowActive = activeFlag.useActive

export interface BlueprintRowState {
  readonly callId: string
  readonly phase: 'start' | 'result'
  readonly anchorSeq: number
  readonly failed?: boolean
  readonly card: BlueprintCard
}

/** 照 `tutorQuestionDefinition` 注册 `tutor_blueprint` 的 turn 级对话行。 */
export const tutorBlueprintDefinition: ConversationNodeDefinition<BlueprintRowState> = {
  kind: BLUEPRINT_ROW_KIND,
  target: 'chat',
  match: (event) => matchToolCallEvent(event, 'tutor_blueprint'),
  start: (context, match) => {
    const data = asRecord(match.event.data)
    const args =
      tryJsonObject(data?.arguments) ??
      tryJsonObject(asRecord(data?.presentation)?.rawInput ?? data?.rawInput)
    return {
      callId: context.id,
      phase: 'start',
      anchorSeq: readEventSeq(match.event),
      card: readBlueprintCard('start', args, undefined),
    }
  },
  update: (context, match) => {
    if (!isToolResultUpdate(match.event)) return context.state
    const result = extractToolResultJson(match.event)
    const parsedCard = readBlueprintCard('result', undefined, result)
    const failed = isToolResultError(match.event, result) || parsedCard.state !== 'saved'
    const nextSeq = readEventSeq(match.event)
    const anchorSeq = nextSeq > 0 ? nextSeq : context.state.anchorSeq
    return {
      callId: context.state.callId,
      phase: 'result',
      anchorSeq,
      ...(failed ? { failed: true } : {}),
      card: failed ? { state: 'failed' } : parsedCard,
    }
  },
  buildViewNode: (context) => buildTurnRowViewNode(BLUEPRINT_ROW_KIND, context),
}

function readRowCard(data: Record<string, unknown> | undefined): BlueprintCard {
  const phase = data?.phase === 'result' ? 'result' : 'start'
  const raw = asRecord(data?.card)
  if (!raw) return { state: phase === 'result' ? 'failed' : 'drafting' }
  if (raw.state === 'saved') {
    return readBlueprintCard('result', undefined, {
      ok: true,
      goalId: raw.goalId,
      rev: raw.rev,
      author: raw.fallback === true ? 'fallback' : 'tutor',
      moduleCount: raw.moduleCount,
      lessonCount: raw.lessonCount,
      totalMinutes: raw.totalMinutes,
      warningCount: raw.warningCount,
    })
  }
  if (raw.state === 'failed') return { state: 'failed' }
  return readBlueprintCard('start', raw, undefined)
}

/** `conversation.chat.node`（key = `dtutor-blueprint`）视图组件。 */
export function TutorBlueprintRowView(
  props: PropsRuntime<'conversation.chat.node'> & { readonly onOpenBoard?: () => void },
): ReactNode {
  const data = asRecord(props.node?.data)
  const phase = data?.phase === 'result' ? 'result' : 'start'
  const card = readRowCard(data)
  return (
    <BlueprintCardBody
      sessionId={props.sessionId}
      source="turn-row"
      phase={phase}
      card={card}
      onOpenBoard={props.onOpenBoard}
    />
  )
}

/** 可选挂接 `uiConversation`：将 `tutor_blueprint` 大纲卡片提升为不被折叠的对话行。 */
export function mountBlueprintRow(ctx: Context, onOpenBoard: (sessionId?: string) => void): void {
  mountTurnRow(
    ctx,
    tutorBlueprintDefinition,
    function BoundBlueprintRowView(props: PropsRuntime<'conversation.chat.node'>): ReactNode {
      return <TutorBlueprintRowView {...props} onOpenBoard={() => onOpenBoard(props.sessionId)} />
    },
    setBlueprintRowActive,
  )
}
