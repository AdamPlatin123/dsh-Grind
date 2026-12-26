/** 盯着每个对话的每一轮：是课里的事，还是学习者自己的别的事；一轮结束，切换才对导师生效。 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'

import type { Study } from './study.js'

/** 课里叫导师的话，和课里的工具：看到它们，就知道这一轮是课的事。 */
const OUR_SOURCES: ReadonlySet<string> = new Set(['whiteboard-lecture', 'diagnostic-tutor'])
const OUR_TOOLS = /^(whiteboard|course|tutor)_/

export function watchTurns(ctx: Context, study: Pick<Study, 'turnEnded' | 'turnIsOurs'>): () => void {
  const events = ctx.on('session/event', (session, event) => {
    const id = String(session.id)
    if (event.type === 'turn/end') study.turnEnded(id)
    else if ((event.type === 'user/message' && OUR_SOURCES.has(event.data.source.kind)) || (event.type === 'tool/call' && OUR_TOOLS.test(event.data.name))) study.turnIsOurs(id)
  })
  const disposed = ctx.on('session/disposed', (session) => { study.turnEnded(String(session.id)) })
  return () => { events(); disposed() }
}
