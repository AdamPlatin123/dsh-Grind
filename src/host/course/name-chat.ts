/** 开课时用学习者写的题目给这个对话起名，左栏里好找。已经有名字的不动；起不了名不影响开课。 */
import type { Context } from '@deepseek-ai/cordis'

/** 宿主起名服务里，这里用得到的那一小块。 */
interface Titles {
  get(session: object): object | undefined
  rename(session: object, title: string): unknown
}

export function nameChat(ctx: Context, sessionId: string, topic: string): void {
  try {
    const titles = (ctx.get as (name: string) => unknown)('sessionTitle') as Titles | undefined
    const session = (ctx.get('agents')?.get(sessionId as never) as { session?: object } | undefined)?.session
    if (titles && session && !titles.get(session)) titles.rename(session, topic)
  } catch (error) {
    ctx.logger.warn(`[diagnostic-tutor] could not name the chat: ${String(error)}`)
  }
}
