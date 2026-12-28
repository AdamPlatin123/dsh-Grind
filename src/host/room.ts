/**
 * 给一门课建自己的对话。来源标成 `side`：宿主的左栏和搜索都不列它（rc.5 `tree.ts` sessionVisible、`list.ts` search），
 * 存盘、重试、停止、选模型照旧归宿主管。不带父对话，也不带任何别处的历史。
 */
import { randomUUID } from 'node:crypto'

import type { Context } from '@deepseek-ai/cordis'
import { installModelSelection } from '@deepseek-ai/dsh-agent'
import type { CreateAgentOptions } from '@deepseek-ai/dsh-agent'

/** 宿主这三个服务里，这里用得到的那一小块。 */
interface Workspaces {
  /** 0.4 起工作区不再直接记文件夹（`path`），要从它的默认环境里读主目录。 */
  get(id: string): { readonly path?: string; readonly defaultEnvironmentId?: string } | undefined
  readonly environments?: { mainDirectory(id: string): string }
}
interface DefaultModel { currentSelection(): { readonly provider: string; readonly model: string } }
interface Presets { resolve(id?: string): Promise<{ readonly id: string }>; mount(ctx: Context, id?: string): Promise<unknown> }

/** `Context.root`，这个插件只引用类型，所以照它的名字取。 */
const ROOT: unique symbol = Symbol.for('cordis.root') as never

export class NoRoomError extends Error {}

export async function openRoom(ctx: Context, workspaceId: string): Promise<string> {
  const registry = (ctx.get as (name: string) => unknown)('workspaceRegistry') as Workspaces | undefined
  const { path, defaultEnvironmentId } = registry?.get(workspaceId) ?? {}
  return openRoomAt(ctx, path ?? (defaultEnvironmentId === undefined ? undefined : registry?.environments?.mainDirectory(defaultEnvironmentId)))
}

export async function openRoomAt(ctx: Context, cwd: string | undefined): Promise<string> {
  const service = <T>(name: string): T | undefined => (ctx.get as (name: string) => unknown)(name) as T | undefined
  // 谁建的对话，谁一停就跟着从列表里撤掉。用根上的来建，更新插件时课还在（rc.5 `agents.create` 归调用的那个上下文）
  const agents = (ctx as { readonly [ROOT]?: Context })[ROOT]?.get('agents') ?? ctx.get('agents')
  const model = service<DefaultModel>('agentDefaultModel')?.currentSelection()
  if (!agents || cwd === undefined || !model) throw new NoRoomError('this host cannot give a course its own conversation')
  const presets = service<Presets>('agentPresets')
  const preset = (await presets?.resolve())?.id
  const { provider, model: name } = model
  const { agent } = await agents.create({
    sessionId: `session-${randomUUID()}` as NonNullable<CreateAgentOptions['sessionId']>,
    meta: { cwd, origin: 'side', ...(preset === undefined ? {} : { agentPreset: preset }) },
    agentOptions: { provider, model: name },
    setup: async (agentCtx) => {
      installModelSelection(agentCtx)
      if (preset !== undefined) await presets?.mount(agentCtx, preset)
    },
  })
  return String(agent.id)
}
