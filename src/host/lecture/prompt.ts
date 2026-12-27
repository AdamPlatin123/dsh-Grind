/** 只在正上着课的会话里加讲课协议和当前进度；叫醒导师也在这里。 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'

import { stateSummary } from '../../model/lecture/guide.js'
import type { LectureView } from '../../model/lecture/types.js'
import { experimentsFor } from './physics.js'
import { LECTURE_PROTOCOL } from './protocol.js'
import type { LectureStore } from './store.js'

declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap { 'whiteboard-lecture': { readonly kind: 'whiteboard-lecture' } }
}

export function registerPrompt(
  systemPrompt: Pick<SystemPrompt, 'section' | 'context'>, store: LectureStore, isActive: (sessionId: string) => boolean = () => true,
): () => void {
  const viewOf = (assembly: { agent?: { id?: unknown } | undefined }): LectureView | undefined => {
    const id = String(assembly.agent?.id ?? '')
    return isActive(id) ? store.view(id) : undefined
  }
  const disposeSection = systemPrompt.section({
    name: 'whiteboard-lecture:protocol', order: 660, interpolate: false,
    text: (assembly) => (viewOf(assembly) ? LECTURE_PROTOCOL : ''),
  })
  const disposeContext = systemPrompt.context({
    name: 'whiteboard-lecture:state', order: 260, interpolate: false,
    text: (assembly) => { const view = viewOf(assembly); return view ? stateSummary(view, undefined, false) + experimentsFor(view) : '' },
  })
  return () => { disposeContext(); disposeSection() }
}

export interface WakeResult { readonly prompted: boolean; readonly reason?: string }

export const isRunning = (ctx: Context, sessionId: string): boolean => ctx.get('agents')?.get(sessionId as never)?.status === 'running'

/**
 * `steer`：导师闲着就开始，正忙就在它下一步插进去，所以插话不用等它写完手头的课。
 * 它正忙的是另一种模式的事时改用 `followup`，等那一轮结束、换成讲课规则以后再说。
 */
export function wake(ctx: Context, sessionId: string, text: string, midTurn = true): WakeResult {
  const agent = ctx.get('agents')?.get(sessionId as never)
  if (!agent) return { prompted: false, reason: 'no-live-agent' }
  const message = createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'whiteboard-lecture' } })
  if (midTurn) agent.steer(message)
  else agent.followup(message)
  return { prompted: true }
}
