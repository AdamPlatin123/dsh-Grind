/** 用户主动打 `/grind 科目与要求`：只记下意图，由学习页预填；不在这里开课。 */
import type { Context } from '@deepseek-ai/cordis'

export type ParsedGrind = { readonly ok: true; readonly brief: string; readonly topic: string } | { readonly ok: false; readonly text: string }
export interface GrindPrefill { readonly topic: string; readonly brief: string }

/** 原话全文留给导师；主题取第一句作记录名，不靠关键词推断意图。 */
export function parseGrind(raw: string): ParsedGrind {
  const brief = raw.trim()
  if (!brief) return { ok: false, text: '用法：/grind 你想学的科目和你的要求。例如 /grind 植物学，零基础，想这周每天学半小时' }
  if (brief.length > 300) return { ok: false, text: '主题和要求最多 300 字，请精简后再发。' }
  const first = brief.split(/[,，。；;\n]/, 1)[0]?.trim() ?? ''
  return { ok: true, brief, topic: (first || brief).slice(0, 80) }
}

/** 等着发起命令的那个浏览器来领取；只在内存里，不落盘，也不进课程存储。 */
const pending = new Map<string, GrindPrefill>()

export function rememberGrindIntake(sessionId: string, intake: GrindPrefill): void {
  pending.set(sessionId, intake)
}

/** 一次性领取；没领到的返回 undefined。 */
export function takeGrindIntake(sessionId: string): GrindPrefill | undefined {
  const intake = pending.get(sessionId)
  if (intake !== undefined) pending.delete(sessionId)
  return intake
}

/** 测试用：清掉上一次留下的意图。 */
export function clearGrindIntakes(): void {
  pending.clear()
}

interface Commands {
  register(definition: {
    name: string
    description: string
    input: { hint: string }
    recordInput: boolean
    handler: (invocation: { rawInput: string; agent: { id: string } }) => { kind: 'success'; text: string } | { kind: 'error'; text: string }
  }): () => void
}

/** DSH 的可选用户命令服务；旧宿主没有它时安静不注册。不是模型工具。 */
export function registerGrindCommand(ctx: Context): void {
  ctx.inject(['commands'] as never, (scope) => {
    const commands = scope.get('commands' as never) as Commands | undefined
    if (!commands || typeof commands.register !== 'function') return
    scope.effect(() => commands.register({
      name: 'grind',
      description: '把科目和要求填进学习页的新主题，由你点开始',
      input: { hint: '科目与要求，例如：植物学，零基础，每天半小时' },
      recordInput: false,
      handler: ({ rawInput, agent }) => {
        const parsed = parseGrind(rawInput)
        if (!parsed.ok) return { kind: 'error', text: parsed.text }
        rememberGrindIntake(agent.id, { topic: parsed.topic, brief: parsed.brief })
        return { kind: 'success', text: '已收到，正在打开「学习」页；检查科目和要求后点「开始」。' }
      },
    }))
  })
}
