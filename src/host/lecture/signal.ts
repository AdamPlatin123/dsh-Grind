/** 对话有动静时推一个数字给界面，界面据此重新读白板，不用一直轮询。 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type { ProjectionDefinition, SessionProjectionSummaryExcluded } from '@deepseek-ai/dsh-session-projection'
import { z } from 'zod'

declare module '@deepseek-ai/dsh-session-projection/types' {
  interface SessionProjectionMap { wblecture: SessionProjectionSummaryExcluded<number> }
}

const stateSchema = z.object({ rev: z.number().int() })
type Signal = z.infer<typeof stateSchema>

export const lectureSignal = {
  key: 'wblecture' as const,
  stateVersion: 1,
  stateSchema,
  init: (): Signal => ({ rev: 0 }),
  apply: (state: Signal, event): Signal =>
    event.type === 'tool/result' || event.type === 'turn/end' || event.type === 'user/message' ? { rev: event.seq } : state,
  wire: { summary: false, viewSchema: z.number().int(), view: (state: Signal) => state.rev },
} satisfies ProjectionDefinition<'wblecture', Signal>

export function mountSignal(ctx: Context): void {
  ctx.inject(['sessionProjections'], async (scope) => { await scope.sessionProjections.register(lectureSignal) })
}
