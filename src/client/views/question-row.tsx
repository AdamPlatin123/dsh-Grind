/**
 * 方案 D：把 `tutor_ask` 问题卡片注册成 `groupTree: 'turn'` 的独立对话行（`dtutor-question`），
 * 回合结束后不被宿主收进「Completed in Ns → Called tools」折叠。
 *
 * - 复用 `turn-row.ts` 的 `uiConversation` 可选挂接与事件匹配机制；
 * - 仅使用 `import type` 引用 `@deepseek-ai/*` 与 `model/`，确保客户端产物不拉入宿主或校验运行时。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'

import type { ProbeKind } from '../../model/schema.js'
import type { ConversationNodeDefinition } from '../host-types.js'
import { QuestionCardBody } from './question-card.js'
import { asRecord, isProbeKind, stringArray, tryJsonObject } from './toolview-helpers.js'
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

export { QuestionCardBody } from './question-card.js'
export type { QuestionCardBodyProps } from './question-card.js'

export const QUESTION_ROW_KIND = 'dtutor-question'

const activeFlag = createActiveFlag()
export const setQuestionRowActive = activeFlag.set
export const useQuestionRowActive = activeFlag.useActive

export interface QuestionRowState {
  readonly callId: string
  readonly phase: 'start' | 'result'
  readonly anchorSeq: number
  readonly failed?: boolean
  readonly probeId?: string
  readonly seq?: number
  readonly kind?: ProbeKind
  readonly question?: string
  readonly options?: readonly string[]
  readonly conceptIds?: readonly string[]
}

/**
 * 照 rc.5 `answeredQuestionDefinition` 注册 `tutor_ask` 的 turn 级对话行（不设 `exclusive`，
 * 保留原工具行；仅对 `tutor_ask` 建 start Context，其他工具的 `tool/result` 无 start 会返回 null）。
 */
export const tutorQuestionDefinition: ConversationNodeDefinition<QuestionRowState> = {
  kind: QUESTION_ROW_KIND,
  target: 'chat',
  match: (event) => matchToolCallEvent(event, 'tutor_ask'),
  start: (context, match) => {
    const data = asRecord(match.event.data)
    const args = tryJsonObject(data?.arguments)
    const rawKind = args?.kind
    const question = typeof args?.question === 'string' ? args.question : undefined
    const options = stringArray(args?.options)
    const conceptIds = stringArray(args?.conceptIds)
    return {
      callId: context.id,
      phase: 'start',
      anchorSeq: readEventSeq(match.event),
      ...(isProbeKind(rawKind) ? { kind: rawKind } : {}),
      ...(question === undefined ? {} : { question }),
      ...(options === undefined ? {} : { options }),
      ...(conceptIds === undefined ? {} : { conceptIds }),
    }
  },
  update: (context, match) => {
    if (!isToolResultUpdate(match.event)) return context.state
    const result = extractToolResultJson(match.event)
    const failed = isToolResultError(match.event, result)
    const nextSeq = readEventSeq(match.event)
    const anchorSeq = nextSeq > 0 ? nextSeq : context.state.anchorSeq
    const probeId = typeof result?.probeId === 'string' ? result.probeId : context.state.probeId
    const seq = typeof result?.seq === 'number' ? result.seq : context.state.seq
    const rawKind = result?.kind
    const kind = isProbeKind(rawKind) ? rawKind : context.state.kind
    const question = typeof result?.question === 'string' ? result.question : context.state.question
    const options = stringArray(result?.options) ?? context.state.options
    const conceptIds = stringArray(result?.conceptIds) ?? context.state.conceptIds
    return {
      callId: context.state.callId,
      phase: 'result',
      anchorSeq,
      ...(failed ? { failed: true } : {}),
      ...(probeId === undefined ? {} : { probeId }),
      ...(seq === undefined ? {} : { seq }),
      ...(kind === undefined ? {} : { kind }),
      ...(question === undefined ? {} : { question }),
      ...(options === undefined ? {} : { options }),
      ...(conceptIds === undefined ? {} : { conceptIds }),
    }
  },
  buildViewNode: (context) => buildTurnRowViewNode(QUESTION_ROW_KIND, context),
}

/** `conversation.chat.node`（key = `dtutor-question`）视图组件。 */
export function TutorQuestionRowView(props: PropsRuntime<'conversation.chat.node'>): ReactNode {
  const data = asRecord(props.node?.data)
  const rawKind = data?.kind
  const probeId = typeof data?.probeId === 'string' ? data.probeId : undefined
  const question = typeof data?.question === 'string' ? data.question : undefined
  const options = stringArray(data?.options)
  const conceptIds = stringArray(data?.conceptIds)
  const phase = typeof data?.phase === 'string' ? data.phase : 'start'
  return (
    <QuestionCardBody
      sessionId={props.sessionId}
      source="turn-row"
      phase={phase}
      {...(probeId === undefined ? {} : { probeId })}
      {...(isProbeKind(rawKind) ? { kind: rawKind } : {})}
      {...(question === undefined ? {} : { question })}
      {...(options === undefined ? {} : { options })}
      {...(conceptIds === undefined ? {} : { conceptIds })}
    />
  )
}

/**
 * Cordis 可选挂接 `uiConversation`：
 * 不写入顶层 `inject` 数组，改用子 `ctx.inject(['uiConversation'], ...)`；
 * 宿主未暴露该服务时主插件正常启用并静默退回 `tool.call.toolview`。
 */
export function mountQuestionRow(ctx: Context): void {
  mountTurnRow(ctx, tutorQuestionDefinition, TutorQuestionRowView, setQuestionRowActive)
}
