/** 听宿主命令回执，领取 `/grind` 暂存的科目和要求；只预填主页，不开始课程。 */
import type { Context } from '@deepseek-ai/cordis'

import { post } from '../request.js'
import { editDraft, openHome } from './state.js'

interface CommandResult { readonly kind: 'success' | 'error'; readonly text?: string }
type CommandExecuted = (sessionId: string, name: string, result: CommandResult) => void

/** 只在学习主页把新主题填好，怎么学、点不点开始仍由学习者决定。 */
export function prefillStudyIntake(topic: string, brief: string): void {
  editDraft({ kind: 'short', chosen: false, topic: topic.slice(0, 300), brief: brief.slice(0, 300), source: undefined })
  openHome()
}

/** 跟进提交的那个浏览器才会收到 `command/executed`，正好在它的页面里预填。 */
export function listenGrindIntake(ctx: Context): () => void {
  const on = ctx.on as unknown as (event: string, listener: CommandExecuted) => () => void
  return on('command/executed', (sessionId, name, result) => {
    if (name !== 'grind' || result.kind !== 'success') return
    void post<{ intake?: { topic?: unknown; brief?: unknown } | null }>('/intake', { sessionId }, 'study').then(({ intake }) => {
      if (!intake || typeof intake.topic !== 'string' || typeof intake.brief !== 'string') return
      prefillStudyIntake(intake.topic, intake.brief)
    }, () => undefined)
  })
}
