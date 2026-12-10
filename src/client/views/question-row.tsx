/**
 * 方案 D：把 `tutor_ask` 问题卡片注册成 `groupTree: 'turn'` 的独立对话行（`dtutor-question`），
 * 回合结束后不被宿主收进「Completed in Ns → Called tools」折叠。
 *
 * - 通过 `ctx.inject(['uiConversation'], ...)` 可选挂接：宿主不提供 `uiConversation` 时
 *   插件照常运行，`useQuestionRowActive()` 保持 `false`，由 `tool.call.toolview` 退回渲染完整卡片。
 * - 仅使用 `import type` 引用 `@deepseek-ai/*` 与 `model/`，确保客户端产物不拉入宿主或校验运行时。
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'
import { useSyncExternalStore } from 'react'

import type { ProbeKind } from '../../model/schema.js'
import type { ConversationEventLike, ConversationNodeDefinition } from '../host-types.js'
import { QuestionCardBody } from './question-card.js'
import { asRecord, isProbeKind, stringArray, tryJsonObject } from './toolview-helpers.js'

export { QuestionCardBody } from './question-card.js'
export type { QuestionCardBodyProps } from './question-card.js'

export const QUESTION_ROW_KIND = 'dtutor-question'

/* ----------------------------------------------------------- 可选挂接状态 */

let questionRowActive = false
const activeListeners = new Set<() => void>()

export function setQuestionRowActive(active: boolean): void {
  if (questionRowActive === active) return
  questionRowActive = active
  for (const listener of [...activeListeners]) listener()
}

export function useQuestionRowActive(): boolean {
  return useSyncExternalStore(
    (listener) => {
      activeListeners.add(listener)
      return () => {
        activeListeners.delete(listener)
      }
    },
    () => questionRowActive,
    () => questionRowActive,
  )
}

/* ----------------------------------------------------- 对话行事件定义（纯函数） */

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

function readEventSeq(event: ConversationEventLike): number {
  return typeof event.seq === 'number' && Number.isFinite(event.seq) ? event.seq : 0
}

function nonEmptyId(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return undefined
}

function extractContentJson(content: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(content)) {
    for (const item of content) {
      const rec = asRecord(item)
      if (rec?.type === 'text') {
        const parsed = tryJsonObject(rec.text)
        if (parsed) return parsed
      }
    }
    return undefined
  }
  return tryJsonObject(content)
}

function extractToolResultJson(event: ConversationEventLike): Record<string, unknown> | undefined {
  const data = asRecord(event.data)
  const msg = asRecord(data?.message)
  return (
    extractContentJson(msg?.content) ??
    extractContentJson(data?.content) ??
    tryJsonObject(data?.result) ??
    tryJsonObject(data?.output)
  )
}

function isToolResultError(
  event: ConversationEventLike,
  parsed: Record<string, unknown> | undefined,
): boolean {
  const data = asRecord(event.data)
  const msg = asRecord(data?.message)
  return data?.isError === true || msg?.isError === true || data?.ok === false || parsed?.ok === false
}

/**
 * 照 rc.5 `answeredQuestionDefinition` 注册 `tutor_ask` 的 turn 级对话行（不设 `exclusive`，
 * 保留原工具行；仅对 `tutor_ask` 建 start Context，其他工具的 `tool/result` 无 start 会返回 null）。
 */
export const tutorQuestionDefinition: ConversationNodeDefinition<QuestionRowState> = {
  kind: QUESTION_ROW_KIND,
  target: 'chat',
  match: (event) => {
    const data = asRecord(event.data)
    if (!data) return null
    if (event.type === 'tool/call' && data.name === 'tutor_ask') {
      const callId = nonEmptyId(data.callId)
      return callId ? { id: callId, role: 'start' } : null
    }
    if (event.type === 'tool/ptc-dispatch-start' && data.name === 'tutor_ask') {
      const subCallId = nonEmptyId(data.subCallId)
      return subCallId ? { id: subCallId, role: 'start' } : null
    }
    if (event.type === 'tool/ptc-dispatch' && data.name === 'tutor_ask') {
      const subCallId = nonEmptyId(data.subCallId)
      return subCallId ? { id: subCallId, role: 'update' } : null
    }
    // 原生 tool/result 不带工具名，照宿主先例用 message.source.callId 关联已有 Context
    if (event.type === 'tool/result') {
      const msg = asRecord(data.message)
      const source = asRecord(msg?.source)
      const callId = nonEmptyId(source?.callId ?? data.callId)
      return callId ? { id: callId, role: 'update' } : null
    }
    return null
  },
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
    if (match.event.type !== 'tool/result' && match.event.type !== 'tool/ptc-dispatch') {
      return context.state
    }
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
  buildViewNode: (context) => {
    const state = context.state
    if (!state || state.failed) {
      const current = context.current.get('chat')
      return current == null ? null : { ...current, visibility: 'hidden' }
    }
    return {
      key: context.key,
      id: context.id,
      kind: QUESTION_ROW_KIND,
      target: 'chat',
      anchorSeq: state.anchorSeq,
      location: context.start?.location ?? { kind: 'unresolved' },
      groupTree: 'turn',
      visibility: 'visible',
      data: state,
    }
  },
}

/* ----------------------------------------------------------- 共享问题卡片视图 */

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
 * Cordis 4.1.0 可选挂接 `uiConversation`：
 * 不写入顶层 `inject` 数组，改用子 `ctx.inject(['uiConversation'], ...)`；
 * 宿主未暴露该服务时主插件正常启用并静默退回 `tool.call.toolview`。
 */
export function mountQuestionRow(ctx: Context): void {
  ctx.inject(['uiConversation'], (convCtx) => {
    const events = convCtx.get('uiConversation')?.events
    if (!events?.register) return
    let disposeEvent: () => void
    try {
      disposeEvent = events.register(tutorQuestionDefinition)
    } catch {
      return
    }
    convCtx.effect(() => disposeEvent)
    convCtx.effect(() =>
      convCtx.slots.inject('conversation.chat.node', () => {
        const disposeSlot = convCtx.slots.register(
          { name: 'conversation.chat.node', key: QUESTION_ROW_KIND },
          TutorQuestionRowView,
        )
        setQuestionRowActive(true)
        return () => {
          setQuestionRowActive(false)
          disposeSlot()
        }
      }),
    )
  })
}
