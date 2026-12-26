/**
 * 给一门课建自己的对话。来源标成 `side`：宿主的左栏和搜索都不列它（rc.5 `tree.ts` sessionVisible、`list.ts` search），
 * 存盘、重试、停止、选模型照旧归宿主管。不带父对话，也不带任何别处的历史。
 */
import { randomUUID } from 'node:crypto'

import type { Context } from '@deepseek-ai/cordis'
import { installModelSelection } from '@deepseek-ai/dsh-agent'
import type { CreateAgentOptions } from '@deepseek-ai/dsh-agent'

/** 宿主这三个服务里，这里用得到的那一小块。 */
interface Workspaces { get(id: string): { readonly path: string } | undefined }
interface DefaultModel { currentSelection(): { readonly provider: string; readonly model: string } }
interface Presets { resolve(id?: string): Promise<{ readonly id: string }>; mount(ctx: Context, id?: string): Promise<unknown> }

export class NoRoomError extends Error {}

export const openRoom = (ctx: Context, workspaceId: string): Promise<string> =>
  openRoomAt(ctx, ((ctx.get as (name: string) => unknown)('workspaceRegistry') as Workspaces | undefined)?.get(workspaceId)?.path)

export async function openRoomAt(ctx: Context, cwd: string | undefined): Promise<string> {
  const service = <T>(name: string): T | undefined => (ctx.get as (name: string) => unknown)(name) as T | undefined
  const agents = ctx.get('agents')
  const model = service<DefaultModel>('agentDefaultModel')?.currentSelection()
  if (!agents || cwd === undefined || !model) throw new NoRoomError('this host cannot give a course its own conversation')
  const presets = service<Presets>('agentPresets')
  const preset = (await presets?.resolve())?.id
  const { provider, model: name } = model
  const { agent } = await agents.create({
    sessionId: `session-${randomUUID()}` as CreateAgentOptions['sessionId'],
    meta: { cwd, origin: 'side', ...(preset === undefined ? {} : { agentPreset: preset }) },
    agentOptions: { provider, model: name },
    setup: async (agentCtx) => {
      installModelSelection(agentCtx)
      if (preset !== undefined) await presets?.mount(agentCtx, preset)
    },
  })
  return String(agent.id)
}
