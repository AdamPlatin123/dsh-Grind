/**
 * 把小抄存进这个对话的工作区，放在「学习笔记」文件夹里。
 *
 * 用宿主自己的文件服务写，它管着哪里能写。只新建，从不覆盖：同名的已经有了，就在名字后面加数字。
 */
import type { Context } from '@deepseek-ai/cordis'

export type SaveProblem = 'no-workspace' | 'failed'
export class SaveError extends Error {
  constructor(readonly code: SaveProblem) { super(code) }
}
const FOLDER = { zh: '学习笔记', en: 'Study notes' } as const
const TRIES = 50

/** 宿主文件服务里，这里用得到的那一小块。 */
interface Files {
  resolve(path: string, opts: { cwd: string }): Promise<object>
  stat(target: object): Promise<object | undefined>
  writeText(target: object, content: string, expected: { kind: 'createIfAbsent' }): Promise<unknown>
}

/** 主题是学习者随便写的，去掉文件名里不能用的字。 */
export function fileName(topic: string): string {
  const name = topic.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^[.\s]+/, '').slice(0, 60).trim()
  return name || 'notes'
}

export async function saveNotes(ctx: Context, sessionId: string, topic: string, locale: 'zh' | 'en', text: string): Promise<string> {
  const agent = ctx.get('agents')?.get(sessionId as never) as { session?: { header?: { cwd?: string } } } | undefined
  const cwd = agent?.session?.header?.cwd
  const files = (ctx.get as (name: string) => unknown)('fs') as Files | undefined
  if (!cwd || !files) throw new SaveError('no-workspace')
  try {
    for (let no = 1; no <= TRIES; no += 1) {
      const path = `${FOLDER[locale]}/${fileName(topic)}${no === 1 ? '' : ` ${no}`}.md`
      const target = await files.resolve(path, { cwd })
      if (await files.stat(target)) continue
      await files.writeText(target, text, { kind: 'createIfAbsent' })
      return path
    }
  } catch (error) {
    ctx.logger.warn(`[diagnostic-tutor] could not save the notes: ${String(error)}`)
  }
  throw new SaveError('failed')
}
