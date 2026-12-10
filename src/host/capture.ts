/**
 * 监听宿主 `session/event`，把学习者在对话里发出的真实回答记到当前未答的题上。
 *
 * 依据 rc.5 源码（dsh-api-session-controller/src/index.ts:243-244，
 * dsh-session/src/types.ts:309-315，dsh-llm/src/message.ts:139-147,162-164）：
 *   - 必须同时满足 `event.type === 'user/message'` 和 `event.data.source.kind === 'user'`；
 *   - 排除插件 followup（`source.kind === 'diagnostic-tutor'`）和运行时注入快照；
 *   - 消息 ID 在 `event.data.id`，正文块数组在 `event.data.content`。
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'

import type { DtutorStore } from './store.js'

export interface CapturedLearnerMessage {
  readonly text: string
  readonly messageId?: string
}

/** 从 dsh-llm 的 ContentBlock[] 中抽取纯文本。 */
export function extractLearnerText(content: unknown): string {
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const block of content) {
    if (
      block !== null &&
      typeof block === 'object' &&
      (block as { type?: unknown }).type === 'text' &&
      typeof (block as { text?: unknown }).text === 'string'
    ) {
      const piece = (block as { text: string }).text.trim()
      if (piece.length > 0) parts.push(piece)
    }
  }
  return parts.join('\n').trim()
}

/**
 * 判定一条 session/event 是否为学习者本人发出的对话消息。
 * 同时要求 `event.type === 'user/message'` 和 `event.data.source.kind === 'user'`。
 */
export function parseLearnerMessageEvent(event: unknown): CapturedLearnerMessage | null {
  if (event === null || typeof event !== 'object') return null
  const record = event as { type?: unknown; data?: unknown }
  if (record.type !== 'user/message') return null
  if (record.data === null || typeof record.data !== 'object') return null

  const data = record.data as { id?: unknown; content?: unknown; source?: unknown }
  if (data.source === null || typeof data.source !== 'object') return null
  if ((data.source as { kind?: unknown }).kind !== 'user') return null

  const text = extractLearnerText(data.content)
  if (text.length === 0) return null

  const messageId = typeof data.id === 'string' && data.id.length > 0 ? data.id : undefined
  return messageId === undefined ? { text } : { text, messageId }
}

/** 挂载回答捕获监听；返回 Cordis 卸载函数。 */
export function attachAnswerCapture(ctx: Context, store: DtutorStore): () => void {
  return ctx.on('session/event', (session, event) => {
    const parsed = parseLearnerMessageEvent(event)
    if (parsed === null) return

    const sessionId = String(session.id)
    store.recordLearnerMessage(sessionId)
    const clipped = parsed.text.length > 4000 ? parsed.text.slice(0, 4000) : parsed.text
    void store
      .recordAnswerForSession(sessionId, {
        text: clipped,
        via: 'chat',
        ...(parsed.messageId === undefined ? {} : { messageId: parsed.messageId }),
        at: new Date().toISOString(),
      })
      .then((result) => {
        if (result.recorded) {
          ctx.logger.debug(
            `[diagnostic-tutor] captured chat answer for probe ${result.probeId} (session ${sessionId})`,
          )
        }
      })
      .catch((error: unknown) => {
        ctx.logger.warn(
          `[diagnostic-tutor] failed to record chat answer: ${error instanceof Error ? error.message : String(error)}`,
        )
      })
  })
}
