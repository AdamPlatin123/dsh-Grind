/** 直接问一次模型，不经过导师的对话。走 DSH 自己的模型服务，用的是学习者自己的额度，所以都要他点了头才来这里。看图认字、挑资料都用它。 */
import type { Context } from '@deepseek-ai/cordis'

export type Failure = { readonly code?: string; readonly providerRetryAfterMs?: number }
type Chunk = { readonly type: string; readonly text?: string; readonly usage?: { readonly inputTokens?: number; readonly outputTokens?: number }; readonly reason?: { readonly kind: string; readonly failure?: Failure } }
export interface ModelInfo { readonly name?: string; readonly inputModalities?: readonly string[]; readonly defaultMaxTokens?: number; readonly reasoning?: { readonly efforts?: readonly { readonly id: string }[] } }
/** DSH 模型服务里用得到的那几样。 */
export interface Llm {
  listProviders(): readonly { readonly id: string }[]
  listModels(provider: string): Promise<readonly (ModelInfo & { readonly id: string })[]>
  resolveModelInfo(provider: string, model: string, signal?: AbortSignal): Promise<ModelInfo>
  prepareCall(config: Record<string, unknown>, signal: AbortSignal, configure: (controls: Record<string, unknown>, model: ModelInfo) => Record<string, unknown>): Promise<{ readonly config: Record<string, unknown>; stream(options: Record<string, unknown>): AsyncIterable<Chunk> }>
}
export interface Chosen { readonly provider: string; readonly model: string }
export interface Question {
  readonly system: string
  readonly content: readonly Record<string, unknown>[]
  /** 最多写这么多。模型原地打转时，到这就停。 */
  readonly most: number
  /** 有的服务不许关掉思考：跳过「不思考」那一档。 */
  readonly think?: boolean
}

const serviceOf = <T>(ctx: Context, name: string): T | undefined => (ctx.get as (name: string) => unknown).call(ctx, name) as T | undefined
export const llmOf = (ctx: Context): Llm | undefined => serviceOf<Llm>(ctx, 'llm')
/** 现在用哪个：单独给 DSH-Grind 选过就是那个，没有就是 DSH 里的。 */
export const chosenOf = (ctx: Context, own: () => Chosen | null): Chosen | undefined => own() ?? serviceOf<{ currentSelection(): Chosen }>(ctx, 'agentDefaultModel')?.currentSelection()

/** 问一次，等它说完。这些活不用多想，想得最少的那一档又快又省。没说完的带着原因抛出来。 */
export async function askOnce(llm: Llm, by: Chosen, { system, content, most, think = false }: Question, signal: AbortSignal): Promise<{ readonly text: string; readonly tokens: number }> {
  const call = await llm.prepareCall({ provider: by.provider, model: by.model }, signal, (controls, model) => {
    const least = model.reasoning?.efforts?.find(({ id }) => !think || id !== 'off')?.id
    return { ...controls, maxTokens: Math.min(most, model.defaultMaxTokens ?? most), ...(least === undefined ? {} : { reasoningEffort: least }) }
  })
  let [text, tokens] = ['', 0]
  for await (const chunk of call.stream({ ...call.config, system, messages: [{ role: 'user', content }], signal })) {
    if (chunk.type === 'text-delta') text += chunk.text ?? ''
    else if (chunk.type === 'usage') tokens = (chunk.usage?.inputTokens ?? 0) + (chunk.usage?.outputTokens ?? 0)
    else if (chunk.type === 'finish' && (chunk.reason?.kind === 'error' || chunk.reason?.kind === 'aborted')) throw Object.assign(new Error('the model did not finish'), chunk.reason.failure)
  }
  return { text, tokens }
}

/** 用他平时用的那个模型，拿一段字问一句。 */
export type Ask = (system: string, asked: string, signal: AbortSignal) => Promise<string>
export const hostAsk = (ctx: Context, own: () => Chosen | null = () => null, most = 4000): Ask => async (system, asked, signal) => {
  const [llm, by] = [llmOf(ctx), chosenOf(ctx, own)]
  if (!llm || !by) throw new Error('no model to ask')
  const { text, tokens } = await askOnce(llm, by, { system, content: [{ type: 'text', text: asked }], most }, signal)
  ctx.logger.debug(`[diagnostic-tutor] ${by.model} answered a side question for ${tokens} tokens`)
  return text
}
