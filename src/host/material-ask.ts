/** 找资料时让导师模型筛候选：只用 DSH 自己的模型服务，用户确认后才调用。 */
import type { Context } from '@deepseek-ai/cordis'

export interface MaterialAskRequest {
  readonly system: string
  readonly user: string
}
export type MaterialAsk = (request: MaterialAskRequest, signal: AbortSignal) => Promise<{ readonly text: string }>

interface Failure { readonly code?: string; readonly message?: string }
interface Chunk {
  readonly type: string
  readonly text?: string
  readonly reason?: { readonly kind: string; readonly failure?: Failure }
}
interface Info {
  readonly defaultMaxTokens?: number
  readonly reasoning?: { readonly efforts?: readonly { readonly id: string }[] }
}
interface Llm {
  prepareCall(
    config: Record<string, unknown>,
    signal: AbortSignal,
    configure: (controls: Record<string, unknown>, model: Info) => Record<string, unknown>,
  ): Promise<{ readonly config: Record<string, unknown>; stream(options: Record<string, unknown>): AsyncIterable<Chunk> }>
}
interface Defaults { currentSelection(): { readonly provider: string; readonly model: string } }

const MOST_TOKENS = 5000

export function hostMaterialAsk(ctx: Context, own: () => { readonly provider: string; readonly model: string } | null = () => null): MaterialAsk {
  const service = <T>(name: string): T | undefined => (ctx.get as (name: string) => unknown).call(ctx, name) as T | undefined
  return async ({ system, user }, signal) => {
    const llm = service<Llm>('llm')
    if (!llm) throw new Error('DSH 模型服务不可用，请先在 DSH 里选择模型或登录后再试。')
    const picked = own() ?? service<Defaults>('agentDefaultModel')?.currentSelection()
    if (!picked) throw new Error('还没有可用的默认模型，请先在 DSH 里选择模型后再试。')
    const call = await llm.prepareCall({ provider: picked.provider, model: picked.model }, signal, (controls, model) => ({
      ...controls, maxTokens: Math.min(MOST_TOKENS, model.defaultMaxTokens ?? MOST_TOKENS),
    }))
    const limit = AbortSignal.any([signal, AbortSignal.timeout(90_000)])
    let reply = ''
    for await (const chunk of call.stream({
      ...call.config, system, messages: [{ role: 'user', content: [{ type: 'text', text: user }] }], signal: limit,
    })) {
      if (chunk.type === 'text-delta') reply += chunk.text ?? ''
      else if (chunk.type === 'finish' && (chunk.reason?.kind === 'error' || chunk.reason?.kind === 'aborted')) {
        throw new Error(`模型没有完成筛选（${chunk.reason?.failure?.code ?? chunk.reason?.kind}）。`)
      }
    }
    if (reply.trim() === '') throw new Error('模型没有返回筛选结果，请稍后重试。')
    ctx.logger.debug('[diagnostic-tutor] material search model call finished')
    return { text: reply }
  }
}
