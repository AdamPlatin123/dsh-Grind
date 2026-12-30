/** 用户主动打 `/grind 科目与要求`：就在当前 DSH 会话里进入已有的课程摸底，不扫描普通聊天。 */
import type { Context } from '@deepseek-ai/cordis'

import type { CourseSide } from './course/mount.js'

export type ParsedGrind = { readonly ok: true; readonly brief: string; readonly topic: string } | { readonly ok: false; readonly text: string }

/** 原话全文留给导师；主题取第一句作记录名，不靠关键词推断意图。 */
export function parseGrind(raw: string): ParsedGrind {
  const brief = raw.trim()
  if (!brief) return { ok: false, text: '用法：/grind 你想学的科目和你的要求。例如 /grind 植物学，零基础，想这周每天学半小时' }
  if (brief.length > 300) return { ok: false, text: '主题和要求最多 300 字，请精简后再发。' }
  const first = brief.split(/[,，。；;\n]/, 1)[0]?.trim() ?? ''
  return { ok: true, brief, topic: (first || brief).slice(0, 80) }
}

interface Commands { register(definition: { name: string; description: string; input: { hint: string }; recordInput: boolean; handler: (invocation: { rawInput: string; agent: { id: string } }) => Promise<{ kind: 'success'; text: string } | { kind: 'error'; text: string }> }): () => void }

export interface GrindIntake {
  readonly side: Pick<CourseSide, 'store' | 'wake'>
  readonly active: (sessionId: string) => string | undefined
}

/** 启动当前会话的已有课程流程；失败回滚新建记录。返回给 DSH 命令回执的文字。 */
export async function startGrindIntake(ctx: Context, { side, active }: GrindIntake, sessionId: string, raw: string): Promise<{ kind: 'success'; text: string } | { kind: 'error'; text: string }> {
  const parsed = parseGrind(raw)
  if (!parsed.ok) return { kind: 'error', text: parsed.text }
  const { brief, topic } = parsed
  if (side.store.has(sessionId)) return { kind: 'error', text: '当前对话已经有一门 Grind 课程，不会覆盖。继续原课程，或另开一个对话再用 /grind。' }
  const mode = active(sessionId)
  if (mode !== undefined) return { kind: 'error', text: '当前对话正在另一种 Grind 学习模式里，不会覆盖。请另开一个对话再用 /grind。' }
  const agent = ctx.get('agents')?.get(sessionId as never)
  if (!agent) return { kind: 'error', text: '当前对话还没有可唤醒的导师，请先发一条普通消息或稍后再试；没有创建课程。' }
  const locale = /[\u3400-\u9fff]/.test(brief) ? 'zh' : 'en'
  await side.store.start({ sessionId, kind: 'long', topic, brief, locale })
  let prompted = false
  try {
    const ask = locale === 'zh' ? '先出几道选择题，问清楚我的情况吧。' : ' Please start with a few multiple-choice questions about where I am.'
    const first = locale === 'zh' ? `我想学「${topic}」。我的要求和情况：${brief}。${ask}` : `I want to learn ${JSON.stringify(topic)}. My request: ${brief}.${ask}`
    prompted = side.wake(sessionId, first).prompted === true
  } catch { prompted = false }
  if (!prompted) {
    await side.store.erase(sessionId).catch(() => undefined)
    return { kind: 'error', text: '没能唤醒导师，这门课没有保留。请稍后再试 /grind。' }
  }
  return { kind: 'success', text: '已在当前对话开始 Grind 的摸底询问。导师会先问你的情况；学习路线由你确认后才会开始。' }
}

/** DSH 的可选用户命令服务；旧宿主没有它时安静不注册。不是模型工具。 */
export function registerGrindCommand(ctx: Context, intake: GrindIntake): void {
  ctx.inject(['commands'] as never, (scope) => {
    const commands = scope.get('commands' as never) as Commands | undefined
    if (!commands || typeof commands.register !== 'function') return
    return commands.register({
      name: 'grind', description: '用 Grind 在当前对话里学一个主题（后面写科目和要求）', input: { hint: '科目与要求，例如：植物学，零基础，每天半小时' }, recordInput: false,
      handler: ({ rawInput, agent }) => startGrindIntake(ctx, intake, agent.id, rawInput),
    })
  })
}
